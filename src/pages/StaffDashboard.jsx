import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight, BedDouble, CalendarDays, FolderOpen, Inbox, Star, Wallet } from 'lucide-react';
import { staffApi } from '../services/staffApi';
import { customerRequest } from '../customer/customerApi';
import { staffResource } from '../resources/api';
import { useNairobiToday } from '../hooks/useNairobiToday';
import { scopedPage } from '../staff/scope';
import '../styles/staff.css';

const bookingBase = '/api/customers/staff/guest-reservations/';
const money = amount => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(amount);

export default function StaffDashboard() {
  const { user, property, canViewHotelSummary } = useOutletContext();
  const today = useNairobiToday();
  const [date, setDate] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const can = action => (property ? [property] : user.facilities || []).some(facility => facility.actions?.includes(action));
  const canView = can('view');
  const canManage = can('manage');
  const canUseInboxAggregate = !property || user.facilities.length === 1;
  const scope = property?.code ? '&property=' + encodeURIComponent(property.code) : '';

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const requests = {
      bookings: canView && scopedPage(customerRequest, bookingBase + '?scope=active', row => !property || row.facility === property.id, 1, Infinity, signal),
      inbox: canView && canUseInboxAggregate && customerRequest(bookingBase + 'overview/', { signal }),
      hotel: canViewHotelSummary && staffApi.dashboard(signal),
      reviews: canManage && (!property || scope) && customerRequest('/api/customers/staff/feedback/?status=pending' + scope, { signal }),
      resources: canView && (!property || scope) && staffResource('?status=published' + scope, { signal }),
    };
    const enabled = Object.entries(requests).filter(([, request]) => request);
    Promise.allSettled(enabled.map(([, request]) => request)).then(results => {
      if (signal.aborted) return;
      const entries = results.map((result, index) => [enabled[index][0], result]);
      setState({
        attempt,
        data: Object.fromEntries(entries.filter(([, result]) => result.status === 'fulfilled').map(([key, result]) => [key, result.value])),
        errors: entries.filter(([, result]) => result.status === 'rejected').map(([key, result]) => [key, result.reason.message]),
      });
    });
    return () => controller.abort();
  }, [attempt, canView, canManage, canViewHotelSummary, canUseInboxAggregate, property, scope]);

  const data = state?.attempt === attempt ? state.data : null;
  const rows = data?.bookings?.results;
  const day = date || today;
  const accepted = rows?.filter(row => row.accepted_at && ['confirmed', 'checked_in'].includes(row.status));
  const stays = accepted?.filter(row => ['hotel', 'airbnb'].includes(row.service));
  const conferences = accepted?.filter(row => row.service === 'conference' && row.start_date >= day).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const stats = [
    [Inbox, 'New booking requests', rows?.filter(row => row.status === 'new').length, '/staff/customers?status=new'],
    [CalendarDays, 'Confirmed guest reservations', accepted?.filter(row => row.status === 'confirmed').length, '/staff/guest-reservations?status=confirmed'],
    [BedDouble, 'Guest stays arriving', stays?.filter(row => row.status === 'confirmed' && row.start_date === day).length, '/staff/guest-reservations'],
    [BedDouble, 'Guest stays departing', stays?.filter(row => row.status === 'checked_in' && row.end_date === day).length, '/staff/guest-reservations'],
    [CalendarDays, 'Upcoming conferences', !property || property.has_conference ? conferences?.length : null, '/staff/guest-reservations?service=conference'],
    [Star, 'Feedback awaiting moderation', data?.reviews?.count, '/staff/reviews'],
    [FolderOpen, 'Published resources', data?.resources?.count, '/staff/resources'],
    [Wallet, 'Unpaid guest invoices', data?.inbox?.outstanding == null ? null : data.inbox.unpaid_invoices, '/staff/customers'],
  ].filter(([, , count]) => count != null);
  const hotel = data?.hotel?.summary;

  return <main className="operations-home">
    <header className="workspace-page-heading"><div><h1>Operations overview</h1><p>{property?.name || 'Assigned properties'} · {new Intl.DateTimeFormat('en-KE', { dateStyle: 'full', timeZone: 'Africa/Nairobi' }).format(new Date())}</p></div>
      {canView && <Link className="portal-button" to="/staff/customers">Open booking inbox <ArrowUpRight size={17} /></Link>}
    </header>
    {!canView && <section className="workspace-panel"><h2>No assigned property</h2><p>An administrator can assign you to a property.</p></section>}
    {!data && <div className="operations-skeleton" role="status">Loading operations…</div>}
    {data && state.errors.length > 0 && <div role="alert" className="portal-alert"><h2>Some operations could not be loaded</h2><ul>{state.errors.map(([source, message]) => <li key={source}>{source}: {message}</li>)}</ul><button onClick={() => setAttempt(n => n + 1)}>Retry</button></div>}
    {canView && <label className="workspace-search">Arrivals and departures date<input type="date" value={day} onChange={event => setDate(event.target.value)} /></label>}
    {stats.length > 0 && <section className="operations-stats" aria-label="Operations totals">{stats.map(([Icon, title, value, to]) => <Link className="operations-stat" key={title} to={to}><Icon size={18} aria-hidden="true" /><strong>{value}</strong><p>{title}</p></Link>)}</section>}
    {hotel && <section className="workspace-panel"><div className="workspace-panel-heading"><h2>Hotel room inventory today</h2><Link to="/staff/rooms">Manage hotel rooms</Link></div><p>{hotel.occupied_rooms} occupied · {hotel.available_rooms} available out of {hotel.total_rooms} in-service rooms</p><p>{hotel.arrivals_today} arrivals due · {hotel.departures_today} departures due</p>{hotel.booked_accommodation_value != null && <p>{money(hotel.booked_accommodation_value)} in booked hotel accommodation across reservation dates</p>}</section>}
    {data?.inbox?.outstanding != null && <section className="workspace-panel"><h2>Payment follow-up</h2><p>{money(data.inbox.outstanding)} outstanding on issued guest invoices across your payment assignments.</p></section>}
    {conferences && (!property || property.has_conference) && <section className="workspace-panel"><div className="workspace-panel-heading"><h2>Upcoming conferences</h2><Link to="/staff/guest-reservations?service=conference">View conference bookings</Link></div>{conferences.length === 0 && <p>No accepted conferences from the selected date.</p>}{conferences.slice(0, 8).map(row => <Link className="operations-booking-row" key={row.id} to={`/staff/guest-reservations?request=${row.id}`}><div><strong>{row.company || row.name}</strong><p>{row.start_date} · {row.guests} guests</p></div><ArrowUpRight size={16} aria-hidden="true" /></Link>)}</section>}
    {rows && <section className="workspace-panel"><div className="workspace-panel-heading"><h2>Recent active requests</h2><Link to="/staff/customers">View booking inbox</Link></div>{rows.length === 0 && <p>No active requests for this scope.</p>}{rows.slice(0, 6).map(row => <Link className="operations-booking-row" key={row.id} to={`/staff/customers?request=${row.id}`}><div><strong>{row.company || row.name}</strong><p>{row.selection || row.service} · {row.start_date}</p></div><span className={`booking-status status-${row.status}`}>{row.status.replaceAll('_', ' ')}</span></Link>)}</section>}
  </main>;
}
