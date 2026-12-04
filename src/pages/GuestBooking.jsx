import Directions from '../hospitality/Directions';
import { reservationSubmission } from '../utils/reservationSubmission';
import { isCurrentEvent } from '../utils/eventDates';
import { useNairobiToday } from '../hooks/useNairobiToday';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { customerRequest } from '../customer/customerApi';
import { todayInNairobi, nextStayDate } from '../utils/stayDates';
import { estimateBooking } from '../utils/bookingQuote';
import { facilityQuery, propertyPath } from '../hospitality/properties';
import SEO from '../components/SEO';
import BookingQuote from '../components/BookingQuote';
const emptyOptions = { facilities: [], rooms: [], packages: [], units: [], events: [], event_types: [] };
export default function GuestBooking({ initialService = 'hotel', embedded = false, companyMode = false, property }) {
  const today = useNairobiToday();
  const Container = embedded ? 'section' : 'main';
  const Heading = embedded ? 'h2' : 'h1';
  const [params] = useSearchParams();
  const submission = useRef(null);
  const sending = useRef(false);
  const requestedService = params.get('service');
  const allowedServices = ['conference', 'event',
    ...(!property || property.features.includes('hotel_rooms') ? ['hotel'] : []),
    ...(!property || property.features.includes('private_stays') ? ['airbnb'] : []),
  ];
  const [form, setForm] = useState(() => ({ service: allowedServices.includes(requestedService) ? requestedService : initialService, event: params.get('event') || '', event_type: '', event_name: '', facility: params.get('facility') || '', room_type: params.get('room_type') || '', unit: params.get('unit') || '', package: params.get('package') || '', occupancy: Number(params.get('adults')) > 1 ? '2' : '1', guests: params.get('adults') || '1', start_date: params.get('check_in') || todayInNairobi(), end_date: params.get('check_out') || '', add_accommodation: false, accommodation_guests: '1', accommodation_check_in: todayInNairobi(), accommodation_check_out: nextStayDate(todayInNairobi()) }));
  const [company, setCompany] = useState(companyMode), [options, setOptions] = useState(emptyOptions);
  const [result, setResult] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    customerRequest(facilityQuery('/api/customers/booking-options/', property), { signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return;
      const scopedFacility = data.facilities.find(item => item.code === property?.facilityCode);
      const currentEvents = (data.events || []).filter(event =>
        isCurrentEvent(event, today) && (!property || (scopedFacility && String(event.facility) === String(scopedFacility.id))));
      setOptions({ ...emptyOptions, ...data, events: currentEvents }); setError('');
      setForm(previous => {
        const old = property ? { ...previous, facility: String(data.facilities.find(item => item.code === property.facilityCode)?.id || '') } : previous;
        if (old.service === 'event') {
          const event = currentEvents.find(item => String(item.id) === old.event);
          return event ? { ...old, event_type: String(event.event_type), event_name: event.title, start_date: (event.start_date && event.start_date >= todayInNairobi() ? event.start_date : old.start_date), end_date: event.end_date || (event.start_date && event.start_date >= todayInNairobi() ? event.start_date : old.end_date) } : old.event ? { ...old, event: '', event_type: '', event_name: '' } : old;
        }
        const selected = old.service === 'hotel' ? data.rooms.find(r => String(r.id) === old.room_type || r.name === params.get('selection')) : old.service === 'airbnb' ? data.units.find(u => String(u.id) === old.unit || u.name === params.get('selection')) : data.packages.find(p => String(p.id) === old.package);
        return selected && (!property || String(selected.facility) === old.facility) ? { ...old, facility: String(selected.facility), ...(old.service === 'hotel' ? { room_type: String(selected.id) } : old.service === 'airbnb' ? { unit: String(selected.id) } : {}) } : old;
      });
    }).catch(e => { if (!controller.signal.aborted) setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision, params, today, property]);
  function update(key, value) { setForm(old => ({ ...old, [key]: value, ...(['service', 'facility'].includes(key) ? { room_type: '', unit: '', package: '' } : {}) })); }
  function input(key, extra = {}) { return { name: key, value: form[key], onChange: e => update(key, e.target.value), ...extra }; }
  const isEvent = form.service === 'event';
  const currentEvents = options.events.filter(event => isCurrentEvent(event, today));
  const quote = isEvent ? null : estimateBooking(form, options);
  const hotelStay = form.service === 'hotel' || (form.service === 'conference' && form.add_accommodation && (!property || property.features.includes('hotel_rooms')));
  const rooms = options.rooms.filter(r => (!property || String(r.facility) === form.facility) && (form.service === 'conference' || String(r.facility) === form.facility));
  const facilityOptions = options.facilities.filter(f => (!property || f.code === property.facilityCode) && (form.service === 'hotel' ? options.rooms.some(r => r.facility === f.id) : form.service === 'airbnb' ? options.units.some(u => u.facility === f.id) : isEvent ? (f.has_conference || ['hotel', 'mixed', 'conference'].includes(f.facility_type)) : options.packages.some(p => p.facility === f.id)));
  async function submit(event) {
    event.preventDefault(); if (sending.current || !facilityOptions.some(item => String(item.id) === form.facility)) return; if (!isEvent && !quote) { setError('Choose valid room/package options, occupancy, guest counts and dates to calculate your quote.'); return; }
    sending.current = true;
    setBusy(true); setError('');
    window.dispatchEvent(new CustomEvent('hotel:analytics', { detail: { event: 'booking-start', source: 'event-conference-form' } }));
    const contact = Object.fromEntries(new FormData(event.currentTarget));
    const data = { ...contact, service: form.service, facility: form.facility, guests: form.guests, start_date: form.start_date, end_date: form.end_date, occupancy: form.occupancy, company: company ? contact.company : '' };
    if (isEvent) { data.event = form.event || null; data.event_type = form.event_type || null; data.event_name = form.event_name; }
    if (form.service === 'hotel') data.room_type = form.room_type;
    if (form.service === 'airbnb') data.unit = form.unit;
    if (form.service === 'conference') {
      data.package = form.package;
      if (hotelStay) Object.assign(data, { room_type: form.room_type, accommodation_guests: form.accommodation_guests, accommodation_check_in: form.accommodation_check_in, accommodation_check_out: form.accommodation_check_out });
    }
    const payload = JSON.stringify(data);
    submission.current = reservationSubmission(submission.current, payload);
    data.submission_key = submission.current.key;
    // The server prices the selection again; the displayed estimate is never submitted as a price.
    try { setResult(await customerRequest(facilityQuery('/api/customers/guest-reservations/', property), { method: 'POST', body: JSON.stringify(data) })); } catch (e) { setError(e.message); } finally { sending.current = false; setBusy(false); }
  }
  return <Container className="section booking-page">{!embedded && <SEO noindex canonical={false} title={isEvent ? "Request an event" : "Request a conference"} description="Share your plans with the property team." />}<header className="booking-page-heading">{property && <span className="eyebrow">{property.name}</span>}<Heading>{isEvent ? "Plan an event" : "Plan your visit"}</Heading><p>{isEvent ? 'No account needed. Share your event plans and our team will prepare a tailored quotation.' : 'No account needed. Select your experience and see the estimate before sending your request.'}</p></header>{result ? <div className="booking-page-grid"><div className="portal-panel" role="status"><h2>Your request is with us.</h2>{(result.booking_code || result.reference) && <p>Request reference: {result.booking_code || result.reference}</p>}<p>{isEvent ? 'Your event request has been queued by email. Our team will confirm availability and prepare a tailored quotation.' : 'Your itemized quote has been queued by email. Our team will confirm availability.'}</p>{property && <Directions property={property} />}<Link to="/">Explore Elparaiso →</Link></div>{!isEvent && <BookingQuote quote={result.quote} />}</div> : <div className="booking-page-grid"><form className="portal-form portal-panel" onSubmit={submit}>
    {error && <p className="portal-alert" role="alert">{error}</p>}{loading && <p role="status">Loading booking options…</p>}{!loading && !options.facilities.length && <button type="button" onClick={() => { setLoading(true); setRevision(n => n + 1); }}>Retry booking options</button>}
    <fieldset><legend>01 · Choose your experience</legend><div className="portal-form-grid"><label>Experience<select {...input('service')}>{(!property || property.features.includes("hotel_rooms")) && <option value="hotel">Hotel stay</option>}{(!property || property.features.includes("private_stays")) && <option value="airbnb">Private stay</option>}<option value="conference">Conference</option><option value="event">Event / celebration</option></select></label><label>Facility<select {...input('facility')} required><option value="">Choose a facility</option>{facilityOptions.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label></div>
    {isEvent && <fieldset><legend>Your event</legend><label>Advertised event (optional)<select {...input('event')} onChange={e => { const event = currentEvents.find(item => String(item.id) === e.target.value); setForm(old => ({ ...old, event: e.target.value, event_type: event ? String(event.event_type) : '', event_name: event?.title || '', start_date: event?.start_date && event.start_date >= todayInNairobi() ? event.start_date : old.start_date, end_date: event?.end_date || (event?.start_date && event.start_date >= todayInNairobi() ? event.start_date : old.end_date) })); }}><option value="">Plan my own event</option>{currentEvents.map(event => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label><label>Event type<select {...input('event_type')} required disabled={Boolean(form.event)}><option value="">Choose an event type</option>{options.event_types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}</select></label><label>Event name / occasion<input {...input('event_name')} maxLength={180} required readOnly={Boolean(form.event)} /></label><p>Share your preferred dates and guest count below. Our team will prepare a quotation for your event.</p></fieldset>}
    {form.service === 'conference' && <label>Conference package<select {...input('package')} required><option value="">Select a package</option>{options.packages.filter(p => String(p.facility) === form.facility).map(p => <option key={p.id} value={p.id}>{p.duration === 'full' ? 'Full day' : 'Half day'} · KES {Number(p.price_per_guest).toLocaleString()}/guest/day</option>)}</select></label>}
    {form.service === 'airbnb' && <label>Airbnb room<select {...input('unit')} required><option value="">Select a room</option>{options.units.filter(u => String(u.facility) === form.facility).map(u => <option key={u.id} value={u.id}>{u.name} · up to {u.max_guests} guests · KES {Number(u.nightly_rate).toLocaleString()}/night</option>)}</select></label>}
    <div className="portal-form-grid"><label>Number of guests expected<input {...input('guests')} type="number" min="1" max="10000" required /></label><label>{(isEvent || form.service === 'conference') ? 'Event start date' : 'Arrival'}<input {...input('start_date')} type="date" min={todayInNairobi()} required /></label><label>{(isEvent || form.service === 'conference') ? 'Event end date (inclusive)' : 'Departure'}<input {...input('end_date')} type="date" min={(isEvent || form.service === 'conference') ? (form.start_date > todayInNairobi() ? form.start_date : todayInNairobi()) : nextStayDate(form.start_date)} required /></label></div>
    {form.service === 'conference' && <p>{property?.features.includes('private_stays') ? <Link to={propertyPath(property, 'restaurant')}>Ask the resort about catering</Link> : <Link to="/conference-meals">Request a meals quotation</Link>}</p>}
    {form.service === 'conference' && (!property || property.features.includes('hotel_rooms')) && <label className="booking-checkbox"><input type="checkbox" checked={form.add_accommodation} onChange={e => update('add_accommodation', e.target.checked)} /> Add optional hotel rooms for conference guests</label>}
    {hotelStay && <fieldset><legend>{form.service === 'conference' ? 'Optional guest accommodation' : 'Your hotel room arrangement'}</legend><label>Hotel room category<select {...input('room_type')} required><option value="">Select a hotel room</option>{rooms.map(r => <option key={r.id} value={r.id}>{r.name}{form.service === 'conference' ? ` · ${options.facilities.find(f => f.id === r.facility)?.name || 'Hotel'}` : ''}</option>)}</select></label><label>People per room<select {...input('occupancy')}><option value="1">One person · single occupancy</option><option value="2">Two people · double occupancy</option></select></label>{form.service === 'conference' && <><label>Guests requiring rooms<input {...input('accommodation_guests')} type="number" min="1" max={form.guests} required /></label><div className="portal-form-grid"><label>Accommodation arrival<input {...input('accommodation_check_in')} type="date" min={todayInNairobi()} required /></label><label>Accommodation departure<input {...input('accommodation_check_out')} type="date" min={nextStayDate(form.accommodation_check_in)} required /></label></div></>}<small>We calculate the number of rooms by dividing guests by people per room and rounding up. Each room uses the selected occupancy rate.</small></fieldset>}
    </fieldset><fieldset><legend>02 · Your contact details</legend><label>Booking for<select value={company ? 'company' : 'individual'} onChange={e => setCompany(e.target.value === 'company')}><option value="individual">Myself / family</option><option value="company">A company / organisation</option></select></label>{company && <label>Company name<input name="company" maxLength={180} required /></label>}<div className="portal-form-grid"><label>{company ? 'Contact person' : 'Full name'}<input name="name" autoComplete="name" maxLength={150} required /></label><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></label></div><label>Anything else we can arrange?<textarea defaultValue={params.has('children') || params.has('rooms') ? `Requested arrangement: ${params.get('adults') || '1'} adults, ${params.get('children') || '0'} children, ${params.get('rooms') || '1'} rooms. Please confirm the suitable room arrangement and child rates.` : ''} name="requirements" rows="4" maxLength={5000} placeholder={isEvent ? 'Catering, seating layout, decorations, equipment, accessibility or other arrangements' : 'Catering, meeting layout, accessibility or special requests'} /></label></fieldset>
    <p>Requests are subject to availability. A booking is confirmed when our team replies with confirmation.</p><button disabled={busy || loading || (!isEvent && !quote)}>{busy ? 'Sending request…' : isEvent ? 'Send event booking request →' : 'Send request & receive quote →'}</button><small>The property team receives your request.</small>
  </form><aside className="booking-quote-aside" aria-live="polite">{isEvent ? <section className="portal-panel"><h2>Your event, planned with you</h2><p>Tell us the occasion, preferred venue, dates, number of guests and any special arrangements. We’ll reply by email with availability and a tailored quotation.</p><p>Submitting a request does not confirm a reservation or take payment.</p></section> : <BookingQuote quote={quote} />}<p className="booking-email-note">{isEvent ? 'Your event details will be included in your acknowledgement email. No payment is taken here.' : 'Your selected experience and itemized estimate will be included in your email. No payment is taken here.'}</p></aside></div>}</Container>;
}
