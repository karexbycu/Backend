# Deploy KareX ด้วย Docker Compose

รันเว็บ (Next.js), API (Express) และ PostgreSQL บน Ubuntu 24.04 ที่มี Docker Engine และ Docker Compose แล้ว
ไฟล์ env จริงเก็บไว้บน VM เท่านั้น ห้าม commit เพราะ repo เป็นสาธารณะ

```
อินเทอร์เน็ต ─HTTPS─> reverse proxy บน VM ─> 127.0.0.1:WEB_PORT ─> web ─/api/*─> api ─> db
```

- มีแค่ `web` ที่เปิดพอร์ต และเปิดเฉพาะ `127.0.0.1` ส่วน `api` และ `db` เข้าถึงจากนอก Docker ไม่ได้
- ลำดับเริ่ม: `db` พร้อม → `migrate` สำเร็จ → `api` พร้อม → `web` ถ้า migration ล้มเหลว API จะไม่เริ่ม
- ข้อมูลอยู่ใน volume `karex-dev_pg19_data` หรือ `karex-prod_pg19_data`

> ทดสอบ build, migrate, seed, เว็บ และ API กับ PostgreSQL 19 บน Docker Desktop แล้ว
> **ยังไม่ได้ทดสอบ:** VM จริง, HTTPS ด้วยโดเมนจริง, การเชื่อมต่อ LINE จริง และการสร้างเมนูด้วยคำสั่ง `richmenu`

Dockerfile ของเว็บอยู่ใน repo Frontend ส่วนไฟล์ deploy อื่นอยู่ในโฟลเดอร์นี้ เวลาอัปเดตให้ `git pull` ทั้งสอง repo

## 1. ดึงโค้ด

บน VM:

```bash
mkdir -p ~/karex && cd ~/karex
git clone https://github.com/karexbycu/Frontend.git Frontend
git clone https://github.com/karexbycu/Backend.git Backend
```

ต้องได้ `~/karex/Frontend` และ `~/karex/Backend` อยู่ข้างกัน ชุด deploy อยู่ใน `~/karex/Backend/deploy`

## 2. ตั้งค่า

เลือก environment ก่อน ทุกคำสั่งในคู่มือนี้อ่านค่าจากตัวแปร `ENV_FILE` **ต้องตั้งใหม่ทุกครั้งที่เปิด terminal**

```bash
cd ~/karex/Backend/deploy
export ENV_FILE=.env.prod      # หรือ .env.dev
```

สร้างไฟล์จริงพร้อมสุ่มรหัส (**ทำครั้งแรกครั้งเดียว** คำสั่งนี้จะไม่ทับไฟล์ที่มีอยู่):

```bash
if [ -e "$ENV_FILE" ]; then echo "มี $ENV_FILE อยู่แล้ว ไม่ทำอะไร"; else
  umask 077
  sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" \
      -e "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 48)/" \
      "$ENV_FILE.example" > "$ENV_FILE"
fi
nano "$ENV_FILE"
```

| ตัวแปร | ใช้ตอน | ค่า |
|---|---|---|
| `WEB_ORIGIN` | รัน | URL จริงของเว็บ เช่น `https://โดเมนจริง` |
| `LIFF_ID` | **build เว็บ** และรัน API | LIFF ID ของ environment นั้น |
| `LINE_CHANNEL_ID` | รัน | channel เจ้าของ LIFF ถ้าว่าง จะล็อกอินด้วย LINE ไม่ได้ |
| `LINE_CHANNEL_SECRET` | รัน | secret ของ Messaging API channel ถ้าว่าง webhook จะตอบ 401 ทั้งหมด |
| `LINE_CHANNEL_ACCESS_TOKEN` | รัน | ใช้ตอบข้อความและผูก rich menu |
| `BOOTSTRAP_ADMIN_LINE_USER_IDS` | seed | LINE User ID ของผู้ดูแลระบบ |

- DEV กับ PROD ต้องใช้ LINE channel, รหัสฐานข้อมูล และ JWT secret คนละชุด
- channel ของ LIFF และ Messaging API ต้องอยู่ใต้ Provider เดียวกัน
- แก้ `POSTGRES_PASSWORD` หลังสร้างฐานข้อมูลแล้วจะทำให้เชื่อมต่อไม่ได้ เพราะรหัสเดิมอยู่ใน volume

