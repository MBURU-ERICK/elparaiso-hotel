import { resolveImageUrl } from '../config/imageUrl.js';

const legacyGalleryThumbnail = /\/api\/gallery\/files\/\d+\/thumbnail\/(?:[?#]|$)/;

export function unitPhotos(unit) {
  // The unit serializer appends published attachments as full-size URLs.
  // Stored gallery thumbnails predate facility ownership and can point at other properties.
  return [...new Set((unit?.images || []).map(photo =>
    resolveImageUrl(typeof photo === 'string' ? photo : photo?.image_url))
    .filter(url => url && !legacyGalleryThumbnail.test(url)))];
}
