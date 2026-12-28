// Original pixel character. A 108 by 144 grid keeps all edges on the same
// pixel pitch, including moving limbs, eyelids, cup, hair and steam.
(() => {
  const button=document.getElementById('mug');
  const c=document.getElementById('person').getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const ink='#140e21', shadow='#21152f', dark='#322045', purple='#543170',
    iris='#8352a9', light='#bb84df', glint='#f9ceff',
    cheek='#f3999d', skin='#ffc993', shade='#de886c', pink='#ef73b7';
  let beat=-9999,hover=false,timer;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
  // Integer scanlines avoid blurry subpixels on the low resolution grid.
  function oval(x,y,w,h,color) {
    for(let i=-h;i<=h;i++){
      const a=Math.round(w*Math.sqrt(Math.max(0,1-i*i/((h+.35)**2))));
      rect(x-a,y+i,a*2+1,1,color);
    }
  }
  function line(ax,ay,bx,by,color,w=1){
    const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
    for(let i=0;i<=n;i++)rect(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,w,w,color);
  }
  function lines(color,w,points){
    for(let i=2;i<points.length;i+=2)line(points[i-2],points[i-1],points[i],points[i+1],color,w);
  }
  function pill(x,y,w,h,color){oval(x,y,w+1,h+1,ink);oval(x,y,w,h,color)}
  function path(points,color,width) {
    for(let i=2;i<points.length;i+=2) {
      const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
      const n=Math.max(Math.abs(dx),Math.abs(dy),1);
      for(let j=0;j<=n;j++)oval(x+dx*j/n,y+dy*j/n,width,width,color);
    }
  }
  function leg(x,y,move){
    const foot=x-7+move;
    const knee=[x+13,y-10,x+3,y-7,x,y-3,foot,y+18];
    path(knee,ink,9);path(knee,shadow,7);
    lines(dark,4,[x+7,y-13,x-2,y-10,foot-4,y+13]);
    lines('#584065',1,[x+4,y-14,x-4,y-10,x-6,y-5]);
    lines(ink,1,[x,y-4,x+4,y-2,x-1,y-1]);
    line(foot-5,y+14,foot+6,y+15,ink,2);
    // Lilac high-tops with laces and a contrasting sole
    pill(foot,y+22,7,7,purple);
    pill(foot-4,y+26,11,5,iris);
    rect(foot-15,y+27,22,4,ink);rect(foot-14,y+28,21,2,'#f9eafa');
    rect(foot-14,y+25,8,3,glint);rect(foot-11,y+24,6,2,'#fff5ee');
    for(let i=0;i<3;i++)line(foot-6+i*2,y+24-i*2,foot-2+i*2,y+25-i*2,glint);
    rect(foot+4,y+20,2,6,light);
  }
  function head(blink,bob){
    pill(61,14,7,7,dark);pill(67,15,5,5,shadow);
    lines(purple,2,[54,16,57,10,63,9,67,11]);rect(61,9,4,1,light);
    rect(57,18,10,2,iris);rect(59,18,3,1,glint);
    pill(57,46,28,27,dark);
    oval(55,46,25,25,shadow);
    pill(74,55,6,7,shade);
    oval(53,51,21,21,shade);oval(52,53,20,18,skin);
    oval(50,67,11,4,skin);
    // Bangs
    oval(53,35,20,12,dark);
    path([57,35,53,41,44,45,36,46,31,51],shadow,4);
    path([57,34,61,40,71,45,73,56],shadow,4);
    lines(ink,2,[31,55,35,50,44,49,51,45,56,40,58,39,62,45,69,48,71,57]);
    lines(purple,3,[32,44,37,34,46,28,55,27]);
    lines(purple,3,[37,45,49,40,56,32,57,26,62,36,69,41,73,50]);
    lines(iris,2,[35,39,37,35,41,33]);rect(38,35,2,2,light);
    lines(iris,2,[45,37,49,34,51,30]);rect(47,35,3,1,light);
    lines(iris,2,[62,29,67,31,69,34]);rect(64,30,3,1,light);
    lines(ink,2,[31,44,32,59,38,69,34,76]);
    lines(dark,2,[71,49,74,57,72,68,74,73]);
    // Eyes and round spectacles
    for (const x of [41,61]){
      oval(x-1,61,5,2,'#fbab88');rect(x-3,61,4,1,cheek);
      if(blink){
        lines(ink,1,[x-4,55,x-2,57,x+1,57,x+3,55]);
      }else{
        oval(x,55,4,5,'#fff0e8');oval(x-1,55,3,5,ink);
        rect(x-2,55,4,4,iris);rect(x-1,57,2,2,light);rect(x-2,52,2,2,'#fff');
        line(x-4,50,x+2,50,ink,2);
      }
      const frame=[x-8,53,x-5,50,x+5,50,x+8,53,x+8,59,x+5,62,x-4,62,x-8,59,x-8,53];
      lines('#4b284a',1,frame);line(x-7,52,x-4,50,'#fff4e4');
    }
    rect(49,54,5,1,ink);line(69,54,75,51,ink);
    rect(50,59,1,1,shade);
    if(bob)oval(50,65,2,2,'#8f4048');
    else lines('#9d4b56',1,[47,64,49,65,51,65,53,64]);
    // Crossed hair pins
    line(73,35,78,41,pink,2);line(73,41,78,35,light,2);
    rect(75,37,2,2,glint);
  }
  function draw(time){
    const t=reduce.matches ? 0:time/1000;
    const since=(time-beat)/1000;
    const wave=Math.cos(t*2.1);
    const sip = since<1.6 ? Math.sin(since/1.6*Math.PI)**.7 : Math.max(0,Math.sin(t*.89)-.88)*7;
    const bob=Math.round(wave);
    const blink=(t%4.3<.16&&t>.1)||sip>.56;
    c.clearRect(0,0,108,144);
    oval(57,108,25,3,'#321e3660');
    // Long hair behind the shoulders
    pill(60,59,28,36,shadow);
    for(const [x,n] of [[33,-1],[78,1],[82,1]]) {
      path([x,44,x+4*n,59,x+10*n,69,x+11*n+bob,79,x+5*n,91],ink,5);
      lines(dark,4,[x,43,x+2*n,56,x+9*n,68,x+10*n+bob,79,x+4*n,91]);
    }
    lines(purple,1,[84,49,86,59,91,64,95,70,96+bob,78,93,84]);
    leg(43,103,Math.round(3*wave));
    pill(64,99,20,10,shadow);
    leg(62,106,Math.round(3*Math.cos(t*2.1-.9)));
    c.save();c.translate(0,bob);
    // Jacket
    pill(64,83,21,21,shadow);
    pill(79,74,11,13,dark);
    path([68,88,81,84,79,99,59,100],shadow,5);
    lines(ink,2,[60,102,77,101,83,98]);
    lines(purple,1,[61,100,73,99,81,96]);
    lines(pink,2,[61,94,63,97]);
    rect(51,71,12,7,shade);
    head(blink,sip>.2);
    lines(dark,3,[69,69,63,72,56,79]);
    lines(purple,1,[72,67,62,73,56,79]);
    rect(57,79,1,8,light);rect(58,85,1,3,pink);
    const y=85-Math.round(16*sip);
    const x=39+Math.round(10*sip);
    // Arms and cup move together
    path([38,73,33,84,x-9,y],ink,7);
    path([38,74,33,84,x-9,y],dark,5);
    path([77,77,70,89,x+12,y+1],ink,8);
    path([77,77,70,89,x+12,y+1],dark,6);
    lines('#5c426f',1,[73,77,78,78,80,82]);
    oval(76,82,5,4,pink);oval(76,82,4,3,shadow);rect(75,81,2,3,pink);
    rect(x-10,y-9,21,17,ink);rect(x-8,y-7,17,13,'#25182d');
    rect(x-9,y-8,19,1,'#ebcca0');rect(x-8,y-6,2,8,'#5f4667');
    lines(pink,1,[x-2,y-3,x-5,y,x-2,y+2]);lines(pink,1,[x+3,y-3,x+6,y,x+3,y+2]);
    line(x+1,y-4,x,y+3,light);
    for(const sign of [-1,1]){
      const palm=x+10*sign;
      pill(palm,y,3,4,skin);rect(palm+sign*2,y-3,1,7,shade);
      for(const j of [-1,1])rect(palm-2,y+j,4,1,shade);
    }
    for(let i=0;i<17;i++){
      c.globalAlpha=(1-i/18)*.55;
      rect(x-5+Math.sin(t*3-i*.48)*2-i*.46,y-10-i,2,1,'#f6e6ff');
    }
    c.restore();
    if(since<2||hover){
      const dy=since<2?Math.round(since*6):0;
      for(const [j,row] of ['0110110','1111111','1111111','0111110','0011100','0001000'].entries())
        [...row].forEach((p,i)=>{if(p==='1')rect(14+i*2,33+j*2-dy,2,2,pink)});
      rect(16,35-dy,2,2,glint);
    }
  }
  function animate(){
    clearInterval(timer);
    draw(performance.now());
    if(!reduce.matches&&!document.hidden)timer=setInterval(()=>draw(performance.now()),75);
  }
  button.addEventListener('click',()=>{beat=performance.now();draw(beat);setTimeout(()=>draw(performance.now()),2050)});
  button.addEventListener('pointerenter',()=>{hover=true;draw(performance.now())});
  button.addEventListener('pointerleave',()=>{hover=false;draw(performance.now())});
  document.addEventListener('visibilitychange',animate);
  reduce.addEventListener('change',animate);
  animate();
})();
