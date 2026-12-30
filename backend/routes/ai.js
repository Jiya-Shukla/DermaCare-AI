// AI assistant. Mounted at /api/ai
// ONLY for patients (staff gets 403).
// Knowledge: local skin .txt files (picked by keyword) + optional Gemini File Search (RAG).
// Both are given to Gemini together with the patient's own record.
// Routes: POST /chat (text), POST /chat-image (skin photo + description)
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const { GoogleGenAI } = require("@google/genai");
const { verifyToken } = require("./auth");
const { getPatientContext } = require("./portal");
const db = require("../db");

const router = express.Router();
const pool = typeof db.promise === "function" ? db.promise() : db;
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const FILE_SEARCH_STORE = process.env.GEMINI_FILE_SEARCH_STORE || "";
const KB_DIR = path.join(__dirname, "..", "knowledge");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Photo memory me aati hai (5 MB tak, sirf JPG/PNG)
const memUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png)$/.test(file.mimetype);
    cb(ok ? null : new Error("Only JPG or PNG images allowed"), ok);
  },
});

const KEYWORDS = {
  "acne.txt": ["acne", "pimple", "blackhead", "whitehead", "breakout", "muhase", "muhaase"],
  "eczema.txt": ["eczema", "atopic", "dermatitis", "dry skin", "itch", "khujli", "khujlee"],
  "psoriasis.txt": ["psoriasis", "scaly", "plaque"],
  "fungal_infection.txt": ["fungal", "fungus", "ringworm", "tinea", "daad", "athlete"],
  "vitiligo.txt": ["vitiligo", "white patch", "safed"],
  "skincare_tips.txt": ["skincare", "sunscreen", "moisturi", "routine", "tips", "dhoop", "sun"],
};

function getKnowledge(question) {
  const q = question.toLowerCase();
  const files = Object.keys(KEYWORDS)
    .filter((f) => KEYWORDS[f].some((k) => q.includes(k)))
    .slice(0, 3);
  if (files.length === 0) files.push("skincare_tips.txt");

  const text = files
    .map((f) => {
      try { return fs.readFileSync(path.join(KB_DIR, f), "utf8"); }
      catch (e) { return ""; }
    })
    .join("\n\n");
  return { text, files };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isTemporary = (e) =>
  e.status === 429 || e.status === 503 || e.code === 429 || e.code === 503 ||
  /429|503|UNAVAILABLE|high demand|Rate limit|fetch failed|ECONNRESET|ETIMEDOUT/i.test(
    (e.message || "") + " " + ((e.cause && e.cause.code) || "")
  );

// Gemini ko bulane ka common function (retry + RAG fallback)
async function callGemini(contents, label) {
  let useRag = Boolean(FILE_SEARCH_STORE); // RAG tabhi jab store .env me ho
  let ragUsed = false;
  let response = null;
  let lastError = null;

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const params = { model: MODEL, contents, config: {} };
      if (useRag) {
        params.config.tools = [
          { fileSearch: { fileSearchStoreNames: [FILE_SEARCH_STORE] } },
        ];
      }
      response = await ai.models.generateContent(params);
      ragUsed = useRag;
      break;
    } catch (e) {
      lastError = e;
      console.error(
        `Gemini ${label} attempt ${attempt} failed${useRag ? " (with RAG)" : ""}:`,
        e.message,
        e.cause ? e.cause.code : ""
      );
      if (!isTemporary(e)) {
        if (useRag) {
          // RAG me dikkat aayi to bina RAG ke (sirf local knowledge se) dobara try
          useRag = false;
          continue;
        }
        break;
      }
      await sleep(attempt * 2000);
    }
  }
  return { response, lastError, ragUsed };
}

const errorMessage = (lastError) =>
  isTemporary(lastError)
    ? "AI service is busy. Please try again in a moment."
    : "AI error: " + (lastError && lastError.message);

