import json
from pathlib import Path
import sys
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "hardware-debug/scripts"))
import device_library


class LibraryTest(unittest.TestCase):
    def test_temperature_recipe_and_firmware_match_the_public_workflow(self):
        for file in ("temperature-kit.json", "balcony_temperature/balcony_temperature.ino"):
            self.assertEqual((ROOT / "docs/assets" / file).read_text(encoding="utf8"),
                             (device_library.BUNDLE.parent / file).read_text(encoding="utf8"))
        for goal in ("我想测阳台温度", "Measure the temperature on my balcony"):
            plan = device_library.plan_goal(goal)["assembly"]
            self.assertEqual(plan["nodes"][1]["parent"], plan["nodes"][0]["key"])
            self.assertEqual(len(plan["links"]), 4)
        for goal in ("measure water temperature", "测量湿度"):
            with self.assertRaises(ValueError):
                device_library.plan_goal(goal)

    def test_website_and_installed_library_match_the_maintained_guides(self):
        web = json.loads((ROOT / "docs/assets/devices.json").read_text(encoding="utf8"))
        self.assertEqual(web, list(device_library.index().values()))
        with zipfile.ZipFile(device_library.BUNDLE) as bundle:
            for row in web:
                guide = ROOT / "catalog" / row["category"] / row["slug"] / "SKILL.md"
                self.assertEqual(guide.read_text(encoding="utf8"),
                                 bundle.read(row["slug"]+".md").decode("utf8"))
        self.assertEqual(len(web), len(list((ROOT / "catalog").glob("*/*/SKILL.md"))))

    def test_unknown_endpoint_and_duplicate_instance(self):
        sensor = {"key":"U1","device":"bosch,bme280","parent":"","bus":""}
        plan = {"format":"human-harness/assembly/v1","board":"A","nodes":[sensor,sensor]}
        with self.assertRaises(ValueError):
            device_library.validate(plan)
        plan["nodes"] = [sensor]
        plan["links"] = [{"from":"missing","to":"U1","kind":"power","detail":"3V3"}]
        with self.assertRaises(ValueError):
            device_library.validate(plan)
