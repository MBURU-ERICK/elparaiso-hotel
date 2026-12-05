import { ReviewSection } from '../reviews/ReviewJournal';
import { hotel } from '../hospitality/properties';
import SEO from '../components/SEO';
import StayExplorer from '../components/StayExplorer';
export default function Rooms() { return <><SEO title="Hotel Rooms in Rumuruti, Laikipia" description="Explore Elparaiso Hotel rooms, compare nightly rates and request your stay in Rumuruti." path="/rooms" /><StayExplorer /><ReviewSection property={hotel} service="rooms" /></>; }
