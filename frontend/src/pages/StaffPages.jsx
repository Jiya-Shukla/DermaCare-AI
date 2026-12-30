import CrudPage from "../components/CrudPage.jsx";
import { api } from "../api";

const badge = (text) => <span className={"badge " + String(text).toLowerCase()}>{text}</span>;
const patientSelect = { name: "patient_id", label: "Select Patient", required: true,
  optionsFrom: { endpoint: "/staff/patients" } };
const doctorSelect = { name: "doctor_id", label: "Select Doctor", required: true,
  optionsFrom: { endpoint: "/staff/doctors" } };

export function Patients() {
  return (
    <CrudPage
      icon="👥" title="Patient Management" subtitle="Register and manage clinic patients"
      endpoint="/staff/patients"
      fields={[
        { name: "name", label: "Patient Name", required: true },
        { name: "age", label: "Age", type: "number" },
        { name: "gender", label: "Gender", type: "select",
          options: [{ value: "Male", label: "Male" }, { value: "Female", label: "Female" }, { value: "Other", label: "Other" }] },
        { name: "phone", label: "Mobile Number" },
        { name: "address", label: "Address", type: "textarea" },
      ]}
      columns={[
        { key: "name", label: "Name" }, { key: "age", label: "Age" },
        { key: "gender", label: "Gender" }, { key: "phone", label: "Phone" },
        { key: "login_username", label: "Portal Login",
          render: (r) => r.login_username ? "✅ " + r.login_username : "—" },
      ]}
      actions={[{
        label: "Create Login",
        show: (r) => !r.user_id,
        run: async (r) => {
          const username = window.prompt("Choose a username for " + r.name);
          if (!username) return;
          const password = window.prompt("Choose a password");
          if (!password) return;
          await api(`/staff/patients/${r.id}/create-login`, { method: "POST", body: { username, password } });
          window.alert("Login created. Patient can now login as: " + username);
        },
      }]}
    />
  );
}

export function Doctors() {
  return (
    <CrudPage
      icon="🧑‍⚕️" title="Doctor Management" subtitle="Manage clinic doctors"
      endpoint="/staff/doctors"
      fields={[
        { name: "name", label: "Doctor Name", required: true },
        { name: "specialization", label: "Specialization" },
        { name: "phone", label: "Mobile Number" },
        { name: "fees", label: "Consultation Fee", type: "number" },
      ]}
      columns={[
        { key: "name", label: "Name" }, { key: "specialization", label: "Specialization" },
        { key: "phone", label: "Phone" }, { key: "fees", label: "Fee (₹)" },
      ]}
    />
  );
}

export function Appointments() {
  return (
    <CrudPage
      icon="📅" title="Appointments" subtitle="Schedule visits and set follow-up dates"
      endpoint="/staff/appointments"
      fields={[
        patientSelect, doctorSelect,
        { name: "appointment_date", label: "Appointment Date", type: "date", required: true },
        { name: "appointment_time", label: "Appointment Time", type: "time", required: true },
        { name: "reason", label: "Reason (e.g. acne checkup)" },
      ]}
      columns={[
        { key: "patient_name", label: "Patient" }, { key: "doctor_name", label: "Doctor" },
        { key: "appointment_date", label: "Date" },
        { key: "appointment_time", label: "Time", render: (r) => String(r.appointment_time).slice(0, 5) },
        { key: "reason", label: "Reason" },
        { key: "status", label: "Status", render: (r) => badge(r.status) },
        { key: "next_visit", label: "Next Visit", render: (r) => r.next_visit || "—" },
      ]}
      actions={[{
        label: "Complete",
        show: (r) => r.status === "scheduled",
        run: async (r) => {
          const next = window.prompt("Next visit date (YYYY-MM-DD). Leave empty if none:") || "";
          await api(`/staff/appointments/${r.id}/complete`, { method: "PUT", body: { next_visit: next } });
        },
      }]}
    />
  );
}

