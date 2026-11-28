'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { login, register } from '../lib/server/auth-actions';

export function AuthForm({ signingUp, catalogs = [] }: { signingUp: boolean; catalogs?: string[] }) {
  const [message, action, pending] = useActionState(signingUp ? register : login, '');
  const [role, setRole] = useState('general_customer');
  const [showPassword, setShowPassword] = useState(false);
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
            <input name="name" className="field mt-1" autoComplete={role === 'general_customer' ? 'name' : 'organization'}
              placeholder={role === 'general_customer' ? 'เช่น สมชาย ใจดี' : 'เช่น ร้านครัวบ้านเรา'} maxLength={80} required />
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
          <input name="email" type="email" autoComplete="email" placeholder="name@example.com" maxLength={254} required className="field mt-1" />
        </label>
        <div>
          <label htmlFor="auth-password" className="block text-sm font-semibold">รหัสผ่าน</label>
          <div className="relative mt-1">
            <input id="auth-password" name="password" type={showPassword ? 'text' : 'password'}
              autoComplete={signingUp ? 'new-password' : 'current-password'} spellCheck={false} autoCapitalize="none"
              placeholder={signingUp ? 'ตั้งรหัสผ่านของคุณ' : 'กรอกรหัสผ่านของคุณ'}
              aria-describedby={signingUp ? 'auth-password-requirements' : undefined}
              minLength={signingUp ? 12 : undefined} maxLength={256} required className="field pe-12 [&::-ms-reveal]:hidden" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'} aria-controls="auth-password"
              className="absolute inset-y-0 end-0 flex min-w-11 items-center justify-center rounded-e-xl text-muted hover:text-pine focus-visible:-outline-offset-4">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                {showPassword ? (
                  <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.8 5.3A10.6 10.6 0 0 1 12 5c5 0 8.5 4.4 10 7a16 16 0 0 1-2.6 3.3M6.1 6.1A17 17 0 0 0 2 12c1.5 2.6 5 7 10 7 1.7 0 3.2-.5 4.5-1.3" />
                ) : (
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z" />
                )}
              </svg>
            </button>
          </div>
          {signingUp && <p id="auth-password-requirements" className="mt-1 text-sm text-muted">อย่างน้อย 12 ตัวอักษร</p>}
        </div>
        {message && <p role="alert" className="rounded-xl bg-tomato-soft p-3 text-sm text-tomato">{message}</p>}
        <button className="button-primary w-full" disabled={pending}>{pending ? 'กำลังดำเนินการ…' : signingUp ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button>
      </form>
      <p className="text-sm text-muted">{signingUp ? 'มีบัญชีแล้ว? ' : 'ยังไม่มีบัญชี? '}
        <Link className="font-semibold text-forest underline" href={signingUp ? '/login/' : '/register/'}>{signingUp ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</Link>
      </p>
    </section>
  );
}
