import '../styles/staff-refresh.css';
import '../styles/staff-workspace.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, BedDouble, DoorOpen, Building2, Images, Users, Wallet, LogOut, Menu, X, ArrowUpRight, PanelLeftClose, PanelLeftOpen, Star, CalendarDays, FolderOpen, Inbox, Settings, ChevronDown, ChevronRight, CircleUserRound, Search } from 'lucide-react';
import { staffApi } from '../services/staffApi';
import { propertyCode } from '../staff/scope';

const groups = [
  ['Workspace', [['dashboard', 'Overview', LayoutDashboard]]],
  ['Reservations', [
    ['customers', 'Booking inbox', Inbox, 'view'],
    ['guest-reservations', 'All bookings', CalendarDays, 'view'],
    ['reservations', 'Hotel reservations', BedDouble, 'hotel'],
    ['airbnb', 'Private stays', Building2, 'private'],
    ['guest-reservations?service=conference', 'Conference bookings', CalendarDays, 'conference'],
  ]],
  ['Operations', [
    ['rooms', 'Hotel rooms', DoorOpen, 'hotel'],
    ['airbnb/rooms', 'Private accommodation', DoorOpen, 'private'],
    ['packages', 'Conference packages', CalendarDays, 'conference'],
    ['room-categories', 'Room categories and rates', BedDouble, 'hotelAdmin'],
    ['reconciliation', 'Payments', Wallet, 'payments_manage'],
  ]],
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
  const drawer = useRef(null);
  const [open, setOpen] = useState(false);
  const [closedGroups, setClosedGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [selection, setSelection] = useState(() => sessionStorage.getItem('staff-property') || '');
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const { pathname, search: routeSearch } = useLocation();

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
    const expired = () => navigate('/staff/login', { replace: true, state: { expired: true, returnTo: pathname + routeSearch } });
    window.addEventListener('staff-session-expired', expired);
    return () => window.removeEventListener('staff-session-expired', expired);
  }, [navigate, pathname, routeSearch]);

  async function logout() {
    if (signingOut || !window.dispatchEvent(new Event('staff-property-change', { cancelable: true }))) return;
    setSigningOut(true);
    try { await staffApi.logout(); navigate('/staff/login', { replace: true }); }
    catch (err) { setError(err.message); setSigningOut(false); }
  }

  const facilities = user?.facilities || [];
  const selected = facilities.find(f => String(f.id) === selection) || (facilities.length === 1 ? facilities[0] : null);
  const property = useMemo(() => selected ? { ...selected, code: propertyCode(selected) } : null, [selected]);

  if (signInRequired) return <Navigate to="/staff/login" replace state={{ returnTo: pathname + routeSearch }} />;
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
  const links = navigation.flatMap(([, items]) => items);
  const current = links.find(([route]) => pathname + routeSearch === `/staff/${route}`)
    || links.find(([route]) => pathname === `/staff/${route}`)
    || links.find(([route]) => route === 'resources' && pathname.startsWith('/staff/resources/'));
  const name = user.first_name || user.username;

  function switchProperty(event) {
    if (!window.dispatchEvent(new Event('staff-property-change', { cancelable: true }))) return;
    setSelection(event.target.value);
    sessionStorage.setItem('staff-property', event.target.value);
    navigate(pathname.startsWith('/staff/resources/') ? '/staff/resources' : pathname + routeSearch, { replace: true });
  }

  function closeDrawer() {
    drawer.current?.close();
    setOpen(false);
  }

  const propertyPicker = label => <select aria-label={label} value={property ? String(property.id) : ''} onChange={switchProperty} disabled={facilities.length < 2}>
    {facilities.length !== 1 && <option value="">{facilities.length ? 'All properties' : 'No assigned property'}</option>}
    {facilities.map(f => <option value={f.id} key={f.id}>{f.name}</option>)}
  </select>;
  const brand = <Link to="/staff/dashboard" className="staff-brand" onClick={closeDrawer}>
    <span className="staff-brand-mark"><Building2 size={20} aria-hidden="true" /></span>
    <span className="staff-brand-name">Elparaiso<strong>Hospitality</strong></span>
  </Link>;
  const profile = <div className="staff-profile">
    <span className="staff-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
    <div><Link to="/staff/profile" onClick={closeDrawer}>{name}</Link><small>{user.is_superuser ? 'Administrator' : property?.role || 'Staff'}</small></div>
    <button disabled={signingOut} onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
  </div>;
  function renderNavigation(mobile) {
    return <nav id={mobile ? 'staff-mobile-links' : 'staff-navigation'} className="staff-nav" aria-label="Staff navigation">
      {navigation.map(([group, items]) => {
        const expanded = !closedGroups.includes(group);
        return items.length > 0 && <div className="staff-nav-group" key={group}>
          <button type="button" className="staff-group-toggle" aria-expanded={expanded}
            onClick={() => setClosedGroups(previous => expanded ? [...previous, group] : previous.filter(value => value !== group))}>
            {group}<ChevronDown size={14} aria-hidden="true" />
          </button>
          <div className={expanded ? 'staff-group-links' : 'staff-group-links is-closed'}>
            {items.map(([route, title, Icon]) => {
              const activeLink = current?.[0] === route;
              return <Link key={route} to={`/staff/${route}`} title={title} aria-label={title}
                aria-current={activeLink ? 'page' : undefined} className={activeLink ? 'active' : undefined}
                onClick={closeDrawer}><Icon size={17} aria-hidden="true" /><span>{title}</span></Link>;
            })}
          </div>
        </div>;
      })}
    </nav>;
  }

  return <div className={`staff-workspace${collapsed ? ' staff-collapsed' : ''}`} onClickCapture={event => {
      const link = event.target.closest('a[href^="/staff/"]');
      if (link && !window.dispatchEvent(new Event('staff-property-change', { cancelable: true }))) {
        event.preventDefault();
        event.stopPropagation();
      }
    }}>
    <a className="staff-skip" href="#staff-main-content">Skip to workspace content</a>
    <aside className="staff-sidebar staff-desktop-sidebar">
      {brand}
      <label className="staff-side-property"><span>Property</span>{propertyPicker('Sidebar property')}</label>
      {renderNavigation(false)}
      {profile}
    </aside>
    <dialog className="staff-drawer staff-sidebar" ref={drawer} aria-label="Staff navigation drawer" onClose={() => setOpen(false)}>
      <div className="staff-drawer-heading">{brand}<button type="button" onClick={closeDrawer} aria-label="Close menu"><X size={20} /></button></div>
      <label className="staff-side-property"><span>Property</span>{propertyPicker('Drawer property')}</label>
      {open && renderNavigation(true)}
      {profile}
    </dialog>
    <div className="staff-main">
      <header className="staff-topbar">
        <div>
          <button type="button" className="staff-menu" aria-label="Menu" aria-expanded={open}
            onClick={() => { drawer.current?.showModal(); setOpen(true); }}><Menu size={20} /></button>
          <button type="button" className="staff-collapse" onClick={() => setCollapsed(value => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-controls="staff-navigation" aria-expanded={!collapsed}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
          <nav className="staff-crumb" aria-label="Breadcrumb"><Link to="/staff/dashboard">Workspace</Link><ChevronRight size={14} aria-hidden="true" /><strong>{current?.[1] || 'Staff workspace'}</strong></nav>
        </div>
        <div className="staff-top-actions">
          <details className="staff-header-menu"><summary aria-label="Find a staff page" title="Find a staff page"><Search size={18} /></summary>
            <div className="staff-popover"><label>Find a staff page<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
              {links.filter(([, title]) => title.toLowerCase().includes(search.trim().toLowerCase())).map(([route, title]) =>
                <Link key={route} to={`/staff/${route}`} onClick={event => { event.currentTarget.closest('details').open = false; setSearch(''); }}>{title}</Link>)}</div>
          </details>
          <label className="staff-top-property"><span>Property</span>{propertyPicker('Property')}</label>
          <details className="staff-header-menu"><summary aria-label="Staff profile" title="Staff profile"><CircleUserRound size={20} /></summary>
            <div className="staff-popover"><Link to="/staff/profile" onClick={event => { event.currentTarget.closest('details').open = false; }}>My profile</Link>
              <Link to="/" aria-label="Open guest website">Guest website <ArrowUpRight size={15} /></Link>
              <button type="button" disabled={signingOut} onClick={logout}>Sign out</button></div>
          </details>
        </div>
      </header>
      <div className="staff-content" id="staff-main-content" tabIndex={-1}>
        {error && <p role="alert">{error}</p>}
        {current ? <Outlet key={property?.id || 'all'} context={{ user, property, canViewHotelSummary: hotel && (!property || facilities.filter(f => ['hotel', 'mixed'].includes(f.facility_type)).length === 1) }} /> : <section className="workspace-panel"><h1>Access unavailable</h1><p>Your current property or staff permissions do not include this section.</p><Link to="/staff/dashboard">Back to dashboard</Link></section>}
      </div>
    </div>
  </div>;
}
