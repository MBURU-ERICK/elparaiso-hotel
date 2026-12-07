import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Link2, Printer, QrCode } from 'lucide-react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { downloadBlob, downloadUrl, publicEndpoint, resourcePublicUrl, serviceNames, staffResource } from './api';
import { customerRequest } from '../customer/customerApi';
import { ResourceRows } from './ResourceLibrary';
import { ResourceStatus } from './StaffResourceLibrary';
import './resources.css';

const fields = [
  ['category', 'Section'], ['name', 'Item name'], ['description', 'Description'],
  ['serving', 'Serving or terms'], ['dietary', 'Dietary information'],
  ['allergens', 'Allergens'], ['price', 'Price in KES'],
];
const dining = ['restaurant', 'bar', 'lounge'];
const resourceTypes = {
  general: ['brochure', 'guest-information'],
  restaurant: ['food-menu', 'brochure'],
  bar: ['food-menu', 'brochure'],
  lounge: ['food-menu', 'brochure'],
  rooms: ['accommodation-information'],
  private_stays: ['private-stay-information'],
  conference: ['conference-package'],
  garden: ['garden-package', 'brochure'],
  kids_zone: ['kids-zone-information', 'brochure'],
};
const typesFor = (service, mode) => (resourceTypes[service] || resourceTypes.general)
  .filter(category => mode !== 'upload' || category !== 'food-menu');
const slugFor = title => title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
const sourceServices = ['rooms', 'private_stays', 'conference'];
const blank = { property: '', slug: '', service: 'general', category: '', title: '', description: '', rows: [], landscape: false };
const emptyRow = { name: '', category: '', description: '', price: '', available: true, hidden: false };
const post = body => ({ method: 'POST', body: JSON.stringify(body) });

