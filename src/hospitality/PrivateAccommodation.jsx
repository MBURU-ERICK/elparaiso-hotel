import { ServiceResources } from '../resources/ResourceLibrary';
import { ReviewSection } from '../reviews/ReviewJournal';
import { Link, useLocation } from 'react-router-dom';
import SEO from '../components/SEO';
import AccommodationCard from './AccommodationCard';
import { accommodationBooking, accommodationPath, accommodationPhotos } from './accommodationPhotos';
import { Action, Hero } from './Frame';
import { bookingPath, propertyPath, resort } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

export default function PrivateAccommodation({ property = resort, roomId }) {
  const { search, pathname } = useLocation();
  const { units, data, error, retry } = useHotelCatalogue(property);
  const stay = roomId && units.find(unit => accommodationPath(property, unit).endsWith(`/${roomId}`) || String(unit.id) === roomId);
  const visible = roomId ? (stay ? [stay] : []) : units;
  const lead = accommodationPhotos(roomId ? stay : units.find(unit => accommodationPhotos(unit).length))[0];
  const collectionPath = ['/private-stays', '/airbnb'].includes(pathname) ? '/private-stays' : '/caanan-resort/private-stays';
  return <main className={`hr-page hr-resort hr-accommodation${roomId ? ' hr-accommodation--detail' : ''}`}>
    <SEO resort title={stay?.name || 'Private stays at Caanan Resort'} description={stay?.description || 'Find your own space at Caanan Resort in Rumuruti. Explore private accommodation and request a stay.'}
      path={collectionPath} noindex={Boolean(roomId)} />
    <Hero title={stay?.name || 'Private stays'} kicker={property.name} compact
      copy={!roomId ? 'Come with the family or take a little time away. Find a space to make your own in Rumuruti.' : undefined}
      image={lead && { src: lead.image_url, alt: lead.alt_text }}>
      <Action to={stay ? accommodationBooking(property, stay, search) : bookingPath(property, search)} variant="light">Request a stay</Action>
      {roomId && <Action to={propertyPath(property, 'private-stays')} variant="outline-light">Explore all private stays</Action>}
    </Hero>
    <section className="hr-wrap hr-section">
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Loading private accommodation" />}
      {error && <div className="hr-state" role="alert"><p>Private stay information is temporarily unavailable.</p><button className="hr-button hr-button--outline" onClick={retry}>Try again</button></div>}
      {data && !visible.length && <p>No published accommodation matches this page.</p>}
      {!roomId && <div className="hr-section-heading"><h2>Find your own space</h2></div>}
      <div className="stay-collection">{visible.map(unit => {
        const details = data?.private_stay_details?.find(item => item.id === unit.property);
        return <AccommodationCard key={unit.id} accommodation={unit} property={property} search={search} detail={Boolean(roomId)}>
          {roomId && <>
            {(unit.bedrooms > 0 || unit.bathrooms > 0) && <p>{[unit.bedrooms > 0 && `${unit.bedrooms} bedrooms`, unit.bathrooms > 0 && `${unit.bathrooms} bathrooms`].filter(Boolean).join(' · ')}</p>}
            {details?.check_in_time && <p>Check-in · {details.check_in_time.slice(0, 5)}</p>}
            {details?.check_out_time && <p>Check-out · {details.check_out_time.slice(0, 5)}</p>}
            {details?.house_rules && <p>{details.house_rules}</p>}
          </>}
        </AccommodationCard>;
      })}</div>
      {stay && units.length > 1 && <div className="hr-related"><h2>More stays at Caanan Resort</h2>
        {units.filter(unit => unit.id !== stay.id).map(unit => <Link className="hr-text-link" key={unit.id} to={accommodationPath(property, unit)}>{unit.name}</Link>)}
      </div>}
    </section>
    {(!roomId || stay) && <ServiceResources property={property} service="private_stays" />}
    {(!roomId || stay) && <ReviewSection property={property} service="private-stays" accommodation={stay?.id} title="Your own space, in guests’ words" />}
  </main>;
}
