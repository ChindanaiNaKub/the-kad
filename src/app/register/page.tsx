import { redirect } from 'next/navigation';
import { AuthForm } from '../../components/auth-form';
import { Shell } from '../../components/shell';
import { currentAccount, homeFor } from '../../lib/server/session';

export default async function Page() {
  const account = await currentAccount();
  if (account) redirect(homeFor(account.role));
  return <Shell active="register"><AuthForm signingUp={true} /></Shell>;
}
