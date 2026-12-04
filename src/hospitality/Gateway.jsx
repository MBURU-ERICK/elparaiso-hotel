import Directions from './Directions';
import { ArrowUpRight } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useGallery } from '../hooks/useGallery';
import ResortGardenPhoto from './ResortGardenPhoto';
import CinematicHero from './CinematicHero';
import { editorialPhoto, photoFor } from './cinematicScenes';
import EditorialCard from './EditorialCard';
import BookingWidget from './BookingWidget';
import { Action, EditorialImage } from './Frame';
import { bookingPath, diningPhoto, hotel, hotelPhoto, properties, propertyPath, resort } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

const GalleryMoment = lazy(() => import('./GalleryMoment'));

function DestinationPanel({ property, facility, cover = property.image }) {
  const path = propertyPath(property);
  return <article className="hr-destination">
    <Link className={`hr-destination-image${cover ? '' : ' hr-destination-image--type'}`} to={path} aria-label={`Explore ${property.name}`}>
      {cover
        ? <EditorialImage image={cover} sizes="(max-width: 650px) 92vw, (max-width: 1540px) 46vw, 700px" />
        : <><span aria-hidden="true">{property.shortName}{' '}<small>{property.kind}</small></span><ResortGardenPhoto facility={facility} className="hr-destination-live-photo" /></>}
    </Link>
    <div className="hr-destination-copy">
      <p className="hr-kicker">{property.location}</p>
      <h2><Link to={path}>{property.name}</Link></h2>
      <p>{property.introduction}</p>
      <div className="hr-actions"><Action to={path}>Explore {property.shortName}</Action><Link className="hr-text-link" to={bookingPath(property)}>{property.bookingLabel}</Link></div>
      <Directions property={property} />
    </div>
  </article>;
}

function RoomPreview({ room, property = hotel }) {
  const path = propertyPath(property, property === resort ? `private-stays/${room.id}` : `rooms/${room.id}`);
  const image = room.image_url || room.images?.[0]?.image_url || room.images?.[0];
  const rate = Number(room.nightly_rate);
  const reservation = `${bookingPath(property)}&${property === resort ? 'unit' : 'room_type'}=${room.id}`;
  const capacity = room.max_occupancy || room.max_guests;
  const amenities = Array.isArray(room.amenities) ? room.amenities.filter(item => typeof item === 'string') : [];
  return <article className="hr-featured-room">
    <EditorialCard title={room.name} to={path} action="View accommodation details" variant="accommodation"
      image={typeof image === 'string' ? { src: image, alt: room.name, width: 800, height: 600 } : undefined} />
    <div className="hr-room-facts">
      {capacity && <p>Up to {capacity} guests</p>}
      {!!amenities.length && <p>{amenities.slice(0, 3).join(' · ')}</p>}
      {Number.isFinite(rate) && rate > 0 && <p>KES {rate.toLocaleString('en-KE')} / night{property === hotel ? ", single occupancy" : ""}</p>}
      <Link className="hr-text-link" to={reservation}>{property.bookingLabel}</Link>
    </div>
  </article>;
}

function GalleryPreview({ facility }) {
  const { images } = useGallery({ facility, category: "rooms", featured: true });
  const photos = [...new Map(images.filter(photo => photo.image_url).map(photo => [photo.image_url, photo])).values()].slice(0, 3);
  if (!photos.length) return null;
  const [lead, ...supporting] = photos;
  return <>
    <Suspense fallback={<div className="hr-photo-moment" />}>
      <GalleryMoment key={lead.id} photo={lead} />
    </Suspense>
    {supporting.length > 0 && <section className="hr-wrap hr-section hr-photo-preview">
      <div><h2>Through the lens</h2><Action to={propertyPath(hotel, 'gallery')} variant="outline">View the hotel gallery</Action></div>
      {supporting.map(photo => <Link key={photo.id} to={propertyPath(hotel, 'gallery')}>
        <img src={photo.thumbnail_url || photo.image_url} alt={photo.alt_text || photo.title} width="640" height="480" loading="lazy" decoding="async" />
      </Link>)}
    </section>}
  </>;
}

