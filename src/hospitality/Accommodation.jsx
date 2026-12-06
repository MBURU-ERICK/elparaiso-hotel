import { ServiceResources } from '../resources/ResourceLibrary';
import { ReviewSection } from '../reviews/ReviewJournal';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AccommodationCard from './AccommodationCard';
import { accommodationBooking, accommodationPath, accommodationPhotos } from './accommodationPhotos';
import SEO from '../components/SEO';
import { FavouriteRoom, RoomFilters } from '../components/RoomPreferences';
import { useRoomPreferences } from '../hooks/useRoomPreferences';
import BookingWidget from './BookingWidget';
import { Action, Hero } from './Frame';
import { bookingPath, hotel, hotelPhoto } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

export default function Accommodation({ roomId }) {
  const { search } = useLocation();
  const { rooms, data, error, retry } = useHotelCatalogue();
  const [guests, setGuests] = useState(() => Math.min(100, Math.max(1, Number(new URLSearchParams(search).get('adults')) || 1)));
  const [maxRate, setMaxRate] = useState('');
  const bookingQuery = new URLSearchParams(search);
  if (!roomId) bookingQuery.set('adults', guests);
  const preferences = useRoomPreferences();
  const room = roomId ? rooms.find(item => String(item.id) === roomId || accommodationPath(hotel, item).endsWith(`/${roomId}`)) : null;
  const visible = preferences.filter(rooms.filter(item => {
    const rate = Number(guests === 2 ? item.double_occupancy_rate : item.nightly_rate);
    return Number(item.max_occupancy) >= guests && (!maxRate || (rate > 0 && rate <= Number(maxRate)));
  }));
  return <main className={`hr-page hr-accommodation${roomId ? " hr-accommodation--detail" : ""}`}>
    <SEO title={room?.name || 'Hotel Rooms in Rumuruti, Laikipia'} description={room?.description || 'Explore Elparaiso Hotel rooms, compare nightly rates and request your stay in Rumuruti.'} image={accommodationPhotos(room)[0]?.image_url || hotelPhoto.src} imageAlt={room?.name || hotelPhoto.alt} path={roomId ? `/elparaiso-hotel/stay/${roomId}` : '/rooms'} noindex={!!roomId && !room} />
    <Hero title={roomId ? room?.name || 'Room details' : 'Stay at Elparaiso Hotel'} kicker={hotel.location}
      copy={roomId ? undefined : 'Explore the room collection and compare rates for your visit to Rumuruti.'}
      image={roomId ? undefined : hotelPhoto} compact>
      <Action to={room ? accommodationBooking(hotel, room, bookingQuery) : bookingPath(hotel, bookingQuery)} variant="light">Request a stay</Action>
      {roomId && <Action to="/elparaiso-hotel/stay" variant="outline-light">Explore all rooms</Action>}
    </Hero>
    <section className="hr-wrap hr-section">
      {error && <div className="hr-state" role="alert"><p>Room details are temporarily unavailable.</p><button className="hr-button hr-button--outline" type="button" onClick={retry}>Try again</button> <Link className="hr-text-link" to="/contact">Contact Elparaiso Hotel</Link></div>}
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving rooms and rates" />}
      {data && roomId && !room && <div className="hr-state"><h2>Room unavailable</h2><p>This room is no longer listed in the Elparaiso catalogue.</p><Action to="/elparaiso-hotel/stay" variant="outline">View other rooms</Action></div>}
      {room && <AccommodationCard key={room.id} accommodation={room} property={hotel} search={search} detail>
        <p>Ask the hotel team about meal options for your stay.</p>
      </AccommodationCard>}
      {!roomId && <><div className="hr-section-heading"><h2>The room collection</h2></div>
        {data && rooms.length > 0 && <div className="hr-room-filters">
          <div className="hr-room-filter-values">
            <label className="hr-field">Guests per room
              <select value={guests} onChange={event => setGuests(Number(event.target.value))}>
                {Array.from({ length: Math.min(100, Math.max(guests, ...rooms.map(item => Number(item.max_occupancy) || 1))) }, (_, index) => index + 1).map(count => <option key={count} value={count}>{count}</option>)}
              </select>
            </label>
            <label className="hr-field">Maximum nightly rate (KES)<input type="number" min="1" value={maxRate} onChange={event => setMaxRate(event.target.value)} placeholder="Any rate" /></label>
          </div>
          <RoomFilters rooms={rooms} preferences={preferences} />
        </div>}
        {data && !visible.length && <p role="status">{rooms.length ? 'No rooms match your filters.' : 'No rooms are currently listed for Elparaiso Hotel.'}</p>}
        <div className="stay-collection">{visible.map(item => <AccommodationCard key={item.id}
          accommodation={item} property={hotel} search={bookingQuery} favourite={<FavouriteRoom room={item} preferences={preferences} />} />)}</div>
      </>}
      {room && rooms.length > 1 && <div className="hr-related"><h2>Other rooms at Elparaiso</h2>{rooms.filter(item => item.id !== room.id).slice(0, 3).map(item => <Link className="hr-text-link" key={item.id} to={`${accommodationPath(hotel, item)}?${bookingQuery}`}>{item.name}</Link>)}</div>}
    </section>
    {(!roomId || room) && <ServiceResources property={hotel} service="rooms" />}
    {(!roomId || room) && <ReviewSection property={hotel} service="rooms" accommodation={room?.id} title={room ? "What guests say about this room" : "Rested and remembered"} />}
    {!roomId && <BookingWidget property={hotel} />}
  </main>;
}
