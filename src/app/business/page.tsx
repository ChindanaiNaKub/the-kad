import { BusinessBasket } from '../../components/business-basket';
import { Shell } from '../../components/shell';
import { listSellers } from '../../lib/server/purchases';
import { listCustomerOffers } from '../../lib/server/offers';
import { listCustomerDraftIngredients } from '../../lib/server/seller-ingredients';
import { requireRole } from '../../lib/server/session';

export default async function BusinessPage() {
  const account = await requireRole('business_customer');
  const sellers = listSellers();
  return (
    <Shell active="business" account={account}>
      <BusinessBasket accountId={account.id} sellers={sellers} offers={listCustomerOffers(sellers)} drafts={listCustomerDraftIngredients()} />
    </Shell>
  );
}
