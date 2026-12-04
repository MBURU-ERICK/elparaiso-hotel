import { useState } from 'react';
import { Link } from 'react-router-dom';
import { hotel, propertyPath, resort } from '../hospitality/properties';
import { useCustomer } from './context';
import { usePortalResource } from './usePortalResource';
import { PortalState, Badge } from './PortalParts';

function Bookings() {
  const [page, setPage] = useState(1);
  const { data, loading, error, retry } = usePortalResource('bookings', page);
  return <section className="portal-panel portal-stay-history">
    <h2>Your stays</h2>
    <PortalState loading={loading} error={error} retry={retry} />
    {!loading && !error && data?.results.length === 0 && <p className="portal-empty">Your linked reservations will appear here.</p>}
    {data?.results.map(item => <article className="portal-row" key={item.id}>
      <div>
        <strong>{item.facility_name || (item.kind === 'hotel' ? 'Hotel accommodation' : 'Private accommodation')}</strong>
        <p><time dateTime={item.check_in}>{item.check_in}</time> to <time dateTime={item.check_out}>{item.check_out}</time></p>
        <small>Reservation reference {item.reference}</small>
      </div>
      <div>
        <Badge>{item.status}</Badge>
        {item.status === 'checked_out' && <Link to="/account/reviews">Review your stay</Link>}
      </div>
    </article>)}
    {(page > 1 || data?.next) && <nav className="portal-stay-pages" aria-label="Reservation pages">
      <button type="button" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)}>Previous</button>
      <span role="status">Page {page}</span>
      <button type="button" disabled={loading || !data?.next} onClick={() => setPage(value => value + 1)}>Next</button>
    </nav>}
  </section>;
}

export default function CustomerOverview() {
  const { user } = useCustomer();
  const firstName = user.name?.trim().split(/\s+/)[0];
  return <>
    <header className="portal-heading">
      <h1>{firstName ? `Welcome, ${firstName}` : 'Your guest account'}</h1>
      <p>Find your reservations, follow a quotation or review an invoice.</p>
    </header>
    {user.verified && <Bookings />}
    <nav className="portal-guest-links" aria-label="Guest services">
      <Link to="/account/requests">Requests and quotations</Link>
      <Link to="/account/invoices">Invoices</Link>
      <Link to={propertyPath(hotel, 'rooms')}>Rooms at Elparaiso</Link>
      <Link to={propertyPath(resort, 'private-stays')}>Private stays at Caanan</Link>
    </nav>
    {user.verified && !user.kra_pin && <p className="portal-notice">Need your KRA PIN on invoices? <Link to="/account/profile">Add it to your billing profile</Link>.</p>}
  </>;
}
