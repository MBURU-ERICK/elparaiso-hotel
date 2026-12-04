import { useEffect, useState } from 'react';
import { apiMediaUrl } from '../config/api';
import { galleryApi } from '../services/galleryApi';
export function useGallery({ category = '', featured = false, facility = '', page = 1, enabled = true } = {}) {
  const [state, setState] = useState({ images: [], count: 0, loading: true, error: '', key: '' });
  const [revision, setRevision] = useState(0);
  const queryKey = `${category}:${featured}:${facility}:${page}:${revision}`;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    galleryApi.list({ category, featured, facility, page, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setState({ images: data.results
        .filter(image => !facility || String(image.facility) === String(facility))
        .map(image => ({ ...image, image_url: apiMediaUrl(image.image_url), thumbnail_url: apiMediaUrl(image.thumbnail_url) }))
        .filter(image => image.image_url || image.thumbnail_url), count: data.count, hasNext: Boolean(data.next), hasPrevious: Boolean(data.previous), loading: false, error: '', key: queryKey }); })
      .catch(error => { if (!controller.signal.aborted) setState({ images: [], count: 0, loading: false, error: error.message, key: queryKey }); });
    return () => controller.abort();
  }, [category, featured, facility, page, revision, queryKey, enabled]);
  const visible = enabled && state.key === queryKey ? { images: state.images, count: state.count, hasNext: state.hasNext, hasPrevious: state.hasPrevious, loading: state.loading, error: state.error } : { images: [], count: 0, loading: true, error: '' };
  return { ...visible, retry: () => setRevision(n => n + 1) };
}
