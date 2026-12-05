import { ReviewSection } from '../reviews/ReviewJournal';
import { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { useGallery } from '../hooks/useGallery';
import BookingWidget from './BookingWidget';
import CinematicHero from './CinematicHero';
import Directions from './Directions';
import { Action, EditorialImage } from './Frame';
import { curatedPhotos, editorialPhoto, photoFor } from './cinematicScenes';
import { bookingPath, diningPhoto, hotel, hotelPhoto, propertyPath } from './properties';
import useHotelCatalogue from './useHotelCatalogue';
import './property-story.css';

const stories = {
  'elparaiso-hotel': {
    title: 'A warm welcome in the heart of Laikipia.',
    intro: 'Settle into a room of your own, take your time over dinner, or bring colleagues together in Rumuruti. At Elparaiso, a stay can be as quiet or as sociable as you like.',
    chapters: [
      { route: 'rooms', category: 'rooms', title: 'A good night in Rumuruti', copy: 'Set down your bags and take a moment to settle in. Explore the room collection and choose the space that suits your stay.', action: 'Explore the rooms', layout: 'stay' },
      { route: 'restaurant', category: 'restaurant', title: 'An evening at our table', copy: 'Come for dinner, bring a group, or make a meal part of your stay at Elparaiso.', action: 'Discover the restaurant', layout: 'dining' },
      { route: 'bar-lounge', category: 'lounge', title: 'Stay for another conversation', copy: 'Find a seat in the bar or lounge and let the evening go on a little longer.', action: 'Visit the bar and lounge', layout: 'lounge' },
      { route: 'conference', category: 'conference', title: 'Bring the team together', copy: 'Tell us what you have in mind for your next meeting. The hotel team can help you plan around your date, group size and dining needs.', action: 'Plan a conference', layout: 'meeting' },
    ],
    invitation: 'Make Rumuruti your next stop.',
  },
  'caanan-resort': {
    title: 'Days that leave room for one another.',
    intro: 'Gather the family, make time for lunch and linger in the garden. Caanan is a place to spend the day together, with private stays when you want to make a night of it.',
    chapters: [
      { route: 'private-stays', category: 'airbnb', title: 'Somewhere to make your own', copy: 'Unpack and give everyone a little room. Browse the resort’s private stays and choose the accommodation that fits your visit.', action: 'Explore private stays', layout: 'stay' },
      { route: 'garden', category: 'garden', title: 'Take the day outside', copy: 'Find a moment in the garden and ask the resort team about planning your time outdoors.', action: 'Explore the garden', layout: 'garden' },
      { route: 'kids-zone', category: 'kids_zone', title: 'Time to play', copy: 'Make a family day of it. Explore the kids zone and plan a visit with something for the little ones.', action: 'Discover the kids zone', layout: 'family' },
      { route: 'restaurant', category: 'restaurant', title: 'Everyone around the table', copy: 'Make lunch the centre of the day, or talk to the restaurant team about dining together during your visit.', action: 'Explore resort dining', layout: 'dining' },
      { route: 'conference', category: 'conference', title: 'Get together at Caanan', copy: 'Bring colleagues or guests together and speak with the resort team about the conference facilities and your plans.', action: 'Enquire about conferences', layout: 'meeting' },
    ],
    invitation: 'Make a little more time for Caanan.',
  },
};

const localGallery = [
  { id: 'hotel-room-editorial', image_url: hotelPhoto.src, title: 'A room at Elparaiso Hotel', alt_text: hotelPhoto.alt, category: 'rooms' },
  { id: 'hotel-dining-editorial', image_url: diningPhoto.src, title: 'Dining at Elparaiso Hotel', alt_text: diningPhoto.alt, category: 'restaurant' },
];

function StoryPhoto({ image, className, sizes = '(max-width: 720px) 100vw, 65vw' }) {
  const [failed, setFailed] = useState('');
  if (!image || failed === image.src) return null;
  return <figure className={`story-photo ${className || ''}`}>
    <EditorialImage image={image} sizes={sizes} onError={() => setFailed(image.src)} />
  </figure>;
}

function Chapter({ property, entry, image, companion, inventory }) {
  return <section className={`story-chapter story-${entry.layout}${image ? ' story-has-photo' : ''}`} id={entry.route}>
    <StoryPhoto image={image} className="story-lead-photo" sizes={entry.layout === 'garden' ? '100vw' : undefined} />
    <div className="story-chapter-copy">
      <h2>{entry.title}</h2>
      <p>{entry.copy}</p>
      <Action to={propertyPath(property, entry.route)}>{entry.action}</Action>
      {inventory && <Link className="hr-text-link story-inventory" to={propertyPath(property, `${entry.route}/${inventory.id}`)}>{inventory.name}<ArrowUpRight size={17} aria-hidden="true" /></Link>}
    </div>
    <StoryPhoto image={companion} className="story-companion" sizes="(max-width: 720px) 55vw, 27vw" />
  </section>;
}

function PhotoJournal({ property, photos, loading, error, retry }) {
  const [active, setActive] = useState(null);
  const [failed, setFailed] = useState([]);
  const visible = photos.filter(photo => !failed.includes(photo.id));
  const index = visible.findIndex(photo => photo.id === active);

  return <section className="story-journal" aria-labelledby="photo-journal">
    <div className="story-journal-heading"><h2 id="photo-journal">Through our lens</h2>
      <Link className="hr-text-link" to={propertyPath(property, 'gallery')}>Browse the gallery<ArrowUpRight size={17} aria-hidden="true" /></Link></div>
    {visible.length > 0 && <div className="story-photo-spread">{visible.map(photo =>
      <button type="button" key={photo.id} aria-haspopup="dialog" aria-label={`View photograph: ${photo.title}`} onClick={() => setActive(photo.id)}>
        <HospitalityImage src={photo.thumbnail_url || photo.image_url} fallbackSrc={photo.image_url} alt={editorialPhoto(photo, { thumbnail: true }).alt} width={640} height={480}
          onError={() => setFailed(ids => [...ids, photo.id])} />
        <span><ArrowUpRight size={22} aria-hidden="true" /></span>
      </button>
    )}</div>}
    {!visible.length && loading && <p role="status">Loading published photographs…</p>}
    {!visible.length && !loading && <p>Photographs are currently unavailable.</p>}
    {error && <button type="button" className="hr-button hr-button--outline" onClick={retry}>Retry gallery</button>}
    {index >= 0 && <GalleryLightbox images={visible} initialIndex={index} propertyName={property.name} onClose={() => setActive(null)} />}
  </section>;
}

function Arrival({ property }) {
  const { latitude, longitude } = property.coordinates;
  return <section className="story-arrival">
    <div><h2>Find {property.shortName}</h2><address>{property.address}</address>
      <div className="hr-actions"><Directions property={property} className="hr-button hr-button--outline" />
      {property.contacts.phone && <a className="hr-text-link" href={`tel:${property.contacts.phone.international}`}>{property.contacts.phone.display}</a>}
      <Link className="hr-text-link" to={propertyPath(property, 'contact')}>Contact {property.shortName}</Link></div></div>
    <div className="story-pin">
      <MapPin size={50} strokeWidth={1} aria-hidden="true" />
      <span>{latitude.toFixed(5)}° N &nbsp; {longitude.toFixed(5)}° E</span>
    </div>
  </section>;
}

export default function PropertyOverview({ property }) {
  const isHotel = property === hotel;
  const story = stories[property.slug];
  const { rooms, units } = useHotelCatalogue(property);
  const gallery = useGallery({ facility: property.galleryFacilityId });
  const images = gallery.images;
  const inventory = (isHotel ? rooms : units)[0];
  const inventorySrc = inventory?.image_url || inventory?.images?.[0]?.image_url || inventory?.images?.[0];
  const inventoryPhoto = typeof inventorySrc === 'string' ? { src: inventorySrc, alt: inventory.name, width: 800, height: 600 } : undefined;
  const localChapters = isHotel ? { rooms: hotelPhoto, restaurant: diningPhoto } : {};
  const garden = editorialPhoto(photoFor(images, 'garden', 8));
  const introPhoto = editorialPhoto(photoFor(images, 'exterior')) || (!isHotel ? editorialPhoto(photoFor(images, 'airbnb', 3), { thumbnail: true }) : undefined);
  const closePhoto = editorialPhoto(photoFor(images, isHotel ? 'exterior' : 'airbnb', 19));
  const preview = [...new Map((images.length ? curatedPhotos(images, property) : isHotel ? localGallery : []).map(photo => [photo.image_url, photo])).values()].slice(0, 4);

  return <main className={`hr-page hr-cinematic property-story ${isHotel ? 'story-hotel' : 'hr-resort story-resort'}`}>
    <SEO resort={!isHotel} title={property.name} description={property.introduction} path={propertyPath(property)} />
    <CinematicHero name={`${property.name} · Rumuruti`}
      title={isHotel ? 'A stay in the heart of Laikipia.' : 'Slow days in Rumuruti.'}
      copy={isHotel ? 'Settle into your room, share a meal and make time for the people who brought you here.' : 'Find a private stay, spend time in the garden and meet around the table at Caanan Resort.'}
      image={isHotel ? editorialPhoto(photoFor(images, 'rooms', 10)) || hotelPhoto : garden || inventoryPhoto}
      reserve={bookingPath(property)} reserveLabel={isHotel ? 'Reserve your stay' : 'Plan your visit'}
      discover="#explore" discoverLabel={isHotel ? 'Explore the hotel' : 'Discover the resort'} />
    <section id="explore" className={`story-opening${introPhoto ? ' story-with-portrait' : ''}`}>
      <h2>{story.title}</h2><p>{story.intro}</p>
      <StoryPhoto image={introPhoto} sizes="(max-width: 720px) 70vw, 30vw" />
    </section>
    {story.chapters.map(entry => {
      const matching = images.filter(photo => photo.category === entry.category);
      const alternate = entry.layout === 'lounge' ? photoFor(images, 'bar') : undefined;
      const image = (entry.layout === 'stay' && inventoryPhoto) || editorialPhoto(matching[0] || alternate) || localChapters[entry.category];
      const companion = (entry.layout === 'family' || entry.layout === 'dining') ? editorialPhoto(matching.find(photo => photo.image_url !== matching[0]?.image_url)) : undefined;
      return <Chapter key={entry.route} property={property} entry={entry} image={image} companion={companion} inventory={entry.layout === 'stay' ? inventory : undefined} />;
    })}
    <PhotoJournal key={property.slug} property={property} photos={preview}
      loading={gallery.loading} error={gallery.error} retry={gallery.retry} />
    <ReviewSection property={property} title={isHotel ? "After the welcome" : "Days remembered at Caanan"} />
    <Arrival property={property} />
    <BookingWidget property={property} />
    <section className={`story-invitation${closePhoto ? ' story-has-photo' : ''}`}>
      <StoryPhoto image={closePhoto} sizes="100vw" />
      <div><h2>{story.invitation}</h2><div className="hr-actions">
        <Action to={bookingPath(property)} variant="light">{property.bookingLabel}</Action>
        <Action to={propertyPath(property, 'contact')} variant="outline-light">Contact {property.shortName}</Action>
      </div></div>
    </section>
  </main>;
}
