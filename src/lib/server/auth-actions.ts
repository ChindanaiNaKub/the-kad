'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { attemptAllowed, authenticateSession, changeDisplayName, changePassword, createAccount, createSession, emailAddress, validEmail, validPassword } from './accounts';
import { clearSession, currentSessionToken, homeFor, setSession } from './session';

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
  const session = await authenticateSession(email, field(data, 'password'));
  if (!session) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  await setSession(session.token);
  redirect(homeFor(session.role));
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
  await setSession(createSession(account.id));
  redirect(homeFor(account.role));
}

type NameFeedback = { ok: boolean; message: string };

export async function saveDisplayName(_previous: NameFeedback | null, data: FormData): Promise<NameFeedback> {
  const result = changeDisplayName(await currentSessionToken(), field(data, 'name'));
  if (result === 'signed-out') redirect('/login/');
  if (result === 'invalid') return { ok: false, message: 'ใช้ชื่อ 1–80 ตัวอักษรและหลีกเลี่ยงอักขระควบคุม' };
  revalidatePath('/settings/');
  return { ok: true, message: 'บันทึกชื่อที่แสดงแล้ว' };
}

export async function savePassword(_previous: string, data: FormData): Promise<string> {
  const token = await currentSessionToken();
  if (!token) redirect('/login/');
  const next = field(data, 'newPassword');
  if (next !== field(data, 'confirmPassword')) return 'รหัสผ่านใหม่ทั้งสองช่องต้องตรงกัน';
  const result = await changePassword(token, field(data, 'currentPassword'), next);
  switch (result) {
    case 'signed-out': redirect('/login/');
    case 'invalid': return 'ใช้รหัสผ่านใหม่ที่แตกต่างจากเดิม อย่างน้อย 12 ตัวอักษรและไม่เกิน 256 ไบต์';
    case 'incorrect': return 'รหัสผ่านปัจจุบันไม่ถูกต้อง';
    case 'limited': return 'ลองรหัสผ่านหลายครั้งแล้ว กรุณาลองใหม่ภายหลัง';
    case 'saved':
      await clearSession();
      redirect('/login/');
  }
}

export async function logout() {
  await clearSession();
  redirect('/login/');
}
