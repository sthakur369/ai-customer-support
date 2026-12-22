import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, Bell, Check,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, Command, FileText,
  Filter, Headphones, LifeBuoy, LockKeyhole, LogOut, MessageCircle, MoreHorizontal, Package,
  PanelRightClose, Search, Send, ShieldCheck, SlidersHorizontal, Sparkles,
  Tag, UserRound, X, AlertCircle, Activity, CalendarDays, Hash, Layers3
} from 'lucide-react';

const API = '';
const money = (v, currency = 'INR') => {
  if (v == null || v === '') return '—';
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(v)); }
  catch { return `${currency} ${v}`; }
};
const date = (v) => v ? new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const pretty = (v = '') => String(v).replaceAll('_', ' ').replace(/\b\w/g, m => m.toUpperCase());

function formatErrorMessage(data, status) {
  if (typeof data?.detail === 'string' && data.detail.trim()) return data.detail;
  if (Array.isArray(data?.detail) && data.detail.length) {
    const msgs = data.detail
      .map(item => String(item?.msg || '').replace(/^Value error,\s*/i, '').trim())
      .filter(Boolean);
    if (msgs.length) return msgs.join(' ');
  }
  if (typeof data?.detail?.message === 'string' && data.detail.message.trim()) return data.detail.message;
  if (typeof data?.message === 'string' && data.message.trim()) return data.message;
  if (status >= 500) return 'Something went wrong on our side. Please try again in a moment.';
  return 'Please check your input and try again.';
}

async function request(path, { token, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
    });
  } catch {
    throw new Error('Unable to reach the server. Please check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(formatErrorMessage(data, response.status));
  return data;
}

function Brand({ small = false }) { return <div className={`brand ${small ? 'brand-small' : ''}`}><span className="brand-mark"><Headphones size={small ? 15 : 17} strokeWidth={2.2} /></span><span>Customer <span className="brand-accent">Support</span></span></div>; }
function Button({ children, kind = 'primary', size = '', disabled = false, onClick, type = 'button' }) { return <button type={type} disabled={disabled} onClick={onClick} className={`btn btn-${kind} ${size}`}>{children}</button>; }
function Pill({ children, tone = 'neutral' }) { return <span className={`pill pill-${tone}`}>{children}</span>; }
function Loading({ label = 'Just a moment' }) { return <div className="loading-state"><span className="spinner" /><span>{label}</span></div>; }
function Empty({ icon: Icon = FileText, title, body, action }) { return <div className="empty-state"><span className="empty-icon"><Icon size={22} /></span><h3>{title}</h3><p>{body}</p>{action}</div>; }
function ErrorNote({ message, onClose }) { if (!message) return null; return <div className="error-note"><AlertCircle size={16} /><span>{message}</span>{onClose && <button type="button" onClick={onClose}><X size={15} /></button>}</div>; }

const SESSION_KEY = 'cs_portal_session';
function readSavedSession() {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token && parsed?.identity?.user_type ? parsed : null;
  } catch { return null; }
}
function saveSession(data) {
  try { window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ identity: data, token: data.token })); } catch { }
}
function clearSession() {
  try { window.sessionStorage.removeItem(SESSION_KEY); } catch { }
}

