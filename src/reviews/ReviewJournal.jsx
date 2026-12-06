import { useEffect, useId, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Star } from 'lucide-react';
import SEO from '../components/SEO';
import { Action, EditorialImage } from '../hospitality/Frame';
import { useGallery } from '../hooks/useGallery';
import { editorialPhoto, photoFor } from '../hospitality/cinematicScenes';
import { hotelPhoto, properties } from '../hospitality/properties';
import { reviewApi, reviewQuery, reviewUrl, services } from './api';
import ReviewForm from './ReviewForm';
import './reviews.css';

export function Stars({ rating }) {
  return <span className="review-stars-line"><span aria-hidden="true">
    {[1, 2, 3, 4, 5].map(value => <Star key={value} size={15} fill={value <= Math.round(rating) ? 'currentColor' : 'none'} />)}
  </span><span>{Number(rating).toFixed(1)} / 5</span></span>;
}

export function RatingSummary({ summary, detailed = true, label }) {
  if (!summary?.count) return null;
  return <div className="review-summary">
    <div>{label && <p className="hr-kicker">{label}</p>}<p className="review-average-number">{summary.average.toFixed(1)}<small> / 5</small></p>
      <Stars rating={summary.average} /><p>{summary.count} published {summary.count === 1 ? 'review' : 'reviews'}</p></div>
    {detailed && <ul className="review-distribution" aria-label="Rating distribution">
      {[5, 4, 3, 2, 1].map(value => <li key={value}>
        <span>{value} ★</span><progress aria-label={`${value} star reviews`} value={summary.distribution[value]} max={summary.count} /><span>{summary.distribution[value]}</span>
      </li>)}
    </ul>}
  </div>;
}

function Report({ review }) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try { setNotice((await reviewApi.report(review.id, new FormData(event.currentTarget).get('reason'))).detail); }
    catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <details className="review-report"><summary>Report review</summary><form onSubmit={submit}>
    <label>Reason<input name="reason" minLength={3} maxLength={250} required /></label>
    <button className="hr-button hr-button--outline" disabled={busy}>Send report</button>
    {notice && <p role="status">{notice}</p>}
  </form></details>;
}

export function ReviewCard({ review, report = false }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const long = review.comment.length > 320;
  const initials = review.display_name.split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return <article className="review-entry">
    <div className="review-entry-top"><Stars rating={review.rating} /><span aria-hidden="true" className="review-quote-mark">“</span></div>
    {review.title && <h3>{review.title}</h3>}
    <blockquote id={id}>{long && !expanded ? `${review.comment.slice(0, 320)}…` : review.comment}</blockquote>
    {long && <button className="review-text-button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Read less' : 'Read more'}
    </button>}
    <footer><span className="review-initials" aria-hidden="true">{initials}</span>
      <div><strong>{review.display_name}</strong><p>{review.facility_name} · {review.service_label}</p></div>
      {review.verified === true && <span className="review-badge"><BadgeCheck size={16} aria-hidden="true" /> Verified guest</span>}
    </footer>
    <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })}</time>
    {review.response && <div className="review-reply"><strong>Response from {review.facility_name} management</strong><p>{review.response}</p></div>}
    {report && <Report review={review} />}
  </article>;
}