function SheetEditor({ rows, change }) {
  const [announcement, setAnnouncement] = useState('');
  const [section, setSection] = useState('');
  const add = category => change([...rows, { ...emptyRow, category }]);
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
    <div className="menu-editor-heading"><div><h3>Menu items</h3><p>Items with the same section name appear together on the guest menu and PDF.</p></div>
      <button type="button" disabled={rows.length >= 500} onClick={() => add(rows.at(-1)?.category || '')}>Add row</button>
    </div>
    <div className="menu-section-actions"><label>New section<input maxLength={80} value={section} onChange={event => setSection(event.target.value)} /></label>
      <button type="button" disabled={!section.trim() || rows.length >= 500} onClick={() => { add(section.trim()); setSection(''); }}>Add section</button></div>
    <div className="resource-grid-scroll" tabIndex={0} role="region" aria-label="Editable resource rows">
      <table className="resource-grid"><thead><tr>{fields.map(([key, label]) => <th key={key} scope="col">{label}</th>)}
        <th scope="col">Available</th><th scope="col">Hidden</th><th scope="col">Row actions</th></tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{fields.map(([key, label]) => <td key={key}>
          {key === 'description'
            ? <textarea maxLength={5000} aria-label={`${label}, row ${index + 1}`} value={row[key] || ''} onChange={event => patch(index, key, event.target.value)} />
            : <input aria-label={`${label}, row ${index + 1}`} required={key === 'name'} pattern={key === 'price' ? '[0-9]{1,8}([.][0-9]{1,2})?' : undefined}
              maxLength={{ name: 150, category: 80, serving: 120, dietary: 160, allergens: 160 }[key]} inputMode={key === 'price' ? 'decimal' : undefined}
              value={row[key] ?? ''} onChange={event => patch(index, key, event.target.value)} />}
        </td>)}
          <td><input type="checkbox" aria-label={`Available, row ${index + 1}`} checked={row.available !== false} onChange={event => patch(index, 'available', event.target.checked)} /></td>
          <td><input type="checkbox" aria-label={`Hidden, row ${index + 1}`} checked={!!row.hidden} onChange={event => patch(index, 'hidden', event.target.checked)} /></td>
          <td><div className="resource-row-actions">
            <button type="button" disabled={index === 0} onClick={() => shift(index, -1)} aria-label={`Move row ${index + 1} up`}>↑</button>
            <button type="button" disabled={index === rows.length - 1} onClick={() => shift(index, 1)} aria-label={`Move row ${index + 1} down`}>↓</button>
            <button type="button" disabled={rows.length >= 500} onClick={() => change([...rows.slice(0, index + 1), { ...row }, ...rows.slice(index + 1)])}>Duplicate</button>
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

export default function StaffResources({ creating = false, editing = false }) {
  const { id } = useParams();
  const { search } = useLocation();
  return <ResourceEditor key={`${creating ? 'new' : id}:${editing}:${search}`} id={id} creating={creating} editing={editing} />;
}

function ResourceEditor({ id, creating, editing }) {
  const { property: workspaceProperty } = useOutletContext();
  const navigate = useNavigate();
  const { search, state } = useLocation();
  const params = new URLSearchParams(search);
  const initialFormat = params.get('format') === 'pdf' ? 'upload' : 'sheet';
  const requestedProperty = params.get('property');
  const panel = params.get('panel');
  const [load, setLoad] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState(initialFormat);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [history, setHistory] = useState(null);
  const [publishedPreview, setPublishedPreview] = useState(null);
  const [preview, setPreview] = useState(creating || editing ? false : 'desktop');
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const dialog = useRef(null);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(state?.draftSaved ? 'Draft saved.' : '');
  const catalogue = (load?.catalogue || []).filter(item => !workspaceProperty || item.code === workspaceProperty.code);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const request = id ? staffResource(`${id}/`, { signal }) : Promise.resolve(null);
    Promise.all([staffResource('catalogue/', { signal }), request]).then(async ([available, item]) => {
      if (signal.aborted) return;
      if (item && workspaceProperty && item.property !== workspaceProperty.code) {
        setLoad({ error: 'This resource belongs to another property. Switch properties to open it.' });
        return;
      }
      setLoad({ catalogue: available });
      const initial = available.find(entry => entry.code === (workspaceProperty?.code || requestedProperty))
        || (!workspaceProperty && available[0]);
      setDraft(item || { ...blank, property: initial?.code || '', category: typesFor('general', initialFormat)[0] });
      setMode(item?.uploaded ? 'upload' : initialFormat);
      try {
        if (item && panel === 'history') {
          const data = await staffResource(`${id}/history/`, { signal });
          if (!signal.aborted) setHistory(data);
        }
        if (item?.status === 'published' && panel === 'qr') {
          const blob = await staffResource(`${id}/qr/`, { signal, download: true });
          if (!signal.aborted) setMedia({ url: URL.createObjectURL(blob), extension: 'png' });
        }
      } catch (error) {
        if (!signal.aborted) setError(error.message);
      }
    }).catch(error => { if (!signal.aborted) setLoad({ error: error.message }); });
    return () => controller.abort();
  }, [attempt, id, initialFormat, panel, requestedProperty, workspaceProperty]);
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
    setDraft(next); setDirty(false); setFile(null); setHistory(null); setPreview(false); setPublishedPreview(null); setMedia(null);
    setMode(next?.uploaded ? 'upload' : 'sheet');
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
        body.append('pdf', file);
      }
      setProgress(null);
      const saved = await staffResource(draft.id ? `${draft.id}/` : '', { method: draft.id ? 'PUT' : 'POST', body, onProgress: file ? setProgress : undefined });
      if (!draft.id) {
        navigate(`/staff/resources/${saved.id}/edit`, { replace: true, state: { draftSaved: true } });
        return;
      }
      select(saved); setNotice('Draft saved.');
    });
  }
  function confirm(title, description, label, action) {
    setConfirmation({ title, description, label, action });
    dialog.current.showModal();
  }
  function publish(revision, rollback = false) {
    confirm(rollback ? 'Republish this revision?' : 'Publish this resource?',
      'Guests will see this revision at the permanent resource link, and its PDF will be available to download.',
      rollback ? 'Republish' : 'Publish resource', () => run(async () => {
        const published = await staffResource(`${draft.id}/publish/`, post({ revision, rollback }));
        select(rollback ? { ...draft, status: published.status, published_revision: published.revision } : published);
        setNotice(rollback ? 'Earlier revision republished.' : 'Resource published.');
      }));
  }
  function archive() {
    confirm('Archive this resource?', 'The guest page, published PDF and QR destination will become unavailable until you publish again.',
      'Archive resource', () => run(async () => {
        await staffResource(`${draft.id}/archive/`, post({}));
        select({ ...draft, status: 'archived' });
        setNotice('Resource archived.');
      }));
  }
  function asset(path, extension, display = false) {
    run(async () => {
      const blob = await staffResource(`${draft.id}/${path}`, { download: true });
      if (display) setMedia({ url: URL.createObjectURL(blob), extension });
      else downloadBlob(blob, `${draft.slug}.${extension}`);
    });
  }
  const property = catalogue.find(item => item.code === draft?.property);
  const canEdit = Boolean(property) && (creating || editing);
  const isSource = sourceServices.includes(draft?.service);
  const canPublish = draft?.id && !dirty && canEdit;
  const publicUrl = draft?.path ? resourcePublicUrl(draft) : '';
  const qrWorkspace = panel === 'qr' && !editing;
  function copyPublicUrl() {
    run(async () => {
      await navigator.clipboard.writeText(publicUrl);
      setNotice('Public URL copied.');
    });
  }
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
  return <main className="staff-resources resource-editor-workspace">
    <Link className="resource-back" to="/staff/resources"><ArrowLeft size={17} /> Resource Library</Link>
    <header className="workspace-page-heading">
      <div><h1>{creating ? (initialFormat === 'upload' ? 'Upload PDF' : 'New resource') : draft?.title || 'Resource'}</h1>
      <p>{draft?.id ? `${draft.property_name} · ${serviceNames[draft.service] || draft.service} · Revision ${draft.revision}` : 'Choose a property and service, then prepare your first draft.'}</p></div>
      {draft?.id && <div className="workspace-actions"><ResourceStatus item={draft} />{!editing && property && <Link className="portal-button" to={`/staff/resources/${draft.id}/edit`}>Edit resource</Link>}</div>}
    </header>
    {error && <p className="portal-alert" role="alert">{error}</p>}
    {notice && <p className="resource-notice" role="status">{notice}</p>}
    {load?.error && <div className="workspace-panel" role="alert"><p>{load.error}</p><button type="button" onClick={() => { setLoad(null); setAttempt(value => value + 1); }}>Retry</button></div>}
    {!load && <p role="status">Loading resource…</p>}
    {creating && load?.catalogue && !catalogue.length && <div className="workspace-panel"><h2>Resource creation unavailable</h2><p>Your account needs permission to manage a supported property.</p></div>}
    {draft?.published_revision && draft.published_revision !== draft.revision && <p className="resource-notice">Published revision {draft.published_revision} remains live. Revision {draft.revision} is an unpublished draft.</p>}
    {draft && qrWorkspace && <section className="staff-resource-panel resource-qr-workspace" aria-label="QR management">
      <div><h2>Permanent QR code</h2>
        {draft.status === 'published' ? <><p>Use this link on printed menus and signs. Published updates keep the same address.</p>
          <a className="resource-permanent-url" href={publicUrl} target="_blank" rel="noreferrer">{publicUrl}</a>
          <div className="resource-row-actions">
            <button type="button" onClick={copyPublicUrl}><Link2 size={16} /> Copy permanent link</button>
            <button type="button" onClick={() => asset('qr/', 'png')} disabled={busy}><Download size={16} /> Download QR PNG</button>
            {media && <button type="button" onClick={() => window.print()}><Printer size={16} /> Print QR code</button>}
          </div>
          <div className="resource-row-actions">
            <a href={publicUrl} target="_blank" rel="noreferrer">Open published resource</a>
            <a href={downloadUrl(draft)}>Download published PDF</a>
            <Link to={`/staff/resources/${draft.id}`}>Resource overview</Link>
          </div></> : <p>Publish the resource to make its QR code available.</p>}
      </div>
      {media?.extension === 'png' ? <ResourceQR resource={draft} url={publicUrl} image={media.url} /> :
        draft.status === 'published' && !error && <p role="status">Loading QR code…</p>}
    </section>}
    {draft && !qrWorkspace && (!creating || catalogue.length > 0) && <section className="staff-resource-panel">
      <h2>{creating ? 'Resource details' : canEdit ? 'Edit draft' : 'Resource preview'}</h2>
      {canEdit && <form onSubmit={save}><fieldset disabled={busy || !canEdit}>
        <div className="resource-filters">
          <label>Property<select value={draft.property} disabled={!!draft.id} onChange={event => { setDraft({ ...draft, property: event.target.value, service: 'general', category: typesFor('general', mode)[0] }); setDirty(true); }}>
            {catalogue.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <label>Service<select aria-label="Resource service" value={draft.service} disabled={!!draft.id} onChange={event => { const service = event.target.value; setDraft({ ...draft, service, category: typesFor(service, mode)[0] }); setDirty(true); }}>
            {(property?.services || [draft.service]).filter(key => mode !== 'upload' || !sourceServices.includes(key)).map(key => <option key={key} value={key}>{serviceNames[key] || key}</option>)}</select></label>
          <label>Category<select aria-label="Category" value={draft.category} disabled={!!draft.id} onChange={event => change('category', event.target.value)}>
            {[...new Set([draft.category, ...typesFor(draft.service, mode)])].filter(Boolean).map(type => <option key={type} value={type}>{type}</option>)}
          </select></label>
          <label>Permanent slug<input value={draft.slug} disabled={!!draft.id} pattern="[a-z0-9_\-]+" maxLength={100} required onChange={event => change('slug', event.target.value)} /></label>
          <label>Title<input value={draft.title} required maxLength={150} onChange={event => {
            const title = event.target.value;
            setDraft({ ...draft, title, slug: !draft.id && (!draft.slug || draft.slug === slugFor(draft.title)) ? slugFor(title) : draft.slug });
            setDirty(true);
          }} /></label>
          <label>Page orientation<select value={draft.landscape ? 'landscape' : 'portrait'} onChange={event => change('landscape', event.target.value === 'landscape')}>
            <option>portrait</option><option>landscape</option></select></label>
        </div>
        <label>Description<textarea value={draft.description} maxLength={2000} onChange={event => change('description', event.target.value)} /></label>
        {isSource ? <p>Prices are taken from the current property pricing records when saving the draft.</p>
          : <label>Creation method<select value={mode} onChange={event => { setMode(event.target.value); setFile(null); setDirty(true); }}>
            <option value="sheet">Editable sheet</option><option value="spreadsheet">Import spreadsheet</option>
            <option value="upload" disabled={draft.category === 'food-menu' && dining.includes(draft.service)}>Upload PDF</option>
            {dining.includes(draft.service) && <option value="source">Start from existing menu</option>}
          </select></label>}
        {!isSource && mode === 'upload' && <label>PDF file<input key={draft.revision || 'new'} type="file" accept="application/pdf,.pdf" required={!draft.uploaded}
          onChange={choosePdf} /><small>Static, unencrypted PDF with up to 100 pages and a maximum of 8 MiB.</small></label>}
        {!isSource && mode === 'spreadsheet' && <SpreadsheetImport rows={draft.rows} onImport={rows => { change('rows', rows); setMode('sheet'); }} />}
        {!isSource && ['sheet', 'spreadsheet'].includes(mode) && <SheetEditor rows={draft.rows} change={value => change('rows', value)} />}
        <button type="submit">{busy ? 'Working…' : 'Save draft'}</button>{busy && file && <progress aria-label="Uploading PDF" max={1} value={progress ?? undefined} />}{dirty && <span> Unsaved changes</span>}
      </fieldset></form>}
      <div className="resource-row-actions" id="publication">
        <button type="button" onClick={() => setPreview(preview === 'desktop' ? false : 'desktop')} aria-expanded={preview === 'desktop'}>Desktop preview</button>
        <button type="button" onClick={() => setPreview(preview === 'mobile' ? false : 'mobile')} aria-expanded={preview === 'mobile'}>Mobile preview</button>
        {draft.id && <><button type="button" disabled={dirty || busy} onClick={() => asset('preview/', 'pdf', true)}>Preview saved PDF</button>
          <button type="button" disabled={dirty || busy} onClick={() => asset('preview/', 'pdf')}>Download draft PDF</button>
          {canEdit && <button type="button" className="resource-publish" disabled={!canPublish || busy} onClick={() => publish(draft.revision)}>Publish revision</button>}
          {canEdit && <button type="button" disabled={!canPublish || busy || draft.status === 'archived'} onClick={archive}>Archive</button>}
          <button type="button" disabled={busy} onClick={() => run(async () => setHistory(await staffResource(`${draft.id}/history/`)))}>Revision history</button></>}
      </div>
      {draft.status === 'published' && <div className="resource-row-actions">
        <a href={publicUrl} target="_blank" rel="noreferrer">Open published resource</a>
        {draft.published_revision !== draft.revision && <button type="button" disabled={busy} onClick={() => run(async () => {
          setPublishedPreview(await customerRequest(publicEndpoint(draft.property, draft.slug)));
          if (!draft.uploaded) setPreview('desktop');
        })}>Compare published version</button>}
        <button type="button" onClick={copyPublicUrl}>Copy public URL</button>
        <button type="button" onClick={() => asset('qr/', 'png', true)}><QrCode size={16} aria-hidden="true" /> View QR code</button>
        <button type="button" onClick={() => asset('qr/', 'png')}>Download QR PNG</button>
        <a href={downloadUrl(draft)}>Download published PDF</a>
      </div>}
      {publishedPreview && <section className="resource-preview" aria-label="Currently published revision">
        <h3>Currently published · Revision {publishedPreview.revision}</h3>
        <p><strong>{publishedPreview.title}</strong></p><p>{publishedPreview.description}</p>
        {publishedPreview.uploaded ? <a href={downloadUrl(publishedPreview)}>Download currently published PDF</a> : <ResourceRows rows={publishedPreview.rows} />}
      </section>}
      {file && <LocalPdfPreview file={file} />}
      {preview && mode !== 'upload' && <div className={`resource-preview ${preview === "mobile" ? "resource-mobile-preview" : ""}`}><h3>{publishedPreview ? 'Draft preview' : draft.title}</h3>{publishedPreview && <p><strong>{draft.title}</strong></p>}<p>{draft.description}</p>
        <ResourceRows rows={draft.rows.filter(row => !row.hidden)} /></div>}
      {media && (media.extension === 'pdf' ? <iframe title="Saved resource PDF preview" src={media.url} />
        : <div><ResourceQR resource={draft} url={publicUrl} image={media.url} />
          <div className="resource-row-actions"><Link to={`/staff/resources/${draft.id}?panel=qr`}>Manage QR code</Link>
            <button type="button" onClick={() => window.print()}>Print QR code</button></div></div>)}
      {history && <div><h3>Revision history</h3><ul>{history.revisions.map(item => <li key={item.id}>{item.title} · {new Date(item.created_at).toLocaleString()}
        {canEdit && <button disabled={!canPublish || busy || draft.published_revision === item.id} onClick={() => publish(item.id, true)}>Republish revision</button>}</li>)}</ul>
        <h3>Publication history</h3><ul>{history.events.map((event, index) => <li key={index}>{event.action} · Revision {event.revision_id || '—'} · Staff {event.actor_id || '—'}</li>)}</ul></div>}
    </section>}
    <dialog ref={dialog} className="staff-confirmation" aria-labelledby="resource-confirm-title">
      {confirmation && <><h2 id="resource-confirm-title">{confirmation.title}</h2><p>{confirmation.description}</p>
        <form method="dialog" className="workspace-actions"><button autoFocus value="cancel">Cancel</button>
          <button type="button" onClick={() => { dialog.current.close(); confirmation.action(); }}>{confirmation.label}</button></form></>}
    </dialog>
  </main>;
}

function ResourceQR({ resource, url, image }) {
  return <figure className="resource-qr-paper">
    <img className="resource-qr" src={image} alt={`QR code for ${resource.title}`} />
    <figcaption>{resource.title}<p>{url}</p></figcaption>
  </figure>;
}

function LocalPdfPreview({ file }) {
  const frame = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const element = frame.current;
    element.src = url;
    return () => { element.removeAttribute('src'); URL.revokeObjectURL(url); };
  }, [file]);
  return <iframe ref={frame} title="Selected PDF preview" />;
}
