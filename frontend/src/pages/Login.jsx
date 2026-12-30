import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api("/auth/login", { method: "POST", body: { username, password } });
      if (!data.success) {
        setError(data.message || "Login failed");
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.user.role);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate(data.user.role === "patient" ? "/patient" : "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <form className="login-card" onSubmit={submit}>
        <div className="login-logo">🧴</div>
        <h2>Skin Clinic ERP</h2>
        <p>Login as patient or staff</p>
        {error && <div className="alert">{error}</div>}
        <label><span className="lbl">Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)}
                 placeholder="Enter username" required />
        </label>
        <label><span className="lbl">Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 placeholder="Enter password" required />
        </label>
        <button className="btn primary full" disabled={loading}>
          {loading ? "Please wait..." : "🔐 Login"}
        </button>
      </form>
    </div>
  );
}
