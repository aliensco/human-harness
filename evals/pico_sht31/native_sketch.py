"""Compile the generated Arduino sketch as host C++ and exercise its actual address-selection loop."""
from pathlib import Path
import os
import subprocess

WIRE = r"""
#pragma once
#include <cstdint>
#include <cmath>
#include <cstdio>
#include <cstdlib>
using std::isfinite;
constexpr int HEX=16;
inline int responding=-1;
inline double humidity=0;
inline bool correct_sensor=true;
inline void delay(int) {}
struct {
    void begin(int) {}
    void print(const char* s) { std::printf("%s",s); }
    void println(const char* s) { std::puts(s); }
    void println(int n,int) { std::printf("%X\n",n); }
    void println(float n,int places) { std::printf("%.*f\n",places,n); }
} Serial;
struct {
    int target=-1, sda=-1, scl=-1;
    void setSDA(int pin){sda=pin;}
    void setSCL(int pin){scl=pin;}
    void begin(){}
    void setClock(int){}
    void beginTransmission(int addr){target=addr;}
    int endTransmission(){return target==responding && sda==4 && scl==5 ? 0 : 2;}
} Wire;
"""
SENSOR = """
#pragma once
struct Adafruit_SHT31 {
    bool begin(int addr){return correct_sensor && addr==responding;}
    float readHumidity(){return humidity;}
};
"""
MAIN = """
int main(int argc, char** argv){
    if(argc!=3 && argc!=4) return 2;
    correct_sensor=(argc==3);
    responding=std::strtol(argv[1],nullptr,0);
    humidity=std::strtod(argv[2],nullptr);
    setup(); loop();
}
"""


def compile_profiles(directory, sketch):
    (directory / "Wire.h").write_text(WIRE)
    (directory / "Adafruit_SHT31.h").write_text(SENSOR)
    src = directory / "bench.cpp"
    src.write_text(sketch + MAIN)
    outputs = {}
    for addr in ("0x44", "0x45"):
        binary = directory / ("bench-" + addr + (".exe" if os.name == "nt" else ""))
        subprocess.run([os.environ.get("CXX", "g++"), "-std=c++17", "-I", str(directory),
                        "-DHH_PREFERRED_SHT31=" + addr, str(src), "-o", str(binary)], check=True)
        outputs[addr] = binary
    return outputs
