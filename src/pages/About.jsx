import Directions from '../hospitality/Directions';
import { hotel } from '../hospitality/properties';
import EditorialPhoto from '../components/EditorialPhoto';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import ContactLinks from '../components/ContactLinks';
import { PageHero, ServiceCard, VisitCTA } from '../components/Premium';
import { services } from '../data/services';
import { aboutChapters, storyChapters } from '../data/aboutStory';
import '../styles/about-story.css';
export default function About() {
  return <main className="premium-page about-story-page">
    <SEO title="Our Story & Hospitality in Rumuruti" description="Get to know Elparaiso Hotel & Restaurant: a warm welcome, rooms, shared tables and conference facilities in Rumuruti, Laikipia County, Kenya." path="/about" />
    <PageHero title="Welcome to the World of Elparaiso" copy="A place to pause. A reason to return. Discover a warmer way to spend time in Rumuruti, Laikipia." action="Find your kind of stay" to="/rooms" category="rooms" label="OUR PLACE. YOUR PACE." />
    <nav className="about-chapters" aria-label="Explore our story">{aboutChapters.filter(chapter => !['room-to-breathe', 'space-of-your-own'].includes(chapter.id)).map((chapter, index) => <a key={chapter.id} href={`#${chapter.id}`}><span>0{index + 1}</span>{chapter.label}</a>)}</nav>
    <section className="about-prologue"><span className="about-eyebrow">SIMPLY AMAZING.</span><h2>Not every visit needs<br />a full itinerary.</h2><p>A comfortable room. A meal with the people you love.<br />A little time to settle into the moment.</p><span className="about-prologue-rule" aria-hidden="true" /></section>
    {storyChapters.filter(chapter => !['room-to-breathe', 'space-of-your-own'].includes(chapter.id)).map((chapter, index) => <section className={`about-chapter${index % 2 ? ' is-reversed' : ''}`} id={chapter.id} key={chapter.id}><figure><EditorialPhoto category={chapter.category} /><figcaption><span>ELPARAISO · RUMURUTI</span><span>{chapter.number} / THE STORY</span></figcaption></figure><div className="about-chapter-copy"><span className="about-eyebrow">{chapter.number} — {chapter.kicker}</span><h2>{chapter.title.split('\n').map((line, i) => <span key={line}>{i > 0 && <br />}{line}</span>)}</h2><p className="about-chapter-lead">{chapter.copy}</p><p>{chapter.detail}</p><Link className="about-text-link" to={chapter.to}>{chapter.action}<span aria-hidden="true">↗</span></Link></div></section>)}
    <section className="about-interlude"><span className="about-eyebrow">OUR APPROACH TO HOSPITALITY</span><h2>Good hospitality begins<br /><em>with listening.</em></h2><p>Tell us who’s coming, what you’re planning and what matters to you. We’ll reply personally, confirm the details and help you make room for your visit.</p><ContactLinks /></section>
    <section className="premium-section about-collection" id="your-own-way"><div className="about-collection-heading"><span className="about-eyebrow">YOUR VISIT, YOUR OWN WAY</span><h2>Stay for a night.<br />Come together for a day.</h2><p>Explore the different sides of Elparaiso. All the practical details—rooms, menus, arrangements and availability—are confirmed with our team.</p></div><div className="premium-grid">{services.map(service => <ServiceCard key={service.to} {...service} />)}</div></section>
    <section className="about-location-story"><div><span className="about-eyebrow">RUMURUTI, LAIKIPIA COUNTY · KENYA</span><h2>A Kenyan welcome.<br />A Laikipia address.</h2><p>Whether you’re spending time in the area or passing through, make Elparaiso part of your journey. Speak with our team for directions and the final approach.</p><ContactLinks /><div className="premium-actions"><Link className="premium-button" to="/contact">Plan your visit ↗</Link></div></div><Directions property={hotel} className="premium-button" /></section>
    <VisitCTA title="Come discover Elparaiso for yourself." />
  </main>;
}
