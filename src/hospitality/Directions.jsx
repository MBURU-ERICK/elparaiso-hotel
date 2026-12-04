import { ArrowUpRight, MapPin } from 'lucide-react';

export default function Directions({ property, children = 'Get directions', className = 'hr-text-link' }) {
  return <a className={className} href={property.map} target="_blank" rel="noopener noreferrer">
    <MapPin size={17} aria-hidden="true" />{children}<ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
