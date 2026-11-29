import { AuthForm } from '../../components/auth-form';
import { Shell } from '../../components/shell';
import { listCatalogs } from '../../lib/server/offers';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return <Shell active="register"><AuthForm signingUp={true} catalogs={await listCatalogs()} /></Shell>;
}
