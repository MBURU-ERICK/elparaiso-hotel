import PropertyServices from '../hospitality/PropertyServices';
import { hotel } from '../hospitality/properties';

export default function Business() {
  return <PropertyServices property={hotel} section="conference" canonicalPath="/conferences" />;
}
