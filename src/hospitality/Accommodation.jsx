import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import HospitalityImage from '../components/HospitalityImage';
import SEO from '../components/SEO';
import { FavouriteRoom, RoomFilters } from '../components/RoomPreferences';
import { useRoomPreferences } from '../hooks/useRoomPreferences';
import GalleryLightbox from '../components/LazyGalleryLightbox';
import BookingWidget from './BookingWidget';
import { Action, Hero } from './Frame';
import { bookingPath, hotel, hotelPhoto, propertyPath } from './properties';
import useHotelCatalogue from './useHotelCatalogue';

function roomBooking(room, search) {
  const params = new URLSearchParams(bookingPath(hotel, search).split('?')[1]);
  params.set('room_type', room.id);
  params.set('facility', room.facility);
  return `${propertyPath(hotel, "reservations")}?${params}`;
}

const roomLink = room => {
  const slug = room.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return propertyPath(hotel, `rooms/${slug ? `${slug}-` : ''}${room.id}`);
};

function RoomPhoto({ room }) {
  const [view, setView] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!room.image_url || failed) return <div className="hr-room-no-photo">Photograph unavailable</div>;
  return <>
    <button type="button" className="hr-room-photo" aria-label={`View photograph of ${room.name}`} aria-haspopup="dialog" onClick={() => setView(true)}>
      <HospitalityImage src={room.image_url} alt={room.name} onError={() => setFailed(true)} />
    </button>
    {view && <GalleryLightbox images={[{ id: room.id, image_url: room.image_url, title: room.name, alt_text: room.name }]} onClose={() => setView(false)} />}
  </>;
}

function RoomInfo({ room, full = false }) {
  const rate = Number(room.nightly_rate);
  const doubleRate = Number(room.double_occupancy_rate);
  const amenities = (Array.isArray(room.amenities) ? room.amenities : []).filter(item => typeof item === 'string');
  return <>
    <p className="hr-location">Up to {room.max_occupancy} guests</p>
    {room.description && <p>{room.description}</p>}
    {!!amenities.length && <ul className="hr-amenities">{(full ? amenities : amenities.slice(0, 5)).map(item => <li key={item}>{item}</li>)}</ul>}
    <p className="hr-room-rate">{rate > 0 ? <>KES {rate.toLocaleString('en-KE')} <small>single occupancy / night</small></> : 'Rate on request'}</p>
    {doubleRate > 0 && <p className="hr-room-rate">KES {doubleRate.toLocaleString('en-KE')} <small>double occupancy / night</small></p>}
  </>;
}

export default function Accommodation({ roomId }) {
  const { search } = useLocation();
  const { rooms, data, error, retry } = useHotelCatalogue();
  const [guests, setGuests] = useState(() => Math.min(100, Math.max(1, Number(new URLSearchParams(search).get('adults')) || 1)));
  const [maxRate, setMaxRate] = useState('');
  const bookingQuery = new URLSearchParams(search);
  if (!roomId) bookingQuery.set('adults', guests);
  const preferences = useRoomPreferences();
  const room = roomId ? rooms.find(item => String(item.id) === roomId || roomLink(item).endsWith(`/${roomId}`)) : null;
  const visible = preferences.filter(rooms.filter(item => {
    const rate = Number(guests === 2 ? item.double_occupancy_rate : item.nightly_rate);
    return Number(item.max_occupancy) >= guests && (!maxRate || (rate > 0 && rate <= Number(maxRate)));
  }));
  return <main className={`hr-page hr-accommodation${roomId ? " hr-accommodation--detail" : ""}`}>
    <SEO title={room?.name || 'Hotel Rooms in Rumuruti, Laikipia'} description="Explore Elparaiso Hotel rooms, compare nightly rates and request your stay in Rumuruti." path={roomId ? `/elparaiso-hotel/stay/${roomId}` : '/rooms'} noindex={!!roomId && !room} />
    <Hero title={roomId ? room?.name || 'Room details' : 'Stay at Elparaiso Hotel'} kicker={hotel.location}
      copy={roomId ? undefined : 'Explore the room collection and compare rates for your visit to Rumuruti.'}
      image={roomId ? undefined : hotelPhoto} compact>
      <Action to={room ? roomBooking(room, bookingQuery) : bookingPath(hotel, bookingQuery)} variant="light">Request a stay</Action>
      {roomId && <Action to="/elparaiso-hotel/stay" variant="outline-light">Explore all rooms</Action>}
    </Hero>
    <section className="hr-wrap hr-section">
      {error && <div className="hr-state" role="alert"><p>Room details are temporarily unavailable.</p><button className="hr-button hr-button--outline" type="button" onClick={retry}>Try again</button> <Link className="hr-text-link" to="/contact">Contact Elparaiso Hotel</Link></div>}
      {!data && !error && <div className="hr-loading hr-loading--wide" role="status" aria-label="Retrieving rooms and rates" />}
      {data && roomId && !room && <div className="hr-state"><h2>Room unavailable</h2><p>This room is no longer listed in the Elparaiso catalogue.</p><Action to="/elparaiso-hotel/stay" variant="outline">View other rooms</Action></div>}
      {room && <div className="hr-room-row" key={room.id}><RoomPhoto room={room} /><div><h2>Room overview</h2><RoomInfo room={room} full /><p>Ask the team about meal options for your stay.</p><Action to={roomBooking(room, search)}>Request this room</Action></div></div>}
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
        <div className="hr-room-list">{visible.map(item => <article className="hr-room-row" key={item.id}><RoomPhoto room={item} /><div><div className="hr-room-name"><h3>{item.name}</h3><FavouriteRoom room={item} preferences={preferences} /></div><RoomInfo room={item} /><div className="hr-actions"><Action to={roomBooking(item, bookingQuery)}>Request this room</Action><Link className="hr-text-link" to={`${roomLink(item)}?${bookingQuery}`}>View room details</Link></div></div></article>)}</div>
      </>}
      {room && rooms.length > 1 && <div className="hr-related"><h2>Other rooms at Elparaiso</h2>{rooms.filter(item => item.id !== room.id).slice(0, 3).map(item => <Link className="hr-text-link" key={item.id} to={`${roomLink(item)}?${bookingQuery}`}>{item.name}</Link>)}</div>}
    </section>
    {!roomId && <BookingWidget />}
  </main>;
}
