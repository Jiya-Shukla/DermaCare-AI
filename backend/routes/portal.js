// Patient portal. Mounted at /api/patient
// patientId comes from the login token, so a patient can only see their OWN data.
const express = require("express");
const db = require("../db");
const { verifyToken, requireRole } = require("./auth");

const router = express.Router();

router.get("/dashboard", verifyToken, requireRole("patient"), async (req, res) => {
  try {
    const pid = req.user.patientId;
    if (!pid) {
      return res.status(404).json({ success: false, message: "No patient record linked to this login" });
    }

    const [[profile]] = await db.query(
      "SELECT id, name, age, gender, phone, address FROM patients WHERE id = ?", [pid]);

    const [diagnosis] = await db.query(
      `SELECT x.disease, x.body_area, x.severity, x.notes, x.diagnosed_on, d.name AS doctor_name
         FROM diagnosis x LEFT JOIN doctors d ON d.id = x.doctor_id
        WHERE x.patient_id = ? ORDER BY x.diagnosed_on DESC, x.id DESC`, [pid]);

    const [prescriptions] = await db.query(
      `SELECT pr.medicines, pr.notes, pr.created_at, d.name AS doctor_name
         FROM prescriptions pr JOIN doctors d ON d.id = pr.doctor_id
        WHERE pr.patient_id = ? ORDER BY pr.created_at DESC`, [pid]);

    const [bills] = await db.query(
      `SELECT id, doctor_fee, medicine_fee, lab_fee, total_amount, payment_status, payment_method, paid_on
         FROM bills WHERE patient_id = ? ORDER BY id DESC`, [pid]);

    const [[totals]] = await db.query(
      `SELECT IFNULL(SUM(CASE WHEN payment_status='paid' THEN total_amount END),0) AS paid,
              IFNULL(SUM(CASE WHEN payment_status='pending' THEN total_amount END),0) AS pending
         FROM bills WHERE patient_id = ?`, [pid]);

    const [pastAppointments] = await db.query(
      `SELECT a.appointment_date, a.appointment_time, a.status, a.reason, d.name AS doctor_name
         FROM appointments a JOIN doctors d ON d.id = a.doctor_id
        WHERE a.patient_id = ? AND a.appointment_date < CURDATE()
        ORDER BY a.appointment_date DESC`, [pid]);

    const [upcoming] = await db.query(
      `SELECT a.appointment_date, a.appointment_time, d.name AS doctor_name
         FROM appointments a JOIN doctors d ON d.id = a.doctor_id
        WHERE a.patient_id = ? AND a.appointment_date >= CURDATE() AND a.status = 'scheduled'
        ORDER BY a.appointment_date ASC, a.appointment_time ASC LIMIT 1`, [pid]);

    const [[followUp]] = await db.query(
      "SELECT MAX(next_visit) AS next_visit FROM appointments WHERE patient_id = ? AND next_visit >= CURDATE()",
      [pid]);

    const [labReports] = await db.query(
      "SELECT report_name, result, report_date FROM lab_reports WHERE patient_id = ? ORDER BY report_date DESC",
      [pid]);

    res.json({
      success: true,
      profile, diagnosis, prescriptions, bills, totals, pastAppointments, labReports,
      nextAppointment: upcoming[0] || null,
      followUpDate: followUp ? followUp.next_visit : null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// The patient's own record as plain text (given to the AI as context)
async function getPatientContext(patientId) {
  if (!patientId) return "";
  const [[p]] = await db.query("SELECT name, age, gender FROM patients WHERE id = ?", [patientId]);
  const [dx] = await db.query(
    `SELECT disease, body_area, severity, notes FROM diagnosis
      WHERE patient_id = ? ORDER BY diagnosed_on DESC, id DESC LIMIT 3`, [patientId]);
  const [rx] = await db.query(
    "SELECT medicines, notes FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC LIMIT 3",
    [patientId]);
  const [nx] = await db.query(
    `SELECT appointment_date FROM appointments
      WHERE patient_id = ? AND appointment_date >= CURDATE() AND status = 'scheduled'
      ORDER BY appointment_date LIMIT 1`, [patientId]);

  let t = `Patient: ${p ? p.name : "-"}, age ${p ? p.age : "-"}, ${p ? p.gender : "-"}\n`;
  t += "Diagnosis: " + (dx.length
    ? dx.map((d) => `${d.disease} (${d.body_area || "n/a"}, ${d.severity}) - ${d.notes || ""}`).join("; ")
    : "none recorded") + "\n";
  t += "Prescribed medicines: " + (rx.length
    ? rx.map((r) => `${r.medicines} [${r.notes || ""}]`).join("; ")
    : "none") + "\n";
  t += "Next appointment: " + (nx[0] ? nx[0].appointment_date : "not scheduled");
  return t;
}

module.exports = { router, getPatientContext };
