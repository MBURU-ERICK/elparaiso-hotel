import { useRef, useState } from 'react';
import { customerRequest } from '../customer/customerApi';

export default function ServiceEnquiry({ property, service = 'general' }) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await customerRequest(`/api/properties/${property.slug}/enquiries/${service}/`, {
        method: 'POST', body: JSON.stringify(fields), signal: AbortSignal.timeout(15000),
      });
      if (!result?.reference) throw new Error('We could not verify that the enquiry was received. Please contact the property team before trying again.');
      setReference(result.reference);
    } catch (failure) {
      setError(failure.message || 'Your enquiry could not be sent.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (reference) return <p role="status">Enquiry received. Reference {reference}.</p>;
  return <form className="hr-enquiry" onSubmit={submit} aria-busy={busy} aria-label={`Enquire at ${property.name}`}>
    <label>Name<input name="name" autoComplete="name" minLength="2" maxLength="150" required /></label>
    <label>Email<input name="email" autoComplete="email" type="email" required /></label>
    <label>Phone<input name="phone" autoComplete="tel" type="tel" minLength="7" maxLength="30" required /></label>
    <label>Subject<input name="subject" maxLength="200" required /></label>
    <label className="hr-enquiry-wide">Message<textarea name="message" minLength="10" maxLength="4000" rows="5" required /></label>
    {error && <p className="hr-enquiry-wide" role="alert">{error}</p>}
    <button className="hr-button" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'}</button>
  </form>;
}
