# คู่มือตั้งค่า LINE OA สำหรับ dev แยกจากระบบเดิม

คู่มือนี้ใช้ LINE Official Account, LINE Login channel/LIFF, PostgreSQL และพอร์ตที่แยกสำหรับการพัฒนาเท่านั้น ค่าตัวอย่างเป็น placeholder; ห้ามนำ credential ของ OA เดิมมาใส่ และห้ามใช้เมนูหรือ webhook ของ OA จริงกับชุด dev นี้

## ขอบเขตแยกจากของเดิม

| ส่วน | Dev ชุดนี้ | ค่าหลักของโปรเจกต์เดิม |
| --- | --- | --- |
| Web | `http://localhost:3100` (`WEB_PORT=3100`) | ค่าเดิมใน env ของผู้ใช้ |
| API | `http://localhost:4100` (`API_PORT=4100`) | ค่าเดิมใน env ของผู้ใช้ |
| Next proxy `/api/*` | ไป `http://localhost:4100` ตาม `API_PORT` | ยังคงอ่าน API_PORT ของ env เดิม |
| PostgreSQL | `localhost:5433`, database `line_oa_dev`, volume `line_oa_dev_postgres_data` | Compose เดิม: 5432, `line_oa`, `line_oa_postgres_data` |
| LINE | OA dev + channel credentials ที่เจ้าของสร้างแยก | ไม่มีการสลับ OA เดิมจาก Console |

Dev ใช้ `.env.dev` และ `apps/web/.env.dev` ผ่าน `scripts/dev-env.sh`; ไม่ต้องแก้/แทนที่ `.env` หรือ `apps/web/.env.local` ที่มีอยู่ สคริปต์เริ่ม dev และคำสั่งฐานข้อมูลในคู่มือนี้ใช้ค่าจากไฟล์ dev เท่านั้น

## 1. สร้าง OA dev แยก

