# README: การทดสอบข้อมูลใน dev

คู่มือนี้แยกการทดสอบข้อมูลจำลองในฐานข้อมูลออกจากการทดสอบลงทะเบียนด้วยบัญชี LINE จริง ใช้เฉพาะฐานข้อมูล dev ที่ `localhost:5433/line_oa_dev` และ OA dev `[redacted development OA]` เท่านั้น

## ข้อมูลจำลองสำหรับทดสอบฐานข้อมูล

### ตรวจปลายทางอย่างเดียว

ใช้คำสั่งนี้ตรวจทั้งค่า `DATABASE_URL` และ identity ของ connection จริง โดยไม่สร้างหรือลบ fixture:

```sh
(
  set -e
  export DATABASE_URL="$(python3 -c 'from pathlib import Path; s=next(x.strip().removeprefix("export ") for x in Path(".env.dev").read_text().splitlines() if x.strip().removeprefix("export ").startswith("DATABASE_URL=")); v=s.split("=",1)[1].strip(); q=chr(34) if v.startswith(chr(34)) else chr(39) if v.startswith(chr(39)) else ""; print(v[1:-1] if q and v.endswith(q) else v)')"
  node -e 'const u = new URL(process.env.DATABASE_URL); if (!["localhost", "127.0.0.1", "::1"].includes(u.hostname) || u.port !== "5433" || u.pathname !== "/line_oa_dev" || decodeURIComponent(u.username) !== "line_oa_dev") process.exit(1); console.log("Verified dev database config")'
  npm run db:test-users:verify
)
```

โหมด `verify` อ่าน `current_database()` และ `current_user` จาก PostgreSQL แล้วหยุดโดยไม่เรียกคำสั่ง fixture mutation

สคริปต์ `db:test-users` สร้าง fixture 4 บัญชีสำหรับตรวจข้อมูล role ภายในฐานข้อมูล:

| Fixture | Role |
| --- | --- |
| `TEST-LOCAL-ONLY-GUEST` | `GUEST` |
| `TEST-LOCAL-ONLY-CUSTOMER` | `CUSTOMER` |
| `TEST-LOCAL-ONLY-STAFF` | `STAFF` |
| `TEST-LOCAL-ONLY-ADMIN` | `ADMIN` |

ID เหล่านี้เป็นค่าจำลอง ไม่ใช่ LINE user ID และใช้เข้าสู่ระบบผ่าน LIFF หรือ LINE ไม่ได้ สคริปต์จะปฏิเสธการแก้ fixture ที่มี role assignment อื่นอยู่แล้ว

ก่อนสร้าง fixture ให้เริ่ม PostgreSQL dev และ apply migrations/migrations ตาม [คู่มือตั้งค่า dev](SETUP.md) จากนั้นรันจาก root ของ repository ใน shell แยก สคริปต์ตรวจ `DATABASE_URL` และยืนยัน `current_database()`/`current_user` จากการเชื่อมต่อจริงก่อนเขียนข้อมูลด้วย ตัวอย่างด้านล่างตรวจปลายทางซ้ำและโหลดเฉพาะ `DATABASE_URL` จาก `.env.dev` จึงไม่ส่ง LINE token/secrets เข้า process:

```sh
(
  set -e
  export DATABASE_URL="$(python3 -c 'from pathlib import Path; s=next(x.strip().removeprefix("export ") for x in Path(".env.dev").read_text().splitlines() if x.strip().removeprefix("export ").startswith("DATABASE_URL=")); v=s.split("=",1)[1].strip(); q=chr(34) if v.startswith(chr(34)) else chr(39) if v.startswith(chr(39)) else ""; print(v[1:-1] if q and v.endswith(q) else v)')"
  node -e 'const u = new URL(process.env.DATABASE_URL); if (!["localhost", "127.0.0.1", "::1"].includes(u.hostname) || u.port !== "5433" || u.pathname !== "/line_oa_dev" || decodeURIComponent(u.username) !== "line_oa_dev") process.exit(1); console.log("Verified dev database: line_oa_dev@localhost:5433/line_oa_dev")'
  npm run db:test-users
)
```

