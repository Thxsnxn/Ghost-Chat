/**
 * ไฟล์: lib/utils.ts
 *
 * รวม helper เล็ก ๆ ที่ใช้ทั่วทั้งโปรเจกต์
 * - cn: utility สำหรับรวม className (ใช้ clsx + tw-merge)
 * - formatTime: ฟอร์แมต timestamp ให้อ่านง่าย
 *
 * เหตุผลแยกไฟล์:
 * - ความสะดวกในการ reuse และแยกความรับผิดชอบของโค้ด
 */
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Sanitize user input to prevent XSS attacks
 * Escapes HTML special characters to their entity equivalents
 * 
 * @param text - User input text that may contain malicious HTML/scripts
 * @returns Sanitized text safe for rendering
 */
export function sanitize(text: string): string {
  if (!text) return "";

  return text
    .replace(/&/g, "&amp;")   // Must be first to avoid double-escaping
    .replace(/</g, "&lt;")    // Escape opening tags
    .replace(/>/g, "&gt;")    // Escape closing tags
    .replace(/"/g, "&quot;")  // Escape double quotes
    .replace(/'/g, "&#x27;"); // Escape single quotes
}

export default function formatTime(ts?: number) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString();
}
