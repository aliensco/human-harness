"""Execute the generated SHT31 sketch on the host when a C++ compiler is available."""
from pathlib import Path
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).parent / "pico_sht31"))
from native_sketch import compile_profiles
from suite import agent


@unittest.skipUnless(shutil.which(os.environ.get("CXX", "g++")), "host C++ compiler unavailable")
class AddressFallbackTest(unittest.TestCase):
    def test_two_directions_and_unverified_inputs(self):
        project = agent.device_library.plan_inventory("measure humidity", "Pico and SHT31")
        with tempfile.TemporaryDirectory() as workspace:
            profiles = compile_profiles(Path(workspace), project["sketch"])
            for preferred, binary in profiles.items():
                alternate = "0x45" if preferred == "0x44" else "0x44"

                def inspect(*args):
                    data = subprocess.check_output([str(binary), *args], text=True)
                    return agent.contract(project["plan"], data)

                self.assertEqual(inspect(preferred, "54.8")["preferred_misses"], {})
                valid = inspect(alternate, "54.8")
                self.assertEqual(valid["bound_addresses"], {"SHT31": alternate})
                self.assertEqual(valid["preferred_misses"], {"SHT31": preferred})
                for args in [(alternate, "55", "wrong_sensor"), ("-1", "55"),
                             (preferred, "nan"), (alternate, "101")]:
                    self.assertFalse(inspect(*args).get("values"))
