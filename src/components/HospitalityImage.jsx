import { useState } from 'react';
import { resolveImageUrl } from '../config/imageUrl';

function ImageRequest({ src, fallbackSrc, srcSet, sizes, alt, width, height, priority, position, className, fallback, onError }) {
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(false);
  if (status === 'failed') return fallback ?? <span className="hr-room-no-photo" role="status">Photograph unavailable</span>;

  return <img
    key={retry ? 'fallback' : 'requested'}
    className={className}
    src={retry ? fallbackSrc : src}
    srcSet={retry ? undefined : srcSet}
    sizes={!retry && srcSet ? sizes : undefined}
    alt={alt}
    width={width}
    height={height}
    style={position ? { objectPosition: position } : undefined}
    loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : undefined}
    decoding={priority ? undefined : 'async'}
    data-image-state={status}
    ref={element => { if (element?.complete && element.naturalWidth) setStatus('loaded'); }}
    onLoad={() => setStatus('loaded')}
    onError={event => {
      if (!retry && fallbackSrc) {
        setRetry(true);
        return;
      }
      setStatus('failed');
      onError?.(event);
    }}
  />;
}

export default function HospitalityImage({ src, fallbackSrc, srcSet, alt = '', width = 800, height = 600, ...props }) {
  const fallback = resolveImageUrl(fallbackSrc);
  const source = resolveImageUrl(src) || fallback;
  if (!source) return props.fallback ?? <span className="hr-room-no-photo">Photograph unavailable</span>;

  return <ImageRequest key={JSON.stringify([source, fallback, srcSet])}
    src={source} fallbackSrc={fallback && (fallback !== source || srcSet) ? fallback : ''}
    srcSet={srcSet} alt={alt} width={width} height={height} {...props} />;
}
