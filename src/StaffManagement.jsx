import React, { useCallback, useEffect, useState } from "react";

export default function StaffManagement({ staffFetch, api }) {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const request = useCallback(async (url, options = {}) => {
    const response = await staffFetch(url, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Staff operation failed."
      );
    }
    return data;
  }, [staffFetch]);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await request(`${api}/auth/staff`);
      setStaff(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [api, request]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  function resetForm() {
    setForm({ name: "", email: "", password: "" });
    setEditingId("");
  }

  async function submitForm(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (editingId) {
        await request(`${api}/auth/staff/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim()
          })
        });
        setMessage("Staff details updated.");
      } else {
        await request(`${api}/auth/staff`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password
          })
        });
        setMessage("Kitchen account created.");
      }

      resetForm();
      await loadStaff();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(member) {
    setError("");
    setMessage("");
    try {
      const action = member.isActive ? "deactivate" : "activate";
      await request(`${api}/auth/staff/${member.id}/${action}`, {
        method: "PATCH"
      });
      setMessage(`${member.name} ${action}d.`);
      await loadStaff();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(member) {
    setEditingId(member.id);
    setForm({
      name: member.name,
      email: member.email,
      password: ""
    });
    setError("");
    setMessage("");
  }

  return (
    <section className="kds-section">
      <style>{`
        .staff-panel{background:#211f1b;border:1px solid #403a30;border-radius:10px;padding:18px}
        .staff-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:14px 0}
        .staff-form input{min-width:0;padding:11px;border:1px solid #514838;border-radius:5px;background:#151411;color:#fff}
        .staff-button{padding:10px 13px;border:0;border-radius:5px;background:#c9a46a;color:#17130e;font-weight:bold;cursor:pointer}
        .staff-button.secondary{background:#403a30;color:#f5eee2}
        .staff-button:disabled{opacity:.5;cursor:wait}
        .staff-list{display:grid;gap:10px;margin-top:18px}
        .staff-row{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:13px;border:1px solid #403a30;border-radius:7px}
        .staff-meta{color:#aaa;font-size:12px;margin-top:5px}
        .staff-actions{display:flex;gap:8px;flex-wrap:wrap}
        .staff-active{color:#9cdda9}.staff-inactive{color:#ffaaa0}
      `}</style>

      <h2>STAFF MANAGEMENT</h2>
      <div className="staff-panel">
        <h3>{editingId ? "Edit staff account" : "Create kitchen account"}</h3>
        <form className="staff-form" onSubmit={submitForm}>
          <input
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder="Full name"
            minLength={2}
            maxLength={80}
            required
          />
          <input
            type="email"
            value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })}
            placeholder="Email address"
            maxLength={254}
            required
          />
          {!editingId && (
            <input
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder="Temporary password (12+ characters)"
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              required
            />
          )}
          <button className="staff-button" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Create account"}
          </button>
          {editingId && (
            <button type="button" className="staff-button secondary" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </form>

        {error && <p className="kds-error">{error}</p>}
        {message && <p className="staff-active">{message}</p>}

        <div className="staff-actions">
          <button className="staff-button secondary" onClick={loadStaff} disabled={loading}>
            {loading ? "Loading..." : "Refresh staff"}
          </button>
        </div>

        <div className="staff-list">
          {staff.map(member => (
            <div className="staff-row" key={member.id}>
              <div>
                <strong>{member.name}</strong>
                <div className="staff-meta">{member.email} · {member.role}</div>
                <div className={member.isActive ? "staff-active" : "staff-inactive"}>
                  {member.isActive ? "Active" : "Inactive"}
                </div>
              </div>
              <div className="staff-actions">
                <button className="staff-button secondary" onClick={() => startEdit(member)}>
                  Edit
                </button>
                <button
                  className="staff-button secondary"
                  onClick={() => toggleActive(member)}
                >
                  {member.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
          {!loading && staff.length === 0 && (
            <p className="staff-meta">No staff accounts found.</p>
          )}
        </div>
      </div>
    </section>
  );
}
