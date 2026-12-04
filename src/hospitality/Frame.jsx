import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronDown, UserRound, X } from 'lucide-react';
import Directions from './Directions';
import { bookingPath, hotel, properties, propertyPath, resort } from './properties';
import { useProperty } from './propertyContext';

const globalLinks = [['Properties', '/#properties'], ['Stay', '/#reserve'], ['Dining', '/restaurant'], ['Conferences', '/conferences'], ['Experiences', '/experiences']];

export function EditorialImage({ image, priority = false, sizes = '100vw', className, onError }) {
  return <img className={className} style={image.position ? { objectPosition: image.position } : undefined} onError={onError} src={image.src} srcSet={image.srcSet} sizes={image.srcSet ? sizes : undefined}
    width={image.width} height={image.height} alt={image.alt} loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : undefined} decoding={priority ? undefined : 'async'} />;
}

export function Action({ to, children, variant = 'primary' }) {
  return <Link className={`hr-button hr-button--${variant}`} to={to}>{children}<ArrowUpRight size={16} aria-hidden="true" /></Link>;
}

function Logo({ property }) {
  return <Link to={property ? propertyPath(property) : "/"} className="hr-logo" aria-label={property ? `${property.name} home` : "Elparaiso hospitality home"}>
    {property && !property.logo ? <span className="hr-wordmark">{property.name}</span> : <img src={hotel.logo} width="320" height="131" alt="Elparaiso Hotel" />}
  </Link>;
}

