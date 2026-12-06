import { useEffect, useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, FileDown } from 'lucide-react';
import SEO from '../components/SEO';
import { bookingPath, diningPhoto, hotel, properties } from '../hospitality/properties';
import { EditorialImage } from '../hospitality/Frame';
import { editorialPhoto } from '../hospitality/cinematicScenes';
import { useGallery } from '../hooks/useGallery';
import { customerRequest } from '../customer/customerApi';
import { downloadUrl, publicEndpoint, publicResources, serviceNames } from './api';
import './resources.css';

export function ResourceRows({ rows }) {
  const groups = Map.groupBy ? Map.groupBy(rows, row => row.category || '') : rows.reduce((map, row) => {
    const key = row.category || '';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
    return map;
  }, new Map());
  return <div className="resource-sheet">
    {[...groups].map(([category, items]) => <section key={category} className="resource-sheet-section">
      {category && <h2>{category}</h2>}
      <dl>{items.map((row, index) => <div key={index} className="resource-sheet-row">
        <dt>{row.name}{!row.available && <small>Currently unavailable</small>}</dt>
        <dd className="resource-sheet-description">{row.description}
          {[row.serving, row.dietary, row.allergens].filter(Boolean).map((note, i) => <small key={i}>{note}</small>)}
        </dd>
        {row.price != null && <dd className="resource-price">KES {row.price}</dd>}
      </div>)}</dl>
    </section>)}
  </div>;
}

function ResourceLines({ items, heading: Heading = 'h2' }) {
  return <ul className="resource-lines">{items.map(item => <li key={item.id}>
    <div><p className="hr-kicker">{item.property_name} · {serviceNames[item.service] || item.service}</p>
      <Heading><Link to={item.path}>{item.title} <ArrowUpRight size={17} aria-hidden="true" /></Link></Heading>
      {item.description && <p>{item.description}</p>}
    </div>
    <a className="hr-text-link resource-download" href={downloadUrl(item)} aria-label={`Download ${item.title} PDF`}><FileDown size={17} aria-hidden="true" /> Download PDF</a>
  </li>)}</ul>;
}

export function ServiceResources({ property, service }) {
  const id = useId();
  const [result, setResult] = useState(null);
  const code = property.slug;
  useEffect(() => {
    const controller = new AbortController();
    publicResources({ property: code, service }, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({ code, service, data }); })
      .catch(() => {});
    return () => controller.abort();
  }, [code, service]);
  if (result?.code !== code || result.service !== service || !result.data.results.length) return null;
  return <section className="hr-wrap hr-section resource-section" aria-labelledby={id}>
    <h2 id={id}>{serviceNames[service]} resources</h2><ResourceLines items={result.data.results} heading="h3" />
  </section>;
}

