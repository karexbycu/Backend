// Creates the post-registration rich menus on the LINE OA and records them in the DB.
// It does NOT link them to anyone or change the default menu.
//
//   npm run richmenu:create            create the menus that don't exist yet
//   npm run richmenu:create -- --replace   recreate all (deletes the old LINE menus)
//
// Images come from ../docs/richmenu (1216x820, 3 columns x 2 rows of buttons).
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import axios from 'axios';
import {PrismaClient} from '@prisma/client';
import {menuNames} from '../src/richmenus';

type Action =
  | {type: 'postback'; label: string; data: string; displayText: string}
  | {type: 'message'; label: string; text: string}
  | {type: 'uri'; label: string; uri: string};

const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const liff = process.env.LIFF_ID;
if (!token || !liff) throw new Error('LINE_CHANNEL_ACCESS_TOKEN and LIFF_ID must be set in .env');

const imageDir = path.resolve(__dirname, '../../docs/richmenu');
const W = 1216, H = 820;

const soon = (key: string, label: string): Action => ({type: 'postback', label, data: `menu=${key}`, displayText: label});
const faq: Action = {type: 'message', label: 'ถาม-ตอบ', text: 'ถาม-ตอบ'};
const toSide = (to: 'PROVIDER' | 'CUSTOMER', label: string): Action => ({type: 'uri', label, uri: `https://miniapp.line.me/${liff}/switch?to=${to}`});

// Names (src/richmenus.ts) are how the backend finds each menu for a user.
const menus: Array<{name: string; description: string; image: string; buttons: Action[]}> = [
  {
    name: menuNames.CAREGIVER, description: 'หลังสมัคร: PROVIDER / CAREGIVER', image: 'หลังสมัคร-ผู้ดูแลอิสระ.jpeg',
    buttons: [soon('caregiver.jobs', 'งานของฉัน'), soon('caregiver.schedule', 'เวลาว่างรับงาน'), soon('caregiver.documents', 'เอกสาร & สถานะตรวจสอบ'),
      soon('caregiver.learning', 'คลังความรู้'), soon('caregiver.profile', 'โปรไฟล์'), faq],
  },
  {
    name: menuNames.PROVIDER_FACILITY, description: 'หลังสมัคร: PROVIDER / FACILITY', image: 'หลังสมัคร-สถานบริบาล-ให้บริการ.jpeg',
    buttons: [soon('facility.requests', 'คำขอ & ลูกค้า'), soon('facility.services', 'บริการ & จำนวนรับ'), soon('facility.license', 'ใบอนุญาต & สถานะตรวจสอบ'),
      soon('facility.info', 'ข้อมูลสถานบริบาล'), faq, toSide('CUSTOMER', 'สลับเป็นผู้รับบริการ')],
  },
  {
    name: menuNames.INDIVIDUAL, description: 'หลังสมัคร: CUSTOMER / INDIVIDUAL', image: 'หลังสมัคร-บุคคลครอบครัว.jpeg',
    buttons: [soon('customer.find', 'หาผู้ดูแล'), soon('customer.patients', 'ข้อมูลผู้ป่วย'), soon('customer.contracts', 'การจ้างของฉัน'),
      soon('customer.payments', 'ชำระเงิน & ใบเสร็จ'), soon('customer.profile', 'โปรไฟล์'), faq],
  },
  {
    name: menuNames.CLIENT_FACILITY, description: 'หลังสมัคร: CUSTOMER / FACILITY', image: 'หลังสมัคร-สถานบริบาล-รับบริการ.jpeg',
    buttons: [soon('customer.find', 'หาผู้ดูแล'), soon('facility.patients', 'ผู้ป่วยในความดูแล'), soon('customer.contracts', 'การจ้างของฉัน'),
      soon('customer.payments', 'ชำระเงิน & ใบเสร็จ'), soon('facility.info', 'ข้อมูล & ใบอนุญาต'), toSide('PROVIDER', 'สลับเป็นผู้ให้บริการ')],
  },
];

// 3 x 2 grid covering the whole image.
function areas(buttons: Action[]) {
  const xs = [0, 405, 811, W], ys = [0, 410, H];
  return buttons.map((action, i) => {
    const c = i % 3, r = Math.floor(i / 3);
    // LINE limits label to 20 characters; the label is only used for accessibility.
    return {bounds: {x: xs[c], y: ys[r], width: xs[c + 1] - xs[c], height: ys[r + 1] - ys[r]}, action: {...action, label: action.label.slice(0, 20)}};
  });
}

const api = axios.create({headers: {Authorization: `Bearer ${token}`}, timeout: 20000});

async function main() {
  const replace = process.argv.includes('--replace');
  const prisma = new PrismaClient();
  try {
    for (const m of menus) {
      const file = path.join(imageDir, m.image);
      if (!fs.existsSync(file)) throw new Error(`Missing image: ${file}`);
      const existing = await prisma.richMenu.findFirst({where: {name: m.name}});
      if (existing?.lineRichMenuId && !replace) { console.log(`skip  ${m.name} (${existing.lineRichMenuId})`); continue; }

      const {data} = await api.post('https://api.line.me/v2/bot/richmenu', {
        size: {width: W, height: H}, selected: false, name: m.name.slice(0, 300), chatBarText: 'เมนู', areas: areas(m.buttons),
      });
      const id: string = data.richMenuId;
      await api.post(`https://api-data.line.me/v2/bot/richmenu/${id}/content`, fs.readFileSync(file), {headers: {'Content-Type': 'image/jpeg'}});

      if (existing) {
        await prisma.richMenu.update({where: {id: existing.id}, data: {lineRichMenuId: id, description: m.description, isActive: true}});
        if (existing.lineRichMenuId) await api.delete(`https://api.line.me/v2/bot/richmenu/${existing.lineRichMenuId}`).catch(() => undefined);
      } else {
        await prisma.richMenu.create({data: {name: m.name, description: m.description, lineRichMenuId: id, isDefault: false, isActive: true}});
      }
      console.log(`made  ${m.name} -> ${id}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => {
  console.error('Failed:', err?.response ? `HTTP ${err.response.status} ${JSON.stringify(err.response.data)}` : err.message);
  process.exit(1);
});
