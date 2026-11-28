import { Household } from '../components/household';
import { Shell } from '../components/shell';
import { listSellers } from '../lib/server/purchases';
import { listCustomerOffers } from '../lib/server/offers';
import { listCustomerDraftIngredients } from '../lib/server/seller-ingredients';
import { requireRole } from '../lib/server/session';

export default async function HomePage() {
  const account = await requireRole('general_customer');
  const sellers = listSellers();
  return (
    <Shell active="household" account={account}>
      <Household accountId={account.id} sellers={sellers} offers={listCustomerOffers(sellers)} drafts={listCustomerDraftIngredients()} />
    </Shell>
  );
}
