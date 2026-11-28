'use server';

import { revalidatePath } from 'next/cache';
import { addSellerIngredient, setSellerIngredientPrice, setSellerIngredientStatus } from './seller-ingredients';
import { requireRole } from './session';

type Feedback = { ok: boolean; message: string } | null;

function refreshIngredientPages() {
  revalidatePath('/shop/ingredients/');
  revalidatePath('/');
  revalidatePath('/business/');
}

function numericField(data: FormData, key: string): number {
  const value = data.get(key);
  return typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Number(value) : NaN;
}

export async function saveSellerIngredient(_previous: Feedback, data: FormData): Promise<Feedback> {
  const account = await requireRole('seller');
  const name = data.get('name');
  const category = data.get('category');
  const soldAs = data.get('soldAs');
  const tags = data.getAll('foodTag');
  if (data.get('foodInfoConfirmed') !== 'on' || tags.some((tag) => typeof tag !== 'string')) {
    return { ok: false, message: 'กรุณาตรวจและยืนยันข้อมูลส่วนผสม' };
  }
  const result = addSellerIngredient(account, typeof name === 'string' ? name : '', typeof category === 'string' ? category : '', {
    soldAs: typeof soldAs === 'string' ? soldAs : '',
    price: Math.round(numericField(data, 'price') * 100),
    grams: numericField(data, 'grams'),
    energy: numericField(data, 'energy'),
    protein: numericField(data, 'protein'),
    yieldPercent: numericField(data, 'yieldPercent'),
    tags: tags.map(String),
  });
  if (result === 'invalid') return { ok: false, message: 'กรอกชื่อวัตถุดิบที่มีความยาว 1–80 ตัวอักษร' };
  if (result === 'invalid-category') return { ok: false, message: 'กรุณาเลือกประเภทวัตถุดิบ' };
  if (result === 'invalid-listing') return { ok: false, message: 'ตรวจราคา หน่วยซื้อ น้ำหนัก และข้อมูลคำนวณตะกร้าอีกครั้ง' };
  if (result === 'duplicate') return { ok: false, message: 'ร้านของคุณมีชื่อนี้อยู่แล้ว' };
  if (result === 'forbidden') return { ok: false, message: 'เฉพาะบัญชีร้านเท่านั้นที่เพิ่มวัตถุดิบได้' };
  refreshIngredientPages();
  return { ok: true, message: 'เพิ่มวัตถุดิบแล้ว · มีจำหน่าย' };
}

export async function updateSellerIngredient(_previous: Feedback, data: FormData): Promise<Feedback> {
  const account = await requireRole('seller');
  const key = data.get('key');
  const status = data.get('status');
  if (typeof key !== 'string' || typeof status !== 'string' || !setSellerIngredientStatus(account, key, status)) {
    return { ok: false, message: 'อัปเดตรายการนี้ไม่ได้ กรุณาโหลดหน้าใหม่' };
  }
  refreshIngredientPages();
  return { ok: true, message: 'อัปเดตสถานะแล้ว' };
}

export async function updateSellerIngredientPrice(_previous: Feedback, data: FormData): Promise<Feedback> {
  const account = await requireRole('seller');
  const key = data.get('key');
  const price = Math.round(numericField(data, 'price') * 100);
  if (typeof key !== 'string' || !setSellerIngredientPrice(account, key, price)) {
    return { ok: false, message: 'บันทึกราคาไม่ได้ กรุณาตรวจราคาและรายการอีกครั้ง' };
  }
  refreshIngredientPages();
  return { ok: true, message: 'บันทึกราคาแล้ว' };
}

