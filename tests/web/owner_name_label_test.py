#!/usr/bin/env python3
"""ชื่อคนแทนคำว่า Owner ในขั้นตอนอนุมัติ (16 ธ.ค. 2569 · เจ้าของร้าน) — Finance + Staff Request · ไม่แตะหน้าตั้งค่า/เมนู"""
from pathlib import Path
import unittest
ROOT = Path(__file__).resolve().parents[2]
JS = (ROOT / "js/owner-name-label.js").read_text()
API = (ROOT / "supabase/functions/staff-request-api/index.ts").read_text()

class OwnerNameLabel(unittest.TestCase):
    def test_server_returns_only_display_name(self):
        self.assertIn('if (act === "owner-name")', API)
        self.assertIn("k = 'OWNER_PROFILE'", API)
        self.assertIn(".name || \"\").trim().slice(0, 40)", API)
    def test_scope_and_skips(self):
        self.assertIn("h.startsWith('#fin')", JS)
        self.assertIn("SKIP_FIN.test(h)", JS)
        self.assertIn("#req\\/flow", JS)
        self.assertIn("nav, #nav", JS)           # ชื่อแอป/เมนูไม่เปลี่ยน (Owner Portal)
        self.assertIn("input, textarea, select, option", JS)
    def test_regex_no_lastindex_bug(self):
        self.assertIn("HAS = /\\bOwner\\b/;", JS)
        self.assertIn("HAS.test(n.nodeValue)", JS)
        self.assertNotIn("RE.test(", JS)
    def test_loaded(self):
        for p in ["index.html", "clock.html"]:
            self.assertIn('src="js/owner-name-label.js?v=1.0.0"', (ROOT / p).read_text())

if __name__ == "__main__":
    r = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(OwnerNameLabel))
    print(('ผ่าน' if r.wasSuccessful() else '✗ ไม่ผ่าน') + f' {r.testsRun - len(r.failures) - len(r.errors)} / {r.testsRun}')
    raise SystemExit(not r.wasSuccessful())
