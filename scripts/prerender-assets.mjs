import { routeAliases } from '../src/config/site.js';
// Include only the route being rendered, never all other pages or optional dialogs.
const routeModules = {
  '/rooms': 'src/hospitality/Accommodation.jsx', '/restaurant': 'src/hospitality/Dining.jsx',
  '/experiences': 'src/pages/Experiences.jsx', '/about': 'src/pages/About.jsx',
  '/gallery': 'src/hospitality/Photography.jsx', '/contact': 'src/hospitality/PropertyContact.jsx',
  '/private-stays': 'src/hospitality/PrivateAccommodation.jsx', '/events-groups': 'src/pages/Events.jsx',
  '/conferences': 'src/pages/Business.jsx', '/conference-meals': 'src/pages/MealQuotation.jsx',
  '/booking': 'src/hospitality/Reservation.jsx',
};
export function routeAssetTags(route, manifest, template) {
  const [, property, section] = route.split('/');
  const propertyRoute = ['elparaiso-hotel', 'caanan-resort'].includes(property);
  const sections = { 'private-stays': '/private-stays', stay: '/rooms', rooms: '/rooms', dining: '/restaurant', restaurant: '/restaurant', reservations: '/booking', gallery: '/gallery', contact: '/contact', experiences: '/experiences', events: '/events-groups' };
  const routeFile = routeModules[propertyRoute ? sections[section] : (routeAliases[route] || route)];
  const entries = [propertyRoute && 'src/hospitality/PropertyPage.jsx', routeFile];
  if (['conference', 'conferencing', 'restaurant', 'dining', 'bar-lounge', 'garden', 'kids-zone', 'facilities'].includes(section)) entries.push('src/hospitality/PropertyServices.jsx');
  if (route === '/booking' || section === 'reservations') entries.push('src/pages/StayBooking.jsx');
  const files = new Set();
  const visited = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Missing route asset in manifest: ${key}`);
    files.add(chunk.file);
    for (const css of chunk.css || []) files.add(css);
    for (const dependency of chunk.imports || []) visit(dependency);
  }
  for (const entry of entries) if (entry && manifest[entry]) visit(entry);
  return [...files].filter(file => !template.includes(`"/${file}"`)).map(file => file.endsWith('.css')
    ? `<link rel="stylesheet" crossorigin href="/${file}">`
    : file.endsWith('.js') ? `<link rel="modulepreload" crossorigin href="/${file}">` : '').join('');
}