export function Diagnosis() {
  return (
    <CrudPage
      icon="🔬" title="Skin Diagnosis" subtitle="Record the skin condition of each patient"
      endpoint="/staff/diagnosis"
      fields={[
        patientSelect,
        { ...doctorSelect, required: false },
        { name: "disease", label: "Disease (Acne, Eczema, Psoriasis...)", required: true },
        { name: "body_area", label: "Body Area (Face, Hands...)" },
        { name: "severity", label: "Severity", type: "select", default: "mild",
          options: [{ value: "mild", label: "Mild" }, { value: "moderate", label: "Moderate" }, { value: "severe", label: "Severe" }] },
        { name: "diagnosed_on", label: "Diagnosed On", type: "date", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      columns={[
        { key: "patient_name", label: "Patient" }, { key: "disease", label: "Disease" },
        { key: "body_area", label: "Area" },
        { key: "severity", label: "Severity", render: (r) => badge(r.severity) },
        { key: "doctor_name", label: "Doctor" }, { key: "diagnosed_on", label: "Date" },
      ]}
    />
  );
}

export function Prescriptions() {
  return (
    <CrudPage
      icon="📝" title="Prescriptions" subtitle="Create and manage patient prescriptions"
      endpoint="/staff/prescriptions"
      fields={[
        patientSelect, doctorSelect,
        { name: "medicines", label: "Medicines (name, dose, days)", type: "textarea", required: true },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      columns={[
        { key: "patient_name", label: "Patient" }, { key: "doctor_name", label: "Doctor" },
        { key: "medicines", label: "Medicines" }, { key: "notes", label: "Notes" },
        { key: "created_at", label: "Date", render: (r) => String(r.created_at).slice(0, 10) },
      ]}
    />
  );
}

export function Billing() {
  return (
    <CrudPage
      icon="🧾" title="Billing" subtitle="Create bills and record payments"
      endpoint="/staff/bills" canEdit={false}
      fields={[
        patientSelect,
        { name: "doctor_fee", label: "Doctor Fee (₹)", type: "number", required: true },
        { name: "medicine_fee", label: "Medicine Fee (₹)", type: "number" },
        { name: "lab_fee", label: "Lab Fee (₹)", type: "number" },
      ]}
      columns={[
        { key: "patient_name", label: "Patient" },
        { key: "doctor_fee", label: "Doctor" }, { key: "medicine_fee", label: "Medicine" },
        { key: "lab_fee", label: "Lab" },
        { key: "total_amount", label: "Total (₹)", render: (r) => <b>₹{r.total_amount}</b> },
        { key: "payment_status", label: "Status", render: (r) => badge(r.payment_status) },
        { key: "paid_on", label: "Paid On", render: (r) => r.paid_on || "—" },
      ]}
      actions={[{
        label: "Mark Paid",
        show: (r) => r.payment_status === "pending",
        run: async (r) => {
          const method = (window.prompt("Payment method: cash / upi / card", "cash") || "cash").toLowerCase();
          await api(`/staff/bills/${r.id}/pay`, { method: "PUT", body: { method } });
        },
      }]}
    />
  );
}

export function Pharmacy() {
  return (
    <CrudPage
      icon="💊" title="Pharmacy" subtitle="Skin medicines, creams and prices"
      endpoint="/staff/medicines"
      fields={[
        { name: "name", label: "Medicine Name", required: true },
        { name: "company", label: "Company" },
        { name: "price", label: "Price (₹)", type: "number" },
      ]}
      columns={[
        { key: "name", label: "Medicine" }, { key: "company", label: "Company" },
        { key: "price", label: "Price (₹)" },
      ]}
    />
  );
}

export function LabReports() {
  return (
    <CrudPage
      icon="🧪" title="Lab Reports" subtitle="Patient lab and skin test reports"
      endpoint="/staff/lab_reports"
      fields={[
        patientSelect,
        { name: "report_name", label: "Report Name", required: true },
        { name: "result", label: "Result" },
        { name: "report_date", label: "Report Date", type: "date", required: true },
      ]}
      columns={[
        { key: "patient_name", label: "Patient" }, { key: "report_name", label: "Report" },
        { key: "result", label: "Result" }, { key: "report_date", label: "Date" },
      ]}
    />
  );
}
