// ทะเบียนค่า Theme ของทุกระบบ (Owner App › Theme) — 1 key = 1 แถวใน public.theme_settings
// เพิ่มหน้าตาของระบบอื่น (เช่น Theme ของแอปพนักงาน / หลังร้าน) = เพิ่ม key ที่นี่ + ไฟล์ตรวจค่าของตัวเอง + หน้าในกลุ่ม Theme
//   public: true  = หน้าที่ยังไม่เข้าระบบอ่านได้ (เช่นหน้าเข้าสู่ระบบ) · ห้ามใส่ค่าลับ / นโยบายความปลอดภัยใน key แบบนี้
//   clean(input, strict) → ค่าที่ผ่านการตรวจ · strict = true โยน Error เมื่อค่าผิด (ตอนบันทึก) · false ใช้ค่าเริ่ม (ตอนอ่าน)
import { cleanConfig as cleanLoginScreen, DEFAULT_CONFIG as LOGIN_SCREEN_DEFAULT } from "./login-screen.js";
import { cleanConfig as cleanMascot, DEFAULT_CONFIG as MASCOT_DEFAULT } from "./login-mascot.js";
import { cleanConfig as cleanWeather, DEFAULT_CONFIG as WEATHER_DEFAULT } from "./login-weather.js";
import { cleanConfig as cleanUnlock, DEFAULT_CONFIG as UNLOCK_DEFAULT } from "./unlock-screen.js";
import { cleanConfig as cleanAppIcons, DEFAULT_CONFIG as APP_ICONS_DEFAULT } from "./app-icons.js";

export const THEMES = {
  login_screen: { public: true, clean: cleanLoginScreen, defaults: LOGIN_SCREEN_DEFAULT, label: "Log in Screen" },
  login_mascot: { public: true, clean: cleanMascot, defaults: MASCOT_DEFAULT, label: "Mascot" },   // ตัวการ์ตูนบนการ์ดหน้าเข้าสู่ระบบ (19 ธ.ค. 2569 · เปิด/ปิด · ขนาด · ทักทาย)
  unlock_screen: { public: true, clean: cleanUnlock, defaults: UNLOCK_DEFAULT, label: "Unlock Screen" },   // วอลเปเปอร์ + ปุ่มรหัสของหน้าปลดล็อกแอปบนมือถือ/iPad แยก 4 แอป (20 ธ.ค. 2569)
  app_icons: { public: true, clean: cleanAppIcons, defaults: APP_ICONS_DEFAULT, label: "App Icon" },   // ไอคอนแอปบนหน้าจอโฮม แยก 5 แอป (23 ธ.ค. 2569)
  login_weather: { public: true, clean: cleanWeather, defaults: WEATHER_DEFAULT, label: "Weather Effects" },   // ลูกเล่นสภาพอากาศ/ฤดูกาล/เทศกาลบนฝั่งภาพหน้าเข้าสู่ระบบ + คำทักทาย (20 ธ.ค. 2569)
  setup_screen: { public: true, clean: cleanLoginScreen, defaults: LOGIN_SCREEN_DEFAULT, label: "Set PIN Screen" },   // หน้าตั้ง PIN ครั้งแรก (19 ธ.ค. 2569 · ภาพ 5 แบบ + โหมดเดียวกับ Log in Screen)
};
export const isKey = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(THEMES, k);
