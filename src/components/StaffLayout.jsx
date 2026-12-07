import '../styles/staff-refresh.css';
import '../styles/staff-workspace.css';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, BedDouble, DoorOpen, Building2, Images, Users, Wallet, LogOut, Menu, X, ArrowUpRight, PanelLeftClose, PanelLeftOpen, Star, CalendarDays, FolderOpen, Inbox, Settings } from 'lucide-react';
import { staffApi } from '../services/staffApi';
import { propertyCode } from '../staff/scope';

const groups = [
  ['Overview', [['dashboard', 'Dashboard', LayoutDashboard]]],
  ['Reservations', [
    ['customers', 'Booking inbox', Inbox, 'view'],
    ['guest-reservations', 'All reservations', CalendarDays, 'view'],
    ['reservations', 'Hotel room bookings', BedDouble, 'hotel'],
    ['airbnb', 'Private stay bookings', Building2, 'private'],
  ]],
  ['Hospitality operations', [
    ['rooms', 'Hotel rooms', DoorOpen, 'hotel'],
    ['airbnb/rooms', 'Private accommodation', DoorOpen, 'private'],
    ['packages', 'Conference packages', CalendarDays, 'conference'],
    ['room-categories', 'Room categories and rates', BedDouble, 'hotelAdmin'],
  ]],
  ['Financial management', [['reconciliation', 'Reconciliation', Wallet, 'payments_manage']]],
  ['Content management', [
    ['resources', 'Resource Library', FolderOpen, 'resources'],
    ['reviews', 'Guest reviews', Star, 'view'],
    ['gallery', 'Gallery', Images, 'manage'],
    ['events', 'Events and advertisements', CalendarDays, 'view'],
  ]],
  ['Administration', [
    ['admin', 'Administration', Settings, 'admin'],
    ['facilities', 'Facilities', Building2, 'admin'],
    ['user-rights', 'Staff permissions', Users, 'admin'],
    ['event-types', 'Event types', CalendarDays, 'admin'],
    ['contacts', 'Website contacts', Users, 'admin'],
    ['profile', 'My profile', Users],
  ]],
];

