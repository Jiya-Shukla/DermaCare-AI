// All staff / doctor routes. Mounted at /api/staff
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");
const { verifyToken, requireRole } = require("./auth");

const router = express.Router();
router.use(verifyToken, requireRole("staff", "doctor"));

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  });

const clean = (v) => (v === "" || v === undefined ? null : v);

// Makes GET (list), POST (add), PUT (edit), DELETE for one table
function crud(path, table, fields, listSql) {
  router.get(path, wrap(async (req, res) => {
    const [rows] = await db.query(listSql || `SELECT * FROM ${table} ORDER BY id DESC`);
    res.json(rows);
  }));

  router.post(path, wrap(async (req, res) => {
    const vals = fields.map((f) => clean(req.body[f]));
    const [r] = await db.query(
      `INSERT INTO ${table} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      vals
    );
    res.json({ success: true, id: r.insertId });
  }));

  router.put(path + "/:id", wrap(async (req, res) => {
    const vals = fields.map((f) => clean(req.body[f]));
    await db.query(
      `UPDATE ${table} SET ${fields.map((f) => f + "=?").join(",")} WHERE id=?`,
      [...vals, req.params.id]
    );
    res.json({ success: true });
  }));

  router.delete(path + "/:id", wrap(async (req, res) => {
    await db.query(`DELETE FROM ${table} WHERE id=?`, [req.params.id]);
    res.json({ success: true });
  }));
}

// ---------- simple tables ----------
crud("/patients", "patients", ["name", "age", "gender", "phone", "address"],
  `SELECT p.*, (SELECT username FROM users u WHERE u.id = p.user_id) AS login_username
     FROM patients p ORDER BY p.id DESC`);

crud("/doctors", "doctors", ["name", "specialization", "phone", "fees"]);
crud("/medicines", "medicines", ["name", "company", "price"]);

crud("/lab_reports", "lab_reports", ["patient_id", "report_name", "result", "report_date"],
  `SELECT l.*, p.name AS patient_name FROM lab_reports l
     JOIN patients p ON p.id = l.patient_id ORDER BY l.id DESC`);

crud("/prescriptions", "prescriptions", ["patient_id", "doctor_id", "medicines", "notes"],
  `SELECT pr.*, p.name AS patient_name, d.name AS doctor_name
     FROM prescriptions pr
     JOIN patients p ON p.id = pr.patient_id
     JOIN doctors d ON d.id = pr.doctor_id ORDER BY pr.id DESC`);

crud("/diagnosis", "diagnosis",
  ["patient_id", "doctor_id", "disease", "body_area", "severity", "notes", "diagnosed_on"],
  `SELECT x.*, p.name AS patient_name, d.name AS doctor_name
     FROM diagnosis x
     JOIN patients p ON p.id = x.patient_id
     LEFT JOIN doctors d ON d.id = x.doctor_id ORDER BY x.id DESC`);

crud("/appointments", "appointments",
  ["patient_id", "doctor_id", "appointment_date", "appointment_time", "reason"],
  `SELECT a.*, p.name AS patient_name, d.name AS doctor_name
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     JOIN doctors d ON d.id = a.doctor_id
    ORDER BY a.appointment_date DESC, a.appointment_time DESC`);

// Mark appointment completed + set next visit
router.put("/appointments/:id/complete", wrap(async (req, res) => {
  await db.query("UPDATE appointments SET status='completed', next_visit=? WHERE id=?",
    [clean(req.body.next_visit), req.params.id]);
  res.json({ success: true });
}));

// ---------- bills ----------
router.get("/bills", wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT b.*, p.name AS patient_name FROM bills b
       JOIN patients p ON p.id = b.patient_id ORDER BY b.id DESC`);
  res.json(rows);
}));

router.post("/bills", wrap(async (req, res) => {
  const { patient_id, doctor_fee, medicine_fee, lab_fee } = req.body;
  const total = Number(doctor_fee || 0) + Number(medicine_fee || 0) + Number(lab_fee || 0);
  const [r] = await db.query(
    `INSERT INTO bills (patient_id, doctor_fee, medicine_fee, lab_fee, total_amount, payment_status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    [patient_id, doctor_fee || 0, medicine_fee || 0, lab_fee || 0, total]);
  res.json({ success: true, id: r.insertId, total_amount: total });
}));

router.put("/bills/:id/pay", wrap(async (req, res) => {
  await db.query(
    "UPDATE bills SET payment_status='paid', payment_method=?, paid_on=CURDATE() WHERE id=?",
    [req.body.method || "cash", req.params.id]);
  res.json({ success: true });
}));

router.delete("/bills/:id", wrap(async (req, res) => {
  await db.query("DELETE FROM bills WHERE id=?", [req.params.id]);
  res.json({ success: true });
}));

// ---------- staff creates a login for a patient ----------
router.post("/patients/:id/create-login", wrap(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Username and password required" });
  }
  const [exists] = await db.query("SELECT id FROM users WHERE username = ?", [username]);
  if (exists.length) {
    return res.status(400).json({ success: false, message: "Username already taken" });
  }
  const hash = await bcrypt.hash(password, 10);
  const [r] = await db.query(
    "INSERT INTO users (username, password, role) VALUES (?, ?, 'patient')", [username, hash]);
  await db.query("UPDATE patients SET user_id = ? WHERE id = ?", [r.insertId, req.params.id]);
  res.json({ success: true });
}));

// ---------- dashboard ----------
router.get("/dashboard", wrap(async (req, res) => {
  const [[stats]] = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM patients) AS totalPatients,
      (SELECT COUNT(*) FROM doctors) AS totalDoctors,
      (SELECT COUNT(*) FROM appointments) AS totalAppointments,
      (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURDATE()) AS todayAppointments,
      (SELECT COUNT(*) FROM prescriptions) AS totalPrescriptions,
      (SELECT COUNT(*) FROM bills) AS totalBills,
      (SELECT IFNULL(SUM(total_amount),0) FROM bills WHERE payment_status='paid') AS revenue,
      (SELECT IFNULL(SUM(total_amount),0) FROM bills WHERE payment_status='pending') AS pendingAmount`);

  const [diseases] = await db.query(
    `SELECT disease, COUNT(DISTINCT patient_id) AS patients
       FROM diagnosis GROUP BY disease ORDER BY patients DESC`);

  const [recentVisits] = await db.query(
    `SELECT a.appointment_date, a.appointment_time, a.status,
            p.name AS patient_name, d.name AS doctor_name,
            (SELECT disease FROM diagnosis x WHERE x.patient_id = p.id
              ORDER BY x.diagnosed_on DESC, x.id DESC LIMIT 1) AS problem
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN doctors d ON d.id = a.doctor_id
      ORDER BY a.appointment_date DESC, a.appointment_time DESC LIMIT 8`);

  res.json({ ...stats, diseases, recentVisits });
}));

module.exports = router;
