# My Chat App — Next.js 16 + Socket.IO (Standalone server)

สรุปโปรเจกต์
- Frontend: Next.js 16 (App Router) + TailwindCSS + simple shadcn-like UI components
- Backend: แยก Node.js server (Express + Socket.IO) ทำงานบนพอร์ต 4000
- ไม่มีฐานข้อมูล — ข้อความจะหายเมื่อรีโหลดหน้า

โครงสร้างที่สำคัญ
- /app
  - /[room]/page.tsx — หน้าห้องแชท (dynamic route) (client component)
  - page.tsx — หน้าโฮมสำหรับเข้าห้อง
  - layout.tsx — layout หลัก (global styles)
- /components/ui — Input, Button, ScrollArea (เรียบง่ายสไตล์ shadcn)
- /lib/socket.ts — singleton socket.io-client connector (getSocket())
- /lib/utils.ts — helper เล็ก ๆ
- chat-server.js — standalone WebSocket server (Express + Socket.IO)
- package.json — สคริปต์ (dev, chat-server, dev:all)

วิธีติดตั้งและรัน (Windows PowerShell)
1. ติดตั้ง dependencies:
   npm install

2. รัน chat server (แยกเทอร์มินัล):
   node chat-server.js
   → ควรเห็นโลก์: "Chat Server Running: http://localhost:4000"

3. รัน Next.js dev server:
   npm run dev
   → เปิด http://localhost:3000

4. (ตัวเลือก) รันทั้งสองพร้อมกัน:
   npm run dev:all
   หมายเหตุ: สคริปต์นี้ใช้ package `concurrently` — ติดตั้งถ้าต้องการ:
     npm install --save-dev concurrently

การเชื่อมต่อ frontend ↔ backend (สรุป)
- Frontend ใช้ lib/socket.ts (getSocket) หรือ io(...) เพื่อเชื่อมไปยัง http://localhost:4000
- ขั้นตอน:
  1. เชื่อมต่อ socket
  2. emit 'join-room' { room, name }
  3. รับ 'new-message' และ 'system-message' เพื่ออัพเดต UI
  4. เมื่อผู้ใช้ส่งข้อความ → emit 'send-message' { room, text, name }
  5. server จะ broadcast 'new-message' ให้ทุกคนในห้อง

การทดสอบแบบสองหน้าต่าง
1. เปิด 2 แท็บหรือ 2 browser windows (หรือ incognito)
2. ไปที่ http://localhost:3000 และเข้าห้องชื่อเดียวกัน (เช่น `testroom`)
3. ตั้งชื่อคนละชื่อตามที่ prompt ขอ
4. ส่งข้อความ — ข้อความควรปรากฏทั้งสองฝั่งแบบเรียลไทม์

คำแนะนำเพิ่มเติม (สำหรับ production)
- ตั้งค่า CORS ให้จำกัดสัญชาติที่อนุญาต
- เพิ่มการตรวจสอบ input (sanitize) และ rate limiting
- หากต้องการเก็บประวัติ ให้เพิ่มฐานข้อมูลและส่งข้อความย้อนหลังเมื่อ join-room
- ใช้ HTTPS และเว็บโซ็คเก็ตที่ปลอดภัยเมื่อ deploy จริง

ถ้าต้องการให้ช่วย:
- เพิ่ม modal สำหรับเลือกชื่อแทน prompt
- เพิ่ม user list (แสดงคนในห้อง)
- เพิ่ม emoji / typing indicators
- ตั้งค่า deployment (Heroku, Vercel + separate server on DigitalOcean, Render ฯลฯ)
# End of README
