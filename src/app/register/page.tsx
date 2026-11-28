import { AuthForm } from '../../components/auth-form';
import { Shell } from '../../components/shell';
import { listCatalogs } from '../../lib/server/offers';

export default function Page() {
  return <Shell active="register"><AuthForm signingUp={true} catalogs={listCatalogs()} /></Shell>;
}
