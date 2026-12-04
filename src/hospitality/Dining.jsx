import PropertyServices from './PropertyServices';
import { hotel } from './properties';

export default function Dining() {
  return <PropertyServices property={hotel} section="restaurant" canonicalPath="/restaurant" />;
}
