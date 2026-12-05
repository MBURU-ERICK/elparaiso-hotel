import { customerRequest } from '../customer/customerApi';

export const services = {
  overall: 'Overall experience', rooms: 'Hotel rooms', 'private-stays': 'Private stays',
  conference: 'Conference facilities', restaurant: 'Restaurant', bar: 'Bar',
  lounge: 'Lounge', garden: 'Garden', 'kids-zone': 'Kids zone',
};

export function reviewQuery(values) {
  return new URLSearchParams(Object.entries(values).filter(([, value]) => value !== '' && value != null)).toString();
}

export const reviewApi = {
  list: (query, signal) => customerRequest(`/api/customers/feedback/?${query}`, { signal }),
  catalogue: () => customerRequest('/api/customers/feedback/catalogue/'),
  submit: body => customerRequest('/api/customers/feedback/submit/', { method: 'POST', body: JSON.stringify(body) }),
  report: (id, reason) => customerRequest(`/api/customers/feedback/${id}/report/`, { method: 'POST', body: JSON.stringify({ reason }) }),
};

export function reviewUrl(property, service, accommodation) {
  return `${property ? `/${property.slug}` : ''}/reviews${service ? `?${reviewQuery({
    service, [service === 'rooms' ? 'room_type' : 'unit']: accommodation,
  })}` : ''}`;
}
