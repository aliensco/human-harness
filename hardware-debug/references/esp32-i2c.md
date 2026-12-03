# ESP32 I²C bring-up

Use the current evidence to choose where to enter this workflow. The best first move may be a code fix, a wiring check, or a measurement.

| What you have | Next check |
| --- | --- |
| Wiring and firmware disagree | Compare actual GPIO numbers to the pins configured by the running build, including whether the scanner uses the same bus instance. Board silkscreen and GPIO numbers can differ. Correct the known mismatch and repeat the same scan. |
| First hookup, no addresses and no visible mismatch | With a meter, check DC supply at the module between its GND and its documented input rail while powered normally. Compare against the module's rated input. A near-zero reading leads to a supply-path check. A nominal reading confirms DC supply at that point and shifts attention to the bus. |
| Power is confirmed, scan times out or bus reports busy | With transfers stopped and the board powered, check idle SDA and SCL against module GND and the expected pull-up rail. A low line points toward a pull-up, wiring or held-line investigation. An idle high reading says little about rise time or transfers. |
| An address ACKs but the driver fails | Check the driver's address representation, the device variant and the bus instance. For an alternate hardware address, compare the measured address to the module's strap and datasheet. An ACK alone does not identify the chip. |
| Idle voltages look normal but scans still fail | When a logic analyzer is available, capture at the module during one scan. Check whether SCL toggles, SDA carries the intended address and the ACK bit is present. With only a multimeter, consider a known-good peripheral substitution on the confirmed wiring or an electrically valid lower bus speed as a separate experiment. |

Use the board/module documentation for its input voltage, pin mapping and pull-up rail. For basic USB-powered 3.3 V setups, a DMM voltage reading is taken in DC voltage mode with the leads in COM and V; power off before changing wiring or making continuity/resistance measurements.

Example for a confirmed 3.3 V module with no address found:

> Leave USB power on and set the meter to DC volts. Touch black to the module's GND and red to its 3V3 pin. Send the reading. Near 3.3 V moves us to the bus; near zero moves us to the supply path.

For ESP-IDF, distinguish address NACK from probe timeout. Timeout can indicate a bus or pull-up issue, while an address NACK says the addressed device did not acknowledge. [Espressif I²C master probe documentation](https://docs.espressif.com/projects/esp-idf/en/v5.5/esp32/api-reference/peripherals/i2c.html)
