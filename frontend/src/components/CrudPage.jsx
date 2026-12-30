import { useEffect, useState } from "react";
import { api } from "../api";

/*
  One reusable page: add form + search + table + edit/delete.
  Props:
    title, subtitle, icon
    endpoint   e.g. "/staff/patients"
    fields     [{ name, label, type, required, options | optionsFrom }]
    columns    [{ key, label, render? }]
    actions    [{ label, show?(row), run(row) }]   extra buttons per row
    canEdit    show Edit button (default true)
*/
export default function CrudPage({
  title, subtitle, icon, endpoint, fields, columns, actions = [], canEdit = true,
}) {
  const empty = Object.fromEntries(fields.map((f) => [f.name, f.default || ""]));
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({});
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const load = () =>
    api(endpoint).then(setRows).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    fields.filter((f) => f.optionsFrom).forEach((f) => {
      const { endpoint: ep, valueKey = "id", labelKey = "name" } = f.optionsFrom;
      api(ep).then((data) =>
        setLookups((l) => ({
          ...l,
          [f.name]: data.map((x) => ({ value: x[valueKey], label: x[labelKey] })),
        }))
      );
    });
    // eslint-disable-next-line
  }, [endpoint]);

  const change = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const reset = () => { setForm(empty); setEditId(null); };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api(editId ? `${endpoint}/${editId}` : endpoint, {
        method: editId ? "PUT" : "POST",
        body: form,
      });
      reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (row) => {
    const next = {};
    fields.forEach((f) => {
      let v = row[f.name] ?? "";
      if (f.type === "date") v = String(v).slice(0, 10);
      if (f.type === "time") v = String(v).slice(0, 5);
      next[f.name] = v;
    });
    setForm(next);
    setEditId(row.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (row) => {
    if (!window.confirm("Delete this record?")) return;
    try { await api(`${endpoint}/${row.id}`, { method: "DELETE" }); load(); }
    catch (err) { setError(err.message); }
  };

  const runAction = async (a, row) => {
    try { await a.run(row); load(); }
    catch (err) { setError(err.message); }
  };

  const shown = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

  const renderInput = (f) => {
    const common = {
      value: form[f.name], required: f.required,
      onChange: (e) => change(f.name, e.target.value),
    };
    if (f.type === "textarea") return <textarea placeholder={f.label} {...common} />;
    if (f.type === "select" || f.optionsFrom) {
      const opts = f.options || lookups[f.name] || [];
      return (
        <select {...common}>
          <option value="">{f.label}</option>
          {opts.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    }
    return <input type={f.type || "text"} placeholder={f.label} title={f.label} {...common} />;
  };

  return (
    <div>
      <div className="page-header">
        <h1>{icon} {title}</h1>
        <p>{subtitle}</p>
      </div>

      {error && <div className="alert">{error}</div>}

      <form className="card form-grid" onSubmit={submit}>
        <h3 className="span-all">{editId ? "Edit record" : "Add new"}</h3>
        {fields.map((f) => (
          <label key={f.name} className={f.type === "textarea" ? "span-all" : ""}>
            <span className="lbl">{f.label}</span>
            {renderInput(f)}
          </label>
        ))}
        <div className="span-all row">
          <button className="btn primary" type="submit">{editId ? "Update" : "Save"}</button>
          {editId && <button className="btn" type="button" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <div className="card">
        <div className="row between">
          <h3>List ({shown.length})</h3>
          <input className="search" placeholder="🔍 Search..." value={q}
                 onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                {columns.map((c) => <th key={c.key}>{c.label}</th>)}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={columns.length + 2} className="empty">No records</td></tr>
              )}
              {shown.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>
                  ))}
                  <td className="actions">
                    {actions.filter((a) => !a.show || a.show(row)).map((a) => (
                      <button key={a.label} className="btn small" onClick={() => runAction(a, row)}>
                        {a.label}
                      </button>
                    ))}
                    {canEdit && <button className="btn small" onClick={() => startEdit(row)}>Edit</button>}
                    <button className="btn small danger" onClick={() => remove(row)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
