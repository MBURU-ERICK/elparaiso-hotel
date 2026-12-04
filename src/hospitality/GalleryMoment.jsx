export default function GalleryMoment({ photo }) {
  return <section className="hr-photo-moment" aria-label="Elparaiso Hotel in photographs">
    <img src={photo.image_url} alt={photo.alt_text || photo.title} width="1600" height="900" loading="lazy" decoding="async" />
  </section>;
}
