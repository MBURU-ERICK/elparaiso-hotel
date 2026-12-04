import { CalendarDays, ChevronDown, Users } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import BookingQuote from '../components/BookingQuote';
import { useGallery } from '../hooks/useGallery';
import { accommodationPhotos } from './accommodationPhotos';
import { editorialPhoto, photoFor } from './cinematicScenes';
import Directions from './Directions';
import { EditorialImage } from './Frame';
import { hotel, hotelPhoto, propertyPath, resort } from './properties';

function subscribeToDesktop(notify) {
  const media = window.matchMedia('(min-width: 961px)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}
const desktopSnapshot = () => window.matchMedia('(min-width: 961px)').matches;
const serverSnapshot = () => false;
const format = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'UTC' });
const money = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });

function displayDate(value) {
  if (!value) return 'Choose a date';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Choose a date' : format.format(date);
}

export function ReservationMasthead({ property = hotel, selected, title = 'Request your stay', service = false }) {
  const isResort = property === resort;
  const { images } = useGallery({ facility: resort.galleryFacilityId, category: 'garden', enabled: isResort });
  const selectedPhoto = accommodationPhotos(selected)[0];
  const garden = editorialPhoto(photoFor(images, 'garden', 8));
  const image = isResort ? garden || (selectedPhoto && {
    src: selectedPhoto.image_url, alt: selectedPhoto.alt_text, width: 800, height: 600,
  }) : hotelPhoto;
  const description = service
    ? 'Tell us when you’d like to gather and what you have in mind. Our team will help you plan the details.'
    : 'Choose your dates and a place to settle in. We’ll reply with availability and a quotation.';

  return <section className="concierge-masthead" aria-labelledby="concierge-title">
    <div className="concierge-masthead-frame">
      <div className="concierge-masthead-copy">
        <Link className="concierge-property" to={propertyPath(property)}>{property.name} · Rumuruti</Link>
        <h1 id="concierge-title">{title}</h1>
        <p>{description}</p>
        {!service && <Link className="hr-text-link" to={propertyPath(property, isResort ? 'private-stays' : 'rooms')}>Explore accommodation</Link>}
      </div>
      <div className="concierge-masthead-media">
        {image && <EditorialImage image={image} priority sizes="(max-width: 680px) 100vw, 42vw" />}
      </div>
    </div>
  </section>;
}

export function ReservationSummary({ property, selected, form, nights, quote, result, step }) {
  const wide = useSyncExternalStore(subscribeToDesktop, desktopSnapshot, serverSnapshot);
  const lead = accommodationPhotos(selected)[0];
  const amount = result?.quote || quote;
  const amenities = Array.isArray(selected?.amenities) ? selected.amenities.filter(item => typeof item === 'string').slice(0, 3) : [];
  return <aside className="reservation-summary" aria-label="Reservation summary">
    <details open={wide || step >= 3}>
      <summary>
        <span><small>{property.name}</small><strong>{selected?.name || 'Your stay at a glance'}</strong></span>
        <span className="concierge-summary-total">{amount?.lines?.length ? `KES ${money.format(Number(amount.total))}` : ''}<ChevronDown size={18} aria-hidden="true" /></span>
      </summary>
      <div className="concierge-summary-body">
        {lead && <div className="concierge-summary-photo"><EditorialImage image={{
          src: lead.thumbnail_url || lead.image_url, fallbackSrc: lead.image_url, alt: lead.alt_text, width: 640, height: 480,
        }} /></div>}
        <dl className="concierge-itinerary">
          <div><dt><CalendarDays size={17} aria-hidden="true" /> Arrival</dt><dd>{displayDate(form.start_date)}</dd></div>
          <div><dt><CalendarDays size={17} aria-hidden="true" /> Departure</dt><dd>{displayDate(form.end_date)}</dd></div>
          <div><dt>Nights</dt><dd>{nights || '—'}</dd></div>
          <div><dt><Users size={17} aria-hidden="true" /> Guests</dt><dd>{form.guests} {Number(form.guests) === 1 ? 'adult' : 'adults'}{Number(form.children) > 0 ? `, ${form.children} ${Number(form.children) === 1 ? 'child' : 'children'}` : ''}</dd></div>
          <div><dt>Preferred {property === resort ? 'units' : 'rooms'}</dt><dd>{form.requested_rooms}</dd></div>
        </dl>
        {amenities.length > 0 && <p className="concierge-summary-amenities">{amenities.join(' · ')}</p>}
        <BookingQuote quote={amount} title={result?.quote ? 'Your returned quotation' : 'Your estimated quote'} />
        <p className="reservation-help">The team will confirm child pricing, requested arrangements and any additional charges.</p>
      </div>
    </details>
  </aside>;
}

export function ReservationReceipt({ property, selected, form, result, firstName }) {
  const reference = result.booking_code || result.reference;
  return <div className="concierge-receipt" role="status">
    <p>Thank you, {firstName}. {property.name} has received your booking request.</p>
    {reference && <p className="concierge-reference"><strong>Request reference: {reference}</strong></p>}
    <p>{selected?.name && `${selected.name} · `}{displayDate(form.start_date)} to {displayDate(form.end_date)}</p>
    <p>Look for a reply by email with availability and next steps. Your reservation is confirmed when the property team confirms it.</p>
    <div className="hr-actions">
      <Directions property={property} />
      <Link className="hr-text-link" to={propertyPath(property, 'contact')}>Contact {property.shortName}</Link>
      <Link className="hr-text-link" to="/account">Guest account</Link>
    </div>
  </div>;
}
