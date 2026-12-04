export const photoFor = (images, category) => images.find(photo => photo.category === category);

export function editorialPhoto(photo) {
  return photo && {
    src: photo.image_url || photo.thumbnail_url,
    preview: photo.thumbnail_url,
    fallbackSrc: photo.thumbnail_url,
    width: 1600,
    height: 1050,
    alt: photo.alt_text || photo.title,
  };
}
