// Inflated type from variable-width centre lines. Each sample of a stroke
// adds a sphere to the surface, then a smoothing pass blends the joins.
(() => {
  let word = document.getElementById('word');
  // A returning visitor may still have the single-canvas HTML and CSS cached.
  // Children of a canvas are fallback content and won't be displayed.
  const singleCanvas = word.tagName === 'CANVAS';
  if(singleCanvas){
    const group=document.createElement('span');
    group.id=word.id;
    group.setAttribute('aria-hidden','true');
    group.style.cssText='display:block;position:relative;aspect-ratio:4/1;pointer-events:none';
    word.replaceWith(group);
    word=group;
  }
  const clamp = (n, a=0, b=1) => Math.min(b, Math.max(a,n));
  const gaussian = n => Math.exp(-n*n);
  const pi = Math.PI;

  // Each point is [x,y,radius] in type design units. Catmull-Rom interpolation
  // allows straight strokes, rounded shoulders and a soft taper in one path.
  const A = [
    [[68,279,52],[78,201,53],[100,118,54],[130,90,66],[164,133,54],[184,222,54],[198,280,52]],
    [[84,236,41],[133,231,43],[177,234,39]]
  ];
  const letters = [
    [0,[
      [[72,281,50],[68,180,50],[72,88,54],[125,76,58],[175,88,56],[194,134,50],[171,181,50],[91,200,48]],
      [[100,197,50],[146,242,48],[191,279,51]]
    ]],
    [224,A],
    [446,[
      [[67,90,51],[64,182,51],[65,272,51],[137,279,56],[193,242,54],[204,173,55],[189,109,54],[139,80,54],[74,78,55]]
    ]],
    [669,[
      [[61,79,51],[64,168,51],[61,281,54]],
      [[173,80,53],[167,170,53],[169,280,52]],
      [[79,184,47],[114,181,47],[170,176,46]]
    ]],
    [875,[[[68,80,49],[66,163,48],[61,242,49],[63,277,49]]]],
    [978,[
      [[67,78,50],[61,171,48],[64,284,49]],
      [[66,185,52],[113,150,53],[180,76,53]],
      [[100,179,52],[146,222,54],[187,282,51]]
    ]],
    [1180,A]
  ];
  // Smooth the surface before computing normals, preserving the silhouette.
  function blur(src, dst, width, height, r, column) {
    const length=column ? height : width;
    const stride=column ? width : 1;
    const total=column ? width : height;
    for(let y=0;y<total;y++) {
      let pos=column ? y : y*width;
      let v=src[pos]*r;
      for(let i=0;i<r;i++) v+=src[pos+i*stride];
      for(let i=0;i<length;i++,pos+=stride) {
        v+=src[pos+Math.min(r,length-1-i)*stride];
        if(i) v-=src[pos-Math.min(i,r+1)*stride];
        dst[pos]=v/(r*2+1);
      }
    }
  }

  function inflate(strokes,s,seed) {
    const w=Math.ceil(280*s), h=Math.ceil(360*s);
    const depth=new Float32Array(w*h).fill(-2600*s*s);
    const tmp=new Float32Array(depth.length);
    function sphere(x,y,r) {
      x*=s;y*=s;r*=s;
      const xStart=Math.max(0,Math.floor(x-r-25*s));
      const xStop=Math.min(w,Math.ceil(x+r+25*s));
      for(let j=Math.max(0,Math.floor(y-r-25*s));j<Math.min(h,y+r+25*s);j++) {
        const row=r*r-(j-y)*(j-y);
        for(let i=xStart,k=j*w+i;i<xStop;i++,k++) {
          const d=row-(i-x)*(i-x);
          if (depth[k]<d) depth[k]=d;
        }
      }
    }
    for (const pts of strokes) {
      for (let i=0;i<pts.length-1;i++){
        const a=pts[i-1]||pts[i], b=pts[i], c=pts[i+1], d=pts[i+2]||c;
        const len=Math.max(5,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2.7));
        for (let j=0;j<=len;j++) {
          const t=j/len;
          const curve=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])));
          sphere(curve(0),curve(1),curve(2));
        }
      }
    }
    // Carve the counters. The soft join radius otherwise closes the A and R.
    const cut = seed===0 ? [128,135,24,24] :
      strokes===A ? [130,165,24,30] : null;
    if (cut) {
      const [cx,cy,rx,ry]=cut;
      for (let y=0;y<h;y++) for (let x=0,k=w*y;x<w;x++,k++) {
        const d=((x/s-cx)/rx)**2+((y/s-cy)/ry)**2;
        depth[k]=Math.min(depth[k],(d-1)*850*s*s);
      }
    }
    const radius=Math.max(5,Math.round(s*9.5));
    for(let pass=0;pass<3;pass++){
      blur(depth,tmp,w,h,radius,false);
      blur(tmp,depth,w,h,radius,true);
    }
    // Add a shallow common swell so the reflections carry across the face.
    for (let y=0;y<h;y++) {
      const py=y/s;
      for(let x=0,k=y*w;x<w;x++,k++){
        const px=x/s;
        if(depth[k]>0) {
          const cushion=.91+.28*Math.sin((py-15)/335*pi)*Math.sin(px/272*pi);
          const ripple=.73*Math.sin(px*.055+seed+py*.036)+.9*Math.sin(py*.061+px*.037-seed);
          tmp[k]=Math.sqrt(depth[k])*cushion + s*ripple;
        } else tmp[k]=0;
      }
    }
    return {z:tmp,field:depth,w,h};
  }

  // A small analytical studio light rig: overhead softboxes, cool strip
  // reflections at the sides and a pink bounce along the lower rim.
  function paint(ctx,body,s,idx) {
    const {z,field,w,h}=body;
    const pixels=ctx.createImageData(w,h);
    const rgb=pixels.data;
    for(let y=1;y<h-1;y++) {
      const v=y/h;
      for(let x=1,k=y*w+1;x<w-1;x++,k++){
        if(field[k]<=0)continue;
        const u=x/w;
        let nx=(z[k-1]-z[k+1])*.5;
        let ny=(z[k-w]-z[k+w])*.5;
        const nz=1/Math.sqrt(1+nx*nx+ny*ny);
        nx*=nz;ny*=nz;
        const dx=nx+.08*(u-.5), dy=ny+.23*(v-.5);
        const edge=(1-nz);
        const lit=.42+.45*nz-.18*nx-.34*ny;
        const contact=clamp((1-z[k]/(55*s))*.75)*clamp((v-.14)*6)*clamp((.88-v)*7);
        const joins = clamp(Math.abs(u-.47)*2.5-.48);
        const ao=1-.33*contact-.27*edge-.15*joins*contact;
        const topLight=gaussian((dy+.53)/.34);
        const bottom=gaussian((dy-.74)/.26)*clamp((v-.6)*4);
        const blue=gaussian((dx-.79)/.095)*gaussian((dy+.12)/.35);
        const wash=gaussian((dx+.58)/.29)*gaussian((dy-.15)/.6);
        const tint=Math.sin(idx*3+v*3)*3;
        let red=(145+67*lit+topLight*9+bottom*78+wash*13+tint)*ao;
        let green=(91+68*lit+topLight*15+bottom*23+wash*12+blue*62)*ao;
        let violet=(183+56*lit+topLight*10+bottom*14+wash*12+blue*52)*ao;
        // Finite-width light panels reflected in the lacquer.
        const p1=gaussian((dx+.34)/.22)*gaussian((dy+.55-.38*dx)/.095);
        const p2=gaussian((dx-.34)/.085)*gaussian((dy+.40-.21*dx)/.155);
        const p3=gaussian((dx-.12)/.22)*gaussian((dy-.46-.3*dx)/.068);
        const p4=gaussian((dx+.70)/.045)*gaussian((dy-.24)/.20);
        const gleam=clamp(1.03*p1+.92*p2+.71*p3+.58*p4+edge*edge*.36);
        const b=k*4;
        const alpha=clamp(field[k]/(70*s));
        rgb[b]=red+(255-red)*gleam;
        rgb[b+1]=green+(255-green)*gleam;
        rgb[b+2]=violet+(255-violet)*gleam;
        rgb[b+3]=255*alpha;
      }
    }
    ctx.putImageData(pixels,0,0);
  }

  // Rasterise the lacquer once per letter. Only transforms change on hover.
  const scene=word.closest('.universe');
  const rider=document.getElementById('mug');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // The demo URL explicitly opts into a single preview and the spring effect.
  const demo=new URLSearchParams(location.search).get('motion')==='demo';
  const balloons=letters.map(([left,paths],i)=>{
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const centre=[130,130,136,114,65,124,130][i];
    if(singleCanvas) canvas.style.cssText='position:absolute;top:0;height:100%;width:calc(100% * 280 / 1440)';
    canvas.style.left=left/1440*100+'%';
    canvas.style.transformOrigin=centre/280*100+'% 50%';
    word.append(canvas);
    return {canvas,paths,left,cx:left+centre,x:0,y:0,vx:0,vy:0,tx:0,ty:0};
  });
  const seat=balloons[5]; // K
  let unit,scale,resizeTimer;
  function build(){
    scale=clamp(window.devicePixelRatio*unit,.65,1.65);
    balloons.forEach(({canvas,paths,left},i)=>{
      const body=inflate(paths,scale,i);
      canvas.width=body.w;
      canvas.height=body.h;
      const ctx=canvas.getContext('2d');
      paint(ctx,body,scale,i);
      if(i===3){
        // The yellow accent is painted directly on the H.
        ctx.setTransform(scale,0,0,scale,-left*scale,0);
        ctx.beginPath();ctx.moveTo(882,57);ctx.bezierCurveTo(905,110,840,75,848,125);
        ctx.strokeStyle='#fff479';ctx.lineWidth=10;ctx.lineCap='round';ctx.stroke();
      }
    });
  }

  function place(b){
    const transform=b.x || b.y
      ? 'translate('+b.x*unit+'px,'+b.y*unit+'px) rotate('+b.x*.052+'deg)'
      : '';
    b.canvas.style.transform=transform;
    if(b===seat) rider.style.transform=transform;
  }
  function layout(){
    unit=word.getBoundingClientRect().width/1440;
    const heading=word.parentElement;
    // Rotate the character and K about the same point, including on mobile.
    const kx=heading.offsetLeft+seat.cx*unit-rider.offsetLeft;
    const ky=heading.offsetTop+180*unit-rider.offsetTop;
    rider.style.transformOrigin=kx+'px '+ky+'px';
    if(scale===undefined) build();
    else if(Math.abs(clamp(devicePixelRatio*unit,.65,1.65)-scale)>.025){
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(build,160);
    }
  }

  // Integrate in short steps to keep the spring stable even on slow frames.
  let frame=0,lastTime=0;
  function step(now){
    frame=0;
    const elapsed=clamp((now-lastTime)/1000,0,.05);
    lastTime=now;
    const steps=Math.max(1,Math.ceil(elapsed*120)),dt=elapsed/steps;
    let moving=false;
    for(const b of balloons){
      if(b.x===b.tx && b.y===b.ty && !b.vx && !b.vy) continue;
      for(let n=0;n<steps;n++){
        b.vx+=(340*(b.tx-b.x)-20*b.vx)*dt;
        b.vy+=(340*(b.ty-b.y)-20*b.vy)*dt;
        b.x+=b.vx*dt;
        b.y+=b.vy*dt;
      }
      if(Math.abs(b.tx-b.x)+Math.abs(b.ty-b.y)<.04 && Math.abs(b.vx)+Math.abs(b.vy)<.6){
        b.x=b.tx;b.y=b.ty;b.vx=b.vy=0;
      } else moving=true;
      place(b);
    }
    if(moving) frame=requestAnimationFrame(step);
  }
  function update(){
    // Keep direct manipulation available with OS animations disabled.
    // No easing, momentum, or automatic motion in this mode.
    if((reduced.matches && !demo) || document.hidden){
      cancelAnimationFrame(frame);
      frame=0;
      for(const b of balloons){
        b.x=b.tx;b.y=b.ty;b.vx=b.vy=0;
        place(b);
      }
    } else if(!frame){
      lastTime=performance.now();
      frame=requestAnimationFrame(step);
    }
  }
  let previewTimer,returnTimer;
  function clearTimers(){
    clearTimeout(previewTimer);
    clearTimeout(returnTimer);
  }
  function release(){
    clearTimers();
    for(const b of balloons) b.tx=b.ty=0;
    update();
  }
  function pushFrom(px,py,pressed=false){
    for(const b of balloons){
      // Use the unmoving button as the reference so a letter cannot chase
      // the pointer back and forth when its own canvas leaves the cursor.
      const dx=b.cx-px,dy=(180-py)*.72;
      const distance=Math.hypot(dx,dy);
      const t=clamp((1-Math.hypot(dx/270,(180-py)/320))/.65);
      const force=t*t*(3-2*t)*(pressed ? 1.16 : 1);
      if(distance<10){
        if(Math.hypot(b.tx,b.ty)<30){b.tx=0;b.ty=-50*force}
      }else{
        b.tx=62*force*dx/distance;
        b.ty=(dy>0 ? 40 : 51)*force*dy/distance;
      }
      if(b===seat) b.ty=Math.max(-36,b.ty);
    }
    // Pass pressure to neighbours so the narrow I never gets swallowed.
    for(let i=1;i<balloons.length;i++){
      const push=balloons[i-1].tx-19;
      if(push>0) balloons[i].tx=Math.max(balloons[i].tx,push);
    }
    for(let i=balloons.length-2;i>=0;i--){
      const push=balloons[i+1].tx+19;
      if(push<0) balloons[i].tx=Math.min(balloons[i].tx,push);
    }
    update();
  }
  function repel(event){
    if(event.isPrimary===false || document.hidden || !unit || rider.contains(event.target)) return;
    const rect=word.getBoundingClientRect();
    clearTimers();
    pushFrom((event.clientX-rect.left)/unit,(event.clientY-rect.top)/unit,!!event.buttons);
  }
  function preview(){
    if(document.hidden || document.querySelector('dialog[open]')) return;
    clearTimers();
    pushFrom(682,180,true);
    returnTimer=setTimeout(release,1300);
  }
  scene.addEventListener('pointermove',repel,{passive:true});
  scene.addEventListener('pointerdown',repel,{passive:true});
  scene.addEventListener('pointerup',e=>{
    if(e.pointerType==='mouse') repel(e);
    else returnTimer=setTimeout(release,230);
  });
  scene.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch') release()});
  scene.addEventListener('pointercancel',release);
  word.addEventListener('click',e=>{if(e.detail===0) preview()});
  window.addEventListener('blur',release);
  window.addEventListener('scroll',release,{passive:true});
  window.addEventListener('hashchange',release);
  document.addEventListener('visibilitychange',release);
  reduced.addEventListener('change',release);
  // Four-pointed chrome stars. A polar profile gives the concave outline.
  function chrome(canvas){
    const ctx=canvas.getContext('2d');
    const n=canvas.width, half=n/2;
    const pixels=ctx.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const ax=(x-half)/half, ay=(y-half)/half;
      const a=Math.atan2(ay,ax);
      const d=Math.hypot(ax,ay)/(.97-.56*Math.pow(Math.abs(Math.sin(a*2)),.52));
      if(d>1)continue;
      const wave=Math.sin(3*ax+3*ay+3*d+Math.sin(4*a)*1.3);
      const value=clamp(.64+.21*wave+.27*gaussian((d-.91)/.14)+.32*gaussian(d/.36)-.12*gaussian((d-.76)/.19));
      const k=(y*n+x)*4;
      pixels.data[k]=value*253;pixels.data[k+1]=value*250;pixels.data[k+2]=value*249+4;
      pixels.data[k+3]=255*clamp((1-d)*half*.7);
    }
    ctx.putImageData(pixels,0,0);
  }
  document.querySelectorAll('.spark').forEach(chrome);
  layout();
  new ResizeObserver(()=>{
    const previous=unit;
    layout();
    if(unit!==previous) release();
  }).observe(scene);
  if(demo) previewTimer=setTimeout(preview,400);
})();

