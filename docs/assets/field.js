(() => {
  const root = document.querySelector('.specimen');
  const buttons = [...root.querySelectorAll('[data-part]')];
  const tour = root.querySelector('.tour');
  const caption = root.querySelector('#part-caption');
  const zh = document.documentElement.lang.startsWith('zh');
  const parts = [
    [49,51,23,caption.textContent],
    [92,50,19,zh?'通过 USB 上传固件，并把串口读数送回电脑。':'Upload firmware over USB and send serial readings back to the bench computer.'],
    [68,17,13,zh?'在本项目的 Pico 方案中，GP4 接 SDA，GP5 接 SCL。':'In our Pico builds, GP4 carries SDA and GP5 carries SCL to the sensor.']
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active=0, timer=null;
  function select(i){
    active=i;
    const [x,y,size,label]=parts[i];
    for(const [key,value] of Object.entries({x,y,size}))root.style.setProperty('--pin-'+key,value+'%');
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    caption.textContent=label;
    root.querySelector('.pin-label').textContent=['RP2040','USB','GP4 / GP5'][i];
  }
  function stop(){
    clearTimeout(timer);timer=null;
    tour.setAttribute('aria-pressed','false');
    tour.textContent=zh?'播放导览 ▷':'Play walkthrough ▷';
  }
  function advance(){
    if(active===parts.length-1){stop();return}
    select(active+1);timer=setTimeout(advance,2600);
  }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{stop();select(i)}));
  tour.addEventListener('click',()=>{
    if(timer){stop();return}
    select(0);tour.setAttribute('aria-pressed','true');
    tour.textContent=zh?'暂停导览 Ⅱ':'Pause walkthrough Ⅱ';
    timer=setTimeout(advance,1800);
  });
  reduced.addEventListener('change',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
