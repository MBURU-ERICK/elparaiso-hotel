import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { propertyCode } from '../staff/scope';
import { customerRequest } from '../customer/customerApi';
import { properties } from '../hospitality/properties';
import { RatingSummary, ReviewCard } from './ReviewJournal';
import { reviewQuery, services } from './api';

const base = '/api/customers/staff/feedback/';
const statuses = ['pending', 'published', 'hidden', 'rejected', 'flagged'];

function Moderation({ review, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  async function save(event) {
    event.preventDefault();
    if (lock.current) return;
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    if (payload.status !== review.status && !window.confirm('Apply this moderation status?')) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await customerRequest(`${base}${review.id}/moderate/`, { method: 'POST', body: JSON.stringify(payload) });
      onSaved();
    } catch (failure) { setError(failure.message); }
    finally { lock.current = false; setBusy(false); }
  }
  return <form className="portal-form" onSubmit={save}>
    <label>Moderation status<select name="status" aria-label="Moderation status" defaultValue={review.status}>{statuses.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
    <label>Public response<textarea name="response" rows={3} maxLength={2000} defaultValue={review.response} /></label>
    <label>Reason for this action<input name="reason" minLength={3} maxLength={500} required /></label>
    <button className="portal-button" disabled={busy}>{busy ? 'Saving…' : 'Save moderation'}</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}

function GoogleLinks({ property }) {
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const path = `${base}links/?${reviewQuery({ property })}`;
  useEffect(() => {
    const controller = new AbortController();
    customerRequest(path, { signal: controller.signal }).then(setData).catch(() => {
      if (!controller.signal.aborted) setNotice('Google links are unavailable for this property.');
    });
    return () => controller.abort();
  }, [path]);
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await customerRequest(path, { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) });
      setNotice('Google review links saved.');
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }
  return <details className="portal-panel"><summary>Official Google review links</summary>
    {data && <form className="portal-form" onSubmit={save}>
      <label>Read Google reviews URL<input name="google_read" type="url" defaultValue={data.google_read} /></label>
      <label>Write a Google review URL<input name="google_write" type="url" defaultValue={data.google_write} /></label>
      <button className="portal-button" disabled={busy}>Save links</button>
    </form>}{notice && <p role="status">{notice}</p>}
  </details>;
}

