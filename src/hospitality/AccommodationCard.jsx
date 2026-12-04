import { useState } from 'react';
import { Expand } from 'lucide-react';
import { Link } from 'react-router-dom';
import HospitalityImage from '../components/HospitalityImage';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import { Action } from './Frame';
import { accommodationBooking, accommodationPath, accommodationPhotos } from './accommodationPhotos';
import { resort } from './properties';
import './accommodation-card.css';

export function AccommodationPhotography({ accommodation, property, detail = false }) {
  const [opened, setOpened] = useState(null);
  const photos = accommodationPhotos(accommodation);
  if (!photos.length) return <div className="stay-card-unpictured">Photographs unavailable</div>;
  const shown = detail ? photos.slice(0, 3) : photos.slice(0, 1);

  return <div className={`stay-card-photos${shown.length > 1 ? ' stay-card-sequence' : ''}`}>
    {shown.map((photo, index) => <button className="stay-card-photo" key={photo.id} type="button" aria-haspopup="dialog"
      aria-label={`View photograph ${index + 1} of ${accommodation.name}`} onClick={() => setOpened(index)}>
      <HospitalityImage src={detail && index === 0 ? photo.image_url : photo.thumbnail_url || photo.image_url}
        fallbackSrc={detail && index === 0 ? photo.thumbnail_url : photo.image_url} alt={photo.alt_text} />
      {index === 0 && <span className="stay-card-photo-icon"><Expand size={17} aria-hidden="true" />{photos.length > 1 && photos.length}</span>}
    </button>)}
    {opened !== null && <GalleryLightbox propertyName={property.name} images={photos} initialIndex={opened} onClose={() => setOpened(null)} />}
  </div>;
}

export default function AccommodationCard({ property, accommodation, search, compact = false, detail = false, favourite, children }) {
  const privateStay = property === resort;
  const rate = Number(accommodation.nightly_rate);
  const doubleRate = Number(accommodation.double_occupancy_rate);
  const capacity = accommodation.max_occupancy || accommodation.max_guests;
  const amenities = Array.isArray(accommodation.amenities) ? accommodation.amenities.filter(item => typeof item === 'string') : [];
  const path = accommodationPath(property, accommodation);
  const Heading = detail ? 'h2' : 'h3';
  return <article className={`stay-card${compact ? ' stay-card--compact' : ''}${detail ? ' stay-card--detail' : ''}`}>
    <AccommodationPhotography key={accommodation.id} accommodation={accommodation} property={property} detail={detail} />
    <div className="stay-card-copy">
      <p className="stay-card-type">{privateStay ? 'Private accommodation' : 'Hotel accommodation'}{capacity ? ` · Up to ${capacity} guests` : ''}</p>
      <div className="hr-room-name"><Heading>{detail ? 'Your accommodation' : accommodation.name}</Heading>{favourite}</div>
      {!compact && accommodation.description && <p>{accommodation.description}</p>}
      {amenities.length > 0 && <ul className="hr-amenities">{(detail ? amenities : amenities.slice(0, compact ? 2 : 4)).map(item => <li key={item}>{item}</li>)}</ul>}
      {children}
      <div className="stay-card-price">
        <p>{rate > 0 ? <>KES {rate.toLocaleString('en-KE')} <small>{privateStay ? 'per night' : 'per night · single occupancy'}</small></> : 'Rate on request'}</p>
        {!compact && doubleRate > 0 && <p>KES {doubleRate.toLocaleString('en-KE')} <small>per night · double occupancy</small></p>}
      </div>
      <div className="hr-actions">
        <Action to={accommodationBooking(property, accommodation, search)}>{privateStay ? 'Request this stay' : 'Request this room'}</Action>
        {!detail && <Link className="hr-text-link" to={search ? `${path}?${new URLSearchParams(search)}` : path}>{privateStay ? 'View stay details' : 'View room details'}</Link>}
      </div>
    </div>
  </article>;
}
