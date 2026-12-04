import { useLocation } from 'react-router-dom';
import StayBooking from '../pages/StayBooking';
import { findProperty, hotel, resort } from './properties';

export default function Reservation({ property: routedProperty }) {
  const { search, state, key } = useLocation();
  const params = new URLSearchParams(search);
  const property = routedProperty || findProperty(params.get('property')) || (params.get('service') === 'airbnb' ? resort : hotel);
  return <div className="hr-reservation"><StayBooking key={key} property={property} initialSearch={state?.staySearch} /></div>;
}
