/**
 * ไฟล์: app/layout.tsx (Root layout)
 *
 * บทบาท:
 * - เป็น layout หลักของ Next.js App Router ซึ่งห่อหุ้มทุกหน้าในโฟลเดอร์ /app
 * - นำเข้า styles (globals.css) ที่กำหนด Tailwind
 * - ให้โครงสร้าง HTML พื้นฐาน (head + body) และ navigation bar แบบเรียบง่าย
 *
 * สิ่งที่ต้องเข้าใจ:
 * - children จะเป็นเนื้อหาของแต่ละหน้า (เช่น home หรือ room page)
 * - เหมาะสำหรับใส่ header/footer ที่แสดงบนทุกหน้า
 */
import React from "react";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata = {
  title: "Ghost Chat",
  description: "Ghost Chat by thxsnnx (Ghost Chat)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="min-h-screen bg-slate-100 dark:bg-background transition-colors duration-300">
            <main>{children}</main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