1. เข้า [LINE Official Account Manager](https://manager.line.biz/) แล้วสร้าง Official Account สำหรับทดสอบโดยเฉพาะ ตั้งชื่อให้เห็นชัดว่าเป็น dev/test และใช้บัญชี/ผู้ติดตามทดสอบเท่านั้น อย่าเลือกหรือเปลี่ยนการตั้งค่า OA เดิม
2. ใน OA dev ไปที่ **Settings > Messaging API** แล้วเปิด Messaging API หากระบบให้เลือก Provider ให้เลือก Provider ที่จะใช้กับ LINE Login channel dev ในขั้นตอนถัดไป เพื่อให้ Login channel และ Messaging API channel อยู่ใน Provider เดียวกัน
3. เปิด LINE Developers Console ที่ [console.line.biz](https://developers.line.biz/console/) ตรวจว่า Messaging API channel ที่ระบบสร้างปรากฏใต้ Provider ที่เลือก และผูกกับ OA dev ที่สร้างไว้จริง
4. สร้าง LINE Login channel ใหม่ภายใต้ Provider เดียวกัน ตั้งชนิดแอปเป็น **Web app** และเก็บ Channel ID ไว้ใช้กับ API ตรวจ ID token ค่านี้เป็น public identifier แต่ต้องตรงกับ Login channel เจ้าของ LIFF
5. ตรวจ Basic settings ของทั้งสอง channel ให้แน่ใจว่าเป็นช่อง dev: Login channel ใช้ยืนยัน LIFF identity; Messaging API channel ต้องเป็นของ OA dev และใช้ secret/token สำหรับ webhook/Bot API

ผู้ใช้ต้องสร้าง OA dev และ LINE Login channel เองในบัญชี LINE Developers/Official Account Manager ที่ถูกต้อง แอปนี้สร้างหรือเลือก channel ให้ไม่ได้

## 2. เพิ่ม LIFF app ใน Login channel dev

1. ใน LINE Login channel dev เปิดแท็บ **LIFF** > **Add** ตั้งชื่อที่ระบุ dev และเลือกขนาด **Full**
2. เปิด scopes `openid` และ `profile`; `openid` จำเป็นเพราะหน้าเว็บเรียก `liff.getIDToken()` แล้ว API ตรวจ token กับ LINE Login Channel ID
3. ตั้ง Endpoint URL เป็น URL HTTPS ที่เข้าถึงเว็บ dev ได้ ขั้นแรกสามารถใช้ URL ngrok จากข้อ 5 แล้วกลับมาแก้ endpoint หลังเริ่ม tunnel
4. บันทึกและคัดลอก LIFF ID ของ app dev ใส่เฉพาะ `apps/web/.env.dev` ใน `NEXT_PUBLIC_LIFF_ID`

อย่าคัดลอก LIFF ID จาก app/OA เดิม และอย่าใส่ Channel secret หรือ access token ในตัวแปร `NEXT_PUBLIC_*` เพราะตัวแปรกลุ่มนี้ถูกส่งไปยัง browser

## 3. ตั้ง credentials และ env ในเครื่อง

จาก root ของ repo สร้างไฟล์ส่วนตัวโดยไม่เขียนทับไฟล์ที่มีอยู่:

```sh
test -e .env.dev || cp .env.dev.example .env.dev
test -e apps/web/.env.dev || cp apps/web/.env.dev.example apps/web/.env.dev
chmod 600 .env.dev apps/web/.env.dev
```

แก้ไฟล์ `.env.dev` และ `apps/web/.env.dev` ด้วย editor ของเครื่อง ไม่ต้องส่งค่าให้ผู้อื่นหรือใส่ในเอกสาร/commit ตั้งค่าดังนี้:

| ตัวแปร | ต้องใส่ค่า |
| --- | --- |
| `DATABASE_URL` | ใช้ค่าจากตัวอย่าง dev ซึ่งชี้ `localhost:5433/line_oa_dev`; อย่าเปลี่ยนเป็น URL ฐานข้อมูลของระบบเดิม |
| `JWT_SECRET` | สร้าง secret ใหม่สำหรับ dev อย่างน้อย 32 ตัวอักษรแบบสุ่ม; ห้ามใช้ placeholder, secret ของ production หรือค่าเดียวกับระบบเดิม |
| `API_PORT`, `WEB_PORT`, `WEB_ORIGIN` | คง `4100`, `3100`, `http://localhost:3100` เพื่อให้ API, เว็บ, CORS และ proxy ตรงกัน |
| `LINE_CHANNEL_ID` | Channel ID ของ Login channel dev ที่เป็นเจ้าของ LIFF app นี้ |
| `LINE_CHANNEL_SECRET` | Channel secret ของ **Messaging API channel ที่ผูก OA dev** ใช้ตรวจลายเซ็น webhook |
| `LINE_CHANNEL_ACCESS_TOKEN` | Channel access token ของ **Messaging API channel ที่ผูก OA dev** ใช้เรียก Bot API จัดการ rich menu |
| `DEV_LINE_OA_BASIC_ID` | Basic ID ของ OA dev เดียวกับ channel access token; ใช้ยืนยันตัว OA ก่อนเครื่องมือสลับ role จะทำงาน |
| `BOOTSTRAP_ADMIN_LINE_USER_IDS` | เว้นว่างก่อน หรือกำหนดเฉพาะ LINE user ID ของบัญชีทดสอบที่เจ้าของอนุมัติให้เป็น admin ใน dev |
| `NEXT_PUBLIC_LIFF_ID` | LIFF ID ของ LIFF app ใน Login channel dev |

Channel ID, channel secret และ access token เป็นคนละค่าและใช้แทนกันไม่ได้ รักษา secret/token เฉพาะไฟล์ env ฝั่งเครื่อง; `.env*` ถูก ignore โดย Git และตัวอย่างไม่มี credential จริง ตรวจ `git status` ก่อน commit ทุกครั้ง

## 4. เริ่มฐานข้อมูล dev ที่แยกไว้

ตรวจพอร์ต 5433 ว่างก่อน จากนั้นเริ่ม Compose ที่แยกชื่อ service/container/volume และ bind เฉพาะ loopback:

```sh
docker compose -p line-oa-dev -f docker-compose.dev.yml up -d postgres
docker compose -p line-oa-dev -f docker-compose.dev.yml ps
```

รอ health เป็น `healthy` แล้วเตรียม schema และข้อมูลตั้งต้น dev:

```sh
./scripts/dev-env.sh generate
./scripts/dev-env.sh migrate
./scripts/dev-env.sh seed
```

คำสั่ง `seed` จะสร้างข้อมูล role/permission ตาม seed script; bootstrap admin จะขึ้นกับ `BOOTSTRAP_ADMIN_LINE_USER_IDS` ที่ตั้งไว้ ตรวจไฟล์ dev ก่อน seed ทุกครั้ง ห้ามตั้ง ID ของบัญชีจริงโดยไม่จำเป็น

ข้อมูล dev อยู่ใน volume `line_oa_dev_postgres_data` แยกจาก Compose เดิม การหยุด/ลบชุด dev:

```sh
docker compose -p line-oa-dev -f docker-compose.dev.yml down
```

การลบข้อมูล dev ทั้งหมดอย่างถาวร (ตรวจให้แน่ใจว่าเลือก compose dev นี้เท่านั้น):

```sh
docker compose -p line-oa-dev -f docker-compose.dev.yml down -v
```

อย่าใช้ `down -v` กับ Compose เดิมหากต้องการเก็บข้อมูลเดิม

## 5. เปิดเว็บ/API และตั้ง ngrok

ตรวจพอร์ต 3100, 4100 และ 5433 ก่อนเริ่ม หากมี listener ให้ระบุ process/เจ้าของก่อน อย่าหยุด process ที่ไม่ทราบที่มา คู่มือนี้ไม่ฆ่าหรือหยุด server อื่น

เริ่ม API และเว็บจาก root repo ด้วย env dev:

```sh
./scripts/dev-env.sh dev
```

เว็บอยู่ที่ `http://localhost:3100`; API อยู่ที่ `http://localhost:4100` และ Next.js proxy ส่ง `/api/*` ไปยัง API ที่ `API_PORT` (4100) โดยเว็บเรียก API แบบ relative path การทดสอบใน browser ผ่าน proxy นี้เป็น same-origin จึงไม่ต้องเปิด CORS เพิ่ม

ให้ LINE เข้าถึง LIFF และ webhook ผ่าน HTTPS สาธารณะ เริ่ม ngrok ไปยัง **เว็บพอร์ต 3100**:

```sh
ngrok http 3100
```

ใช้ forwarding URL HTTPS ปัจจุบัน (เช่น `https://<dev-forwarding-host>`) กับ LIFF Endpoint URL เป็น `https://<dev-forwarding-host>/` และ Messaging API channel dev > Webhook URL เป็น `https://<dev-forwarding-host>/api/v1/webhooks/line` จากนั้นกด Update/Verify และเปิด **Use webhook** หาก ngrok URL เปลี่ยน ให้แก้ URL ทั้งสองตำแหน่งและ Verify ใหม่; ไม่ต้องเปลี่ยน `WEB_ORIGIN` เพราะ browser เรียก API ผ่าน origin เว็บเดียวกัน

Webhook ตรวจ `x-line-signature` จาก raw request body ด้วย Messaging API channel secret ก่อน parse JSON อย่าเพิ่ม middleware ที่แปลง body ก่อน route webhook

## 6. Rich Menu และการทดสอบจริงบนบัญชี dev

1. ใน OA dev เท่านั้น ให้สร้าง Rich Menu ทดสอบใน LINE OA Manager/เครื่องมือ LINE ที่เจ้าของเลือก โดยตั้ง URI actions ไปที่ `https://liff.line.me/<LIFF_ID_DEV>` (แทนด้วย LIFF ID dev จริง) และตรวจว่าไม่มีลิงก์/target ของ OA เดิม
2. หากทดสอบเมนูตาม role ให้สร้าง/อัปโหลดเมนูด้วย API ที่ชี้ access token ของ Messaging API channel dev เท่านั้น บันทึก LINE rich menu ID ในฐานข้อมูล dev แล้วผูกกับ role ผ่านระบบที่มีสิทธิ์ `roles.manage`/`richmenus.manage`
3. ทดสอบด้วย LINE account สำหรับ QA ที่เพิ่ม OA dev เป็นเพื่อน เปิด LIFF URL ของ app dev แล้วลงทะเบียนผู้ใช้บริการและผู้ให้บริการ ตรวจว่าหน้า form แสดงตามที่เลือกและ API สร้างบัญชีในฐานข้อมูล dev
4. ทดสอบ webhook โดยใช้ Verify ใน LINE Developers Console ของ Messaging API channel dev และตรวจผลการเรียกผ่าน endpoint dev; ใช้กิจกรรมจากบัญชีทดสอบเท่านั้น
5. ทดสอบ Rich Menu ใน OA dev และตรวจว่า URI เปิด LIFF dev; ทดสอบ login/refresh/logout และการ link/unlink menu ในบัญชีทดสอบตามสิทธิ์ที่กำหนด
6. ยืนยัน isolation ก่อนจบ: DB URL มี port 5433 และ database `line_oa_dev`, หน้าเว็บใช้ LIFF ID dev, token/secrets มาจาก channel dev, webhook และ Rich Menu อยู่บน OA dev

อย่าตั้ง Rich Menu เป็น default, ส่ง broadcast, เพิ่มผู้ใช้จริง, หรือเปลี่ยน webhook/menu ของ OA เดิมระหว่างทดสอบ

### สลับ role ของบัญชีทดสอบ

ใช้จาก root ของ repo หลังตั้ง `.env.dev` แล้วเท่านั้น คำสั่งนี้รับ LINE user ID โดยตรง ไม่แสดง ID กลับในผลลัพธ์ และจะตรวจว่า DB เป็น `localhost:5433/line_oa_dev` พร้อมเรียก `GET /v2/bot/info` เพื่อเทียบ OA กับ `DEV_LINE_OA_BASIC_ID` ก่อนแสดง prompt ยืนยัน:

```sh
npm run dev:switch-role -- U0123456789abcdef0123456789abcdef CUSTOMER
npm run dev:switch-role -- U0123456789abcdef0123456789abcdef PROVIDER
```

แทน ID ตัวอย่างด้วย LINE user ID ของบัญชีที่มีอยู่ใน dev DB และพิมพ์ชื่อ role ตาม prompt เพื่อยืนยัน เครื่องมือนี้ใช้เฉพาะ `.env.dev` และปฏิเสธ DB ที่ไม่ใช่ loopback port `5433`, database `line_oa_dev` หรือ OA ที่ Basic ID ไม่ตรงกับค่าคาดหวังใน env dev หากตรวจ OA ไม่ได้ จะไม่แก้ DB หรือเรียก API ที่เปลี่ยน Rich Menu

เมื่อยืนยันแล้ว จะตั้ง `primaryRole` และเพิ่ม assignment ของ role เป้าหมายถ้ายังไม่มี โดยไม่ลบ assignment อื่น รวมถึง `SUPER_ADMIN`; จากนั้น sync Rich Menu ที่ผูกกับ role เป้าหมาย ถ้าไม่มี active menu ที่มี LINE ID จะ unlink เมนูของผู้ใช้ บันทึกผล LINE แยกใน `RichMenuSyncLog` และ audit การเปลี่ยน primary role ไว้ใน DB หาก DB เปลี่ยนสำเร็จแต่ LINE sync ล้มเหลว output จะแจ้งแยกชัดเจนและคำสั่งคืน exit code `2`; สามารถรันซ้ำหลังแก้ config/เมนูเพื่อ sync ใหม่

อย่าใช้ LINE ID ของผู้ใช้จริง หรือ token/Basic ID จาก OA จริงกับคำสั่งนี้

## 7. เริ่มหรือสลับ environment

- **เริ่ม dev:** จาก root repo รัน `./scripts/dev-env.sh dev`; ใช้เฉพาะ `.env.dev` และ `apps/web/.env.dev` พร้อม DB ที่ 5433
- **เตรียม DB dev:** รัน `./scripts/dev-env.sh generate`, `migrate` หรือ `seed` ตามลำดับที่จำเป็น
- **กลับไปใช้ค่าเดิม:** หยุดเฉพาะ process ของแอป LINE OA ที่เริ่มจาก `scripts/dev-env.sh` ด้วย `Ctrl+C`; เริ่มแอปด้วยวิธีเดิมของผู้ใช้/สภาพแวดล้อมนั้น env เดิมไม่ได้ถูกเปลี่ยน
- **สลับ credential:** แก้ค่าในไฟล์ dev ให้เป็นชุด channel dev ที่ต้องการ แล้ว restart dev server; ห้ามวาง credential เดิมทับไฟล์ dev และอย่าสลับไป production channel ผ่าน dev server
- **ปิด PostgreSQL dev:** ใช้ `docker compose -p line-oa-dev -f docker-compose.dev.yml down`; volume dev ยังคงอยู่

ค่า production ให้ตั้งผ่าน secret manager/deployment environment และใช้ DB/LINE channel production ที่เจ้าของดูแล ไม่ใช้ `.env.dev`, Compose dev หรือ ngrok เป็น production configuration

## 8. Troubleshooting และจุดอ้างอิง

- `EADDRINUSE`: ตรวจว่าใครใช้ 3100/4100/5433 ด้วย `lsof -nP -iTCP:<port> -sTCP:LISTEN`; อย่าหยุด process จนยืนยันได้ว่าเป็น instance ของแอปนี้
- ต่อฐานข้อมูลไม่ได้: ตรวจ Compose dev เป็น `healthy`, `DATABASE_URL` เป็น port 5433 และ DB `line_oa_dev`
- ID token ใช้ไม่ได้: `LINE_CHANNEL_ID` และ `NEXT_PUBLIC_LIFF_ID` ต้องมาจาก Login channel/LIFF dev ชุดเดียวกัน และ LIFF ต้องมี `openid`
- webhook 401: ตรวจว่า `LINE_CHANNEL_SECRET` เป็น secret ของ Messaging API channel dev และ URL เรียก endpoint นี้โดยไม่เปลี่ยน raw body
- Rich Menu ไม่ sync: ตรวจว่า `LINE_CHANNEL_ACCESS_TOKEN` เป็น token ของ OA dev และ LINE rich menu ID ถูกสร้างใน OA เดียวกัน

การทำงานที่เกี่ยวข้อง: `apps/web/app/page.tsx` เริ่ม LIFF, `apps/web/next.config.ts` proxy API ตาม `API_PORT`, `apps/api/src/services/line.ts` ตรวจ token/webhook และเรียก Rich Menu, `apps/api/src/config.ts` อ่านค่า API environment
