import { useCallback } from 'react';
import { apiMediaUrl } from '../config/api';
import { customerRequest } from '../customer/customerApi';
import { unitPhotos } from '../utils/unitPhotos';
import { useHomeResource } from '../hooks/useHomeResource';
import { facilityQuery, hotel } from './properties';

export default function useHotelCatalogue(property = hotel) {
  const load = useCallback(() => customerRequest(facilityQuery('/api/customers/booking-options/', property)), [property]);
  const result = useHomeResource(`hospitality-booking-options:${property.slug}`, load);
  const facility = result.data?.facilities?.find(item => item.code === property.facilityCode);
  const owned = items => facility ? (items || []).filter(item => String(item.facility) === String(facility.id)).map(item => ({
    ...item,
    image_url: apiMediaUrl(item.image_url),
    images: (item.images || []).map(image => typeof image === 'string' ? apiMediaUrl(image) : { ...image, image_url: apiMediaUrl(image.image_url) })
      .filter(image => typeof image === 'string' ? image : image.image_url),
  })) : [];
  return { ...result, facility, rooms: owned(result.data?.rooms), units: owned(result.data?.units).map(unit => ({ ...unit, images: unitPhotos(unit) })) };
}
