import { diningPhoto, hotel, hotelPhoto, propertyPath } from './properties';

export const photoFor = (images, category) => images.find(photo => photo.category === category);

export function editorialPhoto(photo) {
  return photo && { src: photo.image_url, preview: photo.thumbnail_url, width: 1600, height: 1050, alt: photo.alt_text || photo.title };
}

const portraitSources = subject => [480, 640, 800].map(width =>
  `/images/editorial/${subject}-portrait-${width}.webp ${width}w`).join(', ');

const hotelScenes = [
  { key: 'room', title: 'Stay beautifully in Laikipia.', copy: 'Settle into Elparaiso Hotel in Rumuruti, with a room of your own, dinner at the restaurant and a lounge to linger in.', image: { ...hotelPhoto, portrait: portraitSources('hotel') }, to: propertyPath(hotel, 'rooms'), action: 'Discover the rooms' },
  { key: 'dining', title: 'Make an evening of it', copy: 'Join us for a meal at Elparaiso Hotel, then spend a little longer in the bar and lounge.', image: { ...diningPhoto, portrait: portraitSources('dining') }, to: propertyPath(hotel, 'restaurant'), action: 'Explore the restaurant' },
];

const hotelGalleryScenes = [
  ['conference', 'Room to bring people together', 'Host your next meeting at the Elparaiso Hotel conference hall.', 'conference', 'Explore the conference hall'],
  ['lounge', 'Stay for one more conversation', 'Take a seat in the Elparaiso Hotel bar and lounge.', 'bar-lounge', 'Discover the bar and lounge'],
  ['bar', 'Stay for one more conversation', 'Take a seat in the Elparaiso Hotel bar and lounge.', 'bar-lounge', 'Discover the bar and lounge'],
];

const resortGalleryScenes = [
  ['garden', 'Make room for beautiful moments.', 'Discover private stays, time in the garden and family dining in Rumuruti.', 'garden', 'Explore the garden'],
  ['airbnb', 'A stay of your own', 'Find private accommodation for your visit to Caanan Resort.', 'private-stays', 'Explore private stays'],
  ['kids_zone', 'Time for play', 'Discover the kids zone and make a day of your visit.', 'kids-zone', 'Explore the kids zone'],
  ['restaurant', 'Gather around the table', 'Make time for a meal together at the resort restaurant.', 'restaurant', 'Explore the restaurant'],
  ['conference', 'Get together at Caanan', 'Talk to the resort team about your next meeting or gathering.', 'conference', 'Explore conferences'],
];

export function cinematicScenes(property, images) {
  const isHotel = property === hotel;
  const galleryScenes = (isHotel ? hotelGalleryScenes : resortGalleryScenes).flatMap(([category, title, copy, section, action]) => {
    const image = editorialPhoto(photoFor(images, category));
    return image ? [{ key: category, title, copy, image, to: propertyPath(property, section), action }] : [];
  });
  if (isHotel) {
    const lounge = galleryScenes.find(scene => scene.key === 'lounge');
    return [...hotelScenes, ...galleryScenes.filter(scene => scene.key !== 'bar' || !lounge)];
  }
  return galleryScenes.length ? galleryScenes.slice(0, 4) : [{
    key: 'welcome', title: 'Make room for beautiful moments.', copy: 'Discover private stays, time in the garden and family dining in Rumuruti.',
    to: propertyPath(property, 'private-stays'), action: 'Explore private stays',
  }];
}
