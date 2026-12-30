import { useState } from "react";

export default function SkinCheck() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Check Login.jsx to see what name the token is saved under (localStorage.setItem("..."))
  const token = localStorage.getItem("token");

  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setReply("");
    setError("");
  };

  const submit = async () => {
    if (!file) return setError("Please choose a skin photo first");
    setLoading(true);
    setError("");
    setReply("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("message", text);
      const res = await fetch("/api/ai/chat-image", {
        method: "POST",
        headers: { Authorization: "Bearer " + token }, // do not set Content-Type here
        body: fd,
      });
      const data = await res.json();
      if (data.success) setReply(data.reply);
      else setError(data.message || "Something went wrong");
    } catch (e) {
      setError("Could not connect to the server");
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <h2>📷 Skin Photo Check</h2>
      <div style={{ background: "#fff4e5", padding: 10, borderRadius: 8, marginBottom: 16 }}>
        ⚠️ General educational information only. This is not a diagnosis and does not replace a doctor.
      </div>

      <input type="file" accept="image/png,image/jpeg" onChange={pick} />

      {preview && (
        <div style={{ margin: "12px 0" }}>
          <img src={preview} alt="preview" style={{ maxWidth: 260, borderRadius: 8 }} />
        </div>
      )}

      <textarea
        placeholder="What is the skin problem? (e.g. itching for 2 weeks, red bumps...)"
        value={text}
        maxLength={255}
        onChange={(e) => setText(e.target.value)}
        style={{ width: "100%", minHeight: 80, marginTop: 8 }}
      />

      <button className="btn" onClick={submit} disabled={loading} style={{ marginTop: 8 }}>
        {loading ? "AI is analysing..." : "Send photo"}
      </button>

      {error && <div style={{ color: "#b91c1c", marginTop: 12 }}>⚠️ {error}</div>}

      {reply && (
        <div style={{ background: "#eef4ff", padding: 14, borderRadius: 8, marginTop: 16, whiteSpace: "pre-wrap" }}>
          {reply}
        </div>
      )}
    </div>
  );
}