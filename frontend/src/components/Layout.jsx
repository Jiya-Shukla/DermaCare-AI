import { NavLink, Outlet, useNavigate } from "react-router-dom";

export default function Layout({ links }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">🧴 DermaCare <br />AI</div>
        <nav>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => (isActive ? "nav active" : "nav")}
            >
              <span>{l.icon}</span> {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="userbox">
          <div>👤 {user.username} <small>({user.role})</small></div>
          <button className="btn danger" onClick={logout}>Logout</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
    </div>
  );
}