ตรวจว่า config ถูกต้อง (ไม่มีข้อความ = ผ่าน):

```bash
docker compose --env-file "$ENV_FILE" config --quiet
```

## 3. Build, migrate และเริ่มระบบ

```bash
docker compose --env-file "$ENV_FILE" build
docker compose --env-file "$ENV_FILE" run --rm migrate
docker compose --env-file "$ENV_FILE" run --rm seed
docker compose --env-file "$ENV_FILE" up -d --wait web
```

`up` รัน migration ให้อีกครั้งโดยอัตโนมัติ ถ้าไม่มีของใหม่จะไม่เปลี่ยนอะไร การสั่งแยกก่อนช่วยให้เห็นปัญหาก่อนเริ่ม API

**รัน seed เมื่อไหร่:**

- ครั้งแรกหลัง migrate เสร็จ ถ้าไม่รันจะไม่มี role และสมัครสมาชิกไม่ได้
- หลังอัปเดตโค้ดที่แก้ `prisma/seed.ts`
- หลังแก้ `BOOTSTRAP_ADMIN_LINE_USER_IDS`

รันซ้ำได้ ไม่ลบผู้ใช้ แต่จะเปิด role/permission มาตรฐานที่เคยปิดไว้กลับมา และเติมสิทธิ์มาตรฐานที่เคยถอดออก

## 4. ตรวจว่าพร้อมใช้งาน

```bash
PORT=$(grep '^WEB_PORT=' "$ENV_FILE" | cut -d= -f2)
docker compose --env-file "$ENV_FILE" ps -a
curl -s -o /dev/null -w 'เว็บ: %{http_code}\n' "http://127.0.0.1:$PORT/"
curl -s -w '\nAPI: %{http_code}\n' "http://127.0.0.1:$PORT/api/v1/auth/me"
docker compose --env-file "$ENV_FILE" run --rm migrate npx prisma migrate status
```

ผลที่ถูกต้อง:

- `db`, `api`, `web` เป็น `healthy` และ `migrate` เป็น `Exited (0)`
- เว็บตอบ `200`
- API ตอบ `401` พร้อม `Authentication required` แปลว่าเว็บส่งต่อถึง API แล้ว เพราะยังไม่ได้ล็อกอิน
- migrate status แจ้ง `Database schema is up to date!`

ดู log:

```bash
docker compose --env-file "$ENV_FILE" logs migrate
docker compose --env-file "$ENV_FILE" logs -f --tail=100 api web
```

## 5. เปิดใช้ผ่าน HTTPS

1. ชี้ DNS ของโดเมนจริงมาที่ IP ของ VM และเปิด firewall เฉพาะพอร์ต 80 กับ 443 (และ SSH)
2. ติดตั้ง reverse proxy บน VM โดยตรง เลือกอย่างใดอย่างหนึ่ง และแทน `app.example.com` ด้วยโดเมนจริง
   - **Caddy** (ออกใบรับรองให้เอง): ใช้ `proxy/Caddyfile.example` เป็น `/etc/caddy/Caddyfile` แล้ว `sudo systemctl reload caddy`
   - **Nginx**: ใช้ `proxy/nginx.conf.example` แล้ว `sudo nginx -t && sudo systemctl reload nginx && sudo certbot --nginx -d โดเมนจริง`
3. ถ้า `WEB_PORT` ไม่ใช่ 3000 ให้แก้พอร์ตในไฟล์ proxy ให้ตรง
4. ตั้ง `WEB_ORIGIN=https://โดเมนจริง` แล้วรัน `docker compose --env-file "$ENV_FILE" up -d --wait web`
5. ตรวจ: `curl -s -w '\n%{http_code}\n' https://โดเมนจริง/api/v1/auth/me` ต้องได้ `401`

ถ้า VM มี reverse proxy ที่รันเป็น container อยู่แล้ว `127.0.0.1` ใน container นั้นจะไม่ใช่ VM ให้ต่อ proxy เข้า network `karex-prod_app` แล้วส่งไปที่ `http://web:3000`

**TRUST_PROXY:** API จำกัดการล็อกอิน 30 ครั้ง/นาทีต่อ IP ค่า `1` ใช้กับ proxy หนึ่งชั้นตามด้านบน
ถ้ามี CDN เช่น Cloudflare อยู่หน้า proxy อีกชั้น ต้องทบทวนค่านี้ ไม่เช่นนั้นผู้ใช้หลายคนอาจถูกนับเป็น IP เดียวกัน