export function Header() {
  const { pathname, search, hash } = useLocation();
  const property = useProperty();
  const [solid, setSolid] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef(null);
  const selector = useRef(null);
  const menuTrigger = useRef(null);
  const booking = pathname === '/booking' || pathname.endsWith('/reservations');
  const bookLink = property || booking ? bookingPath(property || hotel, search) : '/#reserve';
  const links = property
    ? [['Overview', propertyPath(property)], ...property.sections.filter(([, section]) => section !== 'reservations').map(([label, section]) => [label, propertyPath(property, section)])]
    : globalLinks;
  const cinematic = pathname === '/' || pathname === '/properties' || (property && propertyPath(property) === pathname);
  useEffect(() => {
    const update = () => setSolid(window.scrollY > 32);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    if (drawer.current?.open) drawer.current.close();
    selector.current?.removeAttribute('open');
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
    else requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
  }, [pathname, search, hash]);
  useEffect(() => {
    if (!drawerOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [drawerOpen]);
  function closeMenuAfterLink(event) {
    if (event.target.closest('a')) drawer.current.close();
  }
  function destination(item) {
    return booking ? bookingPath(item, search) : propertyPath(item);
  }
  function switchLinks() {
    return <><Link to="/">Hospitality home</Link>{properties.map(item =>
      <Link key={item.slug} to={destination(item)} aria-current={property === item ? 'page' : undefined}>{item.name}</Link>)}</>;
  }
  function navLinks() {
    return links.map(([label, to]) => to.includes('#')
      ? <Link key={to} to={to}>{label}</Link>
      : <NavLink key={to} end to={to}>{label}</NavLink>);
  }
  return <header className={`hr-header${property === resort ? ' hr-header--resort' : ''}${cinematic ? ' hr-header--overlay hr-header--cinematic' : ''}${solid ? ' is-solid' : ''}`}>
    <div className="hr-header-inner">
      <Logo property={property} />
      <nav className="hr-desktop-links" aria-label={property ? `${property.name} navigation` : 'Main navigation'}>{navLinks()}</nav>
      <div className="hr-header-actions">
        <details className="hr-switcher" ref={selector} onKeyDown={event => {
          if (event.key === 'Escape' && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary').focus();
          }
        }}>
          <summary>{property ? property.shortName : 'Properties'}<ChevronDown size={14} aria-hidden="true" /><span className="hr-visually-hidden">, switch property</span></summary>
          <nav aria-label="Switch property">{switchLinks()}</nav>
        </details>
        <Link className="hr-button hr-header-book" to={bookLink}><span className="hr-book-full">{property?.bookingLabel || "Reserve"}</span><span className="hr-book-short">Reserve</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
        <Link className="hr-header-account" to="/account" aria-label="Guest account"><UserRound size={19} strokeWidth={1.5} aria-hidden="true" /></Link>
        <button ref={menuTrigger} type="button" className="hr-menu-toggle hr-open-menu" aria-label="Open menu" aria-controls="hospitality-menu" aria-expanded={drawerOpen} onClick={() => { drawer.current.showModal(); setDrawerOpen(true); }}><span className="hr-menu-label">Menu</span><span className="hr-menu-mark" aria-hidden="true" /></button>
      </div>
    </div>
    <dialog ref={drawer} id="hospitality-menu" className="hr-menu-dialog" aria-label="Site navigation" onClose={() => { setDrawerOpen(false); menuTrigger.current?.focus(); }}>
      <div className="hr-menu-top"><Logo property={property} /><button type="button" className="hr-menu-toggle" aria-label="Close navigation" autoFocus onClick={() => drawer.current.close()}><X size={24} aria-hidden="true" /></button></div>
        <div className="hr-menu-body" onClick={closeMenuAfterLink}><nav aria-label="Pages" className="hr-mobile-links">{navLinks()}</nav>
      <aside><nav aria-label="Switch property" className="hr-mobile-properties">{switchLinks()}</nav>
      <Action to={bookLink}>{property?.bookingLabel || "Reserve"}</Action><Link className="hr-text-link" to="/account">Guest account</Link>
      <Link className="hr-text-link" to={property ? propertyPath(property, 'contact') : '/contact'}>Contact and enquiries</Link>
      </aside></div>
    </dialog>
  </header>;
}

export function Hero({ title, copy, image, kicker, children, gateway = false, compact = false }) {
  return <section data-enter className={`hr-hero${image ? ' hr-hero--photo' : ' hr-hero--ink'}${gateway ? ' hr-hero--gateway' : ''}${compact ? ' hr-hero--compact' : ''}`}>
    {image && <EditorialImage image={{ ...image, alt: '' }} priority className="hr-hero-image" />}
    <div className="hr-wrap hr-hero-content">
      {kicker && <p className="hr-kicker">{kicker}</p>}
      <h1>{title}</h1>
      {copy && <p className="hr-hero-copy">{copy}</p>}
      {children && <div className="hr-actions">{children}</div>}
    </div>
    {gateway && <div className="hr-wrap hr-hero-note"><a href="#properties">Discover both properties <ArrowDown size={16} aria-hidden="true" /></a><span>Elparaiso Hotel photography</span></div>}
  </section>;
}

export function Footer() {
  const { search } = useLocation();
  const property = useProperty();
  const destination = property || hotel;
  const office = destination.contacts.phone;
  return <footer className="hr-footer">
    <div className="hr-wrap">
      <div className="hr-footer-top">
        <div><Logo property={property} /><p>{property?.name || "Elparaiso Hotel & Caanan Resort"}</p></div>
        <nav aria-label="Properties"><h2>Properties</h2>{properties.map(item => <Link key={item.slug} to={propertyPath(item)} aria-current={property === item ? 'page' : undefined}>{item.name}</Link>)}<Link to="/">Hospitality home</Link></nav>
        <nav aria-label="Plan a visit"><h2>Plan a visit</h2><Link to={property ? bookingPath(property, search) : "/#reserve"}>{property?.bookingLabel || "Reserve"}</Link>{property === resort && <Link to={propertyPath(resort, "gallery")}>Resort gallery</Link>}{property !== resort && <><Link to={property ? propertyPath(property, "experiences") : "/experiences"}>Experiences</Link><Link to={property ? propertyPath(property, "gallery") : "/gallery"}>Elparaiso gallery</Link></>}</nav>
        <div><h2>Visit {destination.shortName}</h2><address>{destination.address}</address>
          <Directions property={destination} />
          {office && <a href={`tel:${office.international}`}>{office.display}</a>}
          {destination.contacts.email && <a href={`mailto:${destination.contacts.email}`}>{destination.contacts.email}</a>}
          {destination.contacts.enquiry && <Link to={destination.contacts.enquiry}>Enquire at Caanan</Link>}
        </div>
      </div>
      <div className="hr-footer-bottom"><p>© {new Date().getFullYear()} {property?.name || "Elparaiso Hospitality"}</p><Link to="/account">Guest account</Link><Link to={property ? propertyPath(property, "contact") : "/contact"}>Contact <ArrowRight size={14} aria-hidden="true" /></Link></div>
    </div>
  </footer>;
}
