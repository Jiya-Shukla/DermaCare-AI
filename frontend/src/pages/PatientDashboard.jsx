import { useEffect, useState } from "react";
import { api } from "../api";

const badge = (t) => <span className={"badge " + t}>{t}</span>;

export default function PatientDashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/patient/dashboard").then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!d) return <p>Loading...</p>;

  const na = d.nextAppointment;

  return (
    <div>
      <div className="page-header">
        <h1>👋 Welcome, {d.profile.name}</h1>
        <p>{d.profile.age} yrs • {d.profile.gender} • 📞 {d.profile.phone}</p>
      </div>

      <div className="stats">
        <div className="stat"><div className="stat-icon">📅</div><div>
          <div className="stat-value small">{na ? na.appointment_date : "None"}</div>
          <div className="stat-label">Next Appointment {na ? "• " + String(na.appointment_time).slice(0, 5) : ""}</div></div></div>
        <div className="stat"><div className="stat-icon">🔁</div><div>
          <div className="stat-value small">{d.followUpDate || "Not set"}</div>
          <div className="stat-label">Follow-up Date</div></div></div>
        <div className="stat"><div className="stat-icon">✅</div><div>
          <div className="stat-value">₹{d.totals.paid}</div><div className="stat-label">Paid</div></div></div>
        <div className="stat"><div className="stat-icon">⏳</div><div>
          <div className="stat-value">₹{d.totals.pending}</div><div className="stat-label">Pending</div></div></div>
      </div>

      <div className="card">
        <h3>🔬 My Skin Condition</h3>
        <table><thead><tr><th>Date</th><th>Disease</th><th>Area</th><th>Severity</th><th>Doctor</th><th>Notes</th></tr></thead>
          <tbody>
            {d.diagnosis.length === 0 && <tr><td colSpan="6" className="empty">No record yet</td></tr>}
            {d.diagnosis.map((x, i) => (
              <tr key={i}><td>{x.diagnosed_on}</td><td><b>{x.disease}</b></td><td>{x.body_area}</td>
                <td>{badge(x.severity)}</td><td>{x.doctor_name}</td><td>{x.notes}</td></tr>
            ))}
          </tbody></table>
      </div>

      <div className="card">
        <h3>💊 My Medicines</h3>
        <table><thead><tr><th>Date</th><th>Medicines</th><th>Instructions</th><th>Doctor</th></tr></thead>
          <tbody>
            {d.prescriptions.length === 0 && <tr><td colSpan="4" className="empty">No prescriptions</td></tr>}
            {d.prescriptions.map((x, i) => (
              <tr key={i}><td>{String(x.created_at).slice(0, 10)}</td><td><b>{x.medicines}</b></td>
                <td>{x.notes}</td><td>{x.doctor_name}</td></tr>
            ))}
          </tbody></table>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>🧾 Payment History</h3>
          <table><thead><tr><th>Bill</th><th>Total</th><th>Status</th><th>Paid On</th></tr></thead>
            <tbody>
              {d.bills.length === 0 && <tr><td colSpan="4" className="empty">No bills</td></tr>}
              {d.bills.map((b) => (
                <tr key={b.id}><td>#{b.id}</td><td>₹{b.total_amount}</td>
                  <td>{badge(b.payment_status)}</td><td>{b.paid_on || "—"}</td></tr>
              ))}
            </tbody></table>
        </div>
        <div className="card">
          <h3>📅 Past Appointments</h3>
          <table><thead><tr><th>Date</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>
              {d.pastAppointments.length === 0 && <tr><td colSpan="4" className="empty">No past visits</td></tr>}
              {d.pastAppointments.map((a, i) => (
                <tr key={i}><td>{a.appointment_date}</td><td>{a.doctor_name}</td>
                  <td>{a.reason}</td><td>{badge(a.status)}</td></tr>
              ))}
            </tbody></table>
        </div>
      </div>

      <div className="card">
        <h3>🧪 Lab Reports</h3>
        <table><thead><tr><th>Date</th><th>Report</th><th>Result</th></tr></thead>
          <tbody>
            {d.labReports.length === 0 && <tr><td colSpan="3" className="empty">No reports</td></tr>}
            {d.labReports.map((r, i) => (
              <tr key={i}><td>{r.report_date}</td><td>{r.report_name}</td><td>{r.result}</td></tr>
            ))}
          </tbody></table>
      </div>
    </div>
  );
}