## 6. URL ที่ต้องตั้งใน LINE Console

ชุดนี้ไม่ได้เปลี่ยนค่าใดใน LINE Console ให้ตั้งเองเมื่อ HTTPS ใช้งานได้แล้ว:

| ที่ตั้ง | ค่า |
|---|---|
| LIFF / Mini App → Endpoint URL | `https://โดเมนจริง/` (scope `openid`, `profile`) |
| Messaging API → Webhook URL | `https://โดเมนจริง/api/v1/webhooks/line` แล้วเปิด Use webhook และกด Verify |

Endpoint ต้องเป็นราก (`/`) เพราะลิงก์จากบอทต่อท้ายด้วย `/register/...`

API ตรวจ `x-line-signature` จาก body ดิบทุก byte ดังนั้น proxy, CDN หรือ WAF ต้องไม่ rewrite path, ไม่แก้ body และไม่ตัด header นี้ ตัวอย่างใน `proxy/` เป็นไปตามนี้แล้ว

## 7. สร้าง rich menu ตามประเภทผู้ใช้

รูปไม่ได้อยู่ใน repo ให้ส่งจากเครื่อง Windows (PowerShell) ก่อน:

```powershell
ssh USER@VM_IP "mkdir -p ~/karex/docs"
scp -r D:\ProjectP4\LineOA\docs\richmenu USER@VM_IP:~/karex/docs/
```

แล้วรันบน VM หลังกรอก `LIFF_ID` และ `LINE_CHANNEL_ACCESS_TOKEN`:

```bash
docker compose --env-file "$ENV_FILE" run --rm richmenu
```

คำสั่งนี้**สร้างเมนูบน LINE OA จริง**ตาม token ใน env และบันทึก ID ลงฐานข้อมูล เมนูที่มี ID ในฐานข้อมูลแล้วจะถูกข้าม
ไม่ได้เปลี่ยน default menu และไม่ได้ผูกเมนูให้ผู้ใช้ทันที

## 8. ดูแลระบบ

สำรองฐานข้อมูล (ควรทำก่อนอัปเดตทุกครั้ง และเก็บสำเนาไว้นอก VM):

```bash
mkdir -p backups && chmod 700 backups
docker compose --env-file "$ENV_FILE" exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "backups/$(date +%F-%H%M)${ENV_FILE}.dump"
```

กู้คืน (**เขียนทับข้อมูลปัจจุบัน**):

```bash
docker compose --env-file "$ENV_FILE" stop web api
docker compose --env-file "$ENV_FILE" exec -T db sh -c 'pg_restore --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/ชื่อไฟล์.dump
docker compose --env-file "$ENV_FILE" up -d --wait web
```

อัปเดตโค้ด: สำรองข้อมูล แล้ว `git pull` ในทั้งสอง repo จากนั้นทำขั้นที่ 3 และ 4 อีกครั้ง

| ต้องการ | คำสั่ง |
|---|---|
| หลังแก้ env ทั่วไป | `docker compose --env-file "$ENV_FILE" up -d --wait web` |
| หลังแก้ `LIFF_ID` | `docker compose --env-file "$ENV_FILE" up -d --build --wait web` |
| restart | `docker compose --env-file "$ENV_FILE" restart` |
| หยุดโดยเก็บข้อมูล | `docker compose --env-file "$ENV_FILE" down` |

`restart` ไม่โหลดค่า env ใหม่ ให้ใช้ `up -d`

> **ห้ามใช้ `down -v` กับ PROD** เพราะลบฐานข้อมูลถาวร

## แก้ปัญหา

| อาการ | สาเหตุที่พบบ่อย |
|---|---|
| `ต้องกำหนด` | ลืม `--env-file` หรือยังไม่ได้ตั้ง `ENV_FILE` |
| API restart วนและ log มี `JWT_SECRET` | ค่าสั้นกว่า 32 ตัวอักษรหรือยังเป็น `CHANGE_ME` |
| Prisma `P1000` | `POSTGRES_PASSWORD` ไม่ตรงกับตอนสร้าง volume |
| webhook ตอบ 401 | `LINE_CHANNEL_SECRET` ผิด channel หรือ proxy แก้ body |
| หน้าเว็บแจ้งเรื่อง LIFF | `LIFF_ID` ว่างตอน build ให้ build `web` ใหม่ |
