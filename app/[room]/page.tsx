"use client";
/*
  ไฟล์: app/[room]/page.tsx
  บทบาท:
  - หน้านี้คือหน้าห้องแชท (dynamic route) ที่ URL เป็น /:room
  - เป็น Client Component เพราะต้องใช้ state, effect และ WebSocket (socket.io-client)
  - หน้านี้แสดง UI สำหรับตั้งชื่อผู้ใช้, เชื่อมต่อ socket, รับ/ส่งข้อความ และ auto-scroll

  คำอธิบายสั้น ๆ ของ flow:
  1. ผู้ใช้เข้าหน้า /:room → component มองเห็นชื่อห้องจาก useParams()
  2. ถ้ายังไม่ตั้งชื่อ (nameSubmitted=false) จะแสดงฟอร์มให้กรอกชื่อ
  3. หลังจากตั้งชื่อ → socket.connect() แล้ว emit 'join-room' ไปยังเซิร์ฟเวอร์
  4. ฟัง event ต่าง ๆ:
     - 'new-message' → ข้อความผู้ใช้ (user message)
     - 'system-message' → ข้อความระบบ (เช่น มีคนเข้า/ออก)
     - 'connect' / 'disconnect' → อัพเดตสถานะการเชื่อมต่อ
  5. ส่งข้อความโดย emit 'send-message' กับ payload ที่มี room/name/text
  6. เมื่อหน้า unmount → disconnect และ off listeners เพื่อป้องกัน memory leak

  ทำไมแต่ละฟังก์ชัน/ส่วนต้องมี:
  - socket instance นอก component: ป้องกันการสร้าง socket ใหม่ทุกครั้งเมื่อ component re-render
  - useEffect (nameSubmitted): เริ่ม/หยุดการเชื่อมต่อเมื่อผู้ใช้ตั้งชื่อหรือออกจากหน้า
  - bottomRef และ auto-scroll: ให้ UX ดีขึ้นโดยเลื่อนไปยังข้อความล่าสุดโดยอัตโนมัติ
*/

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { io } from "socket.io-client";

// shadcn-like components 
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import ScrollArea from "@/components/ui/ScrollArea";
import { ModeToggle } from "@/components/mode-toggle";


import { sanitize } from "@/lib/utils";

/*
  socket instance ถูกสร้างไว้ข้างนอก component:
  - autoConnect: false -> จะเชื่อมต่อเมื่อเราสั่ง socket.connect()
  - การออกแบบนี้ทำให้หลายๆ component สามารถ reuse instance เดียวกันได้
*/
const socket = io("https://ghost-backend-production-902b.up.railway.app/", {
    autoConnect: false,
});


// โครงสร้างข้อความที่ใช้ในหน้านี้
type ChatMessage = {
    id: string;
    name: string;
    text: string;
    at: string;
    type: "system" | "user";
};

