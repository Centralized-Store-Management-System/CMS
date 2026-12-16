#!/usr/bin/env python3
"""Static security/contract tests for CMS notification delivery."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
API = (ROOT / "supabase/functions/staff-request-api/index.ts").read_text()
SW = (ROOT / "sw.js").read_text()
FRONT = (ROOT / "js/notifications.js").read_text()
MIGRATION = (ROOT / "supabase/migrations/20261216_cms_notifications.sql").read_text()
PAGES = ["index.html", "clock.html", "owner.html"]

class NotificationContractTests(unittest.TestCase):
    def test_custom_session_is_the_only_recipient_identity(self):
        self.assertIn("recipient_ref = $1", API)
        self.assertIn("[a.ref, limit]", API)
        self.assertIn("[a.ref, id]", API)
        self.assertNotIn("b.recipient_ref", API)

    def test_push_private_key_never_returns_to_client(self):
        self.assertIn("CMS_PUSH_VAPID_PRIVATE_KEY", API)
        self.assertIn("publicKey: cfg.enabled ? cfg.publicKey : \\"\\"", API)
        self.assertNotIn("privateKey: cfg.privateKey", API)

    def test_sensitive_salary_notifications_are_generic(self):
        self.assertIn("const privateRequest = isSal(r.type)", API)
        self.assertIn("สถานะคำขอมีการเปลี่ยนแปลง โปรดเข้าสู่ระบบเพื่อตรวจสอบ", API)
        self.assertNotIn("newRate", FRONT)

    def test_push_worker_shows_and_routes_notifications(self):
        self.assertIn("addEventListener('push'", SW)
        self.assertIn("addEventListener('notificationclick'", SW)
        self.assertIn("target.origin !== self.location.origin", SW)

    def test_browser_subscription_requires_explicit_permission_and_vapid(self):
        self.assertIn("Notification.requestPermission()", FRONT)
        self.assertIn("userVisibleOnly: true", FRONT)
        self.assertIn("applicationServerKey", FRONT)
        self.assertIn("push-subscribe", FRONT)

    def test_notification_tables_are_private(self):
        self.assertIn("enable row level security", MIGRATION.lower())
        self.assertIn("revoke all on public.cms_notifications from anon, authenticated", MIGRATION.lower())
        self.assertIn("revoke all on public.cms_push_subscriptions from anon, authenticated", MIGRATION.lower())

    def test_all_portals_load_the_same_notification_center(self):
        for page in PAGES:
            html = (ROOT / page).read_text()
            self.assertIn('src="js/notifications.js?v=1.0.0"', html)

if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(NotificationContractTests)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    raise SystemExit(not result.wasSuccessful())
