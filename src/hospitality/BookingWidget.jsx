import { useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { checkAvailability } from '../services/bookingApi';
import { nextStayDate, todayInNairobi } from '../utils/stayDates';
import { findProperty, hotel, properties } from './properties';

function subscribeToDateChange(notify) {
  const timer = window.setInterval(notify, 30000);
  window.addEventListener('focus', notify);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', notify);
  };
}

const noStaticDate = () => '';

export default function BookingWidget({ property }) {
  const navigate = useNavigate();
  const [destination, setDestination] = useState((property || hotel).slug);
  const [arrival, setArrival] = useState('');
  const [departure, setDeparture] = useState('');
  const [adults, setAdults] = useState('2');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const pending = useRef(false);
  const today = useSyncExternalStore(subscribeToDateChange, todayInNairobi, noStaticDate);
  const selected = findProperty(destination);
  async function submit(event) {
    event.preventDefault();
    if (pending.current || !selected.features.includes("hotel_rooms")) return;
    if (arrival < todayInNairobi() || departure <= arrival) {
      setError('Choose today or a future arrival date and a later departure date.');
      return;
    }
    const data = new FormData(event.currentTarget);
    const location = `/${selected.slug}/reservations?${new URLSearchParams(data)}`;
    pending.current = true;
    setChecking(true);
    let availability;
    try {
      const result = await checkAvailability(arrival, departure, selected.facilityCode);
      if (Array.isArray(result?.room_types)) availability = result.room_types;
    } catch {
      // The request workflow remains available when the live check fails.
    } finally {
      pending.current = false;
      setChecking(false);
    }
    navigate(location, { state: { staySearch: { arrival, departure, availability } } });
  }
  return <section className="hr-booking-band" id="reserve">
    <div className="hr-wrap">
      <div className="hr-section-heading"><h2>Plan your stay</h2><p>{property ? `Arrange a visit to ${property.name}.` : "Choose a property and your travel dates to get started."}</p></div>
      <form className="hr-booking-widget" onSubmit={submit} aria-busy={checking}>
        {property ? <input type="hidden" name="property" value={property.slug} /> : <label>Property<select disabled={checking} name="property" value={destination} onChange={event => { setDestination(event.target.value); setError(''); }}>{properties.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>}
        <label>Arrival<input disabled={checking} required type="date" name="check_in" min={today || undefined} value={arrival} onChange={event => {
          const value = event.target.value;
          setArrival(value);
          if (departure <= value) setDeparture('');
          setError('');
        }} /></label>
        <label>Departure<input disabled={checking} required type="date" name="check_out" min={nextStayDate(arrival >= today ? arrival : today) || undefined} value={departure} onChange={event => { setDeparture(event.target.value); setError(''); }} /></label>
        <label>Adults<input disabled={checking} required type="number" name="adults" min="1" max="100" value={adults} onChange={event => setAdults(event.target.value)} /></label>
        {selected.features.includes("hotel_rooms") ? <button className="hr-button" type="submit" disabled={checking}>{checking ? "Checking availability…" : "Check availability"} <ArrowUpRight size={16} aria-hidden="true" /></button>
          : <Link className="hr-button" to={`/${destination}/reservations?${new URLSearchParams({ property: destination, adults, ...(arrival && { check_in: arrival }), ...(departure && { check_out: departure }) })}`}>{selected.bookingLabel} <ArrowUpRight size={16} aria-hidden="true" /></Link>}
      </form>
      {checking && <p className="hr-visually-hidden" role="status">Checking live room availability.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  </section>;
}