function useFeed(query, enabled = true) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${query}:${attempt}`;
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    reviewApi.list(query, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key, error: error.message });
    });
    return () => controller.abort();
  }, [enabled, key, query]);
  return { ...(result?.key === key ? result : {}), retry: () => setAttempt(value => value + 1) };
}

function ReviewResults({ query, compact = false, summaryLabel, page = 1, changePage }) {
  const { data, error, retry } = useFeed(query);
  if (error) return <div className="review-notice" role="alert"><p>Guest reviews are temporarily unavailable.</p><button className="hr-button hr-button--outline" onClick={retry}>Reload reviews</button></div>;
  if (!data) return <p className="review-loading" role="status">Loading guest reviews…</p>;
  if (!data.count) return <p className="review-empty">Be the first to share your experience.</p>;
  return <>
    <RatingSummary summary={data.summary} detailed={!compact} label={summaryLabel} />
    <div className={compact ? 'review-collection review-collection--preview' : 'review-collection'}>
      {(compact ? data.results.slice(0, 2) : data.results).map(review => <ReviewCard key={review.id} review={review} report={!compact} />)}
    </div>
    {!compact && (data.previous || data.next) && <nav className="review-pagination" aria-label="Review pages">
      <button className="hr-button hr-button--outline" disabled={!data.previous} onClick={() => changePage(page - 1)}>Previous</button>
      <span aria-live="polite">Page {page}</span>
      <button className="hr-button hr-button--outline" disabled={!data.next} onClick={() => changePage(page + 1)}>Next</button>
    </nav>}
  </>;
}

export function ReviewSection({ property, service, accommodation, title }) {
  const id = useId();
  const path = reviewUrl(property, service, accommodation);
  const query = reviewQuery({ property: property.slug, service, [service === 'rooms' ? 'room_type' : 'unit']: accommodation });
  return <section className="hr-wrap hr-section review-section" aria-labelledby={id}>
    <header><p className="hr-kicker">{property.name}</p><h2 id={id}>{title || (service ? `Guest voices · ${services[service]}` : 'Through our guests’ eyes')}</h2></header>
    <ReviewResults query={query} compact />
    <div className="hr-actions"><Action to={path} variant="outline">Read all reviews</Action><Action to={`${path}#write-review`}>Write a review</Action></div>
  </section>;
}

