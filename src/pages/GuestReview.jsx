import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquareHeart } from 'lucide-react';
import { StarInput } from '../reviews/ReviewForm';
import '../reviews/reviews.css';
import { customerRequest } from '../customer/customerApi';
export default function GuestReview() {
  const [params] = useSearchParams(), token = params.get('token') || '';
  const [eligibility, setEligibility] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  useEffect(() => {
    if (!token) return;
    let active = true;
    customerRequest(`/api/customers/stay-review/?${new URLSearchParams({ token })}`).then(data => { if (active) setEligibility(data); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [token]);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    const data = new FormData(event.currentTarget);
    const dimensions = Object.fromEntries((eligibility?.dimensions || []).flatMap(key => data.get(key) ? [[key, Number(data.get(key))]] : []));
    try { const result = await customerRequest('/api/customers/stay-review/', { method: 'POST', body: JSON.stringify({ token, rating: Number(data.get('rating')), comment: data.get('comment'), title: data.get('title'), consent: data.has('consent'), dimensions }) }); setNotice(result.detail); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <main className="section checkout-review-page"><div className="checkout-review-intro"><MessageSquareHeart size={38} /><span className="eyebrow">UNTIL WE WELCOME YOU AGAIN</span><h1>How was your stay?</h1><p>A little feedback helps us make the next welcome even better.</p></div>{!token ? <div className="portal-panel"><h2>Reviews open after checkout.</h2><p>Our team will email your personal review link once your checkout is recorded. You won’t need an account.</p><Link to="/reviews#write-review">Share public feedback</Link></div> : notice ? <div className="portal-panel" role="status"><h2>Thank you for staying with us.</h2><p>{notice}</p><Link to="/">Return to Elparaiso →</Link></div> : <>{error && <p role="alert" className="portal-alert">{error}</p>}{!eligibility && !error && <p role="status">Checking your checkout details…</p>}{eligibility?.reviewed ? <div className="portal-panel"><h2>Thank you for your feedback.</h2><p>{eligibility.detail}</p></div> : eligibility && <form className="portal-form portal-panel" onSubmit={submit}><small>Verified visit · {eligibility.facility_name || "Elparaiso Hospitality"}</small><StarInput /><label>Review title (optional)<input name="title" maxLength={120} /></label>{!!eligibility.dimensions?.length && <details><summary>Rate specific aspects (optional)</summary>{eligibility.dimensions.map(key => <label key={key}>{key}<select name={key}><option value="">Skip</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label>)}</details>}<label>Tell us about your experience<textarea name="comment" rows="6" minLength={5} maxLength={3000} placeholder="What made your visit special? What could we improve?" required /></label><small>The team will review your feedback before publication. Please avoid including payment or personal information.</small><label><input type="checkbox" name="consent" required /> I consent to publication after moderation.</label><button disabled={busy}>{busy ? 'Sharing…' : 'Share my review →'}</button></form>}</>}</main>;
}
