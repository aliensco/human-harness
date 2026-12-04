#include <Wire.h>
#include <Adafruit_BME280.h>

Adafruit_BME280 sensor;
bool ready = false;
uint8_t sensorAddress;

bool chipResponds() {
  Wire.beginTransmission(sensorAddress);
  Wire.write(0xD0);  // Bosch chip ID register
  if (Wire.endTransmission(false) != 0) return false;
  return Wire.requestFrom(sensorAddress, (uint8_t)1) == 1 && Wire.read() == 0x60;
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  Wire.setClock(100000);
}

void loop() {
  if (!ready) {
    bool found = false;
    const uint8_t addresses[] = {0x77, 0x76};
    for (uint8_t addr : addresses) {
      Wire.beginTransmission(addr);
      if (Wire.endTransmission() != 0) continue;
      found = true;
      if (sensor.begin(addr, &Wire)) {
        ready = true;
        sensorAddress = addr;
        Serial.printf("HH BME280 OK 0x%02X\n", addr);
        break;
      }
    }
    if (!ready) Serial.println(found ? "HH CHIP MISMATCH" : "HH NO DEVICE");
  }
  if (ready) {
    float value = sensor.readTemperature();
    if (isfinite(value) && value >= -40 && value <= 85 && chipResponds())
      Serial.printf("HH TEMP_C %.2f\n", value);
    else {
      Serial.println("HH READ ERROR");
      ready = false;
    }
  }
  delay(2000);
}
