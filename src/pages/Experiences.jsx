import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { HotelAmenitiesView } from '../components/HotelAmenities';
import PublishedReviews from '../components/PublishedReviews';
import SEO from '../components/SEO';
import { Action, Hero } from '../hospitality/Frame';
import { bookingPath, hotel, propertyPath } from '../hospitality/properties';
import useHotelCatalogue from '../hospitality/useHotelCatalogue';

const experiences = [
  ['Hotel rooms', 'Compare rooms at Elparaiso Hotel.', '/elparaiso-hotel/rooms'],
  ['Restaurant dining', 'Enquire about a meal, refreshments or group dining.', '/elparaiso-hotel/dining'],
  ['Bar and lounge', 'Explore the bar and lounge at Elparaiso Hotel.', '/elparaiso-hotel/bar-lounge'],
  ['Conferences and celebrations', 'Share your preferred dates and the size of your group.', '/elparaiso-hotel/events'],
];

export default function Experiences() {
  const { rooms, data, error, retry } = useHotelCatalogue();
  return <main className="hr-page">
    <SEO title="Dining & Experiences in Rumuruti" description="Discover restaurant dining, the bar and lounge, and group experiences at Elparaiso Hotel in Rumuruti, Laikipia." path="/experiences" />
    <Hero title="Time at Elparaiso" kicker="Rumuruti, Laikipia" compact copy="Find a room, arrange a meal or bring your group together at Elparaiso Hotel.">
      <Action to={propertyPath(hotel, 'contact')} variant="light">Plan your visit</Action>
    </Hero>
    <section className="hr-wrap hr-section">
      <div className="hr-section-heading"><h2>Explore the hotel</h2></div>
      <div className="hr-experiences">{experiences.map(([title, copy, href]) => <Link key={href} to={href}><div><h3>{title}</h3><p>{copy}</p></div><ArrowUpRight size={22} aria-hidden="true" /></Link>)}</div>
    </section>
    <HotelAmenitiesView rooms={rooms} loading={!data && !error} error={error} retry={retry} />
    <PublishedReviews />
    <section className="hr-booking-band"><div className="hr-wrap hr-section-heading"><h2>Visit Elparaiso Hotel</h2><Action to={bookingPath(hotel)} variant="light">Book your stay</Action></div></section>
  </main>;
}
