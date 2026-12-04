# Bring up a hardware assembly

The installed harness contains the device library. Run the installed `scripts/bench.py` from the firmware project, or pass `--project PATH` before the command. The website and CLI share Zephyr v4.2.0 compatible identifiers. Browser assembly exports are local, editable JSON.

1. Identify the board and revision, controller, peripheral, bus instance and actual wiring. Use `find-device bme280` to search the local catalog and `device-guide bosch,bme280` to read its guide. Read the controller's guide too. Consult the project's board files or wiring notes before choosing a specific controller. Bus roles come from the upstream binding's bus/on-bus declarations and recursively included bindings.
2. Use an assembly exported from the hardware atlas or prepare the following format using the actual component instance keys. A root node represents membership on the board with its electrical connection unspecified. Each child references a parent instance and an interface declared by both bindings. Separate links describe explicitly reported power, GPIO, analog and clock wiring. Include a pin label or schematic reference. A declared bus match alone does not verify pin mapping, protocol mode, voltage, timing, pull-ups, chip select or addressing.
3. Attach the plan to an active session using `assemble SESSION --file assembly.json`. Inspect it with `status SESSION`. Applying changes records a new assembly event. Use this latest assembly to choose an observable end-to-end goal and route checks to the relevant guides. When a sensor is silent, inspect the recorded supply and the actual controller instance before asking the person to repeat a measurement. Continue the existing request/report, evidence and learning workflow.
4. A verified handoff carries the assembly to the next unit. Recheck the physical connections and collect new evidence on that unit.

Example topology for an ESP32 board using a BME280 over I²C. Substitute the confirmed hardware and pin names from the user's project:

```json
{
  "format": "human-harness/assembly/v1",
  "board": "Example ESP32 carrier rev A",
  "nodes": [
    {"key":"U1","device":"espressif,esp32-i2c","parent":"","bus":""},
    {"key":"U2","device":"bosch,bme280","parent":"U1","bus":"i2c"}
  ],
  "links": [
    {"from":"@board","to":"U2","kind":"power","detail":"Carrier 3V3 to breakout 3V3, shared GND"}
  ]
}
```
