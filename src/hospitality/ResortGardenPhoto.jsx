import { useState } from 'react';
import { useGallery } from '../hooks/useGallery';

function GardenPhoto({ facility, className, priority }) {
  const { images } = useGallery({ facility, category: 'garden', featured: true });
  const [failed, setFailed] = useState([]);
  const image = images.find(item => item.image_url && !failed.includes(item.image_url));
  if (!image) return null;
  return <img className={className} src={image.image_url} alt={image.alt_text || image.title}
    width="1600" height="1050" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" onError={() => setFailed(current => [...current, image.image_url])} />;
}

export default function ResortGardenPhoto({ facility, className, priority = false }) {
  return facility ? <GardenPhoto key={facility} facility={facility} className={className} priority={priority} /> : null;
}
