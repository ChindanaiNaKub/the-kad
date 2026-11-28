import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountSettings } from '../../components/account-settings';
import { Shell } from '../../components/shell';
import { currentAccount } from '../../lib/server/session';

export const metadata: Metadata = { title: 'ตั้งค่า' };

export default async function SettingsPage() {
  const account = await currentAccount();
  if (!account) redirect('/login/');

  return (
    <Shell active="settings" account={account}>
      <section className="mx-auto max-w-xl space-y-4 lg:max-w-5xl lg:space-y-6 lg:pt-5" aria-labelledby="settings-title">
        <h1 id="settings-title" className="text-2xl font-bold text-pine lg:text-4xl">ตั้งค่า</h1>
        <AccountSettings name={account.name} />
      </section>
    </Shell>
  );
}
