import { useEffect, useRef, useState } from 'react';
import { FileText, FolderOpen, QrCode } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import { downloadBlob, downloadUrl, serviceNames, staffResource } from './api';
import { ResourceRows } from './ResourceLibrary';
import './resources.css';

const fields = [
  ['category', 'Section'], ['name', 'Item name'], ['description', 'Description'],
  ['serving', 'Serving or terms'], ['dietary', 'Dietary information'],
  ['allergens', 'Allergens'], ['price', 'Price in KES'],
];
const sourceServices = ['rooms', 'private_stays', 'conference'];
const blank = { property: '', slug: '', service: 'general', category: '', title: '', description: '', rows: [], landscape: false };
const emptyRow = { name: '', category: '', description: '', price: '', available: true, hidden: false };
const post = body => ({ method: 'POST', body: JSON.stringify(body) });

function SheetEditor({ rows, change }) {
  const [announcement, setAnnouncement] = useState('');
  function patch(index, key, value) {
    change(rows.map((row, i) => i === index ? { ...row, [key]: value } : row));
  }
  function shift(index, offset) {
    const next = [...rows];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    change(next);
    setAnnouncement(`Moved ${rows[index].name || 'item'} to row ${index + offset + 1}.`);
  }
  return <section aria-label="Sheet editor">
    <p className="hr-visually-hidden" role="status">{announcement}</p>
    <button type="button" onClick={() => change([...rows, { ...emptyRow, category: rows.at(-1)?.category || '' }])}>Add row</button>
    <div className="resource-grid-scroll" tabIndex={0} role="region" aria-label="Editable resource rows">
      <table className="resource-grid"><thead><tr>{fields.map(([key, label]) => <th key={key} scope="col">{label}</th>)}
        <th scope="col">Available</th><th scope="col">Hidden</th><th scope="col">Row actions</th></tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{fields.map(([key, label]) => <td key={key}>
          {key === 'description'
            ? <textarea aria-label={`${label}, row ${index + 1}`} value={row[key] || ''} onChange={event => patch(index, key, event.target.value)} />
            : <input aria-label={`${label}, row ${index + 1}`} required={key === 'name'} inputMode={key === 'price' ? 'decimal' : undefined}
              value={row[key] ?? ''} onChange={event => patch(index, key, event.target.value)} />}
        </td>)}
          <td><input type="checkbox" aria-label={`Available, row ${index + 1}`} checked={row.available !== false} onChange={event => patch(index, 'available', event.target.checked)} /></td>
          <td><input type="checkbox" aria-label={`Hidden, row ${index + 1}`} checked={!!row.hidden} onChange={event => patch(index, 'hidden', event.target.checked)} /></td>
          <td><div className="resource-row-actions">
            <button type="button" disabled={index === 0} onClick={() => shift(index, -1)} aria-label={`Move row ${index + 1} up`}>↑</button>
            <button type="button" disabled={index === rows.length - 1} onClick={() => shift(index, 1)} aria-label={`Move row ${index + 1} down`}>↓</button>
            <button type="button" onClick={() => change([...rows.slice(0, index + 1), { ...row }, ...rows.slice(index + 1)])}>Duplicate</button>
            <button type="button" onClick={() => change(rows.filter((_, i) => i !== index))}>Delete</button>
          </div></td>
        </tr>)}</tbody></table>
    </div>
  </section>;
}

