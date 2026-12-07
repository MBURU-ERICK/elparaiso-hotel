import WorkspaceHeader from './WorkspaceHeader';
import { useCallback, useEffect, useState } from 'react';
import { galleryApi } from '../services/galleryApi';
import { staffRequest } from '../services/staffApi';
import { useOutletContext } from 'react-router-dom';
import { scopedPage } from '../staff/scope';
import GalleryCard from './GalleryCard';
import GalleryLightbox from './GalleryLightbox';
import GalleryUploadForm from './GalleryUploadForm';
export default function GalleryManager() {
  const [images, setImages] = useState([]);
  const { user, property } = useOutletContext();
  const facilities = user.facilities.filter(f => f.actions.includes("manage") && (!property || f.id === property.id));
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [photoIndex, setPhotoIndex] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const read = useCallback(() => property
    ? scopedPage(staffRequest, "/api/gallery/staff/images/", image => image.facility === property.id, page)
    : galleryApi.staffList(page), [page, property]);
  const load = useCallback(async () => {
    try {
      const data = await read();
      setError(''); setImages(data.results); setCount(data.count);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }, [read]);
  useEffect(() => {
    let active = true;
    read().then(data => {
      if (!active) return;
      setImages(data.results); setCount(data.count);
      setError('');
    }).catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [read]);
  async function mutate(fn, message) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try { await fn(); setMessage(message); await load(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section className="gallery-manager"><WorkspaceHeader eyebrow="YOUR PROPERTY PHOTO COLLECTION" title="Photo library" description="Curate the photographs behind every welcome. Airbnb room photos follow their room’s publication settings." actions={<span className="booking-status status-confirmed">{count} photographs</span>} />
    {error && <div role="alert"><p>{error}</p><button onClick={() => { setLoading(true); load(); }}>Try again</button></div>}
    {message && <p role="status">{message}</p>}
    {!loading && !facilities.length && <p>You need a facility manager assignment to manage photographs.</p>}
    {!!facilities.length && <GalleryUploadForm key={editing?.id || 'new'} image={editing} facilities={facilities} onCancel={editing ? () => setEditing(null) : undefined} onSaved={() => { setEditing(null); setMessage('Photograph saved.'); load(); }} />}
    {loading ? <p role="status">Loading photographs…</p> : !images.length ? !error && <p>No photographs yet.</p> : <div className="gallery-grid">{images.map((image, index) => <div className="unit-management-card gallery-management-card" key={image.id}>
      <GalleryCard image={image} onOpen={() => setPhotoIndex(index)} /><p>{image.published ? 'Published' : 'Private draft'} · Order {image.display_order}</p>
      <div className="gallery-actions"><button disabled={busy} onClick={() => setEditing(image)}>Edit</button>
        <button disabled={busy} onClick={() => mutate(() => galleryApi.update(image.id, { published: !image.published }), 'Publication updated.')}>{image.published ? 'Unpublish' : 'Publish'}</button>
        <button disabled={busy} onClick={() => setDeleting(image)}>Delete</button></div></div>)}</div>}
    {photoIndex !== null && <GalleryLightbox images={images} initialIndex={photoIndex} propertyName={property?.name || "Staff gallery"} onClose={() => setPhotoIndex(null)} />}
    {deleting && <div role="alertdialog" aria-modal="false" aria-labelledby="delete-title" className="gallery-confirm"><h2 id="delete-title">Delete “{deleting.title}”?</h2><p>This removes the photograph from the gallery.</p><button disabled={busy} onClick={() => mutate(async () => { await galleryApi.remove(deleting.id); setDeleting(null); }, 'Photograph deleted.')}>Confirm delete</button><button disabled={busy} onClick={() => setDeleting(null)}>Keep photograph</button></div>}
    {count > 24 && <nav className="gallery-pagination" aria-label="Staff gallery pages"><button disabled={page === 1 || loading} onClick={() => { setLoading(true); setPage(p => p - 1); }}>Previous</button><span>Page {page}</span><button disabled={page * 24 >= count || loading} onClick={() => { setLoading(true); setPage(p => p + 1); }}>Next</button></nav>}
  </section>;
}
