import "./styles/hospitality.css";
import "./styles/workspace.css";
import "./styles/customer.css";
import "./styles/guest-redesign.css";
import WebsiteTracker from "./analytics/WebsiteTracker";
import SEO from "./components/SEO";
import { Link } from "react-router-dom";
import HelpChat from "./components/HelpChat";
import PageLoadBoundary from "./components/PageLoadBoundary";
const StaffFacilities = lazy(() => import("./pages/StaffFacilities"));
const StaffUserRights = lazy(() => import("./pages/StaffUserRights"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));

import { Helmet } from "react-helmet-async";
import { lazy, Suspense } from "react";
const Events = lazy(() => import("./pages/Events"));
const StaffContent = lazy(() => import("./pages/StaffContent"));
const StaffProfile = lazy(() => import("./pages/StaffProfile"));
const MealQuotation = lazy(() => import("./pages/MealQuotation"));
const Business = lazy(() => import("./pages/Business"));
const StaffCustomers = lazy(() => import("./pages/GuestRequests"));
const Booking = lazy(() => import("./hospitality/Reservation"));
const StaffLayout = lazy(() => import("./components/StaffLayout"));
const GalleryManager = lazy(() => import("./components/GalleryManager"));
const StaffRoomCategories = lazy(() => import("./pages/StaffRoomCategories"));
const StaffRooms = lazy(() => import("./pages/StaffRooms"));
import { Routes, Route, useLocation } from "react-router-dom";

import { Header, Footer } from "./hospitality/Frame";
import { PropertyContext } from "./hospitality/propertyContext";
import { currentProperty, hotel, properties } from "./hospitality/properties";

import Gateway from "./hospitality/Gateway";
const AccountRoutes = lazy(() => import("./customer/AccountRoutes"));
const PropertyPage = lazy(() => import("./hospitality/PropertyPage"));
const Rooms = lazy(() => import("./hospitality/Accommodation"));
const Restaurant = lazy(() => import("./hospitality/Dining"));
const Experiences = lazy(() => import("./pages/Experiences"));
const About = lazy(() => import("./pages/About"));
const Gallery = lazy(() => import("./hospitality/Photography"));
const Contact = lazy(() => import("./hospitality/PropertyContact"));
import WhatsAppButton from "./components/WhatsAppButton";
import "./styles/premium.css";
import "./styles/serene.css";
import "./styles/hotel-elegance.css";
import "./hospitality/hospitality.css";

const StaffLogin = lazy(() => import("./pages/StaffLogin"));
const StaffDashboard = lazy(() => import("./pages/StaffDashboard"));
const StaffReservations = lazy(() => import("./pages/StaffReservations"));
const Airbnb = lazy(() => import("./hospitality/PrivateAccommodation"));
const StaffAirbnb = lazy(() => import("./pages/StaffAirbnb"));
const ReviewJournal = lazy(() => import('./reviews/ReviewJournal'));
const GuestReview = lazy(() => import("./pages/GuestReview"));
const StaffReviews = lazy(() => import("./pages/StaffReviews"));
const StaffAirbnbRooms = lazy(() => import("./pages/StaffAirbnbRooms"));
const StaffPackages = lazy(() => import("./customer/StaffPackages"));
const StaffReconciliation = lazy(() => import("./pages/StaffReconciliation"));

function NotFound() {
  return (
    <main className="section" style={{ textAlign: "center" }}>
      <SEO title="Page not found" description="This page could not be found. Explore Elparaiso Hotel accommodation, dining and contact details." noindex canonical={false} />
      <h1>Page not found</h1>
      <p>The address may have changed. Let’s help you find your way.</p>
      <div className="premium-actions"><Link className="premium-button" to="/">Return home</Link><Link className="premium-button" to="/rooms">Explore rooms</Link><Link to="/contact">Contact the hotel</Link></div>
    </main>
  );
}

const ResourceLibrary = lazy(() => import("./resources/ResourceLibrary"));
const StaffResourceLibrary = lazy(() => import("./resources/StaffResourceLibrary"));
const StaffResources = lazy(() => import("./resources/StaffResources"));

