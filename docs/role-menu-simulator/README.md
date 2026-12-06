# LINE OA dev role simulator

ตรวจแบบอ่านอย่างเดียวเมื่อ 2026-12-04 แล้วจัดภาพ simulator จาก Rich Menu ของ OA dev `[redacted development OA]` ผ่าน Orca browser ภาพหน้าแชตเป็น mockup ในเว็บ ไม่ใช่ LINE client จริง

## เปิด simulator

จาก root ของ repo:

```sh
python3 -m http.server 4187 --bind 127.0.0.1 --directory docs/role-menu-simulator
```

เปิด `http://127.0.0.1:4187/?role=customer` แล้วเลือก role จากแถบด้านบนได้ ไฟล์ HTML ไม่เรียก API หรือเปิด URL ของปุ่ม

## Role และ Rich Menu

ฐานข้อมูลที่ตรวจได้คือ `line_oa_dev`; มี role active 6 รายการ แต่ไม่พบ active user ใน DB ขณะตรวจ จึงไม่มีบัญชีที่ใช้ยืนยันหน้าหลัง login จริงได้ เมนู CUSTOMER และ PROVIDER ด้านล่างคือภาพและ menu definitions ที่อ่านจาก LINE OA dev และมี role mapping ในฐานข้อมูล การตรวจยืนยัน mapping ของระบบได้ แต่ LINE API ที่ใช้ไม่สามารถแจกแจง user-specific rich-menu links ได้โดยไม่มี LINE user ID

| หน้าจอ | สถานะ | ปุ่ม /actions |
| --- | --- | --- |
| [CUSTOMER](screenshots/customer.png) | เมนูจริง `DEV-CUSTOMER`, map กับ role CUSTOMER ใน DB | ผู้ใช้บริการ → `https://liff.line.me/YOUR_LIFF_ID/register/customer` |
| [PROVIDER](screenshots/provider.png) | เมนูจริง `DEV-PROVIDER`, map กับ role PROVIDER ใน DB | ผู้ให้บริการ → `https://liff.line.me/YOUR_LIFF_ID/provider` |
| [ผู้ใช้ใหม่ / ROLE ENTRY](screenshots/role_entry.png) | เมนูจริง `DEV-ROLE-ENTRY`; ไม่มี role mapping; DB ตั้ง `isDefault=true` แต่ LINE API ระบุว่าไม่มี default menu | ผู้ใช้บริการ → `https://liff.line.me/YOUR_LIFF_ID/register/customer`; ผู้ให้บริการ → `https://liff.line.me/YOUR_LIFF_ID/register/provider` |
| [GUEST](screenshots/guest.png) | เมนูตัวอย่างจาก UI ในเว็บเท่านั้น; ไม่มี Rich Menu map กับ role ใน DB | เกี่ยวกับเรา, บริการของเรา, ติดต่อเรา |
| [STAFF](screenshots/staff.png) | เมนูตัวอย่างจาก UI ในเว็บเท่านั้น; ไม่มี Rich Menu map กับ role ใน DB | ค้นหาสมาชิก, ลงทะเบียนสมาชิก, ตรวจสอบสิทธิ์, คู่มือการทำงาน |
| [ADMIN](screenshots/admin.png) | เมนูตัวอย่างจาก UI ในเว็บเท่านั้น; ไม่มี Rich Menu map กับ role ใน DB | จัดการผู้ใช้งาน, จัดการสิทธิ์, รายงานภาพรวม, ตั้งค่าระบบ |
| [SUPER_ADMIN](screenshots/super_admin.png) | ไม่มี Rich Menu map และไม่มีตัวอย่างเมนูสำหรับ role นี้ใน UI ปัจจุบัน | ไม่มี action |

LINE OA dev มี Rich Menu ชื่อ `DEV-CUSTOMER`, `DEV-PROVIDER` (มีรายการชื่อซ้ำหนึ่งเมนูที่ไม่ได้ map กับ DB), และ `DEV-ROLE-ENTRY`; ทุกเมนูมีอยู่บน LINE แต่การมีอยู่ของเมนูไม่เท่ากับการผูกกับผู้ใช้รายบุคคล ส่วน LINE API `GET /v2/bot/richmenu/default` ไม่พบเมนู default แม้ฐานข้อมูล dev ระบุ `DEV-ROLE-ENTRY` เป็น default จึงถือว่าสถานะ default ยังไม่ตรงกัน/ยังยืนยันไม่ได้

ไฟล์ที่เก็บไว้ในโฟลเดอร์นี้:

- `index.html` — simulator แบบเลือก role
- `assets/customer.png`, `assets/provider.png`, `assets/role-entry.png` — ภาพ menu ที่ดึงจาก LINE API read-only ตาม menu ID ที่ผูกใน dev DB
- `assets/customer.json`, `assets/provider.json`, `assets/role-entry.json` — menu definition ที่อ่านจาก LINE API
- `screenshots/*.png` — ภาพหน้า simulator ที่จับผ่าน Orca browser ขนาด 1100×1200

## ข้อจำกัดและขอบเขต

- Simulator จำลองหน้าตาแชตและแสดงภาพ Rich Menu; ไม่ใช่การ login ผ่าน LINE หรือการยืนยันว่า user ใดได้รับเมนูนั้น
- ไม่มี active account ในฐานข้อมูล dev ขณะตรวจ และไม่สามารถ enumerate user-level menu links จาก LINE API ได้ จึงยืนยันหน้า post-login ของบัญชีจริงไม่ได้
- `DEV-ROLE-ENTRY` อยู่บน LINE และถูกตั้ง `isDefault=true` ใน DB แต่ LINE API ตอบว่าไม่มี default menu; ไม่ได้เปลี่ยนสถานะนี้
- เมนู CUSTOMER ส่งไปเส้นทาง `/register/customer` ตาม definition ปัจจุบัน; simulator แสดงปลายทางตามจริงและไม่เปิด URI
- ปุ่มทั้งหมดใน simulator ไม่เปิด URI ไม่เรียก API และไม่เขียน LINE OA หรือ DB
- ไม่มีการแก้ LINE OA, rich menu, user link หรือฐานข้อมูลในงานนี้
