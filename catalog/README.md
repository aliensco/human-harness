# Hardware skills catalog

1,590 device-compatible skills across 30 categories, indexed from the [Zephyr v4.2.0 source tree](https://github.com/zephyrproject-rtos/zephyr/tree/v4.2.0/dts/bindings). Each folder is one installable Agent Skill. Multiple bus variants of one compatible share a folder. Counts include external components and on-chip controllers. Bench checks are proposed procedures; physical validation depends on the board.

安装 Human Harness 后即可离线使用整个器件库。[打开硬件目录](https://aliensco.github.io/human-harness/zh/#hardware)，将主板、控制器与外设组合成一个项目，并把组合导入会话。单独的器件文件夹也可供阅读。

- [adc](./adc/README.md) · 94
- [audio](./audio/README.md) · 13
- [auxdisplay](./auxdisplay/README.md) · 5
- [charger](./charger/README.md) · 7
- [clock](./clock/README.md) · 156
- [counter](./counter/README.md) · 44
- [dac](./dac/README.md) · 39
- [display](./display/README.md) · 47
- [flash_controller](./flash_controller/README.md) · 66
- [fuel-gauge](./fuel-gauge/README.md) · 6
- [gpio](./gpio/README.md) · 173
- [i2c](./i2c/README.md) · 64
- [i2s](./i2s/README.md) · 16
- [i3c](./i3c/README.md) · 8
- [input](./input/README.md) · 26
- [led](./led/README.md) · 22
- [led_strip](./led_strip/README.md) · 10
- [mtd](./mtd/README.md) · 40
- [pinctrl](./pinctrl/README.md) · 94
- [power](./power/README.md) · 18
- [pwm](./pwm/README.md) · 56
- [regulator](./regulator/README.md) · 23
- [rtc](./rtc/README.md) · 35
- [sdhc](./sdhc/README.md) · 12
- [sensor](./sensor/README.md) · 249
- [serial](./serial/README.md) · 92
- [spi](./spi/README.md) · 65
- [stepper](./stepper/README.md) · 5
- [timer](./timer/README.md) · 52
- [watchdog](./watchdog/README.md) · 53

Regeneration requires Python and PyYAML. Download the [versioned source archive](https://codeload.github.com/zephyrproject-rtos/zephyr/tar.gz/refs/tags/v4.2.0), then run `python tools/build_hardware_catalog.py ARCHIVE --out EMPTY_DIRECTORY`. The generator extracts compatible identifiers, file references, directly declared properties and driver symbols. Refer to the linked binding for inherited constraints and to the board and component manuals for electrical ratings. Upstream source licensing is documented [here](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/LICENSE).