export default function App() {
  const { pathname, search } = useLocation();
  const property = currentProperty(pathname, search);
  const staff = pathname.startsWith("/staff");
  const readingPage = /\/(?:reviews|resources)(?:\/|$)/.test(pathname);
  const hotelHelp = !staff && !readingPage && property?.live !== false && pathname !== "/";
  const reserveRouteSpace = /^(?:\/booking(?:\/|$)|\/(?:elparaiso-hotel|caanan-resort)\/(?:reservations(?:\/|$)|(?:rooms|stay|private-stays)\/[^/]+))/.test(pathname);
  const privatePage = /^\/(account|staff|booking|review)(\/|$)/.test(pathname);
  return (
    <PropertyContext value={property || null}>
    <div className={pathname.startsWith("/staff") ? "staff-experience" : "guest-experience hotel-elegance"}>
      {(pathname === "/review" || pathname.startsWith("/account")) && <Helmet><meta name="referrer" content="no-referrer" /></Helmet>}
      {privatePage && <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>}
      <WebsiteTracker />
      <a className="skip-link" href="#page-content">Skip to content</a>
      
      {!pathname.startsWith("/staff") && <Header />}
      
      <div id="page-content" className={reserveRouteSpace ? "hr-route-space" : undefined} tabIndex={-1} onFocusCapture={event => {
        if (staff || event.target === event.currentTarget || !event.target.matches(':focus-visible')) return;
        const target = event.target;
        const header = event.currentTarget.parentElement.querySelector('.hr-header');
        requestAnimationFrame(() => {
          if (document.activeElement !== target || !header) return;
          const clearance = header.getBoundingClientRect().bottom + 12;
          const top = target.getBoundingClientRect().top;
          if (top < clearance) window.scrollBy({ top: top - clearance, behavior: 'instant' });
        });
      }}>

      <PageLoadBoundary key={staff && pathname !== "/staff/login" ? "/staff/workspace" : pathname}><Suspense fallback={<p className="portal-state" role="status">Loading…</p>}>
      <Routes>
        <Route path="/" element={<Gateway />} />
        {properties.map(({ slug }) => <Route key={slug} path={`/${slug}/:section?/:roomId?`} element={<PropertyPage />} />)}
        <Route path="/private-stays" element={<Airbnb />} /><Route path="/events-groups" element={<Events property={hotel} />} /><Route path="/conferences" element={<Business />} /><Route path="/rooms" element={<Rooms />} />
        <Route path="/restaurant" element={<Restaurant />} />
        <Route path="/experiences" element={<Experiences />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/review" element={<GuestReview />} />
        <Route path="/resources" element={<ResourceLibrary />} />
        <Route path="/reviews" element={<ReviewJournal />} />
        <Route path="/events" element={<Events property={hotel} />} />
        <Route path="/conference-meals" element={<MealQuotation />} />
        <Route path="/business" element={<Business />} />
        <Route path="/account/*" element={<AccountRoutes />} />
        <Route path="/properties" element={<Gateway />} />
        <Route path="/about" element={<About />} />
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/airbnb" element={<Airbnb />} />
        <Route element={<StaffLayout />}>
          <Route path="/staff/events" element={<StaffContent key="events" kind="events" />} />
          <Route path="/staff/event-types" element={<StaffContent key="event-types" kind="event-types" />} />
          <Route path="/staff/contacts" element={<StaffContent key="contacts" kind="contacts" />} />
          <Route path="/staff/profile" element={<StaffProfile />} />
          <Route path="/staff/guest-reservations" element={<StaffCustomers reservationMode />} />
          <Route path="/staff/facilities" element={<StaffFacilities />} />
          <Route path="/staff/user-rights" element={<StaffUserRights />} />
          <Route path="/staff/admin" element={<AdminDashboard />} />
          <Route path="/staff/customers" element={<StaffCustomers />} />
          <Route path="/staff/dashboard" element={<StaffDashboard />} />
          <Route path="/staff/reservations" element={<StaffReservations />} />
          <Route path="/staff/room-categories" element={<StaffRoomCategories />} />
          <Route path="/staff/rooms" element={<StaffRooms />} />
          <Route path="/staff/airbnb/rooms" element={<StaffAirbnbRooms />} />
          <Route path="/staff/resources" element={<StaffResourceLibrary key={search} />} />
          <Route path="/staff/resources/new" element={<StaffResources creating />} />
          <Route path="/staff/resources/:id" element={<StaffResources />} />
          <Route path="/staff/resources/:id/edit" element={<StaffResources editing />} />
          <Route path="/staff/reviews" element={<StaffReviews />} />
          <Route path="/staff/packages" element={<StaffPackages />} />
          <Route path="/staff/airbnb" element={<StaffAirbnb />} />
          <Route path="/staff/reconciliation" element={<StaffReconciliation />} />
          <Route path="/staff/gallery" element={<GalleryManager />} />
        </Route>
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense></PageLoadBoundary>
      </div>

      {!pathname.startsWith("/staff") && <Footer />}
      {hotelHelp && <WhatsAppButton />}
      {hotelHelp && <HelpChat />}
      
    </div>
    </PropertyContext>
  );
}
