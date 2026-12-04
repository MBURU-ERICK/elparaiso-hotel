import HospitalityImage from '../components/HospitalityImage';
import { useState } from 'react';
import { useGallery } from '../hooks/useGallery';

function GardenPhoto({ facility, className, priority }) {
  const { images } = useGallery({ facility, category: 'garden' });
  const [failed, setFailed] = useState([]);
  const image = images.find(item => item.image_url && !failed.includes(item.image_url));
  if (!image) return null;
  return <HospitalityImage className={className} src={image.image_url} fallbackSrc={image.thumbnail_url} alt={image.alt_text || image.title}
    width={1600} height={1050} priority={priority} onError={() => setFailed(current => [...current, image.image_url])} />;
}

export default function ResortGardenPhoto({ facility, className, priority = false }) {
  return facility ? <GardenPhoto key={facility} facility={facility} className={className} priority={priority} /> : null;
}
