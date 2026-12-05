import { useId, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { reviewApi } from './api';
import { todayInNairobi } from '../utils/stayDates';

export function StarInput() {
  const [rating, setRating] = useState(0);
  const id = useId();
  return <fieldset className="review-star-input"><legend>Overall rating</legend>
    <div>{[1, 2, 3, 4, 5].map(value => <label key={value} htmlFor={`${id}-${value}`}>
      <input id={`${id}-${value}`} type="radio" name="rating" value={value} required
        checked={rating === value} onChange={() => setRating(value)} />
      <Star aria-hidden="true" size={25} fill={value <= rating ? 'currentColor' : 'none'} />
      <span className="hr-visually-hidden">{value} {value === 1 ? 'star' : 'stars'}</span>
    </label>)}</div>
  </fieldset>;
}

export default function ReviewForm({ catalogue, initialProperty, initialService, initialAccommodation }) {
  const [property, setProperty] = useState(initialProperty || catalogue[0]?.code || '');
  const selected = catalogue.find(item => item.code === property);
  const [service, setService] = useState(initialService || 'overall');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const category = selected?.services.find(item => item.key === service);
  const activeService = category?.key || 'overall';
  const accommodationField = activeService === 'rooms' ? 'room_type' : 'unit';
  const choices = activeService === 'rooms' ? selected?.rooms : activeService === 'private-stays' ? selected?.units : [];
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const data = new FormData(event.currentTarget);
    const recommended = data.get('recommended');
    const body = {
      property, service: activeService, display_name: data.get('display_name'), title: data.get('title'),
      comment: data.get('comment'), rating: Number(data.get('rating')), consent: data.has('consent'),
      website: data.get('website'), visit_date: data.get('visit_date') || null,
      recommended: recommended ? recommended === 'yes' : null,
      dimensions: Object.fromEntries((category?.dimensions || []).flatMap(key =>
        data.get(key) ? [[key, Number(data.get(key))]] : [])),
      ...(data.get(accommodationField) ? { [accommodationField]: Number(data.get(accommodationField)) } : {}),
    };
    try { setResult(await reviewApi.submit(body)); }
    catch (failure) { setError(failure.message); }
    finally { pending.current = false; setBusy(false); }
  }
  if (result) return <div className="review-notice" role="status"><h3>Thank you for sharing your experience.</h3><p>{result.detail}</p></div>;
  return <form className="review-form" onSubmit={submit} aria-busy={busy}>
    <div className="review-form-grid">
      <label>Property<select value={property} onChange={event => { setProperty(event.target.value); setService('overall'); }}>
        {catalogue.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select></label>
      <label>Service<select value={activeService} onChange={event => setService(event.target.value)}>
        {selected?.services.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
      </select></label>
      {!!choices?.length && <label key={`${property}:${service}`}>Accommodation (optional)
        <select name={accommodationField} defaultValue={property === initialProperty && service === initialService ? initialAccommodation || '' : ''}>
          <option value="">General feedback</option>{choices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      <label>Visit date (optional)<input type="date" name="visit_date" max={todayInNairobi()} /></label>
    </div>
    <StarInput />
    {!!category?.dimensions.length && <details key={`${property}:${service}`}><summary>Rate specific aspects (optional)</summary>
      <div className="review-form-grid">{category.dimensions.map(key => <label key={key}>{key}<select name={key}>
        <option value="">Skip</option>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} / 5</option>)}
      </select></label>)}</div>
    </details>}
    <label>Review title (optional)<input name="title" maxLength={120} /></label>
    <label>Your feedback<textarea name="comment" rows={5} required minLength={5} maxLength={3000} /></label>
    <div className="review-form-grid">
      <label>Public display name<input name="display_name" required maxLength={80} autoComplete="nickname" /></label>
      <label>Would you recommend this experience?<select name="recommended"><option value="">Skip</option><option value="yes">Yes</option><option value="no">No</option></select></label>
    </div>
    <div hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
    <p>Keep contact details, booking references and payment information out of your review. If you received a checkout invitation, use that link to share verified feedback. Eligible account holders can also review through <Link to="/account/reviews">their guest account</Link>.</p>
    <label className="review-checkbox"><input type="checkbox" name="consent" required /> I agree that my display name and review may be published after moderation.</label>
    {error && <p role="alert" className="review-notice">{error}</p>}
    <button className="hr-button" disabled={busy || !selected}>{busy ? 'Submitting…' : 'Submit review'}</button>
  </form>;
}
