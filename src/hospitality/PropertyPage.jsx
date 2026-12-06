import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import SEO from '../components/SEO';
import PropertyOverview from './PropertyOverview';
import { Action, Hero } from './Frame';
import { supportsSection } from './properties';
import { useProperty } from './propertyContext';

const Accommodation = lazy(() => import('./Accommodation'));
const ReviewJournal = lazy(() => import('../reviews/ReviewJournal'));
const ResourceLibrary = lazy(() => import('../resources/ResourceLibrary'));
const Gallery = lazy(() => import('./Photography'));
const Contact = lazy(() => import('./PropertyContact'));
const Experiences = lazy(() => import('../pages/Experiences'));
const Events = lazy(() => import('../pages/Events'));
const Reservations = lazy(() => import('./Reservation'));
const Services = lazy(() => import('./PropertyServices'));
const PrivateAccommodation = lazy(() => import('./PrivateAccommodation'));

const aliases = { stay: 'rooms', dining: 'restaurant', conferencing: 'conference' };
const pages = {
  rooms: Accommodation,
  'private-stays': PrivateAccommodation,
  restaurant: Services,
  'restaurant/menu': Services,
  'bar-lounge': Services,
  garden: Services,
  'kids-zone': Services,
  facilities: Services,
  conference: Services,
  reservations: Reservations,
  gallery: Gallery,
  reviews: ReviewJournal,
  resources: ResourceLibrary,
  contact: Contact,
  experiences: Experiences,
  events: Events,
};

function MissingPropertyPage() {
  return <main className="hr-page"><SEO title="Page not found" description="Find your way back to the property directory." noindex canonical={false} />
    <Hero title="Page not found"><Action to="/#properties" variant="light">Browse properties</Action></Hero>
  </main>;
}

export default function PropertyPage() {
  const { section, roomId } = useParams();
  const property = useProperty();
  if (!property) return <MissingPropertyPage />;
  if (!section) return <PropertyOverview key={property.slug} property={property} />;
  const feature = section === 'restaurant' && roomId === 'menu' ? 'restaurant/menu' : Object.hasOwn(aliases, section) ? aliases[section] : section;
  if (!supportsSection(property, feature) || !Object.hasOwn(pages, feature) || (roomId && !['rooms', 'private-stays', 'restaurant/menu', 'resources'].includes(feature))) return <MissingPropertyPage />;
  const Section = pages[feature];
  return <Suspense fallback={<div className="hr-wrap hr-section"><div className="hr-loading" role="status" aria-label={`Loading ${section}`} /></div>}>
    <Section key={property.slug} property={property} roomId={roomId} section={feature} />
  </Suspense>;
}
