import React, { useCallback, useEffect, useRef, useState } from "react";
import StaffManagement from "./StaffManagement";

const API = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api"
).replace(/\/$/, "");

const SESSION_KEY = "bhaucha_staff_session";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const transitions = {
  NEW: ["ACCEPTED"],
  ACCEPTED: ["PREPARING"],
  PREPARING: ["READY"],
  READY: ["SERVED", "COLLECTED"],
  SERVED: ["COMPLETED"],
  COLLECTED: ["COMPLETED"],
};

function getSession() {
  try {
    const value = sessionStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export default function KitchenDisplay() {
  const [session, setSession] = useState(getSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const pollingRef = useRef(false);
  const updatingOrdersRef = useRef(new Set());

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setOrders([]);
    setPassword("");
    setError("");
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(data.message || "Login failed.");
      if (!data.accessToken || !data.staff ||
          !["ADMIN", "KITCHEN"].includes(data.staff.role)) {
        throw new Error("Invalid staff login response.");
      }

      const nextSession = { accessToken: data.accessToken, staff: data.staff };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      setPassword("");
      setEmail("");
    } catch (err) {
      setError(err.message || "Unable to log in.");
    } finally {
      setLoginLoading(false);
    }
  }

  const staffFetch = useCallback(async (url, options = {}) => {
    if (!session?.accessToken) throw new Error("Please log in again.");

    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${session.accessToken}`,
      },
    });

    if (response.status === 401) {
      logout();
      throw new Error("Your session expired. Please log in again.");
    }
    return response;
  }, [session, logout]);

  const loadOrders = useCallback(async () => {
  if (!session?.accessToken || pollingRef.current) return;

  pollingRef.current = true;

  try {
    const response = await staffFetch(`${API}/orders`);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Could not fetch orders.");
    }

    const data = await response.json();
    setOrders(Array.isArray(data) ? data : []);
    setError("");
  } catch (err) {
    setError(err.message || "Backend connection failed.");
  } finally {
    pollingRef.current = false;
    setLoading(false);
  }
}, [session, staffFetch]);


  useEffect(() => {
    if (!session?.accessToken) return;
    setLoading(true);
    loadOrders();
    const timer = setInterval(loadOrders, 5000);
    return () => clearInterval(timer);
  }, [session, loadOrders]);

  async function updateStatus(order, status) {
  if (updatingOrdersRef.current.has(order.id)) return;

  updatingOrdersRef.current.add(order.id);
  setUpdating(order.id);
  setError("");

  try {
    const response = await staffFetch(`${API}/orders/${order.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || "Status update failed.");
    }

    await loadOrders();
  } catch (err) {
    setError(err.message || "Status update failed.");
  } finally {
    updatingOrdersRef.current.delete(order.id);
    setUpdating("");
  }
}
  if (!session?.accessToken) {
    return (
      <main className="kds-page">
        <style>{`
          .kds-page{min-height:100vh;background:#151411;color:#f5eee2;padding:28px;font-family:Arial,sans-serif;display:grid;place-items:center;box-sizing:border-box}
          .kds-login{width:min(420px,100%);background:#211f1b;border:1px solid #403a30;border-radius:12px;padding:30px;box-sizing:border-box}
          .kds-login h1{margin-top:8px}.kds-login p{color:#aaa}
          .kds-login label{display:block;margin:18px 0 7px;color:#d8b982;font-size:12px;font-weight:bold;letter-spacing:1px}
          .kds-login input{width:100%;padding:13px;box-sizing:border-box;border:1px solid #514838;border-radius:6px;background:#151411;color:#fff;font-size:15px}
          .kds-login button{width:100%;margin-top:22px;padding:14px;border:0;border-radius:6px;background:#c9a46a;color:#17130e;font-weight:bold;cursor:pointer}
          .kds-login button:disabled{opacity:.6}.kds-error{color:#ffaaa0;margin-top:16px}
        `}</style>
        <form className="kds-login" onSubmit={handleLogin}>
          <p>KITCHEN OPERATIONS · BHAUCHA DHAKKA</p>
          <h1>Staff Login</h1>
          <p>Sign in with your assigned staff account.</p>
          <label htmlFor="kds-email">EMAIL</label>
          <input id="kds-email" type="email" autoComplete="username"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="kds-password">PASSWORD</label>
          <input id="kds-password" type="password" autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="kds-error">{error}</div>}
          <button type="submit" disabled={loginLoading}>
            {loginLoading ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>
      </main>
    );
  }

  const isAdmin = session.staff.role === "ADMIN";
  const active = orders.filter(o => !["COMPLETED", "CANCELLED"].includes(o.status));
  const completed = orders.filter(o => ["COMPLETED", "CANCELLED"].includes(o.status));

  function renderOrder(order) {
    const allowed = isAdmin
      ? transitions[order.status] || []
      : order.status === "NEW" ? ["ACCEPTED"]
      : order.status === "ACCEPTED" ? ["PREPARING"]
      : order.status === "PREPARING" ? ["READY"] : [];

    const actions = allowed.filter(status =>
      !(status === "SERVED" && order.type !== "DINE_IN") &&
      !(status === "COLLECTED" && order.type !== "TAKEAWAY")
    );

    return (
      <article className="kds-card" key={order.id}>
        <div className="kds-top">
          <strong>#{String(order.id).slice(-6).toUpperCase()}</strong>
          <span className={`kds-status ${order.status.toLowerCase()}`}>
            {order.status.replaceAll("_", " ")}
          </span>
        </div>
        <div className="kds-type">
          {order.type === "DINE_IN" ? "DINE IN" : "TAKEAWAY"}
          {order.table?.name ? ` · ${order.table.name}` : ""}
        </div>
        {order.customerName && <p>{order.customerName}</p>}
        {order.customerPhone && <small>{order.customerPhone}</small>}
        <div className="kds-items">
          {(order.items || []).map((item, i) => (
            <div className="kds-item" key={item.id || i}>
              <b>{item.quantity} ×</b><span>{item.itemName}</span>
              <span>{money(item.lineTotal)}</span>
            </div>
          ))}
        </div>
        {order.notes && <div className="kds-note">
          <b>Special instructions:</b> {order.notes}
        </div>}
        <div className="kds-total">Total: {money(order.total ?? order.subtotal)}</div>
        {actions.map(status => (
          <button className="kds-action" key={status}
            disabled={updating === order.id}
            onClick={() => updateStatus(order, status)}>
            {updating === order.id ? "Updating..."
              : status === "ACCEPTED" ? "Accept Order"
              : status === "PREPARING" ? "Start Preparing"
              : status === "READY" ? "Mark Ready"
              : status === "SERVED" ? "Mark Served"
              : status === "COLLECTED" ? "Mark Collected" : "Complete Order"}
          </button>
        ))}
      </article>
    );
  }

  return (
    <main className="kds-page">
      <style>{`
        .kds-page{min-height:100vh;background:#151411;color:#f5eee2;padding:28px;font-family:Arial,sans-serif}
        .kds-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:30px;gap:15px;flex-wrap:wrap}
        .kds-header h1{font-size:34px;margin:5px 0}.kds-header p{color:#aaa}
        .kds-refresh,.kds-action{border:0;padding:12px 16px;border-radius:6px;background:#c9a46a;color:#17130e;font-weight:bold;cursor:pointer}
        .kds-section{margin-bottom:35px}.kds-section h2{color:#d8b982;font-size:17px;letter-spacing:2px;margin-bottom:16px}
        .kds-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px}
        .kds-card{background:#211f1b;border:1px solid #403a30;border-radius:10px;padding:18px}
        .kds-top{display:flex;justify-content:space-between;gap:10px}
        .kds-status{font-size:11px;padding:5px 9px;border-radius:20px;background:#403624;color:#e7c991}
        .kds-status.ready{background:#24442c;color:#b5edc1}
        .kds-type{color:#d2ad72;margin-top:15px;font-weight:bold}
        .kds-items{border-block:1px solid #403a30;margin:15px 0;padding:10px 0}
        .kds-item{display:grid;grid-template-columns:35px 1fr auto;gap:8px;padding:6px 0;font-size:13px}
        .kds-item b{color:#d2ad72}.kds-note{background:#30291e;padding:10px;font-size:12px}
        .kds-total{font-weight:bold;margin:15px 0}.kds-action{width:100%;margin-top:8px}
        .kds-action:disabled,.kds-refresh:disabled{opacity:.5;cursor:wait}
        .kds-error{color:#ffaaa0;margin-bottom:18px}.kds-empty{color:#aaa;padding:20px;border:1px dashed #555}
        .kds-staff{color:#d8b982;font-size:13px}
        @media(max-width:600px){.kds-page{padding:16px}}
      `}</style>
      <header className="kds-header">
        <div>
          <p>KITCHEN OPERATIONS · BHAUCHA DHAKKA</p>
          <h1>Kitchen Display</h1>
          <small className="kds-staff">{session.staff.name} · {session.staff.role}</small>
          <br /><small>Automatically refreshes every 5 seconds</small>
        </div>
        <div>
          <button className="kds-refresh" onClick={loadOrders} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh Orders"}
          </button>{" "}
          <button className="kds-refresh" onClick={logout}>Log out</button>
        </div>
      </header>
      {error && <div className="kds-error">{error}</div>}
      {isAdmin && (
        <StaffManagement staffFetch={staffFetch} api={API} />
      )}
      <section className="kds-section">
        <h2>ACTIVE ORDERS ({active.length})</h2>
        {loading && orders.length === 0
          ? <div className="kds-empty">Loading orders...</div>
          : active.length
          ? <div className="kds-grid">{active.map(renderOrder)}</div>
          : <div className="kds-empty">No active orders.</div>}
      </section>
      {completed.length > 0 && (
        <section className="kds-section">
          <h2>COMPLETED ORDERS ({completed.length})</h2>
          <div className="kds-grid">{completed.slice(0, 10).map(renderOrder)}</div>
        </section>
      )}
    </main>
  );
}