export default function RoomPage() {
    // ดึงชื่อห้องจาก dynamic route params เช่น /hello -> params.room = "hello"
    const params = useParams();
    const room = String(params.room);

    // ชื่อผู้ใช้ (nickname) — เก็บไว้ใน local state
    const [name, setName] = useState("");
    const [nameSubmitted, setNameSubmitted] = useState(false);

    // ข้อความที่กำลังพิมพ์และรายการข้อความทั้งหมด
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);

    // สถานะการเชื่อมต่อ socket
    const [connected, setConnected] = useState(false);

    // ref สำหรับ anchor ที่ใช้ auto-scroll ไปด้านล่างเมื่อมีข้อความใหม่
    const bottomRef = useRef<HTMLDivElement | null>(null);

    // Auto-scroll เมื่อ messages เปลี่ยน
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    /*
      เมื่อผู้ใช้ตั้งชื่อเรียบร้อย (nameSubmitted=true) ให้เริ่มการเชื่อมต่อ socket
      - เชื่อมต่อ
      - ส่ง 'join-room' เพื่อให้ server ใส่ socket เข้าห้องนั้น
      - ตั้ง listeners สำหรับเหตุการณ์ที่เราต้องการ
      - คืนค่า cleanup เพื่อ disconnect และ ลบ listeners เมื่อ component ถูกทำลายหรือเปลี่ยนห้อง
    */
    useEffect(() => {
        if (!nameSubmitted) return;

        socket.connect();

        // เมื่อเชื่อมต่อสำเร็จ ให้อัพเดตสถานะและแจ้ง server ว่าเข้าห้องนี้ด้วยชื่อที่กรอก
        socket.on("connect", () => {
            setConnected(true);
            socket.emit("join-room", {
                room,
                name,
            });
        });

        // เมื่อหลุดการเชื่อมต่อ → อัพเดตสถานะ
        socket.on("disconnect", () => {
            setConnected(false);
        });

        // เมื่อได้รับข้อความประเภท user (server ส่งเป็น 'new-message')
        socket.on("new-message", (msg: ChatMessage) => {
            // เพิ่มข้อความใหม่ลงใน state (ข้อความจะหายเมื่อ reload หน้า — ไม่มี DB)
            setMessages((prev) => [...prev, msg]);
        });

        // เมื่อได้รับข้อความ system (string) เช่น แจ้งว่ามีผู้เข้า/ออก
        socket.on("system-message", (text: string) => {
            setMessages((prev) => [
                ...prev,
                {
                    id: `sys-${Date.now()}`,
                    name: "system",
                    text,
                    at: new Date().toISOString(),
                    type: "system",
                },
            ]);
        });

        // cleanup: ออกจากห้องและลบ event handlers (ป้องกัน event ซ้ำเมื่อ mount ใหม่)
        return () => {
            socket.disconnect();
            socket.off();
        };
    }, [nameSubmitted, room, name]);

    // ส่งข้อความ: validation + emit 'send-message' ไปยัง server
    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        const text = message.trim();
        if (!text) return;

        // Security: Enforce 500 character limit
        if (text.length > 500) {
            console.warn("Message too long, max 500 characters");
            return;
        }

        socket.emit("send-message", {
            room,
            text,
            name,
        });
        setMessage(""); // เคลียร์ input หลังส่ง
    };

    /*
      UI flow:
      - ถ้ายังไม่ตั้งชื่อ → แสดงฟอร์มให้กรอกชื่อ
      - ถ้าตั้งชื่อแล้ว → แสดงส่วนแชทจริง
    */
    if (!nameSubmitted) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background p-4">
                <div className="w-full max-w-sm space-y-6 glass-panel p-8 rounded-3xl animate-in fade-in zoom-in duration-500">
                    <div className="text-center space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">
                            Join <span className="text-primary">#{room}</span>
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Enter your nickname to start chatting
                        </p>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!name.trim()) return;
                            setNameSubmitted(true);
                        }}
                        className="space-y-4"
                    >
                        <Input
                            placeholder="Your nickname"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="text-center text-lg"
                            autoFocus
                        />

                        <Button className="w-full text-lg py-6" type="submit">
                            Enter Room
                        </Button>
                    </form>
                </div>
            </div>
        );
    }

    // หน้าแชท: header, message area (ScrollArea), form ส่งข้อความ
    // Mobile: Uses h-screen for proper 100vh, flex layout prevents keyboard shift
    return (
        <div className="flex h-screen flex-col bg-background items-center justify-center p-0 sm:p-4 md:p-6">
            {/* Mobile: h-screen on mobile, fixed height on desktop, prevents keyboard layout shift */}
            <div className="w-full max-w-3xl h-screen sm:h-[85vh] flex flex-col glass-panel rounded-none sm:rounded-3xl overflow-hidden shadow-2xl transition-all duration-500">
                {/* Header - Mobile: Increased padding and touch targets */}
                <header className="border-b border-glass-border backdrop-blur-md px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center text-white font-bold shadow-lg">
                            {room[0]}
                        </div>
                        <div>
                            <div className="font-bold text-lg text-foreground leading-tight">#{room}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-red-500"}`} />
                                {connected ? "Online" : "Connecting..."}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">You are</div>
                            <div className="font-semibold text-foreground">{name}</div>
                        </div>
                        <ModeToggle />
                    </div>
                </header>

                {/* Messages Area - Mobile: Optimized scrolling and spacing */}
                <main className="flex-1 flex flex-col relative overflow-hidden">
                    <ScrollArea className="flex-1 px-3 py-3 sm:px-6 sm:py-4">
                        <div className="space-y-4 sm:space-y-6 pb-4">
                            {messages.map((m) => {
                                const isMe = m.name === name;

                                if (m.type === "system") {
                                    return (
                                        <div key={m.id} className="flex justify-center my-3 sm:my-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                                            <span className="bg-muted/80 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs sm:text-xs font-medium text-muted-foreground shadow-sm border border-glass-border">
                                                {/* Security: Sanitize system messages to prevent XSS */}
                                                <span dangerouslySetInnerHTML={{ __html: sanitize(m.text) }} />
                                            </span>
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={m.id}
                                        className={`flex flex-col ${isMe ? "items-end" : "items-start"} animate-in fade-in slide-in-from-bottom-4 duration-300`}
                                    >
                                        <div className={`flex items-end gap-2 max-w-[85%] sm:max-w-[75%] ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                                            {/* Avatar (Initials) - Mobile: Slightly larger for better visibility */}
                                            {!isMe && (
                                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-gray-300 to-gray-100 flex-shrink-0 flex items-center justify-center text-xs sm:text-xs font-bold text-gray-600 shadow-sm select-none">
                                                    {m.name.substring(0, 2).toUpperCase()}
                                                </div>
                                            )}

                                            <div
                                                className={`
                                                    relative px-3 py-2 sm:px-5 sm:py-3 text-[15px] sm:text-[15px] shadow-sm leading-relaxed
                                                    ${isMe
                                                        ? "bg-bubble-user text-white rounded-2xl rounded-tr-sm"
                                                        : "bg-bubble-other text-foreground rounded-2xl rounded-tl-sm border border-glass-border"
                                                    }
                                                `}
                                            >
                                                {/* Security: Sanitize user messages to prevent XSS */}
                                                <span dangerouslySetInnerHTML={{ __html: sanitize(m.text) }} />
                                            </div>
                                        </div>

                                        {/* Timestamp / Name (Optional) - Mobile: Smaller text */}
                                        <span className={`text-[10px] sm:text-[10px] text-muted-foreground mt-1 px-1 ${isMe ? "mr-1" : "ml-8 sm:ml-12"}`}>
                                            {!isMe && <span className="font-medium mr-1">{m.name}</span>}
                                            {new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                );
                            })}
                            <div ref={bottomRef} />
                        </div>
                    </ScrollArea>

                    {/* Input Area - Mobile: Added safe-area padding and better spacing */}
                    <div className="p-3 sm:p-5 bg-glass-panel/80 backdrop-blur-xl border-t border-glass-border" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                        <form onSubmit={handleSend} className="flex gap-2 sm:gap-3 items-center max-w-4xl mx-auto relative">
                            <div className="relative flex-1">
                                <Input
                                    placeholder="Type a message..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    className="pr-12 shadow-inner bg-background/50"
                                />
                            </div>
                            {/* Mobile: Larger send button, better tap target */}
                            <Button
                                type="submit"
                                disabled={!message.trim()}
                                className={`
                                    rounded-full w-12 h-12 sm:w-12 sm:h-12  flex items-center justify-center flex-shrink-0 transition-all duration-300
                                    bg-primary hover:bg-primary/90 disabled:bg-primary/50 disabled:cursor-not-allowed
                                    ${message.trim() ? 'opacity-100 scale-100' : 'opacity-70 scale-95'}
                                `}
                            >
                                <h1 className="w-5 h-5 sm:w-6 sm:h-6 text-white">➤</h1>
                            </Button>
                        </form>
                    </div>
                </main>
            </div>
        </div>
    );
}
