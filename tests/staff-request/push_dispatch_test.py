#!/usr/bin/env python3
"""แจ้งเตือนบนหน้าจอล็อก (16 ธ.ค. 2569 · เจ้าของร้าน): ไม่มีกระดิ่งลอยบังเมนู · Finance/เกินกำหนด/ส่ง Push ทุกนาที"""
from pathlib import Path
import re, unittest

ROOT = Path(__file__).resolve().parents[2]
API = (ROOT / "supabase/functions/staff-request-api/index.ts").read_text()
FRONT = (ROOT / "js/notifications.js").read_text()
MIG = (ROOT / "supabase/migrations/20261216_cms_push_dispatch.sql").read_text()

class PushDispatch(unittest.TestCase):
    def test_no_floating_bell(self):
        self.assertNotIn("position:fixed", FRONT)
        self.assertNotIn("cms-notify-toggle", FRONT)
        self.assertIn("window.openMyAccount = async function", FRONT)   # อยู่ใน My Account
        self.assertIn("id=\"cn-open\"", FRONT)                           # แอปลงเวลา: ปุ่มในหน้า

    def test_finance_events(self):
        self.assertIn("create trigger cms_notify_finance after insert on finance.approval_events", MIG)
        for t in ["ใหม่ รออนุมัติ", "เคลียร์ค่าใช้จ่ายรอตรวจ", "เคลียร์ผ่านการตรวจ รอปิดงาน", "ได้รับอนุมัติ", "ไม่ได้รับอนุมัติ", "ถูกส่งกลับให้แก้ไข", "ปิดงานเคลียร์แล้ว"]:
            self.assertIn(t, MIG)
        self.assertIn("exception when others then", MIG)   # แจ้งเตือนพลาดต้องไม่ทำให้งานบัญชีล้ม

    def test_overdue_7_days_daily(self):
        self.assertIn("('clear_overdue_days', '7'::jsonb)", MIG)
        self.assertIn("'overdue:' || r.id::text || ':' || to_char(now() at time zone 'Asia/Bangkok', 'YYYY-MM-DD')", MIG)
        self.assertIn("cron.schedule('cms-notify-overdue'", MIG)

    def test_lock_screen_has_no_private_detail(self):
        # ข้อความ Push = เลขที่เอกสารเท่านั้น (ไม่มีชื่อ / ยอดเงิน / เหตุผล)
        self.assertNotIn("grand_total", MIG)
        self.assertNotIn("new.note", MIG)

    def test_dispatch_is_cron_key_only_and_claims_rows(self):
        self.assertIn('if (act === "push-dispatch")', API)
        self.assertIn("timingSafeEq(k, want)", API)
        self.assertIn("for update skip locked", API)
        self.assertLess(API.index('if (act === "push-dispatch")'), API.index("const a = await actor(req);"))

    def test_vapid_private_key_stays_on_server(self):
        self.assertIn("private.cms_push_vapid", API)
        self.assertIn("create table if not exists private.cms_push_vapid", MIG)
        self.assertNotIn("privateKey: cfg.privateKey", API)

    def test_aliases_and_old_rows(self):
        self.assertIn("private.cms_notify($1,$2,$3,$4,$5,$6)", API)
        self.assertIn("update public.cms_notifications set pushed_at = created_at where pushed_at is null", MIG)

if __name__ == "__main__":
    r = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(PushDispatch))
    print(('ผ่าน' if r.wasSuccessful() else '✗ ไม่ผ่าน') + f' {r.testsRun - len(r.failures) - len(r.errors)} / {r.testsRun}')   # รูปแบบที่ tools/run-tests.sh อ่าน
    raise SystemExit(not r.wasSuccessful())
