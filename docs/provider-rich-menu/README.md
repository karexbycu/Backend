# Rich Menu: DEV-PROVIDER

ข้อมูลตรวจสอบจาก LINE OA dev Basic ID `[redacted development OA]` เมื่อ 2026-12-04 ผ่าน LINE Messaging API แบบอ่านอย่างเดียว

- ภาพที่ดึงจาก LINE: [`menu.png`](menu.png) (ภาพเดียวกับที่หน้าเว็บเสิร์ฟจาก `apps/web/public/provider-rich-menu.png`)
- Definition ที่เก็บโดยตัดเฉพาะข้อมูลของเมนู: [`definition.json`](definition.json)
- Simulator route: `/?preview=provider-menu` (run `WEB_PORT=3011 npm run dev:web` from the repo root, then open `http://localhost:3011/?preview=provider-menu`; port 3000 served a different app during this check)
- Screenshot จาก Orca browser: [`simulator.png`](simulator.png)

## Action

เมนูชื่อ `DEV-PROVIDER` มีพื้นที่ action เพียงพื้นที่เดียว ครอบคลุมภาพทั้งหมด (bounds `x=0, y=0, width=2500, height=843`) ป้ายกำกับคือ **ผู้ให้บริการ** และ action เป็นชนิด `uri` ไปที่ `https://liff.line.me/YOUR_LIFF_ID/provider` เพื่อเปิด LIFF Portal สำหรับสร้างประกาศและดูรายชื่อผู้สมัครของประกาศที่เป็นเจ้าของ เมนูทดแทนถูกสร้างผ่าน LINE Messaging API เนื่องจาก API ไม่มี endpoint แก้ definition; เมนูเดิมถูกเก็บไว้และไม่ได้ลบ

เมื่อแตะภาพใน simulator จะเห็นคำอธิบาย action เท่านั้น หน้านี้ไม่เปิด URI จริง ไม่เรียก API และไม่ส่งข้อมูลไปยัง LINE

## ข้อจำกัด

- การตรวจนี้ยืนยันว่ามี definition ชื่อ `DEV-PROVIDER` และดึงภาพ/definition ได้ด้วย credential ของ dev OA ที่ตั้งไว้ใน `.env.dev`; ไม่ได้ยืนยันว่าเมนูนี้ผูกกับผู้ใช้ LINE รายใด หรือเป็น rich menu เริ่มต้นของทุกคน
- API `api.line.me` ตอบ 404 สำหรับ content endpoint ของภาพนี้; ดึงภาพสำเร็จจาก `api-data.line.me` โดยใช้ endpoint เดียวกัน
- Screenshot เป็นหน้าจอแชตที่ประกอบในเว็บเพื่อการตรวจสอบ ไม่ใช่ภาพจาก LINE client จริง พื้นที่แตะถูกจำลองให้ครอบทั้งภาพตาม bounds ใน definition
- URI ปัจจุบันตรวจยืนยันจาก LINE Messaging API และหน้า `/provider` ตอบ HTTP 200 ใน dev; การแตะ simulator ยังไม่เปิด LINE client และไม่ทดสอบ LIFF authentication หรือการส่งใบสมัครจริง
- ไม่แก้ไข Rich Menu, alias, user link, LINE OA หรือข้อมูลผู้ใช้ใด ๆ
