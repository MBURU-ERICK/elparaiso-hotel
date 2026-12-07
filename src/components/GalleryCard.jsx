import { resolveImageUrl } from '../config/imageUrl';
import { Expand, ImageOff } from 'lucide-react';
export default function GalleryCard({ image, priority = false, onOpen, sizes = "(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 28vw" }) {
  const full = resolveImageUrl(image.image_url);
  const thumbnail = resolveImageUrl(image.thumbnail_url);
  const photo = <>{full ? <img src={full} srcSet={thumbnail && thumbnail !== full ? `${thumbnail} 640w, ${full} 1920w` : undefined}
    sizes={sizes}
    alt={image.alt_text || image.title} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" onError={event => {
      const element = event.currentTarget;
      element.hidden = true;
      element.nextElementSibling.hidden = false;
    }} /> : null}<div className="gallery-image-fallback" hidden={Boolean(full)}><ImageOff size={20} aria-hidden="true" /> Photo unavailable</div>
    <div className="gallery-item-overlay"><span>{image.category}</span><h3>{image.title}</h3>{image.description && <p>{image.description}</p>}</div>
    {onOpen && <span className="journal-photo-expand" aria-hidden="true"><Expand size={18} /> View photo</span>}</>;
  return <article className="gallery-item">{onOpen ? <button type="button" className="journal-photo-button" aria-label={`View ${image.title} photograph`} aria-haspopup="dialog" onClick={onOpen}>{photo}</button> : photo}</article>;
}
