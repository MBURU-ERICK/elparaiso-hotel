import { useEffect, useState } from 'react';
import { FileText, FolderOpen, Grid2X2, List, Plus, Upload } from 'lucide-react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { propertyCode } from '../staff/scope';
import { downloadUrl, resourcePublicUrl, serviceNames, staffResource } from './api';
import './resources.css';

const statuses = ['draft', 'published', 'archived'];
const totals = [['', 'Total resources'], ['published', 'Published'], ['draft', 'Drafts'], ['archived', 'Archived']];
const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' });

export function ResourceStatus({ item }) {
  return <span className="resource-status" data-status={item.status}>{item.status}</span>;
}

export default function StaffResourceLibrary() {
  const { property, user } = useOutletContext();
  const [params] = useSearchParams();
  const properties = user.facilities.filter(item => propertyCode(item) && item.actions.includes('view'));
  const [filters, setFilters] = useState({ q: '', property: '', service: '', category: params.get('category') || '', status: '', page: 1 });
  const [view, setView] = useState('table');
  const [retry, setRetry] = useState(0);
  const [listResult, setListResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [notice, setNotice] = useState('');
  const code = property?.code || filters.property;
  const query = new URLSearchParams(Object.entries({ ...filters, property: code }).filter(([, value]) => value)).toString();
  const key = query + ':' + retry;
  const summaryKey = code + ':' + retry;
  const current = listResult?.key === key ? listResult : null;
  const counts = summary?.key === summaryKey ? summary.counts : null;
  const canManage = properties.some(item => (!code || propertyCode(item) === code) && item.actions.includes('manage'));
  const newPath = '/staff/resources/new';
  const pathForNew = format => {
    const params = new URLSearchParams({ ...(code && { property: code }), ...(format && { format }) });
    return params.size ? newPath + '?' + params : newPath;
  };
  const hasFilter = Boolean(filters.q || filters.service || filters.category || filters.status);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      staffResource('?' + query, { signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) setListResult({ key, data });
      }).catch(error => {
        if (!controller.signal.aborted) setListResult({ key, error: error.message });
      });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [key, query]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled(totals.map(([status]) => staffResource('?' + new URLSearchParams({ property: code, status }), { signal: controller.signal })))
      .then(results => {
        if (!controller.signal.aborted) setSummary({ key: summaryKey, counts: results.map(result => result.status === 'fulfilled' ? result.value.count : null) });
      });
    return () => controller.abort();
  }, [code, summaryKey]);

  function update(field, value) {
    setFilters(previous => ({ ...previous, [field]: value, page: 1, ...(field === 'property' && { service: '' }) }));
  }

  function actions(item) {
    const path = '/staff/resources/' + item.id;
    const edit = properties.some(facility => propertyCode(facility) === item.property && facility.actions.includes('manage'));
    return <div className="resource-list-actions">
      <Link to={path} aria-label={'Preview ' + item.title}>Preview</Link>
      {edit && <Link to={path + '/edit'} aria-label={'Edit ' + item.title}>Edit</Link>}
      <details><summary>More</summary><div>
        <Link to={path + '?panel=history'}>Revision history</Link>
        {item.status === 'published' && <>
          <a href={resourcePublicUrl(item)} target="_blank" rel="noreferrer">View public resource</a>
          <a href={downloadUrl(item)}>Download PDF</a>
          <button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(resourcePublicUrl(item)); setNotice('Public link copied.'); }
            catch { setNotice('Unable to copy the link. Open the public resource to copy its address.'); }
          }}>Copy public link</button>
          <Link to={path + '?panel=qr'}>View QR code</Link>
        </>}
        {edit && item.status !== 'archived' && <Link to={path + '/edit#publication'}>Publication controls</Link>}
      </div></details>
    </div>;
  }

  const items = current?.data?.results || [];
  return <main className="staff-resources resource-library-workspace">
    <header className="workspace-page-heading"><div><h1>Resource Library</h1><p>Manage guest menus, brochures and property documents.</p></div>
      {canManage && <div className="workspace-actions"><Link className="workspace-secondary" to={pathForNew('pdf')}><Upload size={16} /> Upload PDF</Link>
        <Link className="portal-button" to={pathForNew()}><Plus size={17} /> New resource</Link></div>}
    </header>
    <section className="operations-stats resource-totals" aria-label="Resource totals">
      {totals.map(([status, label], index) => <button type="button" key={label} className="operations-stat" aria-pressed={filters.status === status} onClick={() => update('status', status)}>
        <span>{label}</span><strong>{counts?.[index] ?? '—'}</strong>
      </button>)}
    </section>
    <section className="workspace-panel resource-list-panel" aria-label="Resources">
      <div className="resource-filters resource-library-filters">
        <label>Search title<input type="search" placeholder="Search resources" value={filters.q} onChange={event => update('q', event.target.value)} /></label>
        <label>Property<select value={code} disabled={!!property} onChange={event => update('property', event.target.value)}>
          <option value="">All properties</option>{properties.map(item => <option key={item.id} value={propertyCode(item)}>{item.name}</option>)}
        </select></label>
        <label>Service<select value={filters.service} onChange={event => update('service', event.target.value)}>
          <option value="">All services</option>{Object.entries(serviceNames).filter(([key]) => key !== 'hotel_rooms').map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Category<input placeholder="All types" value={filters.category} onChange={event => update('category', event.target.value)} /></label>
        <label>Status<select value={filters.status} onChange={event => update('status', event.target.value)}>
          <option value="">All statuses</option>{statuses.map(status => <option key={status} value={status}>{status}</option>)}
        </select></label>
        <div className="resource-view-switch" aria-label="Resource layout">
          <button type="button" aria-label="Table view" aria-pressed={view === 'table'} onClick={() => setView('table')}><List size={18} /></button>
          <button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><Grid2X2 size={17} /></button>
        </div>
      </div>
      {notice && <p role="status">{notice}</p>}
      {!current && <p className="resource-list-message" role="status">Loading resources…</p>}
      {current?.error && <div className="resource-list-message" role="alert"><p>{current.error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Retry</button></div>}
      {current?.data && !items.length && <div className="resource-empty">
        <span><FolderOpen size={23} aria-hidden="true" /></span>
        <h2>{hasFilter ? 'No matching resources' : 'No resources yet'}</h2>
        <p>{hasFilter ? 'Try a different title, service, category or status.' : 'Add a menu or guest document to start this property’s library.'}</p>
        {canManage && !hasFilter && <Link className="portal-button" to={pathForNew()}><Plus size={17} /> Create resource</Link>}
      </div>}
      {!!items.length && (view === 'table' ?
        <div className="staff-resource-table" role="region" tabIndex={0} aria-label="Resource library table"><table>
          <thead><tr>{['Resource', 'Property', 'Service', 'Type', 'Status', 'Modified', 'Revision', 'Actions'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{items.map(item => <tr key={item.id}><th scope="row"><Link to={'/staff/resources/' + item.id}>{item.title}</Link></th>
            <td>{item.property_name}</td><td>{serviceNames[item.service] || item.service}</td><td>{item.category} · {item.uploaded ? 'PDF' : 'Sheet'}</td>
            <td><ResourceStatus item={item} />{item.published_revision && item.published_revision !== item.revision && <small>Unpublished changes</small>}</td>
            <td>{dateFormat.format(new Date(item.date))}</td><td>#{item.revision}</td><td>{actions(item)}</td></tr>)}</tbody>
        </table></div> :
        <div className="resource-card-grid">{items.map(item => <article key={item.id} className="staff-resource-panel">
          <FileText size={20} aria-hidden="true" /><h2><Link to={'/staff/resources/' + item.id}>{item.title}</Link></h2>
          <p>{item.property_name} · {serviceNames[item.service] || item.service}</p>
          <p>{item.category} · {item.uploaded ? 'PDF' : 'Sheet'}</p>
          <ResourceStatus item={item} /><p>{dateFormat.format(new Date(item.date))} · Revision {item.revision}</p>{actions(item)}
        </article>)}</div>)}
      {(current?.data?.next || current?.data?.previous) && <div className="resource-pagination">
        <button type="button" disabled={!current.data.previous} onClick={() => setFilters(previous => ({ ...previous, page: previous.page - 1 }))}>Previous</button>
        <span>Page {filters.page}</span>
        <button type="button" disabled={!current.data.next} onClick={() => setFilters(previous => ({ ...previous, page: previous.page + 1 }))}>Next</button>
      </div>}
    </section>
  </main>;
}