export default function App() {
  const saved = useMemo(() => readSavedSession(), []);
  const [identity, setIdentity] = useState(saved?.identity || null);
  const [token, setToken] = useState(saved?.token || '');
  const [screen, setScreen] = useState(saved ? (saved.identity.user_type === 'staff' ? 'staff' : 'customer') : 'login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [customerTickets, setCustomerTickets] = useState([]);
  const [orders, setOrders] = useState([]);
  const [support, setSupport] = useState(null);
  const [staffTickets, setStaffTickets] = useState([]);
  const [counts, setCounts] = useState({});
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [staffDetail, setStaffDetail] = useState(null);
  const [staffFilters, setStaffFilters] = useState({ status: '', ticket_type: '', priority: '', assigned_team: '', category: '', intervention: '', has_order: '', search: '' });
  const [staffTab, setStaffTab] = useState('all');
  const [detailTab, setDetailTab] = useState('conversation');

  const toastTimer = useRef(null);
  const notify = (message) => { setToast(message); if (toastTimer.current) window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 4500); };
  const logout = () => { if (!window.confirm('Are you sure you want to sign out?')) return; if (token) request('/api/logout', { token, method: 'POST' }).catch(() => { }); clearSession(); setIdentity(null); setToken(''); setSupport(null); setScreen('login'); setError(''); notify('Signed out.'); };

  useEffect(() => {
    if (!saved) return;
    let active = true;
    const restore = async () => {
      try {
        if (saved.identity.user_type === 'staff') {
          const data = await request('/api/staff/tickets', { token: saved.token });
          if (!active) return;
          setStaffTickets(data.tickets || []); setCounts(data.counts || {});
        } else {
          const [t, o] = await Promise.all([
            request('/api/customer/tickets', { token: saved.token }),
            request('/api/customer/orders', { token: saved.token }),
          ]);
          if (!active) return;
          setCustomerTickets(t.tickets || []); setOrders(o.orders || []);
        }
      } catch {
        if (!active) return;
        clearSession(); setIdentity(null); setToken(''); setScreen('login');
      }
    };
    restore();
    return () => { active = false; };
  }, []);

  async function login(userId, password) {
    setBusy(true); setError('');
    try {
      const data = await request('/api/login', { method: 'POST', body: JSON.stringify({ user_id: userId.trim(), password }) });
      saveSession(data); setIdentity(data); setToken(data.token);
      if (data.user_type === 'staff') {
        setScreen('staff'); await loadStaff(data.token, staffFilters);
      } else {
        setScreen('customer');
        const [t, o] = await Promise.all([request('/api/customer/tickets', { token: data.token }), request('/api/customer/orders', { token: data.token })]);
        setCustomerTickets(t.tickets || []); setOrders(o.orders || []);
      }
      notify(`Signed in as ${data.user_type === 'staff' ? pretty(data.role) : (data.display_name || 'user')}.`);
    } catch (e) { setError(e.message || 'Unable to sign in. Check the ID and try again.'); }
    finally { setBusy(false); }
  }

  async function loadStaff(auth = token, filters = staffFilters) {
    setBusy(true); setError('');
    try {
      const q = new URLSearchParams(); Object.entries(filters).forEach(([k, v]) => { if (v !== '') q.set(k, v) });
      const data = await request(`/api/staff/tickets?${q.toString()}`, { token: auth });
      setStaffTickets(data.tickets || []); setCounts(data.counts || {});
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function openStaffTicket(ticket) {
    setSelectedTicket(ticket); setStaffDetail(null); setDetailTab('conversation');
    try { const d = await request(`/api/staff/tickets/${ticket.conversation_id}`, { token }); setStaffDetail(d); }
    catch (e) { setError(e.message); }
  }
  async function refreshCustomer() {
    const [t, o] = await Promise.all([request('/api/customer/tickets', { token }), request('/api/customer/orders', { token })]);
    setCustomerTickets(t.tickets || []); setOrders(o.orders || []);
  }
  // Customer portal-token polling keeps staff replies visible without requiring
  // another customer message. This endpoint also works for closed conversations.
  useEffect(() => {
    if (screen !== 'chat' || !support?.session_id || !token) return;
    let active = true;
    const poll = async () => {
      try {
        const d = await request(`/api/customer/conversations/${encodeURIComponent(support.session_id)}`, { token });
        if (!active) return;
        setSupport(current => current?.session_id === support.session_id ? ({
          ...current,
          messages: d.messages || [], status: d.status || current.status,
          read_only: current.read_only || ['closed', 'resolved'].includes(d.status)
        }) : current);
      } catch (e) {
        // A transient polling failure must not interrupt the customer's chat.
      }
    };
    poll();
    const timer = window.setInterval(poll, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, [screen, support?.session_id, token]);

  function clearStaffFilters() {
    const empty = { status: '', ticket_type: '', priority: '', assigned_team: '', category: '', intervention: '', has_order: '', search: '' };
    setStaffFilters(empty);
    loadStaff(token, empty);
    notify('Filters cleared.');
  }
  async function beginContact(order = null) {
    setBusy(true); setError('');
    try {
      const d = await request('/api/customer/contact', { token, method: 'POST', body: JSON.stringify({ order_id: order?.order_id ? String(order.order_id) : null }) });
      notify(d.already_under_review ? `Opening ticket ${d.ticket_number}.` : 'Conversation started.');
      setSupport({ session_id: d.session_id, ticket_number: d.ticket_number, token: d.session_token, order_id: d.selected_order_id, messages: d.messages || [], status: d.conversation_status || 'open', read_only: ['closed', 'resolved'].includes(d.conversation_status) });
      setScreen('chat');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function openConversation(ticket) {
    setBusy(true); setError('');
    try {
      const d = await request(`/api/customer/conversations/${ticket.conversation_id}`, { token });
      setSupport({ session_id: d.session_id, ticket_number: d.ticket_number, token: d.session_token || '', order_id: d.order_id ?? ticket.order_id ?? null, messages: d.messages || [], status: d.status || 'open', read_only: ['closed', 'resolved'].includes(d.status) });
      setScreen('chat');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function resolveSupport() {
    if (!support) return;
    if (!window.confirm('Mark this issue as resolved and close the conversation?')) return;
    setBusy(true); setError('');
    try {
      await request('/api/resolve', { token: support.token, method: 'POST' });
      setSupport(s => ({ ...s, status: 'resolved', read_only: true }));
      notify('Marked as resolved.');
      await refreshCustomer();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function sendMessage(message) {
    if (!message.trim() || !support || support.read_only) return;
    const optimistic = [...(support.messages || []), { role: 'user', content: message, created_at: new Date().toISOString() }];
    setSupport(s => ({ ...s, messages: optimistic })); setBusy(true); setError('');
    try {
      const d = await request('/api/chat', { token: support.token, method: 'POST', body: JSON.stringify({ message }) });
      if (['closed', 'resolved'].includes(d.conversation_status)) {
        const payload = d.response;
        const reply = typeof payload === 'string' ? payload : (payload?.message || payload?.answer || 'Your support conversation has been closed.');
        setSupport(s => ({ ...s, messages: [...s.messages, { role: 'assistant', message: reply, timestamp: new Date().toISOString() }], status: d.conversation_status, ticket_number: d.ticket_number || s.ticket_number }));
      } else {
        const detail = await request(`/api/session/${support.session_id}`, { token: support.token });
        setSupport(s => ({ ...s, messages: detail.messages || [], status: d.conversation_status, ticket_number: d.ticket_number || s.ticket_number }));
      }
      if (['under_review', 'closed', 'resolved'].includes(d.conversation_status)) { notify('Your message has been added to the support case.'); }
    } catch (e) { setError(e.message); setSupport(s => ({ ...s, messages: s.messages.slice(0, -1) })); }
    finally { setBusy(false); }
  }
  async function staffReply(message) {
    if (!selectedTicket?.conversation_id || !message.trim()) return false;
    setBusy(true); setError('');
    try {
      await request(`/api/staff/tickets/${selectedTicket.conversation_id}/reply`, { token, method: 'POST', body: JSON.stringify({ message: message.trim() }) });
      notify('Reply sent to customer.');
      const d = await request(`/api/staff/tickets/${selectedTicket.conversation_id}`, { token });
      setStaffDetail(d); await loadStaff(); return true;
    } catch (e) { setError(e.message || 'Could not send the reply. Please try again.'); return false; }
    finally { setBusy(false); }
  }
  async function staffUpdate(patch) {
    if (!selectedTicket?.conversation_id) return false;
    if (patch?.status === 'closed' && !window.confirm('Are you sure you want to close this case?')) return false;
    if (patch?.status === 'resolved' && !window.confirm('Are you sure you want to mark this case as resolved?')) return false;
    if (patch?.intervention_required === false && !window.confirm('Clear the human review flag on this case?')) return false;
    setBusy(true); setError('');
    try {
      await request(`/api/staff/tickets/${selectedTicket.conversation_id}`, { token, method: 'PATCH', body: JSON.stringify(patch) });
      notify(patch?.status === 'closed' ? 'Case closed.' : 'Ticket updated.');
      const d = await request(`/api/staff/tickets/${selectedTicket.conversation_id}`, { token });
      setStaffDetail(d); await loadStaff(); return true;
    } catch (e) { setError(e.message || 'Could not update this case. Please try again.'); return false; }
    finally { setBusy(false); }
  }

  const filteredTickets = useMemo(() => staffTickets.filter(t => {
    if (staffTab === 'intervention' && !t.human_intervention_required) return false;
    if (staffTab === 'official' && t.ticket_type !== 'official') return false;
    if (staffTab === 'temporary' && t.ticket_type !== 'temporary') return false;
    return true;
  }), [staffTickets, staffTab]);

  let view = null;
  if (screen === 'login') view = <Login onLogin={login} busy={busy} error={error} />;
  else if (identity?.user_type === 'customer' && screen === 'customer') view = <CustomerHome identity={identity} tickets={customerTickets} orders={orders} onContact={beginContact} onOpen={openConversation} onLogout={logout} busy={busy} error={error} onClearError={() => setError('')} />;
  else if (identity?.user_type === 'customer' && screen === 'chat') view = <CustomerChat identity={identity} support={support} onSend={sendMessage} onResolve={resolveSupport} onBack={() => { setScreen('customer'); refreshCustomer(); }} onLogout={logout} busy={busy} error={error} />;
  else if (identity?.user_type === 'staff') view = <StaffHome identity={identity} tickets={filteredTickets} allTickets={staffTickets} counts={counts} filters={staffFilters} setFilters={setStaffFilters} tab={staffTab} setTab={setStaffTab} detail={staffDetail} selected={selectedTicket} detailTab={detailTab} setDetailTab={setDetailTab} onOpen={openStaffTicket} onBack={() => { setSelectedTicket(null); setStaffDetail(null); }} onLogout={logout} onRefresh={() => loadStaff()} onClearFilters={clearStaffFilters} onReply={staffReply} onUpdate={staffUpdate} busy={busy} error={error} onClearError={() => setError('')} />;
  return <>{view}{toast && <div className="toast" role="status" aria-live="polite"><CheckCircle2 size={15} /><span>{toast}</span></div>}</>;
}

function Login({ onLogin, busy, error }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  return <main className="login-shell">
    <header className="login-top"><Brand /><span className="top-note"></span></header>
    <section className="login-grid">
      <div className="login-copy">
        <div className="eyebrow">CUSTOMER SUPPORT</div>
        <h1>Customer support</h1>
        <p className="login-lede">Sign in to view your orders and support requests.</p>
      </div>
      <div className="login-card-wrap"><div className="login-card">
        <h2>Sign in</h2><p>Enter your customer or staff ID and password.</p>
        <form onSubmit={e => { e.preventDefault(); if (userId.trim() && password) onLogin(userId, password); }}>
          <label htmlFor="user-id">Your ID</label><div className="input-wrap"><UserRound size={17} /><input id="user-id" value={userId} onChange={e => setUserId(e.target.value)} placeholder="Enter your ID" autoComplete="username" inputMode="numeric" autoFocus /></div>
          <label htmlFor="user-password">Password</label><div className="input-wrap"><LockKeyhole size={17} /><input id="user-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" /></div>
          <ErrorNote message={error} /><Button type="submit" disabled={!userId.trim() || !password || busy} >{busy ? <><span className="button-spinner" /> Signing in</> : <>Continue <ArrowRight size={17} /></>}</Button>
        </form>
        <div className="demo-logins"><div><b>Demo access</b><small>Choose a role to fill its demo ID and password</small></div><div className="demo-login-row"><button type="button" onClick={() => { setUserId('1'); setPassword('customer123'); }}>Customer <b>1</b></button><button type="button" onClick={() => { setUserId('900001'); setPassword('admin123'); }}>Admin <b>900001</b></button><button type="button" onClick={() => { setUserId('900002'); setPassword('supervisor123'); }}>Supervisor <b>900002</b></button></div><small className="demo-warning">Demo credentials only — change them via environment variables before public deployment.</small></div>
        <div className="login-foot"><ShieldCheck size={15} /> Your workspace is scoped to your account.</div>
      </div><div className="help-line"><CircleHelp size={15} /> Having trouble signing in? <span>Contact support</span></div></div>
    </section>
    <footer className="login-footer"><span>© Customer Support</span><span></span></footer>
  </main>;
}

function AppHeader({ identity, onLogout, staff = false }) { return <header className="app-header"><Brand small /><div className="header-right">{staff && <Pill tone="green">{pretty(identity.role)} workspace</Pill>}<div className="user-chip"><span className="avatar">{(identity.display_name || 'N').slice(0, 1).toUpperCase()}</span><span className="user-chip-name">{identity.display_name}</span></div><button type="button" className="icon-button" title="Sign out" onClick={onLogout}><LogOut size={17} /></button></div></header>; }

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return <div className="pagination-bar"><span>Page {page} of {totalPages}</span><div className="pagination-controls"><button type="button" className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>Prev</button>{pages.map(p => <button type="button" key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onChange(p)}>{p}</button>)}<button type="button" className="page-btn" disabled={page === totalPages} onClick={() => onChange(page + 1)}>Next</button></div></div>;
}

const PAGE_SIZE = 10;

function CustomerHome({ identity, tickets, orders, onContact, onOpen, onLogout, busy, error, onClearError }) {
  const [tab, setTab] = useState('tickets'); const [order, setOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState({ key: 'updated', dir: 'desc' });
  const [page, setPage] = useState(1);
  const activeStatuses = ['open', 'awaiting_customer', 'under_review'];
  const activeTickets = useMemo(() => tickets.filter(t => activeStatuses.includes(t.status || t.ticket_status || 'open')), [tickets]);
  const toggleSort = key => { setSortBy(s => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' })); setPage(1); };
  const sortArrow = key => sortBy.key === key ? (sortBy.dir === 'asc' ? ' ↑' : ' ↓') : '';
  const visibleTickets = useMemo(() => {
    const filtered = statusFilter === 'all' ? tickets : tickets.filter(t => (t.status || t.ticket_status || 'open') === statusFilter);
    const val = (t, k) => {
      if (k === 'ticket') return (t.ticket_number || t.subject || '').toLowerCase();
      if (k === 'order') return (t.order_id || '').toLowerCase();
      if (k === 'status') return (t.status || t.ticket_status || 'open').toLowerCase();
      return t.last_activity_at || t.created_at || '';
    };
    return [...filtered].sort((a, b) => {
      const av = val(a, sortBy.key); const bv = val(b, sortBy.key);
      if (av === bv) return 0;
      const cmp = av < bv ? -1 : 1;
      return sortBy.dir === 'asc' ? cmp : -cmp;
    });
  }, [tickets, statusFilter, sortBy]);
  const totalPages = Math.max(1, Math.ceil(visibleTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedTickets = visibleTickets.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const statusTone = s => ['resolved', 'closed'].includes(s) ? 'green' : s === 'under_review' ? 'amber' : s === 'awaiting_customer' ? 'blue' : 'neutral';
  const filterOptions = [
    { id: 'all', label: 'All' },
    { id: 'open', label: 'Open' },
    { id: 'awaiting_customer', label: 'Awaiting customer' },
    { id: 'under_review', label: 'Under review' },
    { id: 'resolved', label: 'Resolved' },
    { id: 'closed', label: 'Closed' },
  ];
  return <div className="app-shell"><AppHeader identity={identity} onLogout={onLogout} /><main className="customer-main">
    <div className="welcome-row"><div><div className="eyebrow">YOUR ACCOUNT</div><h1>Good to see you, {identity.display_name?.split(' ')[0]}.</h1><p>What can we help you take care of today?</p></div><div className="welcome-stamp"><span className="stamp-icon"><LifeBuoy size={21} /></span><span><b>We're here to help</b><small>Every step of the way</small></span></div></div>
    <ErrorNote message={error} onClose={onClearError} />
    <div className="customer-tabs"><button type="button" className={tab === 'tickets' ? 'active' : ''} onClick={() => setTab('tickets')}><FileText size={16} /> My support requests <span>{tickets.length}</span></button><button type="button" className={tab === 'contact' ? 'active' : ''} onClick={() => { setTab('contact'); setOrder(null); }}><Headphones size={16} /> Contact customer care</button></div>
    {tab === 'tickets' ? <div className="customer-history-stack">
      {activeTickets.length > 0 && <section className="section-card active-tickets-card"><div className="section-heading"><div><div className="eyebrow">NEEDS ATTENTION</div><h2>Active requests</h2><p>Your ongoing conversations with our support team.</p></div><Pill tone="amber">{activeTickets.length} active</Pill></div>
        <div className="active-ticket-grid">{activeTickets.map(t => { const st = t.status || t.ticket_status || 'open'; return <div key={t.conversation_id} className="active-ticket-item"><div className="active-ticket-meta"><b>{t.ticket_number || 'Temporary conversation'}</b><small>{t.order_id ? `Order #${t.order_id}` : 'General support'} · Updated {date(t.last_activity_at || t.created_at)}</small></div><div className="active-ticket-actions"><Pill tone={statusTone(st)}>{pretty(st)}</Pill><Button size="small" disabled={busy} onClick={() => onOpen(t)}>Open chat <ArrowRight size={14} /></Button></div></div>; })}</div>
      </section>}
      <section className="section-card"><div className="section-heading"><div><h2>Your support history</h2><p>Filter by status or click any column header to sort.</p></div><Pill>{visibleTickets.length} of {tickets.length}</Pill></div>
        {tickets.length ? <>
          <div className="customer-filter-bar">{filterOptions.map(f => { const count = f.id === 'all' ? tickets.length : tickets.filter(t => (t.status || t.ticket_status || 'open') === f.id).length; return <button type="button" key={f.id} className={`filter-pill ${statusFilter === f.id ? 'active' : ''}`} onClick={() => { setStatusFilter(f.id); setPage(1); }}>{f.label} <span>{count}</span></button>; })}</div>
          {visibleTickets.length ? <><div className="customer-table-wrap"><table className="customer-table"><thead><tr>
            <th><button type="button" onClick={() => toggleSort('ticket')}>Request{sortArrow('ticket')}</button></th>
            <th><button type="button" onClick={() => toggleSort('order')}>Order{sortArrow('order')}</button></th>
            <th><button type="button" onClick={() => toggleSort('status')}>Status{sortArrow('status')}</button></th>
            <th><button type="button" onClick={() => toggleSort('updated')}>Last updated{sortArrow('updated')}</button></th>
            <th>Action</th>
          </tr></thead><tbody>{pagedTickets.map(t => {
            const st = t.status || t.ticket_status || 'open'; return <tr key={t.conversation_id}>
              <td><div className="table-ticket-title"><b>{t.ticket_number || 'Temporary conversation'}</b><small>{t.subject || pretty(t.ticket_type || 'temporary')}</small></div></td>
              <td>{t.order_id ? `#${t.order_id}` : 'General'}</td>
              <td><Pill tone={statusTone(st)}>{pretty(st)}</Pill></td>
              <td className="table-date">{date(t.last_activity_at || t.created_at)}</td>
              <td><Button kind="outline" size="small" disabled={busy} onClick={() => onOpen(t)}>Open chat <ArrowRight size={14} /></Button></td>
            </tr>;
          })}</tbody></table></div><Pagination page={safePage} totalPages={totalPages} onChange={setPage} /></> : <Empty icon={Filter} title="No matching requests" body="No conversations match the selected status filter." action={<Button kind="outline" onClick={() => { setStatusFilter('all'); setPage(1); }}>Show all requests</Button>} />}
        </> : <Empty icon={MessageCircle} title="Nothing here just yet" body="When you contact our team, your support requests and updates will appear here." action={<Button kind="outline" onClick={() => setTab('contact')}>Contact customer care <ArrowRight size={16} /></Button>} />}</section>
    </div>
      : <section className="section-card order-section"><div className="section-heading"><div><div className="eyebrow">LET'S GET THIS SORTED</div><h2>What do you need help with?</h2><p>Choose one of your recent orders to start a conversation.</p></div><Pill tone="green">Step 1 of 2</Pill></div>
        {orders.length ? <><div className="order-grid">{orders.slice(0, 5).map(o => <button type="button" key={o.order_id} className={`order-card ${order?.order_id === o.order_id ? 'selected' : ''}`} onClick={() => setOrder(o)}><div className="order-card-top"><span className="order-icon"><Package size={19} /></span><span className="radio-dot">{order?.order_id === o.order_id && <span />}</span></div><b>Order #{o.order_id}</b><small>{date(o.order_date)}</small><div className="order-card-bottom"><Pill tone={o.order_status === 'delivered' ? 'green' : 'neutral'}>{pretty(o.order_status)}</Pill><strong>{money(o.total_amount, o.currency || 'INR')}</strong></div><div className="order-items">{(o.items || []).slice(0, 2).map((it, i) => <span key={i}>{it.product_name || it.name || 'Item'}{i === 0 && (o.items || []).length > 1 ? ' · ' : ''}</span>)}</div></button>)}</div>
          <div className="order-continue"><span>{order ? `Order #${order.order_id} selected` : 'Select an order, or start a general request'}</span><div className="order-continue-actions"><Button kind="outline" disabled={busy} onClick={() => onContact(null)}>General support</Button><Button disabled={!order || busy} onClick={() => onContact(order)}>{busy ? 'Starting…' : <>Start a conversation <ArrowRight size={16} /></>}</Button></div></div></> : <Empty icon={Package} title="No recent orders found" body="You can still contact customer care about an account, payment or general issue." action={<Button disabled={busy} onClick={() => onContact(null)}>{busy ? 'Starting…' : 'Contact Support'} <ArrowRight size={16} /></Button>} />}
      </section>}
    <div className="customer-assurance"><ShieldCheck size={17} /><span>Your information is private and only visible to the support team handling your request.</span></div>
  </main><Footer /></div>;
}
function CustomerTicket({ ticket: t, onOpen, busy }) {
  const [expanded, setExpanded] = useState(false);
  const status = t.status || t.ticket_status || 'open'; const tone = ['resolved', 'closed'].includes(status) ? 'green' : status === 'under_review' ? 'amber' : 'blue';
  return <div className="customer-ticket"><button type="button" className="customer-ticket-main" onClick={() => setExpanded(v => !v)}><span className="ticket-type-icon"><FileText size={18} /></span><span className="customer-ticket-info"><b>{t.subject || `Support request ${t.ticket_number || ''}`}</b><small>{t.ticket_number || `Temporary conversation`} · {date(t.created_at)}</small></span><Pill tone={tone}>{pretty(status)}</Pill><ChevronDown className={expanded ? 'rotated' : ''} size={17} /></button>{expanded && <div className="ticket-expanded"><div><small>Order reference</small><b>{t.order_id ? `#${t.order_id}` : 'Not linked'}</b></div><div><small>Request type</small><b>{pretty(t.ticket_type || 'temporary')}</b></div>{t.priority && <div><small>Priority</small><b>{pretty(t.priority)}</b></div>}{t.resolution_notes && <p>{t.resolution_notes}</p>}<div><Button kind="outline" size="small" disabled={busy} onClick={() => onOpen(t)}>Open conversation <ArrowRight size={14} /></Button></div></div>}</div>
}

function CustomerChat({ identity, support, onSend, onResolve, onBack, onLogout, busy, error }) {
  const [message, setMessage] = useState(''); const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [support?.messages?.length, busy]);
  const submit = e => { e.preventDefault(); if (!message.trim() || busy) return; onSend(message); setMessage(''); };
  return <div className="app-shell chat-shell"><AppHeader identity={identity} onLogout={onLogout} /><main className="chat-main"><button type="button" className="back-link" onClick={onBack}><ArrowLeft size={16} /> Back to your requests</button><div className="chat-heading"><div><div className="eyebrow">CUSTOMER CARE</div><h1>Let's talk it through.</h1><p>Our support assistant is here to help. If needed, a team member will step in.</p></div><div className="case-reference"><small>CASE REFERENCE</small><b>{support?.ticket_number || 'Temporary session'}</b><Pill tone="green">{pretty(support?.status || 'active')}</Pill></div></div>
    <section className="chat-card"><div className="chat-topbar"><div className="support-avatar"><Headphones size={18} /></div><div><b>Customer Support</b><small><span className="online-dot" /> Usually replies in a few moments</small></div><span className="chat-order">{support?.order_id ? `Order #${support.order_id}` : 'General support'}</span></div>
      <div className="chat-messages">{(support?.messages || []).map((m, i) => { const mine = ['user', 'customer'].includes(m.role) || m.sender === 'customer'; return <div className={`message-row ${mine ? 'mine' : ''}`} key={i}><div className="message-bubble"><p>{m.content || m.message || m.text || ''}</p><small>{date(m.created_at || m.timestamp)}</small></div></div> })}{busy && <div className="message-row"><div className="thinking-indicator"><span className="thinking-dots"><i /><i /><i /></span><span>Reviewing your message…</span></div></div>}<div ref={end} /></div>
      <ErrorNote message={error} />{support?.read_only || ['closed', 'resolved'].includes(support?.status) ? <div className="chat-closed-note">This case is with our support team. You can review the conversation here.</div> : <div className="chat-composer-panel"><form className="chat-composer-row" onSubmit={submit}><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Write your message…" disabled={busy} /><Button type="submit" disabled={!message.trim() || busy}><Send size={17} /> Send</Button></form>{support?.status === 'awaiting_customer' && <><div className="chat-composer-divider" /><div className="chat-resolve-row"><button type="button" className="resolve-link" disabled={busy} onClick={onResolve}><CheckCircle2 size={16} /> I'm done, close this conversation</button></div></>}</div>}<div className="chat-note"><ShieldCheck size={14} /> Please don't share passwords or full payment details in chat.</div></section></main><Footer /></div>;
}

const CATEGORY_OPTIONS = ['general', 'order_status', 'shipping_delay', 'payment_failure', 'payment_verification', 'refund', 'return_policy', 'damaged_item', 'account_access', 'product_safety'];
const TEAM_OPTIONS = ['Customer Support', 'Payments', 'Payment Operations', 'Logistics Team', 'Returns & Refunds', 'Knowledge Support', 'Trust & Safety', 'legal_support'];

function StaffHome({ identity, tickets, allTickets, counts, filters, setFilters, tab, setTab, detail, selected, detailTab, setDetailTab, onOpen, onBack, onLogout, onRefresh, onClearFilters, onReply, onUpdate, busy, error, onClearError }) {
  const [reply, setReply] = useState(''); const [showFilters, setShowFilters] = useState(false); const [resolution, setResolution] = useState('');
  const [mobileDetail, setMobileDetail] = useState(false);
  const [detailWidth, setDetailWidth] = useState(410);
  const startResize = e => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = detailWidth;
    const onMove = ev => {
      const next = Math.min(720, Math.max(320, startW + (startX - ev.clientX)));
      setDetailWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };
  const [sortBy, setSortBy] = useState({ key: 'activity', dir: 'desc' });
  const [page, setPage] = useState(1);
  const isAdmin = identity.role === 'admin';
  const changeFilter = (key, value) => { setFilters(v => ({ ...v, [key]: value })); setPage(1); };
  const toggleSort = key => { setSortBy(s => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' })); setPage(1); };
  const sortArrow = key => sortBy.key === key ? (sortBy.dir === 'asc' ? ' ↑' : ' ↓') : '';
  const priorityRank = p => ({ urgent: 4, high: 3, medium: 2, low: 1 }[p] || 0);
  const sortedTickets = useMemo(() => {
    const val = (t, k) => {
      if (k === 'case') return (t.ticket_number || t.first_name || '').toLowerCase();
      if (k === 'order') return (t.order_id || '').toLowerCase();
      if (k === 'type') return (t.ticket_type || '').toLowerCase();
      if (k === 'priority') return priorityRank(t.priority);
      if (k === 'status') return (t.status || '').toLowerCase();
      return t.last_activity_at || '';
    };
    return [...tickets].sort((a, b) => {
      const av = val(a, sortBy.key); const bv = val(b, sortBy.key);
      if (av === bv) return 0;
      const cmp = av < bv ? -1 : 1;
      return sortBy.dir === 'asc' ? cmp : -cmp;
    });
  }, [tickets, sortBy]);
  const totalPages = Math.max(1, Math.ceil(sortedTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedTickets = sortedTickets.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  useEffect(() => { setResolution(detail?.conversation?.resolution_notes || ''); }, [detail?.conversation?.conversation_id, detail?.conversation?.resolution_notes]);
  const saveNote = async () => { if (!resolution.trim() || busy) return; await onUpdate({ resolution_notes: resolution.trim() }); };
  const selectTicket = async t => { await onOpen(t); setMobileDetail(true); };
  const submitReply = async e => { e.preventDefault(); if (!reply.trim() || busy) return; const sent = await onReply(reply); if (sent) setReply(''); };
  const statusTone = s => ['closed', 'resolved'].includes(s) ? 'green' : s === 'under_review' ? 'amber' : s === 'awaiting_customer' ? 'blue' : 'neutral';
  return <div className="staff-shell"><AppHeader identity={identity} onLogout={onLogout} staff /><div className={`staff-layout ${selected ? 'has-detail' : 'no-detail'}`} style={selected ? { '--detail-width': `${detailWidth}px` } : undefined}>
    <aside className={`staff-sidebar ${mobileDetail ? 'hide-mobile' : ''}`}><div className="sidebar-title"><div><div className="eyebrow">WORKSPACE</div><h2>Case management</h2></div><button type="button" className="icon-button" onClick={onRefresh} title="Refresh"><Activity size={17} /></button></div>
      <div className="sidebar-nav"><button type="button" className={tab === 'all' ? 'active' : ''} onClick={() => { setTab('all'); setMobileDetail(false) }}><Layers3 size={17} /> All tickets <span>{allTickets.length}</span></button><button type="button" className={tab === 'intervention' ? 'active' : ''} onClick={() => { setTab('intervention'); setMobileDetail(false) }}><AlertCircle size={17} /> Needs intervention <span>{allTickets.filter(t => t.human_intervention_required).length}</span></button><button type="button" className={tab === 'official' ? 'active' : ''} onClick={() => { setTab('official'); setMobileDetail(false) }}><FileText size={17} /> Official tickets</button><button type="button" className={tab === 'temporary' ? 'active' : ''} onClick={() => { setTab('temporary'); setMobileDetail(false) }}><MessageCircle size={17} /> Temporary chats</button></div>
      <div className="sidebar-divider" /><div className="sidebar-metrics"><small>OPEN WORK</small><div><span>Open</span><b>{counts.open || 0}</b></div><div><span>Under review</span><b>{counts.under_review || 0}</b></div><div><span>Awaiting customer</span><b>{counts.awaiting_customer || 0}</b></div></div>
      <div className="sidebar-bottom"><div className="staff-user"><span className="avatar">{identity.display_name?.slice(0, 1)}</span><span><b>{identity.display_name}</b><small>{pretty(identity.role)}</small></span></div></div>
    </aside>
    <main className={`ticket-workspace ${mobileDetail ? 'hide-mobile' : ''}`}><div className="workspace-head"><div><div className="eyebrow">SUPPORT DESK</div><h1>{tab === 'intervention' ? 'Needs your attention' : tab === 'official' ? 'Official tickets' : tab === 'temporary' ? 'Temporary conversations' : 'All tickets'}</h1><p>Review customer conversations and decide what needs to happen next.</p></div><div className="workspace-actions"><Button kind="outline" size="small" onClick={() => setShowFilters(v => !v)}><SlidersHorizontal size={16} /> Filters</Button><Button kind="outline" size="small" onClick={onRefresh}><Activity size={16} /> Refresh</Button></div></div>
      <ErrorNote message={error} onClose={onClearError} />
      {showFilters && <div className="filter-panel"><div className="filter-grid"><label>Status<select value={filters.status} onChange={e => changeFilter('status', e.target.value)}><option value="">All statuses</option>{['open', 'awaiting_customer', 'under_review', 'resolved', 'closed'].map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label><label>Type<select value={filters.ticket_type} onChange={e => changeFilter('ticket_type', e.target.value)}><option value="">All types</option><option value="official">Official</option><option value="temporary">Temporary</option></select></label><label>Order<select value={filters.has_order} onChange={e => changeFilter('has_order', e.target.value)}><option value="">All tickets</option><option value="true">With order</option><option value="false">No order (General)</option></select></label><label>Priority<select value={filters.priority} onChange={e => changeFilter('priority', e.target.value)}><option value="">All priorities</option>{['low', 'medium', 'high', 'urgent'].map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label><label>Intervention<select value={filters.intervention} onChange={e => changeFilter('intervention', e.target.value)}><option value="">Any</option><option value="true">Required</option><option value="false">Not required</option></select></label><label>Assigned team<select value={filters.assigned_team} onChange={e => changeFilter('assigned_team', e.target.value)}><option value="">All teams</option>{TEAM_OPTIONS.map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label><label>Category<select value={filters.category} onChange={e => changeFilter('category', e.target.value)}><option value="">All categories</option>{CATEGORY_OPTIONS.map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label></div><div className="filter-footer"><button type="button" className="text-button" onClick={onClearFilters}>Clear all</button><Button size="small" onClick={onRefresh}>Apply filters</Button></div></div>}
      <div className="ticket-search"><Search size={17} /><input placeholder="Search by ticket, order ID, customer name or ID" value={filters.search} onChange={e => changeFilter('search', e.target.value)} onKeyDown={e => e.key === 'Enter' && onRefresh()} /><button type="button" onClick={onRefresh}>Search</button></div>
      <div className="ticket-table-head"><button type="button" onClick={() => toggleSort('case')}>CASE / CUSTOMER{sortArrow('case')}</button><button type="button" onClick={() => toggleSort('order')}>ORDER{sortArrow('order')}</button><button type="button" onClick={() => toggleSort('type')}>TYPE{sortArrow('type')}</button><button type="button" onClick={() => toggleSort('priority')}>PRIORITY{sortArrow('priority')}</button><button type="button" onClick={() => toggleSort('status')}>STATUS{sortArrow('status')}</button><button type="button" onClick={() => toggleSort('activity')}>LAST ACTIVITY{sortArrow('activity')}</button></div>
      <div className="staff-ticket-list">{pagedTickets.length ? pagedTickets.map(t => <button type="button" key={t.conversation_id} className={`staff-ticket-row ${selected?.conversation_id === t.conversation_id ? 'selected' : ''}`} onClick={() => selectTicket(t)}><span className="case-cell"><span className="case-icon">{t.human_intervention_required ? <AlertCircle size={17} /> : <MessageCircle size={17} />}</span><span><b>{t.ticket_number || 'Temporary conversation'}</b><small>{t.first_name} {t.last_name} · ID {t.customer_id}</small></span></span><span className="order-cell">{t.order_id ? `#${t.order_id}` : 'General'}</span><span><Pill>{pretty(t.ticket_type)}</Pill></span><span><Pill tone={t.priority === 'urgent' || t.priority === 'high' ? 'amber' : 'neutral'}>{pretty(t.priority || '—')}</Pill></span><span><Pill tone={statusTone(t.status)}>{pretty(t.status)}</Pill></span><span className="activity-cell">{date(t.last_activity_at)}</span></button>) : <Empty icon={Filter} title="No matching tickets" body="Try changing your filters or search terms." />}</div>
      <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
      <div className="list-foot">Showing {pagedTickets.length} of {tickets.length} {tickets.length === 1 ? 'case' : 'cases'} · Click column titles to sort</div>
    </main>
    {selected && <aside className={`ticket-detail ${mobileDetail ? 'mobile-open' : ''}`}><div className="detail-resizer" title="Drag to resize panel" onMouseDown={startResize} /><div className="detail-top"><button type="button" className="mobile-back" onClick={() => setMobileDetail(false)}><ArrowLeft size={16} /> Back to list</button><div className="detail-top-actions"><button type="button" className="icon-button" title="Close detail" onClick={() => { onBack(); setMobileDetail(false); }}><X size={17} /></button></div><div className="eyebrow">CASE DETAILS</div><h2>{selected.ticket_number || 'Temporary conversation'}</h2><div className="detail-tags"><Pill tone={statusTone(detail?.conversation?.status || selected.status)}>{pretty(detail?.conversation?.status || selected.status)}</Pill><Pill>{pretty(selected.ticket_type)}</Pill>{selected.human_intervention_required && <Pill tone="amber">Needs intervention</Pill>}</div></div>
      {!detail ? <Loading label="Loading case details" /> : <><div className="detail-tabs"><button type="button" className={detailTab === 'conversation' ? 'active' : ''} onClick={() => setDetailTab('conversation')}>Conversation</button><button type="button" className={detailTab === 'overview' ? 'active' : ''} onClick={() => setDetailTab('overview')}>Overview</button><button type="button" className={detailTab === 'technical' ? 'active' : ''} onClick={() => setDetailTab('technical')}>Technical data</button></div>
        {detailTab === 'conversation' && <><div className="detail-conversation">{(detail.conversation?.conversation || []).map((m, i) => <div className={`detail-message ${['agent', 'staff'].includes(m.role) ? 'staff-message' : ''}`} key={i}><div><b>{pretty(m.role || 'customer')}</b><small>{date(m.created_at || m.timestamp)}</small></div><p>{m.content || m.message || m.text || JSON.stringify(m)}</p>{m.metadata && <details><summary>Message metadata</summary><pre>{JSON.stringify(m.metadata, null, 2)}</pre></details>}</div>)}</div><form className="reply-box" onSubmit={submitReply}><textarea rows="3" placeholder={['closed', 'resolved'].includes(detail.conversation?.status) ? 'This case is closed. Reopen it to reply.' : 'Write a reply to the customer…'} value={reply} onChange={e => setReply(e.target.value)} disabled={['closed', 'resolved'].includes(detail.conversation?.status)} /><div><small>Reply will be added to the customer conversation.</small><Button size="small" type="submit" disabled={!reply.trim() || busy || ['closed', 'resolved'].includes(detail.conversation?.status)}>{busy ? 'Sending…' : 'Send reply'} <Send size={14} /></Button></div></form></>}
        {detailTab === 'overview' && <div className="detail-overview"><DetailGroup title="Customer"><DetailItem label="Name" value={`${detail.customer?.first_name || ''} ${detail.customer?.last_name || ''}`} /><DetailItem label="Customer ID" value={detail.customer?.customer_id} /><DetailItem label="Email" value={detail.customer?.email} /><DetailItem label="Phone" value={detail.customer?.phone} /></DetailGroup><DetailGroup title="Order"><DetailItem label="Order ID" value={detail.order?.order_id} /><DetailItem label="Order status" value={detail.order?.order_status} /><DetailItem label="Created" value={date(detail.order?.created_at)} /></DetailGroup><DetailGroup title="Ticket"><DetailItem label="Category" value={detail.official_ticket?.category || selected.category} /><DetailItem label="Priority" value={detail.official_ticket?.priority || selected.priority} /><DetailItem label="Assigned team" value={detail.official_ticket?.assigned_team || selected.assigned_team} /><DetailItem label="Created" value={date(detail.conversation?.created_at)} /></DetailGroup></div>}
        {detailTab === 'technical' && <div className="technical-panel"><div className="technical-intro"><Activity size={16} /><span>Internal diagnostics · visible to staff only</span></div><TechnicalSummary conversation={detail.conversation} technical={detail.technical} /><TechBlock title="Conversation state" data={detail.technical} /><TechBlock title="Full conversation record" data={detail.conversation} /><TechBlock title="Official ticket record" data={detail.official_ticket} /><TechBlock title="Ticket event history" data={detail.events} /><TechBlock title="Linked order" data={detail.order} /></div>}
        <div className="staff-actions"><div className="action-heading"><b>Case actions</b><span>{isAdmin ? 'Admin controls' : 'Supervisor controls'}</span></div><div className="action-row">{isAdmin ? <label>Status<select value={detail.conversation?.status || selected.status} onChange={e => onUpdate({ status: e.target.value, resolution_notes: resolution })}><option value="open">Open</option><option value="awaiting_customer">Awaiting customer</option><option value="under_review">Under review</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label> : <Button kind="outline" size="small" disabled={busy || ['closed', 'resolved'].includes(detail.conversation?.status)} onClick={() => onUpdate({ status: 'closed', resolution_notes: resolution })}>Close case</Button>}<Button kind="outline" size="small" disabled={busy} onClick={() => onUpdate({ intervention_required: !Boolean(detail.conversation?.human_intervention_required) })}>{detail.conversation?.human_intervention_required ? 'Clear human review' : 'Request human review'}</Button></div><p className="action-help">{detail.conversation?.human_intervention_required ? 'Human review is flagged. Clear it only after the issue has been reviewed.' : 'Flag this when the AI should stop handling the case and a staff member must take over.'}</p>
          {isAdmin && <div className="supervisor-controls"><label>Priority<select value={detail.official_ticket?.priority || selected.priority || ''} onChange={e => e.target.value && onUpdate({ priority: e.target.value })}><option value="">Unset</option>{['low', 'medium', 'high', 'urgent'].map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label><label>Category<select value={detail.official_ticket?.category || selected.category || ''} onChange={e => e.target.value && onUpdate({ category: e.target.value })}><option value="">Unset</option>{CATEGORY_OPTIONS.map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label><label>Assigned team<select value={detail.official_ticket?.assigned_team || selected.assigned_team || ''} onChange={e => e.target.value && onUpdate({ assigned_team: e.target.value })}><option value="">Unset</option>{TEAM_OPTIONS.map(x => <option key={x} value={x}>{pretty(x)}</option>)}</select></label></div>}
          <label className="resolution-label">Resolution note (optional)<textarea rows="2" value={resolution} onChange={e => setResolution(e.target.value)} placeholder="Add a short internal note…" /></label>
          <div className="resolution-actions"><Button kind="outline" size="small" disabled={!resolution.trim() || busy} onClick={saveNote}>Save note</Button></div>
        </div></>}
    </aside>}
  </div><Footer /></div>;
}
function DetailGroup({ title, children }) { return <section className="detail-group"><h4>{title}</h4>{children}</section> }
function DetailItem({ label, value }) { return <div className="detail-item"><small>{label}</small><b>{value || '—'}</b></div> }
function TechnicalSummary({ conversation, technical }) {
  const messages = conversation?.conversation || [];
  const latest = [...messages].reverse().find(m => m?.metadata?.technical_diagnostics);
  const diag = latest?.metadata?.technical_diagnostics || {};
  const ml = diag.ml_assessment || {};
  const predictions = ml.predictions || {};
  const models = diag.models || {};
  const latencies = diag.stage_latencies_seconds || {};
  const evidence = diag.policy_evidence || diag.retrieval?.evidence || [];
  const toolCalls = diag.tool_diagnostics?.calls || [];
  const pct = v => Number.isFinite(Number(v)) ? `${Math.round(Number(v) * 100)}%` : '—';
  const metric = (label, value) => <div className="detail-item" key={label}><small>{label}</small><b>{value ?? '—'}</b></div>;
  return <div className="detail-overview">
    <DetailGroup title="AI decision summary">
      {metric('ML architecture', models.ml_model === 'huggingface' ? 'MuRIL multitask classifier' : models.ml_model === 'traditional_ml' ? 'Traditional ML (TF-IDF + classifiers)' : models.ml_model || 'Not recorded')}
      {metric('Predicted intent', predictions.intent?.label ? `${pretty(predictions.intent.label)} · ${pct(predictions.intent.confidence)}` : '—')}
      {metric('Predicted priority', predictions.priority?.label ? `${pretty(predictions.priority.label)} · ${pct(predictions.priority.confidence)}` : '—')}
      {metric('Escalation risk', predictions.escalation_risk?.label != null ? `${pretty(String(predictions.escalation_risk.label))} · ${pct(predictions.escalation_risk.confidence)}` : '—')}
      {metric('Language', ml.language || '—')}
    </DetailGroup>
    <DetailGroup title="LLM and knowledge retrieval">
      {metric('LLM', models.llm_provider && models.llm_model ? `${models.llm_provider} · ${models.llm_model}` : diag.intervention_assessment ? 'Diagnostics captured' : '—')}
      {metric('RAG status', diag.retrieval?.status || (diag.knowledge_routing?.rag_required ? 'Required' : 'Not recorded'))}
      {metric('Embedding model', models.embedding_model || '—')}
      {metric('Reranker', models.reranker_model || '—')}
      {metric('Retrieved evidence', evidence.length)}
    </DetailGroup>
    <DetailGroup title="Business tools">
      {metric('Tools used', toolCalls.length)}
      {metric('Tools', toolCalls.length ? toolCalls.map(x => pretty(x.tool || '')).join(', ') : 'None required')}
      {metric('Tool latency', diag.tool_diagnostics?.latency_seconds != null ? `${diag.tool_diagnostics.latency_seconds}s` : '—')}
    </DetailGroup>
    <DetailGroup title="Performance">
      {metric('ML', latencies.ml != null ? `${latencies.ml}s` : (ml.latency_seconds != null ? `${ml.latency_seconds}s` : '—'))}
      {metric('Security / intervention', latencies.security_and_intervention != null ? `${latencies.security_and_intervention}s` : '—')}
      {metric('RAG retrieval', latencies.rag_retrieval_and_reranking != null ? `${latencies.rag_retrieval_and_reranking}s` : '—')}
      {metric('LLM response', latencies.final_response != null ? `${latencies.final_response}s` : '—')}
      {metric('Total', diag.total_latency_seconds != null ? `${diag.total_latency_seconds}s` : '—')}
    </DetailGroup>
    {!latest && <p className="detail-muted">Detailed ML/LLM diagnostics are available for turns processed after diagnostics were enabled. Conversation state version: {technical?.version ?? '—'}.</p>}
    {diag.intervention_assessment && <TechBlock title="Intervention assessment" data={diag.intervention_assessment} />}
    {diag.security_assessment && <TechBlock title="Security assessment" data={diag.security_assessment} />}
    {diag.knowledge_routing && <TechBlock title="Knowledge routing decision" data={diag.knowledge_routing} />}
    {evidence.length > 0 && <TechBlock title={`Retrieved policy evidence (${evidence.length})`} data={evidence} />}
    {diag.tool_diagnostics && <TechBlock title="Tool-call results (staff only)" data={diag.tool_diagnostics} />}
    {diag.stage_latencies_seconds && <TechBlock title="Pipeline stage timings" data={diag.stage_latencies_seconds} />}
  </div>;
}
function TechBlock({ title, data }) { const [open, setOpen] = useState(false); return <section className="tech-block"><button type="button" onClick={() => setOpen(v => !v)}><span>{title}</span><ChevronDown size={15} className={open ? 'rotated' : ''} /></button>{open && <pre>{JSON.stringify(data ?? null, null, 2)}</pre>}</section> }
function Footer() { return <footer className="app-footer"><span>© Customer Support</span><span></span></footer>; }