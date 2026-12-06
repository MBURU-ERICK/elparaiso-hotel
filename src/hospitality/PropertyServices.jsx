import { ServiceResources } from '../resources/ResourceLibrary';
import { ReviewSection } from '../reviews/ReviewJournal';
import { useCallback } from 'react';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { HotelAmenitiesView } from '../components/HotelAmenities';
import { customerRequest } from '../customer/customerApi';
import { useGallery } from '../hooks/useGallery';
import { useHomeResource } from '../hooks/useHomeResource';
import ServiceEnquiry from './ServiceEnquiry';
import GuestBooking from '../pages/GuestBooking';
import { editorialPhoto } from './cinematicScenes';
import { Action, EditorialImage, Hero } from './Frame';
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
  return [...groups].map(([category, rows]) => <section className="hr-menu-category" key={category}><h3>{category || 'Menu items'}</h3>
    <ul>{rows.map((item, index) => <li key={`${item.name}-${index}`}><div>
      <strong>{item.name}</strong>{item.description && <p>{item.description}</p>}
      {[item.serving, item.dietary, item.allergens].filter(Boolean).map((note, noteIndex) => <p key={noteIndex}>{note}</p>)}
    </div>
      {item.price != null && <span>KES {Number(item.price).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}</li>)}</ul>
  </section>);
}

const invitations = {
  conference: 'Bring colleagues together in Rumuruti. Tell us about your group, preferred dates and plans for dining.',
  restaurant: 'Make time for a meal together. Explore the menu or speak with our team about dining for your group.',
  'bar-lounge': 'Settle in for a drink and a little more conversation at Elparaiso Hotel.',
  garden: 'Step outside and take your time. Speak with our team about spending the day in the garden at Caanan.',
  'kids-zone': 'Give the children time to play while you make a family day of your visit to Caanan.',
};

export default function PropertyServices({ property, section, canonicalPath }) {
  const { rooms, data, facility, error, retry } = useHotelCatalogue(property);
  const load = useCallback(() => customerRequest(`/api/properties/${property.slug}/services/`), [property.slug]);
  const content = useHomeResource(`property-services:${property.slug}`, load);
  const packages = facility ? (data?.packages || []).filter(item => String(item.facility) === String(facility.id)) : [];
  const [label, features] = services[section];
  const title = property === hotel && section === 'conference' ? 'Conference Hall' : label;
  const path = propertyPath(property, section);
  const photoCategory = section === 'restaurant/menu' ? null : features[0];
  const gallery = useGallery({ facility: property.galleryFacilityId, category: photoCategory, enabled: Boolean(photoCategory) });
  const lounge = useGallery({ facility: property.galleryFacilityId, category: 'lounge', enabled: section === 'bar-lounge' });
  const leadPhoto = editorialPhoto(gallery.images[0] || lounge.images[0]);
  const hotelDining = section === 'restaurant' && property === hotel;
  const heroPhoto = hotelDining ? diningPhoto : leadPhoto;
  return <main className={`hr-page${section === 'bar-lounge' ? ' hr-bar' : ''}${property !== hotel ? ' hr-resort' : ''} hr-service`}>
    <SEO resort={property !== hotel} title={canonicalPath === "/conferences" ? "Conferences and Group Stays in Rumuruti" : `${title} at ${property.name}`} description={invitations[section] || `Explore ${title.toLowerCase()} at ${property.name}.`} image={hotelDining ? diningPhoto.src : undefined} imageAlt={hotelDining ? diningPhoto.alt : undefined} path={canonicalPath || path} />
    <Hero title={title} kicker={property.name} image={heroPhoto} copy={invitations[section]} compact>
      <Action to={section === 'conference' ? `${bookingPath(property)}&service=conference` : `${propertyPath(property, 'contact')}`} variant="light">
        {section === 'conference' ? 'Request a conference' : 'Enquire'}
      </Action>
      {section === 'restaurant' && <Action to={propertyPath(property, 'restaurant/menu')} variant="outline-light">View food menu</Action>}
    </Hero>
    {section === 'facilities' ? <HotelAmenitiesView rooms={rooms} loading={!data && !error} error={error} retry={retry} /> : <section className="hr-wrap hr-section">
      {hotelDining && (leadPhoto || gallery.loading) && <figure className="hr-service-photo hr-service-photo--atmosphere">
        <div className="hr-service-photo-frame">
          {leadPhoto ? <EditorialImage image={leadPhoto} sizes="(max-width: 760px) 92vw, 56vw" /> : <span className="hr-visually-hidden" role="status">Loading restaurant photograph</span>}
        </div>
        <figcaption><h2>At the Elparaiso table</h2><Action to={propertyPath(property, 'gallery')} variant="outline">View property gallery</Action></figcaption>
      </figure>}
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
          const photo = gallery.images.find(image => image.id === item.hall_image);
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
    {features.map(feature => <ServiceResources key={feature} property={property} service={feature} />)}
    {features.map(feature => <ReviewSection key={feature} property={property} service={feature.replaceAll("_", "-")} />)}
  </main>;
}
