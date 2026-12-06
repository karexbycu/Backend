# ตั้งค่าโปรเจกต์ในเครื่อง (Windows)

คู่มือนี้อธิบายการเริ่ม PostgreSQL, Backend API และ Frontend แยกกันบนเครื่องพัฒนา โดยใช้ PowerShell และเก็บข้อมูลลับไว้ในไฟล์ environment ภายในเครื่อง

## สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป และ npm
- Docker Desktop ที่เปิด Linux container engine แล้ว
- PowerShell

## 1. ตั้งค่า Backend

เปิด PowerShell ที่โฟลเดอร์ Backend:

```powershell
cd D:\ProjectP4\LineOA\Backend
Copy-Item .env.dev.example .env
```

แก้ไฟล์ `.env` แล้วกำหนดค่าต่อไปนี้:

- `DATABASE_URL`: ใช้ฐานข้อมูล `line_oa_dev` ที่ `localhost:5433` และผู้ใช้ `line_oa_dev`
- `JWT_SECRET`: แทนค่าตัวอย่างด้วยค่าสุ่มที่ยาวอย่างน้อย 32 ตัวอักษร
- `API_PORT=4100` และ `WEB_ORIGIN=http://localhost:3000`
- `BOOTSTRAP_ADMIN_LINE_USER_IDS`: ระบุ LINE User ID ที่ต้องการให้เป็นผู้ดูแลระบบสูงสุด โดยขึ้นต้นด้วย `U` หากมีหลาย ID ให้คั่นด้วยจุลภาค หากไม่ต้องการ bootstrap admin ให้เว้นว่าง
- ค่า LINE channel เว้นว่างได้ หากต้องการทดสอบ API พื้นฐาน แต่ต้องกำหนดค่าจาก LINE channel สำหรับทดสอบ LINE Login หรือ webhook จริง

รหัสผ่านใน `DATABASE_URL` ต้องตรงกับ `POSTGRES_PASSWORD` ของ service `postgres` ใน `docker-compose.dev.yml` ตั้งรหัสผ่านสำหรับเครื่องพัฒนาของคุณเอง และเก็บทั้งสองไฟล์ไว้เป็นความลับ ห้ามนำข้อมูลรับรองไปใส่ใน source code หรือส่งในแชต ไฟล์ `.env` ถูกยกเว้นจาก Git แล้ว

> แอปและ Prisma โหลดค่าจาก `.env` อัตโนมัติ คำสั่ง `npm run` ปกติของโปรเจกต์นี้ไม่ได้โหลด `.env.dev`

## 2. เริ่มฐานข้อมูลสำหรับพัฒนา

ตรวจสอบว่า Docker Desktop เริ่มทำงานเรียบร้อย แล้วรัน:

```powershell
docker compose -f docker-compose.dev.yml up -d postgres
docker compose -f docker-compose.dev.yml ps
```

รอให้ service `postgres` แสดงสถานะ healthy ฐานข้อมูลจะเปิดที่ `localhost:5433` และเก็บข้อมูลใน named volume ซึ่งยังอยู่หลังหยุดหรือเริ่ม container ใหม่

## 3. ติดตั้งและเตรียม Backend

รันคำสั่งต่อไปนี้จากโฟลเดอร์ Backend:

```powershell
npm install
npm run db:generate
npm run db:migrate:dev
npm run db:seed
```

คำสั่ง seed จะสร้าง role และ permission พื้นฐาน หากกำหนด `BOOTSTRAP_ADMIN_LINE_USER_IDS` ไว้ ระบบจะให้ role `SUPER_ADMIN` กับ LINE account เหล่านั้นด้วย หากแก้ตัวแปรนี้ภายหลัง ให้รัน seed อีกครั้ง

เริ่ม API ในหน้าต่าง PowerShell นี้:

```powershell
npm run dev
```

API สำหรับพัฒนาจะอยู่ที่ `http://localhost:4100` เปิด PowerShell อีกหน้าต่างเพื่อตรวจสอบ:

```powershell
Invoke-RestMethod http://localhost:4100/health
```

ต้องเปิด API ค้างไว้ขณะใช้งาน Frontend

## 4. เริ่ม Frontend

เปิด PowerShell อีกหน้าต่าง:

```powershell
cd D:\ProjectP4\LineOA\Frontend
Copy-Item .env.example .env.local
```

แก้ `.env.local` แล้วกำหนดค่า:

```dotenv
API_PORT=4100
NEXT_PUBLIC_LIFF_ID=
```

