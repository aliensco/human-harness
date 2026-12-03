const cases = [
  {name:"Module power", goal:"Detect the module at 0x76 on a repeat scan", start:"rail", icon:"V"},
  {name:"Pin mapping", goal:"Match the firmware pins to the wiring", start:"pins", icon:"IO"},
  {name:"Device address", goal:"Read a fresh temperature sample", start:"address", icon:"↔"}
];
const steps = {
 rail:["Measure the module supply","Keep USB power on. Set the meter to DC volts, touch the black probe to module GND and the red probe to module 3V3.","DC VOLTAGE","—.——","V",[["0.04 V","board"],["3.30 V","bus"]]],
 board:["Check the board end of the supply","The module reads close to zero. With power on, measure 3V3 relative to GND on the development board to narrow down the supply fault.","DC VOLTAGE","0.04","V",[["Board reads 3.30 V","wire"],["Board reads 0.03 V","usb"]]],
 wire:["Check the supply jumper","Board voltage looks right. Power down, inspect and reseat both ends of the 3V3 jumper, then power up and remeasure at the module.","BOARD SUPPLY","3.30","V",[["Module now reads 3.29 V","scan"],["Module still near 0 V","open"]]],
 usb:["Check power with the module disconnected","Both readings are low. Power down, disconnect the module, then power just the board over USB and measure board 3V3 again.","BOARD SUPPLY","0.03","V",[["Board voltage still low","open"],["Board voltage recovered","load"]]],
 load:["Isolate the module load","Power recovered with the module removed. Power down, inspect the supply wiring and record any fault. Correct it before reconnecting and testing.","ISOLATION","3.30","V",[["Module power restored","scan"],["No wiring fault found","open"]]],
 bus:["Measure the idle bus voltage","Module power looks good. Pause the scanner and leave power on. Measure SDA and SCL separately relative to module GND.","MODULE SUPPLY","3.30","V",[["Both lines near 3.3 V","trace"],["SDA near 0 V","low"]]],
 low:["Trace the low signal line","Power down and inspect the SDA and GND connections. Correct any miswiring, then power up and check the idle levels again.","SDA IDLE","0.02","V",[["Wiring corrected; both lines high","scan"],["No miswiring found","open"]]],
 trace:["Capture a scan at the module","Idle levels look normal. Connect a logic analyzer at the module and watch the address and acknowledge bit during one scan.","I²C BUS","HIGH","",[["ACK at 0x76","scan"],["No ACK or analyzer unavailable","open"]]],
 pins:["Compare firmware pins with the wiring","The simulated wiring connects SDA to GPIO18 and SCL to GPIO19. Check which pins the running firmware initializes.","FIRMWARE","18 / 19","GPIO",[["Firmware uses 21 / 22","edit"],["Firmware uses 18 / 19","rail"]]],
 edit:["Update the firmware pin mapping","Keep the wiring in place. The agent sets the scanner to Wire.begin(18, 19), rebuilds the firmware and flashes the board.","PIN MAP","18 / 19","GPIO",[["Simulated flash succeeded","scan"],["Build or flash failed","open"]]],
 address:["Check the device address","The scanner found 0x76. The simulated module supports 0x76 and 0x77. Check the address used when the driver starts.","I²C ADDRESS","0x76","HEX",[["Driver uses 0x77","driver"],["Driver already uses 0x76","chip"]]],
 driver:["Update the driver and read a sample","The agent sets the driver address to 0x76. Run the original temperature program and inspect its serial output.","DRIVER ADDRESS","0x76","HEX",[["Fresh temperature sample","tempok"],["Read still fails","open"]]],
 chip:["Check the chip identity","An ACK shows a device is present at that address. The agent checks the chip ID against the module documentation and driver.","DEVICE CHECK","ID","",[["Driver mismatch found and corrected","retry"],["More evidence needed","open"]]],
 retry:["Repeat the temperature read","The driver now matches the module. Use the original program to read a fresh sample.","RETEST","RUN","",[["Fresh temperature sample","tempok"],["Read failed again","open"]]],
 scan:["Repeat the original scan","Run the same I²C scanner and compare the address in the serial output with the expected 0x76.","RETEST","SCAN","",[["Scanner finds 0x76","ok"],["Still no response","open"]]],
 ok:["Scan verified","The simulated serial log shows an ACK at 0x76. Export the checks and observations for the next person at the bench.","VERIFIED","0x76","HEX",[]],
 tempok:["Temperature read verified","The simulated serial log contains a fresh temperature sample. The driver passed the acceptance check.","VERIFIED","24.6","°C",[]],
 open:["Save the session for further checks","The observations so far leave the fault unresolved. Export your notes or go back one step to explore another path.","UNRESOLVED","HOLD","",[]]
};

const labels = {
  "unresolved": "Unresolved",
  "active": "In progress",
  "verified": "Verified",
  "logTitle": "# Human Harness · Simulated bench notes",
  "state": "Current state: ",
  "prompt": "hardware-debug Help me read temperature on my ESP32. Check the firmware first, then give me one physical step at a time.",
  "copy": "Copy prompt",
  "copied": "Copied",
  "selected": "Text selected; copy manually",
  "separator": ": "
};
