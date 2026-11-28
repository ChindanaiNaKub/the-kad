const thaiMoney = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' });
const thaiNumber = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 1 });
const thaiDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' });
const thaiTime = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' });

export const money = (satang: number) => thaiMoney.format(satang / 100);
export const number = (value: number) => thaiNumber.format(value);
export const date = (value: string) => thaiDate.format(new Date(value));
export const dateTime = (value: string) => thaiTime.format(new Date(value));
