import Directions from './Directions';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useGallery } from '../hooks/useGallery';
import AccommodationCard from './AccommodationCard';
import { accommodationPhotos } from './accommodationPhotos';
import CinematicHero from './CinematicHero';
import { editorialPhoto, photoFor } from './cinematicScenes';
import EditorialCard from './EditorialCard';
import BookingWidget from './BookingWidget';
import { Action, EditorialImage } from './Frame';
import { bookingPath, diningPhoto, hotel, hotelPhoto, properties, propertyPath, resort } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

function DestinationPanel({ property, cover }) {
  const path = propertyPath(property);
  return <article className="hr-destination">
    <Link className="hr-destination-image" to={path} aria-label={`Explore ${property.name}`}>
      {cover ? <EditorialImage image={cover} sizes="(max-width: 760px) 92vw, 45vw" /> : <span>{property.name}</span>}
    </Link>
    <div className="hr-destination-copy">
      <p className="hr-kicker">{property.location}</p>
      <h3><Link to={path}>{property.name}</Link></h3>
      <p>{property.introduction}</p>
      <div className="hr-actions"><Action to={path}>Explore {property.shortName}</Action><Link className="hr-text-link" to={bookingPath(property)}>{property.bookingLabel}</Link></div>
    </div>
  </article>;
}

function GalleryPreview({ images }) {
  const photos = [
    [hotel, photoFor(images.hotel, 'restaurant')],
    [resort, images.resort.find(photo => photo.category === 'airbnb' && photo.id === 3)],
    [resort, images.resort.find(photo => photo.category === 'airbnb' && photo.id === 18)],
  ].filter(([, image]) => image);
  if (!photos.length) return null;
  return <section className="hr-wrap hr-section hr-home-journal">
    <div className="hr-section-heading"><h2>A closer look</h2></div>
    <div className="hr-home-journal-grid">{photos.map(([property, image]) =>
      <Link key={image.id} to={propertyPath(property, 'gallery')} aria-label={`Explore the ${property.name} gallery`}>
        <EditorialImage image={editorialPhoto(image, { thumbnail: true })} />
        <span>{property.name}<ArrowUpRight size={16} aria-hidden="true" /></span>
      </Link>)}</div>
  </section>;
}

export default function Gateway() {
  const { rooms, data, error, retry } = useHotelCatalogue();
  const privateStays = useHotelCatalogue(resort);
  const { images } = useGallery({ facility: hotel.galleryFacilityId });
  const { images: resortImages } = useGallery({ facility: resort.galleryFacilityId });
  const garden = editorialPhoto(photoFor(resortImages, 'garden', 8));
  const resortStay = editorialPhoto(photoFor(resortImages, 'airbnb', 17));
  const featuredPrivateStays = [...privateStays.units].sort((a, b) =>
    Number(Boolean(accommodationPhotos(b).length)) - Number(Boolean(accommodationPhotos(a).length))).slice(0, 2);
  const conferencePhoto = editorialPhoto(photoFor(images, 'conference'));
  return <main className="hr-page hr-gateway hr-cinematic">
    <SEO title="Elparaiso Hotel & Caanan Resort" description="Explore Elparaiso Hotel in Rumuruti, discover Caanan Resort, and plan your next stay." brandTitle="Elparaiso Hotel & Caanan Resort" image={hotelPhoto.src} imageAlt={hotelPhoto.alt} />
    <CinematicHero name="Rumuruti, Laikipia"
      title="Two destinations. One warm welcome."
      copy="A room and a good table at Elparaiso Hotel. Private stays and days outdoors at Caanan Resort."
      image={hotelPhoto} secondImage={garden}
      destinations={properties.map(property => ({ name: property.name, to: propertyPath(property) }))}
      reserve="#reserve" reserveLabel="Make a reservation" discover="#properties" discoverLabel="Explore our destinations" />
    <section className="hr-wrap hr-section hr-hospitality-intro">
      <h2>Make yourself<br /><em>at home in Rumuruti.</em></h2>
      <div><p>Whether you’re here on business, catching up over lunch or bringing the family for a few days away, we’ll help you find the right place to settle in.</p></div>
    </section>
    <section className="hr-wrap hr-section hr-destination-chapter" id="properties">
      <div className="hr-section-heading"><h2>Find your kind of stay</h2></div>
      <div className="hr-opening-grid" id="destinations">
        <DestinationPanel property={hotel} cover={editorialPhoto(photoFor(images, 'rooms', 10)) || hotelPhoto} />
        <DestinationPanel property={resort} cover={resortStay || garden} />
      </div>
    </section>
    <BookingWidget />
    <section className="hr-sand"><div className="hr-wrap hr-section">
      <div className="hr-section-heading"><div><h2>Rooms in Rumuruti</h2><p>{hotel.name}</p></div><Action to={propertyPath(hotel, 'stay')} variant="outline">Explore accommodation</Action></div>
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving room options" />}
      {error && <div className="hr-state" role="status"><p>Current room information could not be refreshed.</p><button className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
      {data && !rooms.length && <p>No rooms are currently listed online.</p>}
      <div className="hr-featured-rooms">{rooms.slice(0, 2).map(room => <AccommodationCard key={room.id} accommodation={room} property={hotel} compact />)}</div>
    </div></section>
    <section className="hr-wrap hr-section hr-resort-accommodation">
      <div className="hr-section-heading"><div><p className="hr-kicker">Caanan Resort</p><h2>Private stays</h2></div><Action to={propertyPath(resort, 'private-stays')} variant="outline">Explore private stays</Action></div>
      {privateStays.error && <p role="status">Current private stay listings could not be refreshed. <button className="hr-button hr-button--outline" onClick={privateStays.retry}>Try again</button></p>}
      {!privateStays.data && !privateStays.error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving private stays" />}
      {privateStays.data && !privateStays.units.length && <p>No private stays are currently listed online.</p>}
      <div className="hr-featured-rooms">{featuredPrivateStays.map(unit => <AccommodationCard key={unit.id} property={resort} accommodation={unit} compact />)}</div>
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
        {garden && <EditorialImage image={garden} className="hr-resort-garden-image" sizes="(max-width: 760px) 92vw, 44vw" />}</div>
      <div className="hr-editorial-links">
        <Link to={propertyPath(resort, 'garden')}>Garden <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'kids-zone')}>Kids Zone <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'restaurant')}>Dining at Caanan Resort <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <Link to={propertyPath(resort, 'gallery')}>Resort gallery <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div></section>
    <GalleryPreview images={{ hotel: images, resort: resortImages }} />
    <section className="hr-wrap hr-section hr-home-arrival">
      <h2>Find us in Rumuruti</h2>
      {properties.map(property => <div key={property.slug}><h3>{property.name}</h3><p>{property.address}</p><Directions property={property} /></div>)}
    </section>
    <section className="hr-gateway-close">
      <div className="hr-wrap hr-section">
        <h2>Plan your next visit</h2>
        <div className="hr-actions"><Action to={bookingPath(hotel)} variant="light">Reserve at Elparaiso Hotel</Action><Action to={bookingPath(resort)} variant="outline-light">Reserve at Caanan Resort</Action><Action to="/contact" variant="outline-light">Send an enquiry</Action></div>
      </div>
    </section>
  </main>;
}