// Keep the foil stars on the same ellipse as its two front/back halves.
(() => {
  const stars = [...document.querySelectorAll('.universe .spark')];
  const band = document.querySelector('.rear');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let x,y,rx,ry,cos,sin,clock;
  function position(){
    const time = reduced.matches ? 0 : performance.now()/1000;
    const phase = .098 * Math.sin(time*.62);
    [2.63,5.02,5.92].forEach((angle,i) => {
      const dx=rx*Math.cos(angle+phase), dy=ry*Math.sin(angle+phase);
      stars[i].style.left=(x+dx*cos-dy*sin)+'px';
      stars[i].style.top=(y+dx*sin+dy*cos)+'px';
    });
  }
  function fit(){
    rx=band.offsetWidth/2;
    ry=band.offsetHeight/2;
    x=band.offsetLeft+rx; y=band.offsetTop+ry;
    const matrix=new DOMMatrixReadOnly(getComputedStyle(band).transform);
    cos=matrix.a;sin=matrix.b;
    position();
  }
  function start(){
    clearInterval(clock);
    fit();
    if (!document.hidden&&!reduced.matches)clock=setInterval(position,40);
  }
  new ResizeObserver(fit).observe(band);
  reduced.addEventListener('change',start);
  document.addEventListener('visibilitychange',start);
  start();
})();
