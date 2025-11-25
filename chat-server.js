/**
 * ไฟล์: chat-server.js (Standalone Node + Express + Socket.IO)
 *
 * บทบาท:
 * - เป็น WebSocket server (Socket.IO) ทำงานแยกจาก Next.js
 * - ฟังพอร์ต 4000 (ค่า default) เพื่อรับการเชื่อมต่อจาก frontend
 *
 * เหตุผลออกแบบ:
 * - แยก server ออกมาเพื่อให้สามารถ scale และ deploy แยกส่วนได้
 * - ใช้ Express เพียงเพื่อให้มี endpoint ด้าน HTTP สำหรับ health check
 * - ไม่มี database: ข้อความไม่ถูกเก็บถาวร (หายเมื่อ reload)
 *
 * ขั้นตอนการทำงาน:
 * 1. client เชื่อมต่อ -> socket.io 'connection' ถูกเรียก
 * 2. client emit 'join-room' { room, name } -> server join socket เข้าห้องนั้นและ broadcast system message
 * 3. client emit 'send-message' { room, text, name } -> server ส่ง 'new-message' ให้ทุกคนในห้อง
 * 4. client disconnect -> server ส่ง system message แจ้งคนในห้องว่าออก
 *
 * Logging:
 * - มี log ภาษาอังกฤษและภาษาไทย เพื่อความชัดเจนสำหรับผู้พัฒนาไทย-อังกฤษ
 */
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 4000;
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

// สร้างข้อความระบบในรูปแบบเดียวกัน (ใช้เมื่อส่ง system messages)
function systemMessage(text) {
    return {
        id: `sys-${Date.now()}`,
        name: "system",
        text,
        at: new Date().toISOString(),
        type: "system",
    };
}

// Root HTTP endpoint เพื่อเช็กสถานะ server
app.get("/", (req, res) => {
    res.send("Chat server running");
});

// เมื่อมี client เชื่อมต่อ
io.on("connection", (socket) => {
    console.log(`🟢 Client connected: ${socket.id}`);
    socket.joinedRooms = new Set();

    // Security: Rate limiting - track last message time per socket
    socket.lastMessageTime = 0;

    // รับ event 'join-room' จาก client
    // payload: { room, name }
    socket.on("join-room", (payload) => {
        try {
            // Security: Validate payload exists and has required fields
            if (!payload || typeof payload !== 'object') {
                console.log("❌ Invalid join-room payload");
                return;
            }

            const { room, name } = payload;

            // Security: Validate required fields
            if (!room || typeof room !== 'string' || room.trim().length === 0) {
                console.log("❌ Missing or invalid room name");
                return;
            }

            if (!name || typeof name !== 'string' || name.trim().length === 0) {
                console.log("❌ Missing or invalid user name");
                return;
            }

            socket.join(room);
            socket.joinedRooms.add(room);

            // ส่งข้อความต้อนรับให้เฉพาะ client ที่เข้ามา
            socket.emit("system-message", `ยินดีต้อนรับ ${name} เข้าสู่ห้อง ${room}`);

            // แจ้งคนอื่นในห้องว่ามีคนเข้ามา
            socket.to(room).emit("system-message", `${name} เข้าร่วมห้องแล้ว`);

            console.log(`➡️ JOINED room=${room}, name=${name}`);
        } catch (err) {
            console.error("❌ Error in join-room:", err);
        }
    });

    // รับ event 'send-message' จาก client เพื่อกระจายข้อความให้ห้อง
    // payload: { room, text, name }
    socket.on("send-message", (payload) => {
        try {
            // Security: Validate payload exists and has required fields
            if (!payload || typeof payload !== 'object') {
                console.log("❌ Invalid send-message payload");
                return;
            }

            const { room: roomId, text, name } = payload;

            // Security: Validate all required fields exist
            if (!roomId || typeof roomId !== 'string' || roomId.trim().length === 0) {
                console.log("❌ Missing or invalid room");
                return;
            }

            if (!name || typeof name !== 'string' || name.trim().length === 0) {
                console.log("❌ Missing or invalid name");
                return;
            }

            if (!text || typeof text !== 'string') {
                console.log("❌ Missing or invalid text");
                return;
            }

            const trimmedText = text.trim();

            // Security: Validate text length (must be > 0 and <= 500 characters)
            if (trimmedText.length === 0) {
                console.log("❌ Empty message");
                return;
            }

            if (trimmedText.length > 500) {
                console.log(`❌ Message too long: ${trimmedText.length} characters (max 500)`);
                return;
            }

            // Security: Rate limiting - prevent flood (max 1 message per 500ms)
            const now = Date.now();
            const timeSinceLastMessage = now - socket.lastMessageTime;

            if (timeSinceLastMessage < 500) {
                console.log(`⚠️ Rate limit: ${timeSinceLastMessage}ms since last message (min 500ms)`);
                return;
            }

            // Update last message time AFTER passing all checks
            socket.lastMessageTime = now;

            // Create message object
            const msg = {
                id: `${socket.id}-${now}`,
                name,
                text: trimmedText, // Use trimmed text
                at: new Date().toISOString(),
                type: "user",
            };

            // ส่ง 'new-message' ไปยังทุก socket ในห้องรวม sender
            io.to(roomId).emit("new-message", msg);

            console.log(`💬 [${roomId}] ${name}: ${trimmedText.substring(0, 50)}${trimmedText.length > 50 ? '...' : ''}`);
        } catch (err) {
            console.error("❌ Error in send-message:", err);
        }
    });

    // เมื่อ client ตัดการเชื่อมต่อ ให้แจ้งห้องที่มันเคยอยู่
    socket.on("disconnect", () => {
        socket.joinedRooms.forEach((room) => {
            socket.to(room).emit("system-message", `มีผู้ใช้ออกจากห้อง`);
        });

        console.log(`🔴 Disconnect: ${socket.id}`);
    });
});

// เริ่มฟังพอร์ต
server.listen(PORT, () => {
    console.log(`\n====================================`);
    console.log(`🚀 Chat Server Running: http://localhost:${PORT}`);
    console.log(`====================================\n`);
});
