export const productionApiOrigin = 'https://api.elparaisohotelltd.com';
export const stagingApiOrigin = 'https://staging-api.elparaisohotelltd.com';
const env = import.meta.env;
export const apiOrigin = (env?.VITE_API_URL?.trim() ||
  (env?.DEV ? 'http://127.0.0.1:8000' : env?.MODE === 'staging' ? stagingApiOrigin : productionApiOrigin)).replace(/\/+$/, '');

