import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import PatientDashboard from "./pages/PatientDashboard.jsx";
import AIAssistant from "./pages/AIAssistant.jsx";
import SkinCheck from "./pages/SkinCheck.jsx";
import {
  Patients, Doctors, Appointments, Prescriptions, Diagnosis, Billing, Pharmacy, LabReports,
} from "./pages/StaffPages.jsx";

const staffLinks = [
  { to: "/", label: "Dashboard", icon: "📊", end: true },
  { to: "/patients", label: "Patients", icon: "👥" },
  { to: "/doctors", label: "Doctors", icon: "🧑‍⚕️" },
  { to: "/appointments", label: "Appointments", icon: "📅" },
  { to: "/diagnosis", label: "Skin Diagnosis", icon: "🔬" },
  { to: "/prescriptions", label: "Prescriptions", icon: "📝" },
  { to: "/billing", label: "Billing", icon: "🧾" },
  { to: "/pharmacy", label: "Pharmacy", icon: "💊" },
  { to: "/labreports", label: "Lab Reports", icon: "🧪" },
];

const patientLinks = [
  { to: "/patient", label: "My Dashboard", icon: "🏠", end: true },
  { to: "/patient/ai", label: "AI Assistant", icon: "🤖" },
  { to: "/patient/skin-check", label: "Skin Photo Check", icon: "📷" },
];

// Only lets the right role in
function Protected({ roles, children }) {
  const role = localStorage.getItem("role");
  if (!role) return <Navigate to="/login" replace />;
  if (!roles.includes(role)) {
    return <Navigate to={role === "patient" ? "/patient" : "/"} replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Staff / Doctor portal (AI Assistant is NOT here, only in patient portal) */}
      <Route
        path="/"
        element={
          <Protected roles={["staff", "doctor"]}>
            <Layout links={staffLinks} />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="patients" element={<Patients />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="diagnosis" element={<Diagnosis />} />
        <Route path="prescriptions" element={<Prescriptions />} />
        <Route path="billing" element={<Billing />} />
        <Route path="pharmacy" element={<Pharmacy />} />
        <Route path="labreports" element={<LabReports />} />
      </Route>

      {/* Patient portal */}
      <Route
        path="/patient"
        element={
          <Protected roles={["patient"]}>
            <Layout links={patientLinks} />
          </Protected>
        }
      >
        <Route index element={<PatientDashboard />} />
        <Route path="ai" element={<AIAssistant />} />
        <Route path="skin-check" element={<SkinCheck />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}