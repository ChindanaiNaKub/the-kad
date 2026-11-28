'use client';

import { useActionState } from 'react';
import { logout, saveDisplayName, savePassword } from '../lib/server/auth-actions';
import type { Role } from '../lib/server/accounts';

export function AccountSettings({ name, role }: { name: string; role: Role }) {
  const [nameFeedback, nameAction, namePending] = useActionState(saveDisplayName, null);
  const [passwordError, passwordAction, passwordPending] = useActionState(savePassword, '');
  const roleField = <input type="hidden" name="role" value={role} />;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr] lg:gap-6">
      <form action={nameAction} className="panel space-y-4" aria-labelledby="display-name-title">
        {roleField}
        <h2 id="display-name-title" className="text-lg font-semibold text-pine lg:text-xl">ชื่อที่แสดง</h2>
        <label className="block text-sm font-semibold">
          ชื่อที่แสดงใหม่
          <input name="name" defaultValue={name} maxLength={80} autoComplete="nickname" required className="field mt-1" />
        </label>
        {nameFeedback && <p role={nameFeedback.ok ? 'status' : 'alert'} className={nameFeedback.ok ? 'text-sm text-forest' : 'text-sm text-tomato'}>
          {nameFeedback.message}
        </p>}
        <button type="submit" disabled={namePending} className="button-primary w-full lg:w-auto">
          {namePending ? 'กำลังบันทึก…' : 'บันทึกชื่อที่แสดง'}
        </button>
      </form>
      <form action={passwordAction} className="panel space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-labelledby="password-title">
        {roleField}
        <h2 id="password-title" className="text-lg font-semibold text-pine lg:text-xl">เปลี่ยนรหัสผ่าน</h2>
        <label className="block text-sm font-semibold">
          รหัสผ่านปัจจุบัน
          <input name="currentPassword" type="password" autoComplete="current-password" maxLength={256} required className="field mt-1" />
        </label>
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-x-4">
          <label className="block text-sm font-semibold">
            รหัสผ่านใหม่
            <input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256}
              aria-describedby="password-requirements" required className="field mt-1" />
          </label>
          <label className="block text-sm font-semibold">
            ยืนยันรหัสผ่านใหม่
            <input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={256} required className="field mt-1" />
          </label>
          <p id="password-requirements" className="text-sm text-muted lg:col-span-2">อย่างน้อย 12 ตัวอักษร และต้องแตกต่างจากรหัสผ่านเดิม</p>
        </div>
        <div className="space-y-3 border-t border-line pt-4">
          <p className="text-sm text-muted">หลังเปลี่ยนรหัสผ่าน ระบบจะออกจากทุกเซสชัน รวมถึงเครื่องนี้</p>
          {passwordError && <p role="alert" className="rounded-xl bg-tomato-soft p-3 text-sm text-tomato">{passwordError}</p>}
          <button type="submit" disabled={passwordPending} className="button-primary w-full lg:w-auto">
            {passwordPending ? 'กำลังเปลี่ยนรหัสผ่าน…' : 'เปลี่ยนรหัสผ่าน'}
          </button>
        </div>
      </form>
      <form action={logout} className="panel lg:col-start-1 lg:row-start-2">
        {roleField}
        <button type="submit" className="button-secondary w-full border-tomato/30 text-tomato hover:bg-tomato-soft lg:w-auto">
          ออกจากระบบ
        </button>
      </form>
    </div>
  );
}
