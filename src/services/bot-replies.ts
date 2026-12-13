// Basic automatic replies for the LINE OA bot.
// Edit the texts and keywords here; the webhook in index.ts only calls buildReply/welcomeMessage.
import {env} from '../config';

export type TextMessage = {type: 'text'; text: string};

const text = (t: string): TextMessage => ({type: 'text', text: t});

function registerLinks(): string {
  if (!env.LIFF_ID) return 'กดเลือกประเภทผู้ใช้จากเมนูด้านล่างเพื่อสมัครได้เลยครับ';
  const base = `https://miniapp.line.me/${env.LIFF_ID}/register`;
  return [
    'เลือกประเภทที่ตรงกับคุณ แล้วกดลิงก์เพื่อกรอกข้อมูลสมัคร',
    '',
    '🩺 ผู้ให้บริการ',
    `• ผู้ดูแลอิสระ: ${base}/provider/caregiver`,
    `• สถานบริบาล/ศูนย์ดูแล: ${base}/provider/facility`,
    '',
    '🏠 ผู้รับบริการ',
    `• บุคคล/ครอบครัว: ${base}/customer/individual`,
    `• สถานบริบาล/ศูนย์ดูแล: ${base}/customer/facility`,
    '',
    'หรือกดปุ่มในเมนูด้านล่างก็ได้ครับ',
  ].join('\n');
}

function helpText(): string {
  return [
    'สิ่งที่บอทช่วยได้ตอนนี้',
    '• พิมพ์ "สมัคร" เพื่อรับลิงก์สมัครสมาชิก',
    '• พิมพ์ "ช่วยเหลือ" เพื่อดูข้อความนี้อีกครั้ง',
    '',
    'หรือกดปุ่มในเมนูด้านล่างได้เลยครับ',
  ].join('\n');
}

export function welcomeMessage(displayName?: string, registered = false): TextMessage[] {
  const name = displayName ? ` คุณ${displayName}` : '';
  if (registered) return [text(`ยินดีต้อนรับกลับมา${name} ครับ 🙏\nใช้งานผ่านเมนูด้านล่างได้เลย`)];
  return [text(`ยินดีต้อนรับ${name} สู่ KareX ครับ 🙏\n\n${registerLinks()}`)];
}

// A keyword matches the start of the trimmed, lower-cased message. English keywords must
// end at a word boundary ("hi" matches "hi there" but not "history").
function matches(input: string, keyword: string): boolean {
  if (!input.startsWith(keyword)) return false;
  if (!/^[a-z]+$/.test(keyword)) return true;
  return !/[a-z]/.test(input.charAt(keyword.length));
}

const rules: Array<{keywords: string[]; reply: (registered: boolean) => string}> = [
  {keywords: ['สมัคร', 'ลงทะเบียน', 'register', 'signup'], reply: registered => registered ? 'คุณสมัครสมาชิกไว้แล้วครับ ใช้งานผ่านเมนูด้านล่างได้เลย' : registerLinks()},
  {keywords: ['ช่วยเหลือ', 'ถาม-ตอบ', 'ถามตอบ', 'faq', 'help', 'เมนู', 'menu', '?'], reply: () => helpText()},
  {keywords: ['สวัสดี', 'หวัดดี', 'hello', 'hi'], reply: () => 'สวัสดีครับ 😊 พิมพ์ "ช่วยเหลือ" เพื่อดูสิ่งที่บอทช่วยได้'},
  {keywords: ['ขอบคุณ', 'thank'], reply: () => 'ยินดีครับ 🙏'},
];

// Rich menu buttons whose page isn't built yet send a postback "menu=<key>".
const comingSoon: Record<string, string> = {
  'caregiver.jobs': 'งานของฉัน', 'caregiver.schedule': 'เวลาว่างรับงาน', 'caregiver.documents': 'เอกสาร & สถานะตรวจสอบ',
  'caregiver.learning': 'คลังความรู้', 'caregiver.profile': 'โปรไฟล์',
  'facility.requests': 'คำขอ & ลูกค้า', 'facility.services': 'บริการ & จำนวนรับ', 'facility.license': 'ใบอนุญาต & สถานะตรวจสอบ',
  'facility.info': 'ข้อมูลสถานบริบาล', 'facility.patients': 'ผู้ป่วยในความดูแล',
  'customer.find': 'หาผู้ดูแล', 'customer.patients': 'ข้อมูลผู้ป่วย', 'customer.contracts': 'การจ้างของฉัน',
  'customer.payments': 'ชำระเงิน & ใบเสร็จ', 'customer.profile': 'โปรไฟล์',
};

export function buildPostbackReply(data: string | undefined, registered: boolean): TextMessage[] {
  const key = new URLSearchParams(data ?? '').get('menu') ?? '';
  if (!registered) return [text(`กรุณาสมัครสมาชิกก่อนใช้งานเมนูนี้ครับ\n\n${registerLinks()}`)];
  const label = comingSoon[key];
  if (!label) return [text('เมนูนี้ยังไม่พร้อมใช้งานครับ พิมพ์ "ช่วยเหลือ" เพื่อดูสิ่งที่บอทช่วยได้')];
  return [text(`🚧 เมนู "${label}" กำลังพัฒนาครับ\nจะเปิดให้ใช้งานเร็ว ๆ นี้`)];
}

export function buildReply(message: {type?: string; text?: string}, registered: boolean): TextMessage[] {
  if (message.type !== 'text' || !message.text) return [text('ตอนนี้บอทตอบได้เฉพาะข้อความตัวอักษรครับ พิมพ์ "ช่วยเหลือ" เพื่อดูสิ่งที่ทำได้')];
  const input = message.text.trim().toLowerCase();
  for (const rule of rules) {
    if (rule.keywords.some(k => matches(input, k))) return [text(rule.reply(registered))];
  }
  return [text('ขอบคุณสำหรับข้อความครับ ตอนนี้บอทยังตอบได้แค่เรื่องพื้นฐาน\nพิมพ์ "ช่วยเหลือ" เพื่อดูสิ่งที่บอทช่วยได้')];
}
