"use client";
/**
 * ไฟล์: app/page.tsx (Homepage)
 *
 * ทำหน้าที่:
 * - หน้าเริ่มต้นของแอป ให้ผู้ใช้กรอกชื่อห้องที่ต้องการเข้าร่วม
 * - เมื่อกดปุ่ม จะ redirect ไปที่ /:room (App Router)
 *
 * จุดสำคัญ:
 * - ใช้ client routing (next/navigation) เพื่อไปยัง dynamic route
 * - หน้านี้ไม่เชื่อมต่อ socket ใด ๆ — ทำหน้าที่เป็นทางเข้า (entry)
 *
 * เหมาะสำหรับผู้เริ่มต้นเพราะ UI เรียบง่ายและชัดเจน
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
export default function HomePage() {
  const router = useRouter();
  const [room, setRoom] = useState("");

  const go = (e?: React.FormEvent) => {
    if (e) e.preventDefault(); // ป้องกัน page reload
    if (!room.trim()) return;
    router.push(`/${room}`);
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-full text-gray-600 max-w-md bg-white p-6  rounded-3xl shadow">
        <h2 className="text-xl font-bold mb-3">Join a room / เข้าร่วมห้อง</h2>
        <p className="text-sm text-gray-600 mb-3">Enter a room name</p>
        <form onSubmit={go} className="flex gap-2">
          <Input
            placeholder="room name"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            autoFocus
          />
          <Button type="submit">Go</Button>
        </form>
      </div>
    </div>
  );
}
