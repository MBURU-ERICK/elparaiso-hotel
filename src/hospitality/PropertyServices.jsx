import { useCallback } from 'react';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { HotelAmenitiesView } from '../components/HotelAmenities';
import { customerRequest } from '../customer/customerApi';
import { useGallery } from '../hooks/useGallery';
import { useHomeResource } from '../hooks/useHomeResource';
import ServiceEnquiry from './ServiceEnquiry';
import GuestBooking from '../pages/GuestBooking';
import { Action, Hero } from './Frame';
import { bookingPath, diningPhoto, hotel, propertyPath } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

const services = {
  conference: ['Conference', ['conference']],
  restaurant: ['Restaurant', ['restaurant']],
  'restaurant/menu': ['Restaurant menu', ['restaurant']],
  'bar-lounge': ['Bar & Lounge', ['bar', 'lounge']],
  garden: ['Garden', ['garden']],
  'kids-zone': ['Kids Zone', ['kids_zone']],
  facilities: ['Facilities', []],
};

function Menu({ items }) {
  const groups = new Map();
  for (const item of items) groups.set(item.category, [...(groups.get(item.category) || []), item]);
  return [...groups].map(([category, rows]) => <section className="hr-menu-category" key={category}><h3>{category}</h3>
    <ul>{rows.map((item, index) => <li key={`${item.name}-${index}`}><div><strong>{item.name}</strong>{item.description && <p>{item.description}</p>}</div>
      {item.price !== null && <span>KES {Number(item.price).toLocaleString('en-KE')}</span>}</li>)}</ul>
  </section>);
}

function ServicePhotograph({ facility, category, property }) {
  const { images } = useGallery({ facility, category });
  const image = images[0];
  if (!image) return null;
  return <figure className="hr-service-photo">
    <HospitalityImage src={image.image_url} fallbackSrc={image.thumbnail_url} alt={image.alt_text || image.title} width={1200} height={800} />
    <Action to={propertyPath(property, 'gallery')} variant="outline">View property gallery</Action>
  </figure>;
}

export default function PropertyServices({ property, section, canonicalPath }) {
  const { rooms, data, facility, error, retry } = useHotelCatalogue(property);
  const load = useCallback(() => customerRequest(`/api/properties/${property.slug}/services/`), [property.slug]);
  const content = useHomeResource(`property-services:${property.slug}`, load);
  const packagePhotoGallery = useGallery({
    facility: property.galleryFacilityId, category: 'conference', enabled: section === 'conference',
  });
  const packages = facility ? (data?.packages || []).filter(item => String(item.facility) === String(facility.id)) : [];
  const [label, features] = services[section];
  const title = property === hotel && section === 'conference' ? 'Conference Hall' : label;
  const path = propertyPath(property, section);
  const photoCategory = section === 'restaurant/menu' ? null : features[0];
  return <main className={`hr-page${section === 'bar-lounge' ? ' hr-bar' : ''}${property !== hotel ? ' hr-resort' : ''} hr-service`}>
    <SEO resort={property !== hotel} title={canonicalPath === "/conferences" ? "Conferences and Group Stays in Rumuruti" : `${title} at ${property.name}`} description={`Explore ${title.toLowerCase()} at ${property.name}.`} path={canonicalPath || path} />
    <Hero title={title} kicker={property.name} image={section === 'restaurant' && property === hotel ? diningPhoto : undefined} compact>
      <Action to={propertyPath(property, 'contact')} variant="light">Enquire</Action>
      {section === 'restaurant' && <Action to={propertyPath(property, 'restaurant/menu')} variant="outline-light">View food menu</Action>}
    </Hero>
    {section === 'facilities' ? <HotelAmenitiesView rooms={rooms} loading={!data && !error} error={error} retry={retry} /> : <section className="hr-wrap hr-section">
      {photoCategory && <ServicePhotograph key={`${property.slug}:${photoCategory}`} facility={property.galleryFacilityId} category={photoCategory} property={property} />}
      {content.error && <p role="status">Service details could not be refreshed. <button type="button" onClick={content.retry}>Try again</button></p>}
      {features.map(feature => {
        const details = content.data?.content?.[feature];
        return <div className="hr-service-details" key={feature}>
          {features.length > 1 && <h2>{feature === 'bar' ? 'Bar' : 'Lounge'}</h2>}
          {details?.description && <p>{details.description}</p>}
          {details?.opening_hours && <p>Opening hours · {details.opening_hours}</p>}
          {details?.menu?.length ? <Menu items={details.menu} /> : (section.endsWith('/menu') || section === 'bar-lounge') && <p>Menu details are currently unavailable.</p>}
        </div>;
      })}
      {section === 'conference' && <><h2>Plan a conference</h2>
        {packages.length > 0 && <div className="hr-room-list hr-conference-packages">{packages.map(item => {
          const photo = packagePhotoGallery.images.find(image => image.id === item.hall_image);
          const price = Number(item.price_per_guest);
          return <article className="hr-featured-room" key={item.id}>
            {photo && <HospitalityImage src={photo.thumbnail_url || photo.image_url} fallbackSrc={photo.image_url} alt={photo.alt_text || photo.title} />}
            <div className="hr-room-facts">
              <h3>{item.duration === 'half' ? 'Half-day conference' : 'Full-day conference'}</h3>
              {item.offerings && <p className="hr-package-offerings">{item.offerings}</p>}
              {price > 0 && <p>KES {price.toLocaleString('en-KE')} per guest</p>}
              <Action to={`${bookingPath(property)}&service=conference&package=${item.id}`} variant="outline">Request this package</Action>
            </div>
          </article>;
        })}</div>}
        {facility?.has_conference ? <GuestBooking property={property} initialService="conference" embedded companyMode />
          : <p role="status">{!data && !error ? 'Checking conference options…' : 'Contact the property for current conference options.'}</p>}
      </>}
      {['garden', 'kids-zone'].includes(section) && <Action to={propertyPath(property, 'gallery')} variant="outline">View property photographs</Action>}
      {section === 'restaurant' && <Action to={bookingPath(property)} variant="outline">Plan your visit</Action>}
      {facility && features.length > 0 && <div className="hr-service-details"><h2>Send an enquiry</h2><ServiceEnquiry property={property} service={features[0]} /></div>}
    </section>}
  </main>;
}
