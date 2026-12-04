import { Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { useGallery } from '../hooks/useGallery';
import { curatedPhotos, editorialPhoto } from './cinematicScenes';
import { Action, Hero } from './Frame';
import { bookingPath, diningPhoto, hotelPhoto, properties, propertyPath, resort } from './properties';

const localPhotographs = [
  { id: 'editorial-room', category: 'rooms', title: 'Accommodation at Elparaiso Hotel', alt_text: hotelPhoto.alt, image_url: hotelPhoto.src, src_set: hotelPhoto.srcSet, thumbnail_url: '/images/editorial/hotel-640.webp' },
  { id: 'editorial-dining', category: 'restaurant', title: 'Dining at Elparaiso Hotel', alt_text: diningPhoto.alt, image_url: diningPhoto.src, src_set: diningPhoto.srcSet, thumbnail_url: '/images/editorial/dining-640.webp' },
];
const hotelCategories = ['exterior', 'rooms', 'conference', 'restaurant', 'bar', 'lounge'];
const resortCategories = ['exterior', 'airbnb', 'garden', 'kids_zone', 'conference', 'restaurant'];
const labels = { exterior: 'Exterior', conference: 'Conference', bar: 'Bar', lounge: 'Lounge', kids_zone: 'Kids Zone', rooms: 'Rooms', restaurant: 'Dining', garden: 'Garden', airbnb: 'Private stays', experiences: 'Experiences', general: 'Hotel' };

function Photograph({ image, onOpen }) {
  const [failed, setFailed] = useState(false);
  const frame = editorialPhoto(image, { thumbnail: true });
  return <figure className={`hr-gallery-item${frame.width < frame.height ? ' hr-gallery-item--portrait' : ''}`}>
    {failed ? <div className="hr-room-no-photo">Photograph unavailable</div>
      : <button type="button" aria-haspopup="dialog" aria-label={`View photograph: ${image.title}`} onClick={onOpen}>
        <HospitalityImage src={image.thumbnail_url || image.image_url} fallbackSrc={image.image_url} srcSet={image.src_set}
          sizes="(max-width: 550px) 92vw, 48vw" alt={frame.alt} width={frame.width} height={frame.height} position={frame.position} onError={() => setFailed(true)} />
        <span className="hr-photo-trigger" aria-hidden="true">{image.title}<Maximize2 size={18} /></span>
      </button>}
    <figcaption className="hr-visually-hidden">{image.title}{image.description && <p>{image.description}</p>}</figcaption>
  </figure>;
}

function PhotoCollection({ images, propertyName }) {
  const [selected, setSelected] = useState(null);
  const index = images.findIndex(image => image.id === selected);
  return <>
    <div className="hr-gallery-grid hr-portfolio-wall">{images.map(image => <Photograph key={image.id} image={image} onOpen={() => setSelected(image.id)} />)}</div>
    {index >= 0 && <GalleryLightbox propertyName={propertyName} images={images} initialIndex={index} onClose={() => setSelected(null)} />}
  </>;
}

function LiveCollection({ category, property, allowLocal }) {
  const [page, setPage] = useState(1);
  const { images, hasNext, hasPrevious, loading, error, retry } = useGallery({ category, facility: property.galleryFacilityId, page });
  const fallback = allowLocal ? localPhotographs.filter(image => !category || image.category === category) : [];
  return <>
    {loading && <div className="hr-loading hr-loading--wide" role="status" aria-label="Loading photographs" />}
    {error && <div className="hr-state" role="alert"><p>The live photo collection is temporarily unavailable.</p><button type="button" className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
    {!loading && <PhotoCollection propertyName={property.name} key={page} images={error ? fallback : curatedPhotos(images, property)} />}
    {!loading && !error && !images.length && <p>No published photographs match this category.</p>}
    {(page > 1 || hasNext) && <nav className="hr-pagination" aria-label="Gallery pages">
      <button type="button" className="hr-button hr-button--outline" disabled={!hasPrevious && !(page > 1 && error)} onClick={() => setPage(value => value - 1)}>Previous</button>
      <span>Page {page}</span>
      <button type="button" className="hr-button hr-button--outline" disabled={!hasNext || loading} onClick={() => setPage(value => value + 1)}>Next</button>
    </nav>}
  </>;
}

export default function Photography({ property }) {
  const [category, setCategory] = useState('');
  const [destination, setDestination] = useState(property?.slug || properties[0].slug);
  const selectedProperty = property || properties.find(item => item.slug === destination);
  const path = useLocation().pathname;
  const isResort = selectedProperty === resort;
  const canonicalGallery = property?.slug === resort.slug ? "/caanan-resort/gallery" : "/gallery";
  return <main className={`hr-page hr-photography${isResort ? " hr-resort" : ""}`}>
    <SEO resort={isResort} title={`${selectedProperty.name} gallery`} description={`Explore published photographs of ${selectedProperty.name}.`} path={canonicalGallery} />
    <Hero title="Through our lens" compact kicker={selectedProperty.name} copy="Rooms, tables and spaces to spend time together." />
    <section className="hr-wrap hr-section">
      <div className="hr-section-heading">
        <h2>The collection</h2>
        {!property && <label className="hr-field">Property<select value={destination} onChange={event => { setDestination(event.target.value); setCategory(''); }}>{properties.map(property => <option key={property.slug} value={property.slug}>{property.name}</option>)}</select></label>}
      </div>
      <>
        <div className="hr-gallery-filters" role="group" aria-label="Photo categories">{['', ...(isResort ? resortCategories : hotelCategories)].map(item => <button key={item} type="button" aria-pressed={item === category} onClick={() => setCategory(item)}>{labels[item] || 'All photographs'}</button>)}</div>
        <LiveCollection key={`${selectedProperty.slug}:${category}`} category={category} property={selectedProperty} allowLocal={!isResort} />
      </>
      {!isResort && <Link className="hr-text-link" to={path === '/gallery' ? '/elparaiso-hotel' : '/elparaiso-hotel/stay'}>{path === '/gallery' ? 'Visit Elparaiso Hotel' : 'Explore hotel rooms'}</Link>}
    </section>
    <section className="hr-wrap hr-home-arrival hr-section">
      <h2>Come and see for yourself</h2>
      <Action to={propertyPath(selectedProperty)} variant="outline">Explore {selectedProperty.name}</Action>
      <Action to={bookingPath(selectedProperty)}>{selectedProperty.bookingLabel}</Action>
    </section>
  </main>;
}
