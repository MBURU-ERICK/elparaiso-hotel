// Public editions reviewed against the gallery response. Dimensions are the
// actual WebP sizes, including the shorter width on portrait thumbnails.
const frames = {
  2: [1, 'restaurant', 1920, 1440, 640, '52% 49%', 'The restaurant and lounge at Elparaiso Hotel'],
  3: [2, 'airbnb', 1920, 1440, 640, '49% 48%', 'A kitchen in Caanan Resort’s private accommodation'],
  8: [2, 'garden', 1920, 1440, 640, '55% 58%', 'A lawn and stepping-stone path beside the gazebo at Caanan Resort'],
  10: [1, 'rooms', 1920, 1440, 640, '54% 50%', 'A made-up bed beneath a canopy at Elparaiso Hotel'],
  16: [2, 'airbnb', 1440, 1920, 480, '49% 57%', 'Blue seating in the Dove private stay at Caanan Resort'],
  17: [2, 'airbnb', 1920, 1080, 640, '57% 52%', 'A bedroom in the Eagle private stay at Caanan Resort'],
  18: [2, 'airbnb', 1080, 1920, 360, '50% 55%', 'An interior view of the Eagle private stay at Caanan Resort'],
  19: [2, 'airbnb', 1920, 1080, 640, '48% 52%', 'A second view of the Eagle private stay at Caanan Resort'],
};

function frameFor(photo) {
  const frame = frames[photo.id];
  return frame && String(frame[0]) === String(photo.facility) && frame[1] === photo.category ? frame : undefined;
}

export function photoFor(images, category, preferred) {
  return images.find(photo => photo.category === category && photo.id === preferred) ||
    images.find(photo => photo.category === category);
}

export function editorialPhoto(photo, { thumbnail = false } = {}) {
  if (!photo) return;
  const frame = frameFor(photo);
  const full = photo.image_url;
  const preview = photo.thumbnail_url;
  const responsive = !thumbnail && frame && full && preview && full !== preview;
  return {
    src: thumbnail ? preview || full : full || preview,
    srcSet: responsive ? `${preview} ${frame[4]}w, ${full} ${frame[2]}w` : undefined,
    fallbackSrc: thumbnail ? full : preview,
    width: thumbnail && preview ? frame?.[4] || 640 : frame?.[2] || 1600,
    height: thumbnail && preview ? (frame ? Math.round(frame[3] * frame[4] / frame[2]) : 480) : frame?.[3] || 1050,
    position: frame?.[5],
    alt: frame?.[6] || photo.alt_text || photo.title,
  };
}

export function curatedPhotos(images, property) {
  const order = property.galleryFacilityId === 2 ? [8, 17, 16, 3, 19, 18] : [10, 2];
  const priority = id => order.includes(id) ? order.indexOf(id) : order.length;
  return [...images].sort((first, second) => priority(first.id) - priority(second.id));
}
