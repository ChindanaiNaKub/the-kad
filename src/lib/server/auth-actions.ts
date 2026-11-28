'use server';

import { redirect } from 'next/navigation';
import { attemptAllowed, authenticate, createAccount, emailAddress, validEmail, validPassword } from './accounts';
import { clearSession, homeFor, setSession } from './session';

const field = (data: FormData, key: string) => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

export async function login(_previous: string, data: FormData): Promise<string> {
  const email = emailAddress(field(data, 'email'));
  if (!validEmail(email)) return 'กรุณากรอกอีเมลให้ถูกต้อง';
  if (!attemptAllowed('login:' + email) || !attemptAllowed('login:global', 180)) {
    return 'มีการลองเข้าสู่ระบบหลายครั้ง กรุณาลองใหม่ภายหลัง';
  }
  const account = await authenticate(email, field(data, 'password'));
  if (!account) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  await setSession(account.id);
  redirect(homeFor(account.role));
}

export async function register(_previous: string, data: FormData): Promise<string> {
  const email = emailAddress(field(data, 'email'));
  const password = field(data, 'password');
  const name = field(data, 'name').trim();
  const role = field(data, 'role');
  if (role !== 'general_customer' && role !== 'business_customer' && role !== 'seller') return 'กรุณาเลือกประเภทบัญชี';
  if (!name || name.length > 80 || !validEmail(email)) return 'ตรวจชื่อและอีเมลแล้วลองอีกครั้ง';
  if (!validPassword(password)) return 'ใช้รหัสผ่านอย่างน้อย 12 ตัวอักษร และไม่เกิน 256 ไบต์';
  if (!attemptAllowed('register:' + email, 4) || !attemptAllowed('register:global', 60)) {
    return 'มีการลองสมัครหลายครั้ง กรุณาลองใหม่ภายหลัง';
  }
  const account = await createAccount(email, password, name, role, field(data, 'catalog'));
  if (!account) return 'สมัครบัญชีไม่ได้ หากเคยสมัครด้วยอีเมลนี้แล้ว ให้ลองเข้าสู่ระบบ';
  await setSession(account.id);
  redirect(homeFor(account.role));
}

export async function logout() {
  await clearSession();
  redirect('/login/');
}
