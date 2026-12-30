const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

const router = express.Router();

// Is the user logged in?
function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: "Login required" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role, patientId }
    next();
  } catch (e) {
    res.status(401).json({ success: false, message: "Session expired. Please login again." });
  }
}

// Does the user have the right role?
function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ success: false, message: "Access denied" });
}

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.json({ success: false, message: "Enter username and password" });
    }

    const [rows] = await db.query("SELECT * FROM users WHERE username = ?", [username]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.json({ success: false, message: "Wrong username or password" });
    }

    let patientId = null;
    if (user.role === "patient") {
      const [p] = await db.query("SELECT id FROM patients WHERE user_id = ?", [user.id]);
      patientId = p[0] ? p[0].id : null;
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, patientId },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    // password is never sent back
    res.json({
      success: true,
      token,
      user: { id: user.id, username: user.username, role: user.role, patientId },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = { router, verifyToken, requireRole };
