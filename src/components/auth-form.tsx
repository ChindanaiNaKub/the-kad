'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { login, register } from '../lib/server/auth-actions';

export function AuthForm({ signingUp, catalogs = [] }: { signingUp: boolean; catalogs?: string[] }) {
  const [message, action, pending] = useActionState(signingUp ? register : login, '');
  const [role, setRole] = useState('general_customer');
  return (
    <section className="panel mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-bold text-pine">{signingUp ? 'สมัครสมาชิก Kaad' : 'เข้าสู่ระบบ Kaad'}</h1>
      <form action={action} className="space-y-4">
        {signingUp && <>
          <label className="block text-sm font-semibold">ประเภทบัญชี
            <select name="role" className="field mt-1" value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="general_customer">General Customer · ซื้อไปทำกินที่บ้าน</option>
              <option value="business_customer">Business Customer · ซื้อไปทำอาหารขาย</option>
              <option value="seller">Seller · ขายวัตถุดิบ</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">{role === 'general_customer' ? 'ชื่อที่แสดง' : 'ชื่อร้าน'}
            <input name="name" className="field mt-1" autoComplete={role === 'general_customer' ? 'name' : 'organization'} maxLength={80} required />
          </label>
          {role === 'seller' && <label className="block text-sm font-semibold">แค็ตตาล็อกราคาจำลองสำหรับเดโม
            <select name="catalog" required className="field mt-1">
              <option value="">เลือกแค็ตตาล็อก</option>
              {catalogs.map((catalog) => <option key={catalog}>{catalog}</option>)}
            </select>
            <span className="mt-1 block font-normal text-muted">ใช้ข้อมูลราคาเพื่อจำลองรายการขายของร้านคุณ</span>
          </label>}
        </>}
        <label className="block text-sm font-semibold">อีเมล
          <input name="email" type="email" autoComplete="email" maxLength={254} required className="field mt-1" />
        </label>
        <label className="block text-sm font-semibold">รหัสผ่าน
          <input name="password" type="password" autoComplete={signingUp ? 'new-password' : 'current-password'} minLength={signingUp ? 12 : undefined} maxLength={256} required className="field mt-1" />
          {signingUp && <span className="mt-1 block font-normal text-muted">อย่างน้อย 12 ตัวอักษร</span>}
        </label>
        {message && <p role="alert" className="rounded-xl bg-tomato-soft p-3 text-sm text-tomato">{message}</p>}
        <button className="button-primary w-full" disabled={pending}>{pending ? 'กำลังดำเนินการ…' : signingUp ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button>
      </form>
      <p className="text-sm text-muted">{signingUp ? 'มีบัญชีแล้ว? ' : 'ยังไม่มีบัญชี? '}
        <Link className="font-semibold text-forest underline" href={signingUp ? '/login/' : '/register/'}>{signingUp ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</Link>
      </p>
    </section>
  );
}