function SpreadsheetImport({ rows, onImport }) {
  const [sheet, setSheet] = useState(null);
  const [mapping, setMapping] = useState({});
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function read(file) {
    if (!file) return;
    setSheet(null); setStatus(''); setBusy(true);
    const body = new FormData();
    body.append('sheet', file);
    try {
      const data = await staffResource('spreadsheet/', { method: 'POST', body });
      setSheet(data);
      setMapping(Object.fromEntries(fields.map(([key]) => [key, data.headers.findIndex(header => header.trim().toLowerCase() === key)])));
    } catch (error) { setStatus(error.message); }
    finally { setBusy(false); }
  }
  const candidates = sheet?.records.map((row, index) => ({
    line: index + 2, row: { ...emptyRow, ...Object.fromEntries(fields.map(([key]) => [key, row[mapping[key]]?.trim() || ''])) },
  })).filter(({ row }) => fields.some(([key]) => row[key])) || [];
  const signature = row => `${row.category || ''}/${row.name}`.toLocaleLowerCase();
  const existing = new Set(rows.map(signature));
  const errors = candidates.flatMap(({ line, row }) => {
    const key = signature(row);
    const duplicate = existing.has(key);
    existing.add(key);
    if (!row.name) return [`Row ${line} needs a name.`];
    if (duplicate) return [`Row ${line} duplicates ${row.name}.`];
    if (row.price && !/^\d{1,8}(\.\d{1,2})?$/.test(row.price)) return [`Row ${line} has an invalid KES price.`];
    return [];
  });
  return <section className="staff-resource-panel" aria-label="Spreadsheet import">
    <label>CSV or XLSX<input type="file" accept=".csv,.xlsx" disabled={busy} onChange={event => read(event.target.files[0])} /></label>
    {busy && <p role="status">Reading spreadsheet…</p>}
    {status && <p role="alert">{status}</p>}
    {sheet && <><div className="resource-filters">{fields.map(([key, label]) => <label key={key}>{label}<select value={mapping[key] ?? -1}
      onChange={event => setMapping({ ...mapping, [key]: Number(event.target.value) })}><option value={-1}>Skip column</option>
      {sheet.headers.map((header, index) => <option key={index} value={index}>{header || `Column ${index + 1}`}</option>)}</select></label>)}</div>
      <p>{candidates.length} rows ready for review</p>
      {!!errors.length && <ul role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
      <ResourceRows rows={candidates.slice(0, 8).map(({ row }) => row)} />
      <button type="button" disabled={!candidates.length || !!errors.length || rows.length + candidates.length > 500}
        onClick={() => { onImport([...rows, ...candidates.map(({ row }) => row)]); setSheet(null); }}>Confirm and append rows</button>
    </>}
  </section>;
}

export default function StaffResources() {
  const { property: workspaceProperty } = useOutletContext();
  const [allCatalogue, setCatalogue] = useState([]);
  const catalogue = allCatalogue.filter(item => !workspaceProperty || item.code === workspaceProperty.code);
  const [filter, setFilter] = useState({ q: '', property: workspaceProperty?.code || '', service: '', category: '', status: '', updated: '', page: '1' });
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState('sheet');
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [history, setHistory] = useState(null);
  const [preview, setPreview] = useState(false);
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [storage, setStorage] = useState(null);
  const [reload, setReload] = useState(0);
  const [listState, setListState] = useState(null);
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value)).toString();
  const listKey = query + ':' + reload;
  const list = listState?.key === listKey ? listState.data : null;
  const listError = listState?.key === listKey ? listState.error : null;
  useEffect(() => {
    const controller = new AbortController();
    staffResource('catalogue/', { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setCatalogue(result);
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [reload]);
  useEffect(() => {
    const controller = new AbortController();
    staffResource(`?${query}`, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setListState({ key: listKey, data: result });
    }).catch(error => { if (!controller.signal.aborted) setListState({ key: listKey, error: error.message }); });
    return () => controller.abort();
  }, [query, listKey]);
  useEffect(() => {
    const switchProperty = event => {
      if (busy || (dirty && !window.confirm('Discard unsaved resource changes?'))) event.preventDefault();
    };
    window.addEventListener('staff-property-change', switchProperty);
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('staff-property-change', switchProperty);
    };
  }, [dirty, busy]);
  useEffect(() => () => { if (media) URL.revokeObjectURL(media.url); }, [media]);

  async function run(action) {
    if (lock.current) return;
    lock.current = true;
    setError(''); setNotice(''); setBusy(true);
    try { await action(); } catch (error) { setError(error.message); }
    finally { lock.current = false; setBusy(false); }
  }
  function select(next) {
    setDraft(next); setDirty(false); setFile(null); setHistory(null); setPreview(false); setMedia(null);
    setMode(next?.uploaded ? 'upload' : 'sheet');
  }
  function open(item) {
    if (dirty && !window.confirm('Discard unsaved changes?')) return;
    if (!item) { select({ ...blank, property: catalogue[0]?.code || '' }); return; }
    run(async () => select(await staffResource(`${item.id}/`)));
  }
  function change(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
    setDirty(true);
  }
  function save(event) {
    event.preventDefault();
    run(async () => {
      const payload = { ...draft, rows: draft.rows.map(row => ({ ...row, price: row.price === '' ? null : row.price })),
        source: mode === 'source', retain_pdf: mode === 'upload' };
      let body = JSON.stringify(payload);
      if (file) {
        body = new FormData();
        for (const key of ['property', 'slug', 'service', 'category', 'title', 'description', 'landscape', 'source', 'retain_pdf', 'revision']) {
          if (payload[key] != null) body.append(key, payload[key]);
        }
        body.append('rows', JSON.stringify(payload.rows));
        body.append('pdf', file);
      }
      setProgress(null);
      const saved = await staffResource(draft.id ? `${draft.id}/` : '', { method: draft.id ? 'PUT' : 'POST', body, onProgress: file ? setProgress : undefined });
      select(saved); setNotice('Draft saved.'); setReload(value => value + 1);
    });
  }
  function publish(revision, rollback = false) {
    if (!window.confirm(rollback ? 'Republish this earlier revision at the permanent URL?' : 'Publish this revision on the guest website?')) return;
    run(async () => {
      await staffResource(`${draft.id}/publish/`, post({ revision, rollback }));
      select(await staffResource(`${draft.id}/`)); setReload(value => value + 1);
      setNotice(rollback ? 'Earlier revision republished.' : 'Resource published.');
    });
  }
  function archive() {
    if (!window.confirm('Archive this resource and remove its public page?')) return;
    run(async () => {
      await staffResource(`${draft.id}/archive/`, post({}));
      select(await staffResource(`${draft.id}/`)); setReload(value => value + 1); setNotice('Resource archived.');
    });
  }
  function asset(path, extension, display = false) {
    run(async () => {
      const blob = await staffResource(`${draft.id}/${path}`, { download: true });
      if (display) setMedia({ url: URL.createObjectURL(blob), extension });
      else downloadBlob(blob, `${draft.slug}.${extension}`);
    });
  }
  const property = catalogue.find(item => item.code === draft?.property);
  const canEdit = Boolean(property);
  const isSource = sourceServices.includes(draft?.service);
  const canPublish = draft?.id && !dirty && canEdit;
  const publicUrl = draft ? new URL(draft.path || '/', 'https://www.elparaisohotelltd.com').href : '';
  function choosePdf(event) {
    event.target.setCustomValidity('');
    const selected = event.target.files[0];
    if (selected && (selected.size > 8 * 1024 ** 2 || !/\.pdf$/i.test(selected.name) || (selected.type && selected.type !== 'application/pdf'))) {
      event.target.value = '';
      event.target.setCustomValidity('Choose a PDF file no larger than 8 MiB.');
      setFile(null);
      setError('Choose a PDF file no larger than 8 MiB.');
      return;
    }
    setError('');
    setFile(selected || null);
    setDirty(true);
  }
  return <div className="staff-resources">
    <header><h1><FolderOpen size={28} aria-hidden="true" /> Resource Library</h1>
      {!!catalogue.length && <>
        <button type="button" onClick={() => open()} disabled={busy}>Create resource</button>
        <button type="button" disabled={busy} onClick={() => run(async () => setStorage(await staffResource('storage_usage/')))}>Check PDF storage</button>
      </>}</header>
    {storage && <p role="status">{storage.files} stored PDFs · {(storage.bytes / (1024 * 1024)).toFixed(2)} MiB
      {storage.missing > 0 && ` · ${storage.missing} missing files`}</p>}
    <div className="resource-filters">
      {[['q', 'Search title', 'search'], ['category', 'Category', 'text'], ['updated', 'Updated since', 'date']].map(([key, label, type]) =>
        <label key={key}>{label}<input type={type} value={filter[key]} onChange={event => setFilter({ ...filter, [key]: event.target.value, page: '1' })} /></label>)}
      <label>Service<select value={filter.service} onChange={event => setFilter({ ...filter, service: event.target.value, page: '1' })}>
        <option value="">All services</option>{Object.entries(serviceNames).filter(([key]) => !workspaceProperty || !catalogue.length || catalogue[0].services.includes(key)).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      <label>Status<select value={filter.status} onChange={event => setFilter({ ...filter, status: event.target.value, page: '1' })}>
        <option value="">All statuses</option>{['draft', 'published', 'archived'].map(value => <option key={value}>{value}</option>)}</select></label>
    </div>
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
    {listError && <div className="portal-alert" role="alert">{listError} <button onClick={() => setReload(value => value + 1)}>Retry</button></div>}
    {!list && !listError && <div className="operations-skeleton" role="status">Loading resources…</div>}
    {list?.results.length > 0 && <div className="staff-resource-table" role="region" tabIndex={0} aria-label="Resource library table"><table>
      <thead><tr>{['Resource', 'Property', 'Service', 'Type', 'Status', 'Latest revision', 'Actions'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{list.results.map(item => <tr key={item.id}><th scope="row"><FileText size={15} aria-hidden="true" /> {item.title}</th>
        <td>{item.property_name}</td><td>{serviceNames[item.service] || item.service}</td><td>{item.category} · {item.uploaded ? 'PDF' : 'Sheet'}</td>
        <td><span className={`booking-status status-${item.status === 'published' ? 'confirmed' : 'new'}`}>{item.status}</span>{item.published_revision && item.published_revision !== item.revision ? ' · Unpublished edits' : ''}</td>
        <td>{new Date(item.date).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi' })} · #{item.revision}</td>
        <td><button type="button" disabled={busy} onClick={() => open(item)} aria-label={`Open ${item.title}`}>Open</button></td></tr>)}</tbody>
    </table></div>}
    {list && !list.results.length && <p>No resources match these filters.</p>}
    {list && (list.next || list.previous) && <div className="resource-row-actions">
      <button disabled={!list.previous} onClick={() => setFilter({ ...filter, page: String(Number(filter.page) - 1) })}>Previous</button>
      <button disabled={!list.next} onClick={() => setFilter({ ...filter, page: String(Number(filter.page) + 1) })}>Next</button>
    </div>}
    {draft && <section className="staff-resource-panel"><h2>{draft.id ? 'Resource draft' : 'New resource'}</h2>
      <form onSubmit={save}><fieldset disabled={busy || !canEdit}>
        <div className="resource-filters">
          <label>Property<select value={draft.property} disabled={!!draft.id} onChange={event => setDraft({ ...draft, property: event.target.value, service: 'general' })}>
            {catalogue.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <label>Service<select aria-label="Resource service" value={draft.service} disabled={!!draft.id} onChange={event => change('service', event.target.value)}>
            {(property?.services || [draft.service]).map(key => <option key={key} value={key}>{serviceNames[key]}</option>)}</select></label>
          <label>Category<input value={draft.category} disabled={!!draft.id} maxLength={80} required onChange={event => change('category', event.target.value)} /></label>
          <label>Permanent slug<input value={draft.slug} disabled={!!draft.id} pattern="[a-z0-9_-]+" maxLength={100} required onChange={event => change('slug', event.target.value)} /></label>
          <label>Title<input value={draft.title} required maxLength={150} onChange={event => change('title', event.target.value)} /></label>
          <label>Page orientation<select value={draft.landscape ? 'landscape' : 'portrait'} onChange={event => change('landscape', event.target.value === 'landscape')}>
            <option>portrait</option><option>landscape</option></select></label>
        </div>
        <label>Description<textarea value={draft.description} maxLength={2000} onChange={event => change('description', event.target.value)} /></label>
        {isSource ? <p>Prices are taken from the current property pricing records when saving the draft.</p>
          : <label>Creation method<select value={mode} onChange={event => { setMode(event.target.value); setFile(null); setDirty(true); }}>
            <option value="sheet">Editable sheet</option><option value="spreadsheet">Import spreadsheet</option>
            <option value="upload" disabled={draft.category === 'food-menu' && ['restaurant', 'bar', 'lounge'].includes(draft.service)}>Upload PDF</option>
            {['restaurant', 'bar', 'lounge'].includes(draft.service) && <option value="source">Start from existing menu</option>}
          </select></label>}
        {!isSource && mode === 'upload' && <label>PDF file<input type="file" accept="application/pdf,.pdf" required={!draft.uploaded}
          onChange={choosePdf} /></label>}
        {!isSource && mode === 'spreadsheet' && <SpreadsheetImport rows={draft.rows} onImport={rows => { change('rows', rows); setMode('sheet'); }} />}
        {!isSource && ['sheet', 'spreadsheet'].includes(mode) && <SheetEditor rows={draft.rows} change={value => change('rows', value)} />}
        <button type="submit">{busy ? 'Working…' : 'Save draft'}</button>{busy && file && <progress aria-label="Uploading PDF" max={1} value={progress ?? undefined} />}{dirty && <span> Unsaved changes</span>}
      </fieldset></form>
      <div className="resource-row-actions">
        <button type="button" onClick={() => setPreview(preview === 'desktop' ? false : 'desktop')} aria-expanded={preview === 'desktop'}>Desktop preview</button>
        <button type="button" onClick={() => setPreview(preview === 'mobile' ? false : 'mobile')} aria-expanded={preview === 'mobile'}>Mobile preview</button>
        {draft.id && <><button type="button" disabled={dirty || busy} onClick={() => asset('preview/', 'pdf', true)}>Preview saved PDF</button>
          <button type="button" disabled={dirty || busy} onClick={() => asset('preview/', 'pdf')}>Download draft PDF</button>
          <button type="button" disabled={!canPublish || busy} onClick={() => publish(draft.revision)}>Publish revision</button>
          <button type="button" disabled={!canPublish || busy || draft.status === 'archived'} onClick={archive}>Archive</button>
          <button type="button" disabled={busy} onClick={() => run(async () => setHistory(await staffResource(`${draft.id}/history/`)))}>Revision history</button></>}
      </div>
      {draft.status === 'published' && <div className="resource-row-actions">
        <a href={publicUrl} target="_blank" rel="noreferrer">Open published resource</a>
        <button type="button" onClick={() => run(async () => { await navigator.clipboard.writeText(publicUrl); setNotice('Public URL copied.'); })}>Copy public URL</button>
        <button type="button" onClick={() => asset('qr/', 'png', true)}><QrCode size={16} aria-hidden="true" /> Preview QR code</button>
        <button type="button" onClick={() => asset('qr/', 'png')}>Download QR PNG</button>
        <a href={downloadUrl(draft)}>Download published PDF</a>
      </div>}
      {preview && <div className={`resource-preview ${preview === "mobile" ? "resource-mobile-preview" : ""}`}><h3>{draft.title}</h3><p>{draft.description}</p>
        <ResourceRows rows={draft.rows.filter(row => !row.hidden)} /></div>}
      {media && (media.extension === 'pdf' ? <iframe title="Saved resource PDF preview" src={media.url} />
        : <figure className="resource-qr-paper">
          <img className="resource-qr" src={media.url} alt={`QR code for ${draft.title}`} />
          <figcaption>{draft.title}</figcaption>
          <button type="button" onClick={() => window.print()}>Print QR code</button>
        </figure>)}
      {history && <div><h3>Revision history</h3><ul>{history.revisions.map(item => <li key={item.id}>{item.title} · {new Date(item.created_at).toLocaleString()}
        {' '}<button disabled={!canPublish || busy || draft.published_revision === item.id} onClick={() => publish(item.id, true)}>Republish revision</button></li>)}</ul>
        <h3>Publication history</h3><ul>{history.events.map((event, index) => <li key={index}>{event.action} · Revision {event.revision_id || '—'} · Staff {event.actor_id || '—'}</li>)}</ul></div>}
    </section>}
  </div>;
}
