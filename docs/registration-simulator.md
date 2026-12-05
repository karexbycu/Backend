# ตัวจำลอง flow สมัครสมาชิก

เปิดเว็บแอปแล้วเติม `?preview=registration` ต่อท้าย URL เช่น `http://localhost:3000/?preview=registration` เพื่อดูหน้าจอจำลอง flow สมัครแบบเดิม

สำหรับตรวจ Rich Menu ผู้ให้บริการจริงของ OA dev ให้เปิด `http://localhost:3000/?preview=provider-menu` หน้านี้แสดงภาพที่ดึงจาก LINE Messaging API พร้อม overlay สำหรับกดดู action โดยไม่เปิด URL จริง รายละเอียด definition และข้อจำกัดอยู่ใน [provider-rich-menu/README.md](provider-rich-menu/README.md)

หน้าจอแสดง Rich Menu ตัวอย่างที่มีปุ่ม **ผู้ใช้บริการ** และ **ผู้ให้บริการ** แต่ละปุ่มเปิดแบบฟอร์มตัวอย่างที่มีชื่อ นามสกุล และเบอร์โทรศัพท์ (ไม่บังคับ) เมื่อกดปุ่มดูผลตัวอย่าง ระบบจะแสดงหน้าสำเร็จในเบราว์เซอร์

โหมดนี้แยกจาก LIFF flow ด้วย query `preview=registration` และ return ก่อนเรียก `liff.init`; การส่งฟอร์มเป็นการเปลี่ยน state ในหน้าเว็บ ไม่เรียก API ไม่ติดต่อ LINE และไม่บันทึกข้อมูล ใช้สำหรับดูหน้าจอเท่านั้น ไม่ใช่ Rich Menu ที่เผยแพร่ใน LINE OA จริง

ภาพหน้าจอที่จับจาก Orca browser:

- [Rich Menu เลือกประเภท](simulator-screenshots/rich-menu.png)
- [แบบฟอร์มผู้ใช้บริการ](simulator-screenshots/customer-form.png)
- [แบบฟอร์มผู้ให้บริการ](simulator-screenshots/provider-form.png)
- [ผลส่งแบบจำลองสำเร็จ](simulator-screenshots/mock-submit-success.png)