export default function ReviewJournal({ property }) {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const isResort = property?.slug === 'caanan-resort';
  const { images } = useGallery({ facility: property?.galleryFacilityId, category: 'garden', enabled: isResort });
  const heroPhoto = isResort ? editorialPhoto(photoFor(images, 'garden', 8)) : hotelPhoto;
  useEffect(() => {
    if (hash === '#write-review') document.getElementById('write-review')?.scrollIntoView();
  }, [hash]);
  const [catalogue, setCatalogue] = useState(null);
  const [catalogueError, setCatalogueError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    reviewApi.catalogue().then(data => { if (active) { setCatalogue(data); setCatalogueError(false); } })
      .catch(() => { if (active) setCatalogueError(true); });
    return () => { active = false; };
  }, [revision]);
  const destination = property?.slug || params.get('property') || '';
  const current = catalogue?.find(item => item.code === destination);
  const service = params.get('service') || '';
  const accommodationField = service === 'rooms' ? 'room_type' : 'unit';
  const accommodation = params.get(accommodationField) || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const sort = params.get('sort') || 'recent';
  const filters = {
    service, [accommodationField]: accommodation, rating: params.get('rating'),
    verified: params.get('verified'), from: params.get('from'), to: params.get('to'),
  };
  const query = reviewQuery({ property: destination, ...filters, sort, page });
  const filtered = Object.values(filters).some(Boolean);
  const overall = useFeed(reviewQuery({ property: destination }), filtered);
  const resultsId = useId();
  const path = reviewUrl(property);
  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    if (key === 'property') next.delete('service');
    if (['property', 'service'].includes(key)) { next.delete('room_type'); next.delete('unit'); }
    setParams(next);
  }
  return <main className="hr-page review-journal">
    <SEO title={property ? `${property.name} Guest Reviews` : 'Guest Reviews in Rumuruti'} description={property ? `Read guest feedback and share your experience at ${property.name}.` : 'Read guest feedback and share your experience at Elparaiso Hotel or Caanan Resort.'} path={path} resort={isResort} />
    <section className="review-hero" data-enter>
      <div className={`wrap hr-wrap ${heroPhoto ? 'hr-editorial-split' : 'review-hero--text'}`}>
      <div className="hero-text"><p className="hr-kicker">{property?.name || 'Elparaiso Hotel & Caanan Resort'}</p>
        <h1>Through our guests’ eyes</h1>
        <p>{isResort ? 'Guest stories from private stays, garden visits and gatherings at Caanan.' : property ? 'Guest reflections on rooms, meals and gatherings at Elparaiso.' : 'Reflections on stays, meals and gatherings in Rumuruti.'}</p>
        <a className="hr-button btn" href="#write-review">Write a review</a>
      </div>
      {heroPhoto && <EditorialImage image={heroPhoto} priority sizes="(max-width: 720px) 90vw, 46vw" />}
      </div>
    </section>
    <section className="hr-section review-journal-body" aria-labelledby="review-journal-title">
      <div className="wrap hr-wrap review-section">
      <h2 id="review-journal-title">Guest reviews</h2>
      {filtered && <RatingSummary summary={overall.data?.summary} label="All published reviews" />}
      {!property && <nav className="hr-actions" aria-label="Property review pages">{properties.map(item => <Link key={item.slug} className="hr-text-link" to={reviewUrl(item)}>{item.name} reviews</Link>)}</nav>}
      <div className="review-filters">
        {!property && <label>Property<select value={destination} onChange={event => update('property', event.target.value)}>
          <option value="">Both properties</option>{properties.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
        </select></label>}
        <label>Service<select value={service} onChange={event => update('service', event.target.value)}>
          <option value="">All services</option>{(current?.services || Object.entries(services).filter(([key]) => !property || key === 'overall' || property.sections.some(([, section]) => section === key || (section === 'bar-lounge' && ['bar', 'lounge'].includes(key)))).map(([key, label]) => ({ key, label }))).map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select></label>
        {(service === 'rooms' || service === 'private-stays') && !!(service === 'rooms' ? current?.rooms : current?.units)?.length &&
          <label>Accommodation<select value={accommodation} onChange={event => update(accommodationField, event.target.value)}>
            <option value="">All accommodation</option>{(service === 'rooms' ? current.rooms : current.units).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>}
        <label>Sort by<select value={sort} onChange={event => update('sort', event.target.value)}><option value="recent">Most recent</option><option value="highest">Highest rating</option><option value="lowest">Lowest rating</option></select></label>
        <label>Rating<select value={params.get('rating') || ''} onChange={event => update('rating', event.target.value)}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>
        <label htmlFor={`${resultsId}-from`}>Reviewed from<input id={`${resultsId}-from`} type="date" value={filters.from || ''} max={filters.to || undefined} onChange={event => update('from', event.target.value)} /></label>
        <label htmlFor={`${resultsId}-to`}>Reviewed through<input id={`${resultsId}-to`} type="date" value={filters.to || ''} min={filters.from || undefined} onChange={event => update('to', event.target.value)} /></label>
        <label className="review-checkbox"><input type="checkbox" checked={params.get('verified') === 'true'} onChange={event => update('verified', event.target.checked ? 'true' : '')} /> Verified guests</label>
      </div>
      <div className="review-results" role="region" aria-labelledby={`${resultsId}-heading`}>
        <h3 id={`${resultsId}-heading`} tabIndex={-1}>Review results</h3>
        <ReviewResults query={query} summaryLabel={filtered ? 'Matching reviews' : undefined} page={page} changePage={value => {
          update('page', value);
          document.getElementById(`${resultsId}-heading`)?.focus();
        }} />
      </div>
      {(current?.google_read || current?.google_write) && <div className="hr-actions review-external">
        {current.google_read && <a className="hr-text-link" href={current.google_read} target="_blank" rel="noopener noreferrer">Read reviews on Google</a>}
        {current.google_write && <a className="hr-text-link" href={current.google_write} target="_blank" rel="noopener noreferrer">Review us on Google</a>}
      </div>}
      </div>
    </section>
    <section className="hr-section review-journal-body" id="write-review" tabIndex={-1} aria-labelledby="write-review-title">
      <div className="wrap hr-wrap hr-editorial-split review-submit">
      <div><h2 id="write-review-title">Share your experience</h2><p>Your feedback helps us make the next welcome better.</p></div>
      {catalogue?.length ? <ReviewForm key={`${destination}:${service}:${accommodation}`} catalogue={catalogue} initialProperty={destination} initialService={service} initialAccommodation={accommodation} />
        : catalogueError ? <div role="alert"><p>The review form is temporarily unavailable.</p><button className="hr-button hr-button--outline" onClick={() => setRevision(n => n + 1)}>Reload review form</button></div>
          : <p role="status">{catalogue ? 'Review submissions are unavailable.' : 'Loading the review form…'}</p>}
      </div>
    </section>
  </main>;
}