ใส่ LIFF ID สำหรับพัฒนาใน `NEXT_PUBLIC_LIFF_ID` เมื่อต้องการทดสอบ LINE Login หากทำงานส่วนที่ไม่ใช้ LIFF สามารถเว้นว่างไว้ได้ จากนั้นติดตั้งและเริ่ม Frontend:

```powershell
npm install
npm run dev
```

เปิด `http://localhost:3000` Next.js จะส่งคำขอ `/api/*` ต่อไปยัง Backend ที่พอร์ต `4100` ค่า `WEB_ORIGIN` ของ Backend ต้องตรงกับ URL ของ Frontend คือ `http://localhost:3000`

## 5. เชื่อม LINE Login (LIFF) และ LINE Official Account

ระบบใช้ LINE สองส่วน: LIFF ใช้ยืนยันตัวตนผู้ใช้ใน Frontend ส่วน Messaging API ใช้เชื่อม Official Account (OA), ตรวจสอบ webhook และให้ Backend ผูก Rich Menu กับผู้ใช้ ควรสร้าง channel และ OA สำหรับสภาพแวดล้อมพัฒนาโดยเฉพาะ

> **สำคัญ:** LINE Login channel และ Messaging API channel ที่เชื่อมกับ OA ต้องอยู่ใต้ Provider เดียวกัน เพราะ LINE ออก User ID แยกตาม Provider และย้าย channel ไป Provider อื่นภายหลังไม่ได้ ตรวจสอบ Provider ให้ถูกก่อนสร้าง channel

### ก. ตั้งค่า LIFF / LINE Login

1. ใน LINE Developers Console ให้สร้างหรือเลือก Provider สำหรับโปรเจกต์ แล้วสร้างหรือเลือก channel ประเภท **LINE Login** ใต้ Provider นั้น หาก channel ยังอยู่ในสถานะ **Developing** ให้เพิ่มบัญชีทดสอบเป็น Admin หรือ Tester ของ channel ก่อน บัญชีอื่นจะยังใช้ LINE Login ไม่ได้
2. ในหัวข้อ **LIFF** ให้เพิ่ม LIFF app เปิด scope `openid` และ `profile` แล้วกำหนด Endpoint URL เป็น URL ของ Frontend สำหรับทดสอบผ่านบริการที่โฮสต์ URL นี้ต้องเป็น HTTPS ที่เข้าถึงได้จากอินเทอร์เน็ต
3. คัดลอก LIFF ID ไปใส่ `NEXT_PUBLIC_LIFF_ID` ใน `Frontend/.env.local` ค่านี้เป็นข้อมูลสาธารณะของแอป ห้ามใส่ channel secret หรือ access token ในตัวแปร `NEXT_PUBLIC_*`
4. หากทดสอบในเครื่อง ให้เปิด Frontend ผ่าน HTTPS tunnel ที่เชื่อถือได้ และตั้ง LIFF endpoint เป็น URL HTTPS นั้น โดยให้ Next.js ทำงานที่พอร์ต `3000` เบราว์เซอร์จะเรียก Backend ผ่าน proxy `/api` ของ Frontend
5. กำหนด channel ID ของ LINE Login channel เดียวกับที่สร้าง LIFF app ใน `Backend/.env` ด้วยตัวแปร `LINE_CHANNEL_ID` เพื่อให้ Backend ตรวจสอบ ID token

### ข. เชื่อม Messaging API / OA

1. ใน LINE Developers Console ให้สร้างหรือเลือก channel ประเภท **Messaging API** ที่ผูกกับ OA สำหรับพัฒนา โดยเลือก Provider เดียวกับ LINE Login channel ข้างต้น
2. นำ **Channel secret** ของ Messaging API channel ไปใส่ `LINE_CHANNEL_SECRET` ใน `Backend/.env` และนำ **Channel access token** ไปใส่ `LINE_CHANNEL_ACCESS_TOKEN` ข้อมูลเหล่านี้ใช้เฉพาะฝั่งเซิร์ฟเวอร์ และห้ามใช้ Channel secret ของ LINE Login แทน
3. เปิด Backend ให้เข้าถึงได้จากอินเทอร์เน็ตผ่าน HTTPS ใน Messaging API channel ให้ตั้ง Webhook URL เป็น `https://<public-api-host>/api/v1/webhooks/line` เปิด **Use webhook** แล้วกด **Verify** Backend ใช้ `LINE_CHANNEL_SECRET` ตรวจลายเซ็นใน `x-line-signature`
4. เพิ่ม OA สำหรับพัฒนาเป็นเพื่อนใน LINE ของบัญชีทดสอบก่อนทดสอบการผูก Rich Menu