export default function StaffFeedback() {
  const { user, property } = useOutletContext();
  const allowedProperties = (property ? [property] : user.facilities || []).filter(f => f.actions?.includes('manage')).map(propertyCode).filter(Boolean);
  const [filters, setFilters] = useState({ property: property?.code || '', service: '', status: '', rating: '', from: '', to: '', q: '' });
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const [exportError, setExportError] = useState('');
  const query = reviewQuery(filters);
  const key = `${query}:${page}:${revision}`;
  const canModerate = allowedProperties.length > 0;
  useEffect(() => {
    if (!canModerate) return;
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.all([customerRequest(`${base}?${query}&page=${page}`, { signal }), customerRequest(`${base}analytics/?${query}`, { signal })])
      .then(([data, analytics]) => { if (!signal.aborted) setResult({ key, data, analytics }); })
      .catch(error => { if (!signal.aborted) setResult({ key, error: error.message }); });
    return () => controller.abort();
  }, [canModerate, key, page, query]);
  function update(field, value) {
    setPage(1);
    setFilters(previous => ({ ...previous, [field]: value, ...(field === 'property' ? { service: '' } : {}) }));
  }
  async function exportReviews() {
    setExportError('');
    try {
      const file = await customerRequest(`${base}export/?${query}`, { download: true });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'guest-feedback.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setExportError(error.message); }
  }
  const visible = result?.key === key ? result : null;
  const analytics = visible?.analytics;
  const allowedServices = filters.property === 'elparaiso-hotel' ? ['overall', 'rooms', 'conference', 'restaurant', 'bar', 'lounge']
    : filters.property === 'caanan-resort' ? ['overall', 'private-stays', 'garden', 'kids-zone', 'conference', 'restaurant'] : Object.keys(services);
  if (!canModerate) return <p className="portal-panel">Guest feedback moderation requires a property manager assignment.</p>;
  return <section className="staff-feedback" aria-label="Review moderation">
    <div className="review-filters">
      {!property && <label>Property<select value={filters.property} onChange={event => update('property', event.target.value)}><option value="">All assigned properties</option>{properties.filter(item => allowedProperties.includes(item.slug)).map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>}
      <label>Service<select value={filters.service} onChange={event => update('service', event.target.value)}><option value="">All services</option>{allowedServices.map(value => <option key={value} value={value}>{services[value]}</option>)}</select></label>
      <label>Status<select value={filters.status} onChange={event => update('status', event.target.value)}><option value="">All statuses</option>{statuses.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label>Rating<select value={filters.rating} onChange={event => update('rating', event.target.value)}><option value="">All ratings</option>{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</select></label>
      <label>From date<input type="date" value={filters.from} onChange={event => update('from', event.target.value)} /></label>
      <label>To date<input type="date" value={filters.to} onChange={event => update('to', event.target.value)} /></label>
      <label>Search reviews<input type="search" value={filters.q} onChange={event => update('q', event.target.value)} /></label>
      <button className="portal-button" onClick={exportReviews}>Export reviews</button>
    </div>
    {exportError && <p role="alert">{exportError}</p>}
    {visible?.error && <div role="alert" className="portal-alert">{visible.error} <button onClick={() => setRevision(value => value + 1)}>Retry</button></div>}
    {!visible && <p role="status">Loading guest feedback…</p>}
    {analytics && <section className="portal-panel">
      <h2>Reputation overview</h2><RatingSummary summary={analytics} />
      <p>{analytics.count} published · {analytics.pending} pending · {analytics.verified} verified</p>
      {analytics.response_rate !== null && <p>Management response rate {Math.round(analytics.response_rate * 100)}%</p>}
      <div className="review-analytics-groups">
        <div><h3>Properties</h3>{analytics.properties.map(item => <p key={item.facility__code}>{item.facility__name} · {Number(item.average).toFixed(1)} / 5 · {item.count}</p>)}</div>
        <div><h3>Services</h3>{analytics.services.map(item => <p key={`${item.facility__code}:${item.service}`}>{properties.find(p => p.slug === item.facility__code)?.name} · {services[item.service]} · {Number(item.average).toFixed(1)} / 5 · {item.count}</p>)}</div>
        <div><h3>Monthly feedback</h3>{analytics.months.map(item => <p key={item.month}>{new Date(item.month).toLocaleDateString('en-KE', { month: 'long', year: 'numeric' })} · {item.count} · {Number(item.average).toFixed(1)} / 5</p>)}</div>
      </div>
    </section>}
    {filters.property && <GoogleLinks key={filters.property} property={filters.property} />}
    {visible?.data?.results.map(review => <div className="portal-panel" key={`${review.id}:${revision}`}>
      <ReviewCard review={review} />
      {review.report_count > 0 && <details><summary>{review.report_count} reports</summary>{review.reports.map((reason, index) => <p key={index}>{reason}</p>)}</details>}
      {!!review.history.length && <details><summary>Moderation history</summary>{review.history.map((entry, index) => <p key={index}>{entry.status} · {entry.reason} · {new Date(entry.created_at).toLocaleDateString()}</p>)}</details>}
      <Moderation review={review} onSaved={() => setRevision(value => value + 1)} />
    </div>)}
    {visible?.data?.count === 0 && <p className="portal-panel">No reviews match these filters.</p>}
    {(visible?.data?.previous || visible?.data?.next) && <nav className="review-pagination" aria-label="Moderation pages">
      <button disabled={!visible.data.previous} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span>
      <button disabled={!visible.data.next} onClick={() => setPage(page + 1)}>Next</button>
    </nav>}
  </section>;
}
