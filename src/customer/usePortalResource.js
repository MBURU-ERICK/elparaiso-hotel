import { useEffect, useState } from 'react';
import { useCustomer } from './context';
import { scopedPage } from '../staff/scope';
import { customerApi, customerRequest } from './customerApi';
export function usePortalResource(resource, page = 1, staff = false, id = null, facilityName = null) {
  const [state, setState] = useState({ data: null, error: '', key: '' }); const [revision, setRevision] = useState(0);
  const key = `${resource}:${page}:${staff}:${id}:${facilityName}:${revision}`;
  const refreshAccount = useCustomer()?.refresh;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const request = staff && facilityName && !id
      ? scopedPage(customerRequest, `/api/customers/staff/${resource}/`, row => row.facility_name === facilityName, page, 20, signal)
      : id ? customerApi.detail(resource, id, staff, signal) : customerApi.list(resource, page, staff, signal);
    request
      .then(data => { if (!signal.aborted) setState({ data, error: '', key }); })
      .catch(err => {
        if (signal.aborted) return;
        setState({ data: null, error: err.message, key });
        // Django session authentication can return 403 for either expiry or denial.
        // Only /auth/me/ determines whether the account should return to sign-in.
        if (!staff && (err.status === 401 || err.status === 403)) refreshAccount?.();
      });
    return () => controller.abort();
  }, [resource, page, staff, id, revision, key, refreshAccount, facilityName]);
  return { data: state.key === key ? state.data : null, error: state.key === key ? state.error : '', loading: state.key !== key, retry: () => setRevision(n => n + 1) };
}