export default function StaffLayout() {
  const [user, setUser] = useState(null);
  const [signInRequired, setSignInRequired] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [selection, setSelection] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const controller = new AbortController();
    staffApi.me(controller.signal).then(data => setUser(data.user)).catch(err => {
      if (controller.signal.aborted) return;
      if (err.status === 401) setSignInRequired(true);
      else setError(err.message);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    const expired = () => navigate('/staff/login', { replace: true, state: { expired: true } });
    window.addEventListener('staff-session-expired', expired);
    return () => window.removeEventListener('staff-session-expired', expired);
  }, [navigate]);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try { await staffApi.logout(); navigate('/staff/login', { replace: true }); }
    catch (err) { setError(err.message); setSigningOut(false); }
  }

  const facilities = user?.facilities || [];
  const selected = facilities.find(f => String(f.id) === selection) || (facilities.length === 1 ? facilities[0] : null);
  const property = useMemo(() => selected ? { ...selected, code: propertyCode(selected) } : null, [selected]);

  if (signInRequired) return <Navigate to="/staff/login" replace />;
  if (error && !user) return <main className="staff-gate"><h1>Workspace unavailable</h1><p role="alert">{error}</p><button onClick={() => { setError(''); setAttempt(n => n + 1); }}>Try again</button></main>;
  if (!user) return <main className="staff-gate"><p role="status">Loading your workspace…</p></main>;

  const active = property ? [property] : facilities;
  const can = (facility, action) => facility.actions?.includes(action);
  const hotel = active.some(f => propertyCode(f) !== 'caanan-resort' && ['hotel', 'mixed'].includes(f.facility_type) && can(f, 'view'));
  const privateStays = active.some(f => propertyCode(f) !== 'elparaiso-hotel' && ['airbnb', 'mixed'].includes(f.facility_type) && can(f, 'view'));
  const visible = rule => {
    if (!rule) return true;
    if (rule === 'hotel') return hotel;
    if (rule === 'private') return privateStays;
    if (rule === 'admin') return user.is_superuser;
    if (rule === 'hotelAdmin') return hotel && user.is_superuser;
    if (rule === 'conference') return active.some(f => f.has_conference && can(f, 'view'));
    if (rule === 'resources') return active.some(f => propertyCode(f) && can(f, 'view'));
    return active.some(f => can(f, rule));
  };
  const navigation = groups.map(([group, links]) => [group, links.filter(([, , , rule]) => visible(rule))]);
  const current = navigation.flatMap(([, links]) => links).find(([route]) => pathname === `/staff/${route}`);
  const name = user.first_name || user.username;

  function switchProperty(event) {
    if (!window.dispatchEvent(new Event('staff-property-change', { cancelable: true }))) return;
    setSelection(event.target.value);
    navigate(pathname, { replace: true });
  }

  return <div className={`staff-workspace${collapsed ? ' staff-collapsed' : ''}`}>
    <a className="staff-skip" href="#staff-main-content">Skip to workspace content</a>
    <aside className="staff-sidebar">
      <Link to="/staff/dashboard" className="staff-brand" onClick={() => setOpen(false)}><img src="/images/editorial/logo-320.webp" alt="Elparaiso Hospitality" /><span>Elparaiso Hospitality</span></Link>
      <button type="button" className="staff-menu" aria-expanded={open} aria-controls="staff-navigation" onClick={() => setOpen(v => !v)}>{open ? <X size={20} /> : <Menu size={20} />} {open ? 'Close menu' : 'Menu'}</button>
      <nav id="staff-navigation" className={open ? 'is-open' : ''} aria-label="Staff navigation" onKeyDown={event => { if (event.key === 'Escape' && open) { setOpen(false); event.currentTarget.previousElementSibling.focus(); } }}>
        {navigation.map(([group, links]) => links.length > 0 && <div className="staff-nav-group" key={group}>
          <p>{group}</p>{links.map(([route, title, Icon]) => <NavLink end key={route} to={`/staff/${route}`} title={title} aria-label={title} onClick={() => setOpen(false)}><Icon size={18} aria-hidden="true" /><span>{title}</span></NavLink>)}
        </div>)}
      </nav>
      <div className="staff-profile"><span className="staff-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span><div><strong>{name}</strong><small>{user.is_superuser ? 'Administrator' : property?.role || 'Staff'}</small></div><button disabled={signingOut} onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button></div>
    </aside>
    <div className="staff-main">
      <header className="staff-topbar">
        <div><button type="button" className="staff-collapse" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="staff-navigation" aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button><strong>{current?.[1] || 'Staff workspace'}</strong></div>
        <div className="staff-top-actions"><label><span>Property</span><select aria-label="Property" value={property ? String(property.id) : ''} onChange={switchProperty} disabled={facilities.length < 2}>
          {facilities.length !== 1 && <option value="">{facilities.length ? 'All properties' : 'No assigned property'}</option>}
          {facilities.map(f => <option value={f.id} key={f.id}>{f.name}</option>)}
        </select></label><Link className="staff-public-link" to="/" aria-label="Open guest website" title="Open guest website"><ArrowUpRight size={18} /></Link></div>
      </header>
      <div className="staff-content" id="staff-main-content" tabIndex={-1}>
        {error && <p role="alert">{error}</p>}
        {current ? <Outlet key={property?.id || 'all'} context={{ user, property, canViewHotelSummary: hotel && (!property || facilities.filter(f => ['hotel', 'mixed'].includes(f.facility_type)).length === 1) }} /> : <section className="workspace-panel"><h1>Access unavailable</h1><p>Your current property or staff permissions do not include this section.</p><Link to="/staff/dashboard">Back to dashboard</Link></section>}
      </div>
    </div>
  </div>;
}
