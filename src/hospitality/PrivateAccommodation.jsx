import { useState } from 'react';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import { useLocation } from 'react-router-dom';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { Action, Hero } from './Frame';
import { bookingPath, propertyPath, resort } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

export default function PrivateAccommodation({ property = resort, roomId }) {
  const [view, setView] = useState(null);
  const { search, pathname } = useLocation();
  const { units, data, error, retry } = useHotelCatalogue(property);
  const slug = unit => `${unit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${unit.id}`;
  const visible = roomId ? units.filter(unit => slug(unit) === roomId || String(unit.id) === roomId) : units;
  return <main className={`hr-page hr-resort hr-accommodation${roomId ? " hr-accommodation--detail" : ""}`}>
    <SEO resort title="Private stays at Caanan Resort" description="Explore Caanan Resort private accommodation and request a stay." path={["/private-stays", "/airbnb"].includes(pathname) ? "/private-stays" : "/caanan-resort/private-stays"} noindex={Boolean(roomId)} />
    <Hero title={visible[0] && roomId ? visible[0].name : 'Private stays'} kicker={property.name} compact />
    <section className="hr-wrap hr-section">
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Loading private accommodation" />}
      {error && <div className="hr-state" role="alert"><p>Private stay information is temporarily unavailable.</p><button className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
      {data && !visible.length && <p>No published accommodation matches this page.</p>}
      <div className="hr-room-list">{visible.map(unit => {
        const images = (unit.images || []).map(item => typeof item === 'string' ? item : item.image_url).filter(Boolean);
        const stayDetails = data?.private_stay_details?.find(item => item.id === unit.property);
        const query = new URLSearchParams(search);
        const reservation = new URLSearchParams(bookingPath(property, query).split('?')[1]);
        reservation.set('unit', unit.id);
        if (unit.facility) reservation.set('facility', unit.facility);
        return <article key={unit.id} className="hr-room-row">
          {images[0] ? <button className="hr-room-photo" type="button" aria-haspopup="dialog" aria-label={`View photographs of ${unit.name}`} onClick={() => setView(images.map((url, index) => ({ id: index, title: unit.name, alt_text: unit.name, image_url: url })))}><HospitalityImage src={images[0]} fallbackSrc={images[1]} alt={unit.name} /></button> : <div className="hr-room-no-photo">Photographs unavailable</div>}
          <div><h2>{unit.name}</h2><p>Up to {unit.max_guests} guests</p>
            {unit.description && <p>{unit.description}</p>}
            {roomId && <><p>{unit.bedrooms} bedrooms · {unit.bathrooms} bathrooms</p>
              {stayDetails?.check_in_time && <p>Check-in · {stayDetails.check_in_time.slice(0, 5)}</p>}
              {stayDetails?.check_out_time && <p>Check-out · {stayDetails.check_out_time.slice(0, 5)}</p>}
              {stayDetails?.house_rules && <p>{stayDetails.house_rules}</p>}</>}
            {Number(unit.nightly_rate) > 0 && <p>KES {Number(unit.nightly_rate).toLocaleString('en-KE')} / night</p>}
            {unit.amenities?.length > 0 && <ul className="hr-amenities">{unit.amenities.map(amenity => <li key={amenity}>{amenity}</li>)}</ul>}
            <div className="hr-actions"><Action to={`${propertyPath(property, 'reservations')}?${reservation}`}>Request this stay</Action>
              {!roomId && <Action to={`${propertyPath(property, `private-stays/${slug(unit)}`)}${search}`} variant="outline">View stay details</Action>}</div>
          </div>
        </article>;
      })}</div>
    </section>
    {view && <GalleryLightbox propertyName={property.name} images={view} onClose={() => setView(null)} />}
  </main>;
}
