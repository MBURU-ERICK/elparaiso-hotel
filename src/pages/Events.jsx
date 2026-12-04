import { isCurrentEvent } from '../utils/eventDates';
import { useNairobiToday } from '../hooks/useNairobiToday';
import GuestBooking from './GuestBooking';
import { PlanningFAQ, VisitCTA } from '../components/Premium';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerRequest } from '../customer/customerApi';
import SEO from '../components/SEO';
import EventCarousel from '../components/EventCarousel';
import '../styles/events.css';
import { Action, Hero } from '../hospitality/Frame';
import { facilityQuery, propertyPath } from '../hospitality/properties';
import useHotelCatalogue from '../hospitality/useHotelCatalogue';

export default function Events({ embedded = false, property }) {
  const eventRequest = property ? `${propertyPath(property, 'reservations')}?service=event` : '/booking?service=event';
  const conferencePage = property ? propertyPath(property, 'conferencing') : '/conferences';
  const { facility } = useHotelCatalogue();
  const [events, setEvents] = useState(null), [error, setError] = useState('');
  const today = useNairobiToday();
  const currentEvents = events?.filter(event => isCurrentEvent(event, today) && (!property || (facility && String(event.facility) === String(facility.id))));
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () => customerRequest(property ? facilityQuery('/api/customers/booking-options/', property) : '/api/content/').then(data => { if (!Array.isArray(data.events)) throw new Error('Invalid event list'); if (active) { setEvents(data.events); setError(''); } }).catch(() => { if (active) setError('Events could not be loaded. Please try again.'); });
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [revision, property]);
  const Heading = 'h2';
  const Container = embedded ? 'div' : 'main';
  return <Container className="premium-page">{!embedded && <div className="hr-page"><Hero title="Events and gatherings" kicker="Elparaiso Hotel" copy="Plan a celebration or meeting in Rumuruti. Tell the hotel team your preferred date and guest count." compact><Action to={eventRequest} variant="light">Plan an event</Action><Action to={conferencePage} variant="outline-light">Explore conferences</Action></Hero></div>}<section className="section event-section">
    {!embedded && <SEO title="Events & Celebrations in Rumuruti" description="Discover events and celebrations at Elparaiso Hotel in Rumuruti." path="/events-groups" />}
    <header className="explore-intro"><div><span className="eyebrow">MAKE IT AN OCCASION</span><Heading>What’s happening at Elparaiso</Heading><p>Discover gatherings, celebrations and experiences worth coming together for.</p></div></header>
    {error && <div className="explorer-state" role="alert"><p>{error}</p><button onClick={() => { setError(''); setRevision(n => n + 1); }}>Try again</button></div>}
    {!events && !error && <div className="premium-grid" aria-label="Retrieving events" aria-busy="true">{[1,2,3].map(id => <div key={id} className="stay-skeleton" />)}</div>}
    {currentEvents?.length === 0 && <div className="explorer-state"><h2>Make your next occasion special.</h2><p>Talk to us about hosting your next event.</p></div>}
    {currentEvents?.length > 0 && <EventCarousel events={currentEvents} bookingPath={eventRequest} />}
    <div className="event-plan"><h2>Have an occasion in mind?</h2><p>Bring your people. We’ll help with the details.</p><Link className="portal-button" to={eventRequest}>Plan your own event →</Link></div>
  </section>{!embedded && <><GuestBooking initialService="event" property={property} embedded /><PlanningFAQ /><VisitCTA title="Bring your people. We’ll help with the details." /></>}</Container>;
}
