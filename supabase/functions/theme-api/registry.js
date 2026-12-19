// ทะเบียนค่า Theme ของทุกระบบ (Owner App › Theme) — 1 key = 1 แถวใน public.theme_settings
// เพิ่มหน้าตาของระบบอื่น (เช่น Theme ของแอปพนักงาน / หลังร้าน) = เพิ่ม key ที่นี่ + ไฟล์ตรวจค่าของตัวเอง + หน้าในกลุ่ม Theme
//   public: true  = หน้าที่ยังไม่เข้าระบบอ่านได้ (เช่นหน้าเข้าสู่ระบบ) · ห้ามใส่ค่าลับ / นโยบายความปลอดภัยใน key แบบนี้
//   clean(input, strict) → ค่าที่ผ่านการตรวจ · strict = true โยน Error เมื่อค่าผิด (ตอนบันทึก) · false ใช้ค่าเริ่ม (ตอนอ่าน)
import { cleanConfig as cleanLoginScreen, DEFAULT_CONFIG as LOGIN_SCREEN_DEFAULT } from "./login-screen.js";
import { cleanConfig as cleanSetupScreen, DEFAULT_CONFIG as SETUP_SCREEN_DEFAULT } from "./setup-screen.js";

export const THEMES = {
  login_screen: { public: true, clean: cleanLoginScreen, defaults: LOGIN_SCREEN_DEFAULT, label: "Log in Screen" },
  setup_screen: { public: true, clean: cleanSetupScreen, defaults: SETUP_SCREEN_DEFAULT, label: "Set PIN Screen" },   // หน้าตั้ง PIN ครั้งแรก (19 ธ.ค. 2569)
};
export const isKey = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(THEMES, k);
