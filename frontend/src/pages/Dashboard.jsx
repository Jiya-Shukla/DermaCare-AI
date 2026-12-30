import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/staff/dashboard").then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!d) return <p>Loading...</p>;

  const cards = [
    ["👥", d.totalPatients, "Total Patients"],
    ["🧑‍⚕️", d.totalDoctors, "Doctors"],
    ["📅", d.totalAppointments, "Appointments"],
    ["🗓️", d.todayAppointments, "Today's Appointments"],
    ["📝", d.totalPrescriptions, "Prescriptions"],
    ["🧾", d.totalBills, "Bills"],
    ["💰", "₹" + d.revenue, "Revenue (paid)"],
    ["⏳", "₹" + d.pendingAmount, "Pending Payments"],
  ];
  const max = Math.max(1, ...d.diseases.map((x) => x.patients));

  return (
    <div>
      <div className="page-header"><h1>📊 Clinic Dashboard</h1><p>Overview of the skin clinic</p></div>

      <div className="stats">
        {cards.map(([icon, value, label]) => (
          <div className="stat" key={label}>
            <div className="stat-icon">{icon}</div>
            <div><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Patients by Skin Disease</h3>
          {d.diseases.length === 0 && <p className="empty">No diagnosis recorded yet</p>}
          {d.diseases.map((x) => (
            <div className="bar-row" key={x.disease}>
              <span className="bar-label">{x.disease}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: (x.patients / max) * 100 + "%" }} /></div>
              <span className="bar-num">{x.patients}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3>Recent Visits</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Patient</th><th>Problem</th><th>Status</th></tr></thead>
              <tbody>
                {d.recentVisits.map((v, i) => (
                  <tr key={i}>
                    <td>{v.appointment_date}</td><td>{v.patient_name}</td>
                    <td>{v.problem || "—"}</td>
                    <td><span className={"badge " + v.status}>{v.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
