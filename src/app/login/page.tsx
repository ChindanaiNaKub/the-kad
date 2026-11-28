import { AuthForm } from '../../components/auth-form';
import { Shell } from '../../components/shell';

export default function Page() {
  return <Shell active="login"><AuthForm signingUp={false} /></Shell>;
}
