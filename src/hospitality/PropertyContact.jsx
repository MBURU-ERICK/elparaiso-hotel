import ServiceEnquiry from './ServiceEnquiry';
import useHotelCatalogue from './useHotelCatalogue';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import ContactDirectory from '../components/ContactDirectory';
import ContactLinks from '../components/ContactLinks';
import SEO from '../components/SEO';
import Directions from './Directions';
import { Action, Hero } from './Frame';
import { bookingPath, hotel, properties, resort } from './properties';

export default function PropertyContact({ property }) {
  const [destination, setDestination] = useState(property?.slug || hotel.slug);
  const selected = property || properties.find(item => item.slug === destination);
  const { facility } = useHotelCatalogue(selected);
  const isResort = (property?.slug || destination) === resort.slug;
  return <main className={`hr-page hr-contact${isResort ? " hr-resort" : ""}`}>
    <SEO resort={isResort} title={isResort ? "Contact Caanan Resort" : "Contact & Directions in Rumuruti"} description={isResort ? "Contact Caanan Resort about private stays, dining and conferences." : "Call, WhatsApp or email Elparaiso Hotel in Rumuruti, Laikipia."} path={isResort ? "/caanan-resort/contact" : "/contact"} />
    <Hero title={property ? `Contact ${property.name}` : "Contact our properties"} kicker={property ? undefined : "Elparaiso Hotel & Caanan Resort"} compact copy={property ? "Enquiries and directions." : "Select a property for enquiries, reservations and directions."} />
    <section className="hr-wrap hr-section" id="contact-property">
      <div className="hr-section-heading"><h2>{isResort ? resort.name : hotel.name}</h2>{!property && <label className="hr-field">Property<select value={destination} onChange={event => setDestination(event.target.value)}>{properties.map(property => <option key={property.slug} value={property.slug}>{property.name}</option>)}</select></label>}</div>
      {isResort ? <div className="hr-state"><address>{facility?.address || selected.address}</address><Directions property={selected} />
        {facility?.phone && <a className="hr-text-link" href={`tel:${facility.phone.replace(/[^+0-9]/g, '')}`}>{facility.phone}</a>}
        {!facility?.address && !facility?.phone && <p>Use the enquiry form to contact the resort team.</p>}<ServiceEnquiry key={selected.slug} property={selected} /><Action to="/caanan-resort" variant="outline">Explore Caanan Resort</Action></div>
        : <div className="hr-contact-layout">
          <div className="hr-contact-details"><h3>Find us in Rumuruti</h3><address>{selected.address}</address><Directions property={selected} /><h3>Speak to the hotel</h3><ContactLinks /><ContactLinks whatsapp /><a href={`mailto:${hotel.contacts.email}`}>{hotel.contacts.email}</a><Action to={bookingPath(hotel)}>Request a stay</Action><Link className="hr-text-link" to="/booking?service=event">Plan an event</Link></div>
          <div className="hr-contact-form"><h3>Write to the hotel</h3><ServiceEnquiry key={selected.slug} property={selected} /></div>
        </div>}
    </section>
    {!isResort && <div className="hr-wrap hr-contact-directory"><ContactDirectory /></div>}
  </main>;
}