export default function ResourceLibrary({ property, roomId: slug }) {
  const filterId = useId();
  const [filters, setFilters] = useSearchParams();
  const [notice, setNotice] = useState('');
  const code = property?.slug || filters.get('property') || '';
  const selectedProperty = property || properties.find(item => item.slug === code);
  const services = Object.entries(serviceNames).filter(([key]) => key !== 'hotel_rooms' && (
    key === 'general' || !selectedProperty || selectedProperty.features.includes(key === 'rooms' ? 'hotel_rooms' : key)
  ));
  const requestedService = filters.get('service');
  const service = services.some(([key]) => key === requestedService) ? requestedService : '';
  const page = Number(filters.get('page')) || 1;
  const path = slug ? `/${code}/resources/${slug}` : property ? `/${code}/resources` : '/resources';
  const key = JSON.stringify({ code, service, page, slug });
  const [state, setState] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const request = slug ? customerRequest(publicEndpoint(code, slug), { signal: controller.signal })
      : publicResources({ property: code, service, page }, controller.signal);
    request.then(data => { if (!controller.signal.aborted) setState({ key, data }); })
      .catch(error => { if (!controller.signal.aborted) setState({ key, error }); });
    return () => controller.abort();
  }, [code, key, page, service, slug]);
  const active = state?.key === key ? state : {};
  const document = slug ? active.data : null;
  const isResortLibrary = Boolean(property && property !== hotel && !slug);
  const gallery = useGallery({ category: 'garden', facility: property?.galleryFacilityId, enabled: isResortLibrary });
  const heroPhoto = slug ? undefined : isResortLibrary ? editorialPhoto(gallery.images[0]) : diningPhoto;
  const title = document?.title || (slug ? 'Guest resource' : property ? `${property.name} resources` : 'Guest resources');
  function update(field, value) {
    const next = new URLSearchParams(filters);
    if (field !== 'page') next.delete('page');
    if (field === 'property') next.delete('service');
    if (value) next.set(field, value); else next.delete(field);
    setFilters(next);
  }
  function changePage(value) {
    update('page', value);
    window.document.getElementById('resource-results')?.focus();
  }
  async function share() {
    try {
      const url = window.location.origin + path;
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); setNotice('Link copied.'); }
    } catch (error) {
      if (error.name !== 'AbortError') setNotice('Copy this page’s address from your browser.');
    }
  }
  const description = document?.description || (property
    ? `Find current menus, rates and guest information for ${property.name} in Rumuruti.`
    : 'Find current menus, rates and guest information for Elparaiso Hotel and Caanan Resort.');
  return <main className="hr-page resource-library">
    <SEO title={title} description={description} path={path} resort={code === "caanan-resort"} noindex={Boolean(slug && active.error)} />
    <section className={slug ? 'resource-heading' : 'resource-heading resource-heading--library'} data-enter>
      <div className={heroPhoto ? 'wrap hr-wrap resource-heading-inner hr-editorial-split' : 'wrap hr-wrap resource-heading-inner'}>
        <div className="hero-text">
          <p className="hr-kicker">{property?.name || 'Elparaiso Hotel & Caanan Resort'}</p>
          <h1>{title}</h1>
          {!slug && <><p>Menus, accommodation rates and guest information for stays and visits in Rumuruti.</p><a className="hr-button hr-button--primary btn" href="#browse-resources">Browse resources</a></>}
          {document?.description && <p>{document.description}</p>}
          {document && <p>Revision dated {new Date(document.date).toLocaleDateString('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })}</p>}
          {document && <div className="hr-actions"><a className="hr-button" href={downloadUrl(document)}>Download PDF</a>
            <button type="button" className="hr-button hr-button--outline" onClick={share}>Share link</button></div>}
          {notice && <p role="status">{notice}</p>}
        </div>
        {heroPhoto && <EditorialImage image={heroPhoto} priority sizes="(max-width: 720px) 92vw, 46vw" />}
      </div>
    </section>
    <section className="resource-section" id="browse-resources" tabIndex={slug ? undefined : -1} aria-label={slug ? 'Resource details' : 'Browse resources'}>
      <div className="wrap hr-wrap hr-section">
      {!slug && <h2 id="resource-results" tabIndex={-1}>Published resources</h2>}
      {!slug && <div className="resource-filters">
        {!property && <label htmlFor={`${filterId}-property`}>Property<select id={`${filterId}-property`} value={code} onChange={event => update('property', event.target.value)}><option value="">Both properties</option>
          {properties.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>}
        <label htmlFor={`${filterId}-service`}>Service<select id={`${filterId}-service`} value={service} onChange={event => update('service', event.target.value)}><option value="">All services</option>
          {services.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      </div>}
      {active.error ? <p role="alert">{active.error.status === 404 ? 'This resource is unavailable.' : 'Resources could not be loaded.'}</p>
        : !active.data ? <p role="status">Loading resources…</p>
          : document ? <><ResourceRows rows={document.rows} />
            {document.uploaded && <p>Open the PDF to read this document.</p>}
            <div className="hr-actions"><Link className="hr-text-link" to={`/${code}/resources?service=${document.service}`}>Related resources</Link>
              <Link className="hr-button hr-button--outline" to={bookingPath(property)}>Plan a visit</Link></div></>
            : active.data.results.length ? <ResourceLines items={active.data.results} heading="h3" /> : <p>No published resources in this selection.</p>}
      {!slug && (active.data?.next || active.data?.previous) && <nav className="hr-actions" aria-label="Resource pages">
        <button className="hr-button hr-button--outline" disabled={!active.data.previous} onClick={() => changePage(page - 1)}>Previous</button>
        <span aria-live="polite">Page {page}</span>
        <button className="hr-button hr-button--outline" disabled={!active.data.next} onClick={() => changePage(page + 1)}>Next</button>
      </nav>}
      </div>
    </section>
  </main>;
}
