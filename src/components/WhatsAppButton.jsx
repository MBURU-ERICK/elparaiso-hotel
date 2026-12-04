import { MessagesSquare } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import ContactLinks from './ContactLinks';
export default function WhatsAppButton() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/account') || pathname.startsWith('/staff')) return null;
  return <details className="whatsapp-float hotel-whatsapp-picker"><summary aria-label="WhatsApp us: Choose Director or Office"><MessagesSquare size={23} aria-hidden="true" /><span>WhatsApp us</span></summary><ContactLinks whatsapp /></details>;
}
