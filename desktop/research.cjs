// Only published module identifiers cross the documentation boundary.
const pages=new Map([
  ['pico','https://raw.githubusercontent.com/raspberrypi/pico-sdk/master/src/boards/include/boards/pico.h'],
  ['esp32','https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/index.html'],
  ...Object.entries({SHT31:'sht31-d-temperature-and-humidity-sensor-breakout',BME280:'bme280-humidity-barometric-pressure-temperature-sensor-breakout',BH1750:'bh1750-ambient-light-sensor'})
    .map(([name,path])=>[name,'https://learn.adafruit.com/adafruit-'+path+'/pinouts'])
]);

async function research(ids,get=async url=>{
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(8500)});
  if(!response.ok)throw Error();
  return response.text();
}){
  const devices=[...pages].filter(([id])=>ids.includes(id));
  const results=await Promise.allSettled(devices.map(async ([id,url])=>{
    const text=(await get(url)).slice(0,500000)
      .replace(/<(script|style|nav)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
      .replace(/<[^>]+>|&nbsp;/g,' ').replace(/\s+/g,' ');
    const hits=[...text.matchAll(/I2C_|SDA|SCL|VIN\b|GPIO2[12]|3V3|0x[0-9a-f]{2}/gi)];
    if(!hits.length)throw Error();
    const start=Math.max(0,hits[0].index-100);
    return {id,url,excerpt:text.slice(start,start+1550)};
  }));
  return results.filter(r=>r.status==='fulfilled').map(r=>r.value);
}
module.exports={research};
