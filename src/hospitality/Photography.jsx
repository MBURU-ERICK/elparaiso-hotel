import { Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import SEO from '../components/SEO';
import { useGallery } from '../hooks/useGallery';
import { Hero } from './Frame';
import { diningPhoto, hotelPhoto, properties, resort } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

const localPhotographs = [
  { id: 'editorial-room', category: 'rooms', title: 'Accommodation at Elparaiso Hotel', alt_text: hotelPhoto.alt, image_url: hotelPhoto.src, src_set: hotelPhoto.srcSet, thumbnail_url: '/images/editorial/hotel-640.webp' },
  { id: 'editorial-dining', category: 'restaurant', title: 'Dining at Elparaiso Hotel', alt_text: diningPhoto.alt, image_url: diningPhoto.src, src_set: diningPhoto.srcSet, thumbnail_url: '/images/editorial/dining-640.webp' },
];
const hotelCategories = ['exterior', 'rooms', 'conference', 'restaurant', 'bar', 'lounge'];
const resortCategories = ['exterior', 'airbnb', 'garden', 'kids_zone', 'conference', 'restaurant'];
const labels = { exterior: 'Exterior', conference: 'Conference', bar: 'Bar', lounge: 'Lounge', kids_zone: 'Kids Zone', rooms: 'Rooms', restaurant: 'Dining', garden: 'Garden', airbnb: 'Private stays', experiences: 'Experiences', general: 'Hotel' };

function Photograph({ image, onOpen }) {
  const [failed, setFailed] = useState(false);
  return <figure className="hr-gallery-item">
    {failed ? <div className="hr-room-no-photo">Photograph unavailable</div>
      : <button type="button" aria-haspopup="dialog" aria-label={`View photograph: ${image.title}`} onClick={onOpen}>
        <img src={image.thumbnail_url || image.image_url} srcSet={image.src_set}
          sizes={image.src_set ? '(max-width: 550px) 92vw, 48vw' : undefined} alt={image.alt_text || image.title} width="640" height="480" loading="lazy" decoding="async" onError={() => setFailed(true)} />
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

function LiveCollection({ category, facility, allowLocal, propertyName }) {
  const [page, setPage] = useState(1);
  const { images, hasNext, hasPrevious, loading, error, retry } = useGallery({ category, facility, page });
  const fallback = allowLocal ? localPhotographs.filter(image => !category || image.category === category) : [];
  return <>
    {loading && <div className="hr-loading hr-loading--wide" role="status" aria-label="Loading photographs" />}
    {error && <div className="hr-state" role="alert"><p>The live photo collection is temporarily unavailable.</p><button type="button" className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
    {!loading && <PhotoCollection propertyName={propertyName} key={page} images={error ? fallback : images} />}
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
  const { facility, data, error, retry } = useHotelCatalogue(selectedProperty);
  const path = useLocation().pathname;
  const isResort = selectedProperty === resort;
  const canonicalGallery = property?.slug === resort.slug ? "/caanan-resort/gallery" : "/gallery";
  return <main className="hr-page">
    <SEO resort={isResort} title={`${selectedProperty.name} gallery`} description={`Explore published photographs of ${selectedProperty.name}.`} path={canonicalGallery} />
    <Hero title="The photo collection" compact kicker={selectedProperty.name} />
    <section className="hr-wrap hr-section">
      <div className="hr-section-heading">
        <h2>Browse photographs</h2>
        {!property && <label className="hr-field">Property<select value={destination} onChange={event => { setDestination(event.target.value); setCategory(''); }}>{properties.map(property => <option key={property.slug} value={property.slug}>{property.name}</option>)}</select></label>}
      </div>
      <>
        <div className="hr-gallery-filters" role="group" aria-label="Photo categories">{['', ...(isResort ? resortCategories : hotelCategories)].map(item => <button key={item} type="button" aria-pressed={item === category} onClick={() => setCategory(item)}>{labels[item] || 'All photographs'}</button>)}</div>
        {facility ? <LiveCollection key={`${selectedProperty.slug}:${category}`} category={category} facility={facility.id} allowLocal={!isResort} propertyName={selectedProperty.name} />
          : <><PhotoCollection key={category} images={isResort ? [] : localPhotographs.filter(image => !category || image.category === category)} />
            {data && (isResort || category) && !(!isResort && localPhotographs.some(photo => photo.category === category)) && <p>No photographs are available in this category.</p>}
            {error && <div className="hr-state" role="alert"><p>The full photo collection is temporarily unavailable.</p><button type="button" className="hr-button hr-button--outline" onClick={retry}>Reload photographs</button></div>}</>}
      </>
      {!isResort && <Link className="hr-text-link" to={path === '/gallery' ? '/elparaiso-hotel' : '/elparaiso-hotel/stay'}>{path === '/gallery' ? 'Visit Elparaiso Hotel' : 'Explore hotel rooms'}</Link>}
    </section>
  </main>;
}