สคริปต์ทำงานซ้ำได้กับ fixture เดิม โดยจะแสดงจำนวนและ role ของบัญชีจำลองที่เตรียมไว้ ไม่ใช้ fixture เหล่านี้ทดสอบการยืนยันตัวตนหรือการ sync Rich Menu ไปยัง LINE

### ลบเฉพาะ fixture

คำสั่งนี้ลบบัญชีที่มี ID `TEST-LOCAL-ONLY-*` ทั้ง 4 ค่าออกจากฐานข้อมูล และข้อมูลที่เชื่อมโยงซึ่งมี foreign key แบบ cascade สคริปต์ยืนยันปลายทาง URL และ live database identity ก่อน `deleteMany` ด้วย ตัวอย่างนี้ตรวจปลายทางซ้ำและส่งเฉพาะ `DATABASE_URL` เข้า process:

```sh
(
  set -e
  export DATABASE_URL="$(python3 -c 'from pathlib import Path; s=next(x.strip().removeprefix("export ") for x in Path(".env.dev").read_text().splitlines() if x.strip().removeprefix("export ").startswith("DATABASE_URL=")); v=s.split("=",1)[1].strip(); q=chr(34) if v.startswith(chr(34)) else chr(39) if v.startswith(chr(39)) else ""; print(v[1:-1] if q and v.endswith(q) else v)')"
  node -e 'const u = new URL(process.env.DATABASE_URL); if (!["localhost", "127.0.0.1", "::1"].includes(u.hostname) || u.port !== "5433" || u.pathname !== "/line_oa_dev" || decodeURIComponent(u.username) !== "line_oa_dev") process.exit(1); console.log("Verified dev database: line_oa_dev@localhost:5433/line_oa_dev")'
  npm run db:test-users:delete
)
```

คำสั่งนี้ไม่ได้ลบผู้ใช้จริงหรือ Rich Menu แต่จะลบ fixture ที่ตรงกับ ID ที่สงวนไว้เท่านั้น อย่าแก้ selector ในสคริปต์ให้ลบตาม prefix หรือ role

## ทดสอบการสมัครด้วย LINE จริงใน OA dev

การทดสอบ LIFF และการเปลี่ยน role ต้องใช้ LINE account สำหรับ QA ที่ได้รับอนุญาต ไม่ใช้ fixture ด้านบน:

1. เพิ่ม OA dev `[redacted development OA]` เป็นเพื่อน แล้วเปิดแชตและเลือกปุ่มจาก Rich Menu เริ่มต้น `DEV-ROLE-ENTRY`:
   - ผู้ใช้บริการ: <https://liff.line.me/YOUR_LIFF_ID/register/customer>
   - ผู้ให้บริการ: <https://liff.line.me/YOUR_LIFF_ID/register/provider>
2. เข้าสู่ระบบ LINE หากมีการถาม กรอกชื่อและนามสกุล แล้วส่งแบบฟอร์ม เบอร์โทรศัพท์ไม่บังคับ การสมัครจะสร้างบัญชีด้วย LINE user ID จริงในฐานข้อมูล dev
3. หลังตรวจว่า LINE user ID เป็นบัญชีทดสอบที่ได้รับอนุญาตแล้ว ให้สลับ primary role จาก root ของ repository:

   ```sh
   npm run dev:switch-role -- <LINE_USER_ID> CUSTOMER
   ```

   หรือใช้ `PROVIDER` แทน `CUSTOMER` เมื่อต้องการสลับเป็นผู้ให้บริการ

คำสั่ง `dev:switch-role` โหลดเฉพาะ `.env.dev` และตรวจว่า database เป็น loopback port `5433`, ชื่อ `line_oa_dev` และ Bot Info ตรงกับ OA dev ก่อนเปลี่ยนข้อมูล จากนั้นจะแสดง prompt ให้พิมพ์ `CUSTOMER` หรือ `PROVIDER` เพื่อยืนยัน คำสั่งอัปเดต primary role, เก็บ role assignment เดิมไว้ และ sync Rich Menu ของ role เป้าหมายไปยังบัญชี LINE นั้น

อย่าส่ง Channel access token หรือ Channel secret ในคำสั่งหรือรายงาน และอย่าใช้ LINE user ID ของผู้ใช้จริงโดยไม่มีการอนุมัติ