export default function Gateway() {
  const { rooms, data, error, retry } = useHotelCatalogue();
  const privateStays = useHotelCatalogue(resort);
  const { images } = useGallery({ facility: hotel.galleryFacilityId });
  const conferencePhoto = editorialPhoto(photoFor(images, 'conference'));
  return <main className="hr-page hr-gateway hr-cinematic">
    <SEO title="Elparaiso Hotel & Caanan Resort" description="Explore Elparaiso Hotel in Rumuruti, discover Caanan Resort, and plan your next stay." brandTitle="Elparaiso Hotel & Caanan Resort" image={hotelPhoto.src} imageAlt={hotelPhoto.alt} />
    <CinematicHero name="Elparaiso Hospitality · Laikipia"
      title="Two places to feel at home."
      copy="Discover Elparaiso Hotel and Caanan Resort, two distinct stays in Rumuruti."
      image={hotelPhoto} reserve="#reserve" reserveLabel="Plan your stay" discover="#properties" discoverLabel="Explore both properties" />
    <section className="hr-wrap hr-section hr-destination-chapter" id="properties">
      <div className="hr-section-heading"><h2>Two destinations</h2></div>
      <div className="hr-opening-grid" id="destinations">{properties.map(property => <DestinationPanel key={property.slug} property={property} cover={property === hotel ? editorialPhoto(photoFor(images, 'rooms')) || hotelPhoto : undefined} facility={property === resort ? resort.galleryFacilityId : undefined} />)}</div>
    </section>
    <BookingWidget />
    <section className="hr-wrap hr-section hr-hospitality-intro">
      <h2>Come for the night.<br /><em>Stay for the day.</em></h2>
      <div><p>Come to Elparaiso Hotel for a room, a meal or a gathering in Laikipia. Our team can help you plan your dates, group size and accommodation.</p><Link className="hr-text-link" to="/about">About Elparaiso <ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    </section>
    <section className="hr-sand"><div className="hr-wrap hr-section">
      <div className="hr-section-heading"><div><h2>Rooms in Rumuruti</h2><p>{hotel.name}</p></div><Action to={propertyPath(hotel, 'stay')} variant="outline">Explore accommodation</Action></div>
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving room options" />}
      {error && <div className="hr-state" role="status"><p>Current room information could not be refreshed.</p><button className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
      {data && !rooms.length && <p>No rooms are currently listed online.</p>}
      <div className="hr-featured-rooms">{rooms.slice(0, 2).map(room => <RoomPreview key={room.id} room={room} />)}</div>
    </div></section>
    <section className="hr-wrap hr-section hr-resort-accommodation">
      <div className="hr-section-heading"><div><p className="hr-kicker">Caanan Resort</p><h2>Private stays</h2></div><Action to={propertyPath(resort, 'private-stays')} variant="outline">Explore private stays</Action></div>
      {privateStays.error && <p role="status">Current private stay listings could not be refreshed. <button className="hr-button hr-button--outline" onClick={privateStays.retry}>Try again</button></p>}
      {!privateStays.data && !privateStays.error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving private stays" />}
      {privateStays.data && !privateStays.units.length && <p>No private stays are currently listed online.</p>}
      <div className="hr-featured-rooms">{privateStays.units.slice(0, 2).map(unit => <RoomPreview key={unit.id} property={resort} room={unit} />)}</div>
    </section>
    <section className="hr-wrap hr-section hr-split hr-table-editorial">
      <div className="hr-split-image"><EditorialImage image={diningPhoto} sizes="(max-width: 760px) 92vw, 50vw" /></div>
      <div className="hr-split-copy"><p className="hr-kicker">At Elparaiso Hotel</p><h2>A table for your visit</h2><p>Come for a meal, arrange dining for your group, or speak with the team about a meeting or celebration.</p>
        <nav className="hr-editorial-links" aria-label="Elparaiso experiences">
          <Link to={propertyPath(hotel, 'dining')}>Restaurant and dining <ArrowUpRight size={16} aria-hidden="true" /></Link>
          <Link to={propertyPath(hotel, 'bar-lounge')}>Bar and lounge <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </nav>
      </div>
    </section>
    <section className="hr-conference-chapter"><div className="hr-wrap hr-section hr-split">
      <h2>Bring your people together</h2>
      <div className="hr-editorial-links">
        <EditorialCard title="Elparaiso Hotel conference hall" copy="Make space for your next meeting in Rumuruti." image={conferencePhoto} to={propertyPath(hotel, 'conference')} action="Plan a conference" variant="landscape" />
        <Link to={propertyPath(resort, 'conference')}>Caanan Resort conferences <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div></section>
    <section className="hr-resort-chapter"><div className="hr-wrap hr-section hr-split">
      <div><p className="hr-kicker">Caanan Resort</p><h2>A day in the garden</h2>
        <ResortGardenPhoto facility={resort.galleryFacilityId} className="hr-resort-garden-image" /></div>
      <div className="hr-editorial-links">
        <Link to={propertyPath(resort, 'garden')}>Garden <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'kids-zone')}>Kids Zone <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'restaurant')}>Dining at Caanan Resort <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'gallery')}>Resort gallery <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div></section>
    <GalleryPreview facility={hotel.galleryFacilityId} />
    <section className="hr-gateway-close">
      <div className="hr-wrap hr-section">
        <h2>Plan your next visit</h2>
        <div className="hr-actions"><Action to={bookingPath(hotel)} variant="light">Reserve at Elparaiso Hotel</Action><Action to={bookingPath(resort)} variant="outline-light">Reserve at Caanan Resort</Action><Action to="/contact" variant="outline-light">Send an enquiry</Action></div>
      </div>
    </section>
  </main>;
}
