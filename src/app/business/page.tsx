import { BusinessBasket } from '../../components/business-basket';
import { Shell } from '../../components/shell';
import { listSellers } from '../../lib/server/purchases';
import { requireRole } from '../../lib/server/session';

export default async function BusinessPage() {
  const account = await requireRole('business_customer');
  return <Shell active="business" account={account}><BusinessBasket accountId={account.id} sellers={listSellers()} /></Shell>;
}