// ---------------- Text chat ----------------
router.post("/chat", verifyToken, async (req, res) => {
  try {
    // AI assistant sirf patient portal ke liye hai
    if (req.user.role !== "patient") {
      return res
        .status(403)
        .json({ success: false, message: "AI assistant is only available in the patient portal" });
    }

    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: "Question is required" });
    }

    const kb = getKnowledge(message);
    const patientContext = await getPatientContext(req.user.patientId);

    const prompt = `You are "SkinAssist", an AI assistant inside a skin (dermatology) clinic management system.

RULES:
- Give general educational information only.
- Do NOT diagnose and do NOT prescribe or change any medicine or dose.
- If the PATIENT RECORD below answers the question (their medicines, diagnosis, next appointment), use it.
- Use the KNOWLEDGE BASE and the medical documents (File Search) as the main source for general skin questions. If they do not cover the question, say so honestly.
- If there are emergency signs (fast-spreading rash, swelling of face/lips, trouble breathing, high fever with rash, pus with severe pain), tell the person to see a doctor urgently.
- Reply in the same language the user writes in (English, Hindi or Hinglish). Keep it short and simple (under 150 words) unless asked for more.
- End by reminding them to confirm with their doctor when it is about treatment.
- If a symptom can have more than one common cause, mention 2-3 possibilities briefly (without diagnosing).

KNOWLEDGE BASE:
${kb.text}

${patientContext ? "PATIENT RECORD (this patient only):\n" + patientContext + "\n" : ""}
QUESTION:
${message}`;

    const { response, lastError, ragUsed } = await callGemini(prompt, "chat");

    if (!response) {
      return res.status(503).json({ success: false, message: errorMessage(lastError) });
    }

    res.json({
      success: true,
      reply: (response.text || "").trim(),
      sources: kb.files,
      rag: ragUsed,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message || "AI response failed" });
  }
});

// ---------------- Photo + description chat ----------------
router.post("/chat-image", verifyToken, (req, res) => {
  if (req.user.role !== "patient") {
    return res
      .status(403)
      .json({ success: false, message: "AI assistant is only available in the patient portal" });
  }

  memUpload.single("image")(req, res, async (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: "Image is required" });

    try {
      const message = (req.body.message || "").trim();
      const kb = getKnowledge(message);
      const patientContext = await getPatientContext(req.user.patientId);

      const prompt = `You are "SkinAssist", an AI assistant inside a skin (dermatology) clinic management system.
The patient has uploaded a photo of their skin.

RULES:
- First describe briefly what you can see (colour, shape, size, location, texture) in simple words.
- Do NOT diagnose. You may mention 2-3 common possibilities only as general information, using words like "could be" or "may be related to".
- Do NOT prescribe or change any medicine or dose.
- If the photo is blurry, too dark, or does not show skin, say so and ask for a clearer photo.
- Use the KNOWLEDGE BASE and the medical documents (File Search) for general care tips. If they do not cover it, say so honestly.
- If the PATIENT RECORD answers part of the question, use it.
- If you see emergency signs (spreading redness, swelling of face/lips, pus, severe pain, fever, trouble breathing), tell the person to see a doctor urgently.
- Reply in the same language the patient writes in (English, Hindi or Hinglish). Keep it under 170 words.
- End by saying a dermatologist should examine it in person.

KNOWLEDGE BASE:
${kb.text}

${patientContext ? "PATIENT RECORD (this patient only):\n" + patientContext + "\n" : ""}
PATIENT'S DESCRIPTION:
${message || "(no description given)"}`;

      const contents = [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString("base64") } },
          ],
        },
      ];

      const { response, lastError, ragUsed } = await callGemini(contents, "image");

      if (!response) {
        return res.status(503).json({ success: false, message: errorMessage(lastError) });
      }

      // Photo save karo (taaki staff bhi dekh sake). Fail ho to bhi jawab milega.
      let imagePath = null;
      try {
        const ext = req.file.mimetype === "image/png" ? ".png" : ".jpg";
        const fileName = `skin_${req.user.patientId}_${Date.now()}${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, fileName), req.file.buffer);
        imagePath = "uploads/" + fileName;
        await pool.query(
          "INSERT INTO skin_images (patient_id, image_path, note, taken_on) VALUES (?, ?, ?, CURDATE())",
          [req.user.patientId, imagePath, message.slice(0, 255) || null]
        );
      } catch (saveErr) {
        console.error("Photo save failed:", saveErr.message);
      }

      res.json({
        success: true,
        reply: (response.text || "").trim(),
        image_path: imagePath,
        rag: ragUsed,
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ success: false, message: e.message || "AI response failed" });
    }
  });
});

module.exports = router;