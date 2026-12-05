# ระบบลงทะเบียน LINE OA และ Rich Menu ตามสิทธิ์

ระบบประกอบด้วยหน้าลงทะเบียน LIFF ด้วย Next.js/TypeScript, REST API ด้วย Express, PostgreSQL ผ่าน Prisma, การกำหนดสิทธิ์ Role และ Rich Menu รายบุคคล

## เริ่มพัฒนาแบบแยกจาก OA เดิม

คู่มือ [ตั้งค่า LINE OA dev แบบแยก](docs/SETUP.md) อธิบายการสร้าง OA dev และ Login/LIFF channels, การตั้ง credentials, ฐานข้อมูลแยก, ngrok/webhook, Rich Menu, การสลับ primary role ของบัญชีทดสอบตาม LINE ID และสลับ environment โดยไม่เขียนทับ `.env` ของผู้ใช้

หลังสร้างไฟล์ `.env.dev` และ `apps/web/.env.dev` จากตัวอย่างตามคู่มือ:

```sh
npm install
docker compose -p line-oa-dev -f docker-compose.dev.yml up -d postgres
./scripts/dev-env.sh generate
./scripts/dev-env.sh migrate
./scripts/dev-env.sh seed
./scripts/dev-env.sh dev
```

เว็บ dev เปิดที่ `http://localhost:3100`, API ที่ `http://localhost:4100`, PostgreSQL ที่ `localhost:5433` ใช้ OA และ LINE channel dev ที่สร้างแยกโดยเฉพาะ ห้ามนำ credentials หรือเมนูของ OA เดิมมาใช้กับชุดนี้

## สถานะ LINE Login และการตรวจ HTTP 400

เมื่อ 4 ธันวาคม 2026 LINE Login channel dev `[development LINE Login channel]` เปลี่ยนสถานะจาก Developing เป็น Published แล้ว LIFF ID `YOUR_LIFF_ID` และ Endpoint URL ตรงกับ ngrok dev ที่ตรวจในขณะนั้น โดยเปิด scopes `openid` และ `profile` แล้ว หาก ngrok URL เปลี่ยน ต้องตรวจและอัปเดต Endpoint URL ให้ตรงกับ HTTPS forwarding URL ปัจจุบันตาม [คู่มือตั้งค่า](docs/SETUP.md#5-เปิดเว็บapi-และตั้ง-ngrok)

หากเปิด LIFF แล้วพบ HTTP 400 ให้ตรวจว่าเปิด URL `https://liff.line.me/YOUR_LIFF_ID` และใช้ LIFF ID เดียวกับ `NEXT_PUBLIC_LIFF_ID` ของเว็บ dev จากนั้นตรวจ Endpoint URL ใน LINE Developers Console ว่าตรงกับ ngrok ปัจจุบันและ tunnel ส่งต่อไปยังเว็บพอร์ต 3100 ซึ่งกำลังทำงานอยู่ ตรวจว่า LIFF อยู่ใน Login channel dev ที่ถูกต้องและเปิด scopes `openid` กับ `profile` แล้วจึงลองเปิดใหม่ใน LINE client หากยังพบปัญหาให้ตรวจข้อความผิดพลาดและ log ของเว็บ/API โดยไม่นำ secrets, tokens หรือ OAuth codes มาบันทึกหรือแชร์

สถานะและค่าที่ตรวจข้างต้นยังไม่ยืนยันการใช้งานจริง ต้องทดสอบด้วยบัญชี LINE ผู้ใช้จริงใน LINE client โดยเปิดเมนูทั้งสองและทดลองลงทะเบียนตาม [ขั้นตอน QA](docs/SETUP.md#6-ทดสอบด้วยบัญชี-qa-และตรวจ-isolation) ก่อนสรุปว่าทำงานครบถ้วน

## เมนูเริ่มต้นของ OA dev

OA dev `[redacted development OA]` ใช้ `DEV-ROLE-ENTRY` เป็น Rich Menu เริ่มต้น โดยตรวจยืนยันกับ LINE API และฐานข้อมูล dev เมื่อ 4 ธันวาคม 2026 เมนูมีสองปุ่มเพื่อเปิดแบบฟอร์ม LIFF dev:

- **ผู้ใช้บริการ** → [ลงทะเบียนผู้ใช้บริการ](https://liff.line.me/YOUR_LIFF_ID/register/customer)
- **ผู้ให้บริการ** → [ลงทะเบียนผู้ให้บริการ](https://liff.line.me/YOUR_LIFF_ID/register/provider)

เมนูที่ผูกกับผู้ใช้รายบุคคลมีลำดับความสำคัญเหนือเมนูเริ่มต้น ดังนั้นผู้ใช้ที่มีเมนูรายบุคคลอยู่แล้วอาจยังเห็นเมนูตาม role ของตน การตั้ง default ไม่ได้เปลี่ยนหรือลบการผูกเหล่านั้น ฐานข้อมูล dev มี mapping สำหรับ CUSTOMER และ PROVIDER แต่ mapping ในฐานข้อมูลเพียงอย่างเดียวไม่ได้ยืนยันสถานะการผูกจริงบน LINE การตรวจครั้งนี้ไม่ได้ตรวจการผูกของบัญชี LINE แต่ละราย และยังไม่ได้ทดสอบการเปิดเมนูและลงทะเบียนจาก LINE client จริง

ดู [รายงานผลและข้อจำกัด](docs/REPORT.md) สำหรับบันทึกการทำงานก่อนหน้า

วิธีเตรียม fixture และทดสอบบัญชี LINE จริงใน OA dev ดูที่ [README การทดสอบข้อมูล](docs/DATA_TEST.md)