#### วิธีหา LINE User ID สำหรับ bootstrap admin

1. ให้บัญชีทดสอบสมัครใช้งานผ่าน LIFF ให้สำเร็จก่อน เพื่อให้มีข้อมูลผู้ใช้ในฐานข้อมูล Backend
2. เปิด PowerShell ที่โฟลเดอร์ Backend แล้วรัน:

   ```powershell
   npx prisma studio
   ```

3. ใน Prisma Studio เปิดตาราง `User` ค้นหาบัญชีทดสอบด้วยชื่อหรือข้อมูลโปรไฟล์ แล้วคัดลอกค่า `lineUserId` ของแถวนั้น LINE User ID จะขึ้นต้นด้วย `U` อย่าสับสนกับ LIFF ID หรือ LINE Login Channel ID
4. ใส่ ID ใน `BOOTSTRAP_ADMIN_LINE_USER_IDS` ใน `Backend/.env` หากมีหลาย ID ให้คั่นด้วยจุลภาค:

   ```dotenv
   BOOTSTRAP_ADMIN_LINE_USER_IDS=Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

5. กลับไปที่หน้าต่าง PowerShell ของ Backend แล้วรัน:

   ```powershell
   npm run db:seed
   ```

   Seed จะเพิ่ม role `SUPER_ADMIN` ให้บัญชีที่ระบุ เก็บ LINE User ID ไว้เป็นข้อมูลส่วนตัว และอย่า commit `.env` ขึ้น Git

หลังแก้ `Backend/.env` ให้ restart Backend หลังแก้ `NEXT_PUBLIC_LIFF_ID` ให้ restart Next.js (และ build ใหม่เมื่อนำขึ้น production) ทดสอบโดยเปิด LIFF app ภายใน LINE เพื่อให้ระบบได้รับ LINE identity การเปิดเว็บในเบราว์เซอร์ทั่วไปไม่สามารถยืนยันตัวตน LINE ได้

### ค. ตั้งค่า Rich Menu

ต้องสร้างรูปแบบและพื้นที่กดของ Rich Menu ใน LINE Messaging API ก่อน แล้วบันทึก LINE Rich Menu ID ในระเบียน `RichMenu` ของ Backend และเชื่อมระเบียนนั้นกับ role ที่ต้องการ Backend มี endpoint สำหรับอัปโหลดรูปให้ LINE menu ที่บันทึกไว้ ตั้ง default menu และ sync เมนูให้ผู้ใช้ แต่ไม่ได้สร้างตัว Rich Menu หรือกำหนดพื้นที่กดให้ ทดสอบการเปลี่ยน role ด้วยบัญชี LINE สำหรับพัฒนาก่อนใช้กับ OA จริง เมนูที่ผูกกับผู้ใช้รายบุคคลจะมีลำดับความสำคัญเหนือ default menu ของ OA

ห้ามนำ channel access token, channel secret, ข้อมูลฐานข้อมูล หรือ JWT secret ขึ้น Git หรือใส่ใน log อย่าใช้ `docker compose down -v` เพื่อแก้ปัญหารหัสผ่าน เพราะคำสั่งนี้ลบข้อมูลฐานข้อมูลพัฒนาในเครื่อง

## คำสั่งที่ใช้บ่อย

รันจากโฟลเดอร์ Backend:

```powershell
npm run build
npm run db:migrate
npm run test:domain-api
```

รันจากโฟลเดอร์ Frontend:

```powershell
npm run build
```

หยุดฐานข้อมูลโดยเก็บข้อมูลไว้:

```powershell
cd D:\ProjectP4\LineOA\Backend
docker compose -f docker-compose.dev.yml down
```

named volume ของฐานข้อมูลจะยังคงอยู่ การใช้ `docker compose down -v` จะลบข้อมูลฐานข้อมูลพัฒนาในเครื่องอย่างถาวร

## รูปภาพที่ Frontend ยังไม่มี

Frontend อ้างถึง `/provider-rich-menu.png` แต่ไม่มีไฟล์รูปนี้อยู่ในโปรเจกต์ ส่วนอื่นยังรันได้ แต่ภาพตัวอย่างจะไม่แสดงจนกว่าจะเพิ่มไฟล์ไว้ใน `Frontend/public/`
