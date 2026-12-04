import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EditorialImage } from './Frame';

export default function EditorialCard({ title, copy, image, to, action, variant = 'landscape' }) {
  const media = useRef(null);
  useEffect(() => {
    if (variant !== 'feature' || !media.current || !('IntersectionObserver' in window) ||
      !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const frame = media.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      frame.animate([{ clipPath: 'inset(0 0 10% 0)' }, { clipPath: 'inset(0)' }],
        { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
      observer.disconnect();
    }, { threshold: .15 });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [variant, image?.src]);
  const [failed, setFailed] = useState(null);
  const hasImage = image && failed !== image.src;
  return <article className={`hr-editorial-card hr-editorial-card--${variant}${hasImage ? ' has-image' : ''}`}>
    <Link to={to}>
      {hasImage && <div ref={media} className="hr-editorial-card-media">
        <EditorialImage image={variant === 'supporting' && image.preview ? { ...image, src: image.preview } : image} sizes="(max-width: 760px) 92vw, 62vw" onError={() => setFailed(image.src)} />
      </div>}
      <div className="hr-editorial-card-copy">
        <h3>{title}</h3>
        {copy && <p>{copy}</p>}
        <span className="hr-editorial-card-link">{action}<ArrowUpRight size={19} aria-hidden="true" /></span>
      </div>
    </Link>
  </article>;
}
