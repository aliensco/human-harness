(() => {
  const root=document.querySelector('.specimen');
  const buttons=[...root.querySelectorAll('[data-part]')],tour=root.querySelector('.tour');
  const caption=root.querySelector('#part-caption'),zh=document.documentElement.lang.startsWith('zh');
  const shots=[
    {x:49,y:51,pan:'0%',zoom:1.07,label:'RP2040',text:caption.textContent},
    {x:92,y:50,pan:'-8%',zoom:1.16,label:'USB',text:zh?'通过 USB 上传固件，并把串口读数送回电脑。':'USB carries the firmware to the board and serial readings back to the computer.'},
    {x:68,y:17,pan:'-3%',zoom:1.12,label:'GP4 / GP5',text:zh?'GP4 与 GP5 构成 I²C 接口，主板通过它读取传感器。':'GP4 and GP5 carry the I²C bus that connects the board to its sensor.'}
  ];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=0, play=!reduced.matches, visible=false, timer;
  function select(i){
    active=i;const shot=shots[i];
    root.style.setProperty('--pin-x',shot.x+'%');root.style.setProperty('--pin-y',shot.y+'%');
    root.style.setProperty('--pan',shot.pan);root.style.setProperty('--zoom',shot.zoom);
    root.dataset.shot=i;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    root.querySelector('.pin-label').textContent=shot.label;
    caption.textContent=shot.text;
  }
  function sync(){
    clearTimeout(timer);
    const running=play&&visible&&!document.hidden;
    root.classList.toggle('tour-running',running);
    tour.setAttribute('aria-pressed',String(play));
    tour.textContent=play?(zh?'暂停 Ⅱ':'Pause Ⅱ'):(zh?'播放 ▷':'Play ▷');
    if(running)timer=setTimeout(()=>{select((active+1)%shots.length);sync()},3800);
  }
  buttons.forEach((b,i)=>b.onclick=()=>{play=false;select(i);sync()});
  tour.onclick=()=>{play=!play;sync()};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.15}).observe(root);
  reduced.addEventListener('change',()=>{play=!reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);select(0);sync();
})();
