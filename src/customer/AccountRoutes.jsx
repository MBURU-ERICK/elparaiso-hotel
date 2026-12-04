import { Link, Route, Routes } from 'react-router-dom';
import CustomerAuth from './CustomerAuth';
import CustomerGate from './CustomerGate';
import CustomerLayout from './CustomerLayout';
import CustomerOverview from './CustomerOverview';
import CustomerProfileForm from './CustomerProfileForm';
import CustomerProvider from './CustomerProvider';
import InvoiceDetail from './InvoiceDetail';
import InvoiceList from './InvoiceList';
import RequestDetail from './RequestDetail';
import RequestForm from './RequestForm';
import RequestList from './RequestList';
import Reviews from './Reviews';

export default function AccountRoutes() {
  return <CustomerProvider><Routes>
    {['login', 'register', 'verify', 'forgot', 'reset'].map(mode =>
      <Route key={mode} path={mode} element={<CustomerAuth key={mode} mode={mode} />} />)}
    <Route element={<CustomerGate verified={false}><CustomerLayout /></CustomerGate>}>
      <Route index element={<CustomerOverview />} />
      <Route path="profile" element={<CustomerProfileForm />} />
      <Route path="requests" element={<CustomerGate><RequestList /></CustomerGate>} />
      <Route path="requests/new" element={<CustomerGate><RequestForm /></CustomerGate>} />
      <Route path="requests/:id" element={<CustomerGate><RequestDetail /></CustomerGate>} />
      <Route path="invoices" element={<CustomerGate><InvoiceList /></CustomerGate>} />
      <Route path="invoices/:id" element={<CustomerGate><InvoiceDetail /></CustomerGate>} />
      <Route path="reviews" element={<CustomerGate><Reviews /></CustomerGate>} />
      <Route path="*" element={<section className="portal-panel"><h1>Account page unavailable</h1><Link to="/account">Return to your account</Link></section>} />
    </Route>
  </Routes></CustomerProvider>;
}
