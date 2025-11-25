/**
 * ไฟล์: lib/socket.ts
 *
 * บทบาท:
 * - จัดการการเชื่อมต่อ socket.io-client แบบ singleton เพื่อให้ส่วนต่าง ๆ ของ frontend
 *   ใช้การเชื่อมต่อร่วมกันโดยไม่ต้องสร้าง instance ใหม่
 *
 * ทำไมต้องแยกเป็นไฟล์:
 * - ลดการซ้ำซ้อนของโค้ด
 * - ควบคุม lifecycle การเชื่อมต่อ (logs, error handling, auto-disconnect on unload)
 *
 * วิธีใช้งาน (frontend):
 * - import { getSocket } from "@/lib/socket";  // path ตาม tsconfig
 * - const socket = getSocket();
 * - socket.emit("join-room", { room, nick })
 * - socket.on("new-message", handler) / socket.on("system-message", handler)
 *
 * คำอธิบายการทำงานทีละขั้น:
 * 1. getSocket(): ถ้ายังไม่มี instance ให้สร้างและเชื่อมต่อกับ URL ที่ระบุ (default localhost:4000)
 * 2. ตั้ง listeners สำหรับ connect/connect_error/disconnect เพื่อช่วย debug
 * 3. เพิ่ม listener window.beforeunload เพื่อ disconnect อัตโนมัติเมื่อผู้ใช้ปิดแท็บ
 */
import { io, Socket } from "socket.io-client";

// รูปแบบข้อความที่ใช้งานร่วมกับ server
export type ChatMessage = {
    id: string;
    from: string;
    text: string;
    ts: number;
    system?: boolean;
};

let socket: Socket | null = null;

/**
 * คืนค่า singleton socket instance
 * - url: ที่อยู่ของ socket server (default: http://localhost:4000)
 */
export function getSocket(url = "http://localhost:4000"): Socket {
    if (socket) return socket;

    socket = io(url, {
        autoConnect: true,
        transports: ["websocket", "polling"],
    });

    // Logging lifecycle events เพื่อให้ผู้เริ่มต้นเข้าใจว่าเกิดอะไรขึ้น
    socket.on("connect", () => {
        console.log("[socket] connected", socket?.id);
    });
    socket.on("connect_error", (err) => {
        console.warn("[socket] connection error", err);
    });
    socket.on("disconnect", (reason) => {
        console.log("[socket] disconnected:", reason);
    });

    // Auto-disconnect เมื่อผู้ใช้ปิดหน้า (ป้องกัน socket ค้าง)
    if (typeof window !== "undefined") {
        window.addEventListener("beforeunload", () => {
            try {
                socket?.disconnect();
            } catch {
                // ignore
            }
            socket = null;
        });
    }

    return socket;
}

/**
 * helper: ตัดการเชื่อมต่อแบบชัดเจน (ใช้ตอน logout หรือใน test)
 */
export function disconnectSocket() {
    socket?.disconnect();
    socket = null;
}
