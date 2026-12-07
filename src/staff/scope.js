export function propertyCode(facility) {
  if (facility.code) return facility.code;
  const name = facility.name.toLowerCase().replace(/[^a-z]/g, '');
  if (['elparaiso', 'elparaisohotel', 'elparaisohotelandrestaurant', 'elparaisohotelrestaurant'].includes(name)) return 'elparaiso-hotel';
  if (['caanan', 'caananresort'].includes(name)) return 'caanan-resort';
  return '';
}

export async function scopedPage(request, path, matches, page = 1, size = 24, signal) {
  const rows = [];
  const separator = path.includes('?') ? '&' : '?';
  let next = true;
  for (let number = 1; next; number += 1) {
    const payload = await request(`${path}${separator}page=${number}`, { signal });
    rows.push(...(payload.results || payload).filter(matches));
    next = Boolean(payload.next);
  }
  return {
    results: size === Infinity ? rows : rows.slice((page - 1) * size, page * size),
    count: rows.length,
    next: rows.length > page * size,
    previous: page > 1,
  };
}
