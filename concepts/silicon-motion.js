/* Self-contained perspective renderer for the Silogenix motion studies. */
(function () {
  "use strict";
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const scrub = document.getElementById("scrub");
  const play = document.getElementById("play");
  const duration = 12;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const studies = [
    ["Silicon layers", "An exploded die assembles in space as light travels through its interconnects."],
    ["Wafer flight", "A sweeping camera reveals a circular field of silicon dies and traveling light."],
    ["Signal waves", "Layered signal surfaces travel through a luminous 3D timing landscape."]
  ];
  let scene = 0, time = 0, playing = !reduced.matches, last = null, lastPaint = null, frameId = null;
  let width = 0, height = 0, pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
  let queue = [], project, viewDir;
  const tau = Math.PI * 2;
  const palettes = [
    ["#236883", "#2b9fc4", "#17405e", "#69e6ff"],
    ["#50418a", "#8264ca", "#30265b", "#c0a7ff"],
    ["#176b66", "#29a88a", "#123c45", "#64f8b4"]
  ];
  function random(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16, (n >> 8) & 255, n & 255];
    return "rgb(" + c.map(v => Math.round(Math.min(255, v * amount))).join(",") + ")";
  }
  function polygon(points, color, edge, alpha = 1) {
    const p = points.map(project);
    queue.push({ type: "poly", p, depth: p.reduce((a, v) => a + v.z, 0) / p.length, color, edge, alpha });
  }
  function line(points, color, size = 1, glow = 0, alpha = 1) {
    for (let i = 1; i < points.length; i++) {
      const p = [project(points[i - 1]), project(points[i])];
      queue.push({ type: "line", p, depth: (p[0].z + p[1].z) / 2 + .015, color, size, glow, alpha });
    }
  }
  function dot(point, color, radius, glow = 0) {
    const p = project(point);
    queue.push({ type: "dot", p: [p], depth: p.z + .025, color, radius: radius * p.f, glow, alpha: 1 });
  }
  function slab(x, y, z, w, h, d, top, side, cols, rows) {
    const a = [x-w/2,y,z-d/2], b = [x+w/2,y,z-d/2], c = [x+w/2,y,z+d/2], e = [x-w/2,y,z+d/2];
    const down = p => [p[0],p[1]-h,p[2]];
    // Subdivide the top so the painter's depth ordering stays local to each tile.
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){
      const x0=x-w/2+i*w/cols, x1=x-w/2+(i+1)*w/cols;
      const z0=z-d/2+j*d/rows, z1=z-d/2+(j+1)*d/rows;
      polygon([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],top);
    }
    if(viewDir[2]>0) polygon([e,c,down(c),down(e)], side, shade(side,1.25));
    if(viewDir[0]>0) polygon([b,c,down(c),down(b)], shade(side,.75), side);
    if(viewDir[0]<0) polygon([a,e,down(e),down(a)], shade(side,.8), side);
    if(viewDir[2]<0) polygon([a,b,down(b),down(a)], shade(side,.7), side);
  }
  function die(t, pal) {
    const spread = .42 + .30 * (1 + Math.cos(t * tau / duration));
    const layers = [
      { y: -1.5, w: 5.5, d: 3.5, h: .22, top: "#1a344a", side: "#112434" },
      { y: -1.5+spread, w: 5.1, d: 3.15, h: .12, top: "#397a91", side: "#184458" },
      { y: -1.5+spread*2, w: 4.7, d: 2.85, h: .14, top: "#24516d", side: "#14354e" },
      { y: -1.5+spread*3, w: 4.45, d: 2.65, h: .16, top: pal[0], side: pal[2] }
    ];
    layers.forEach((l, n) => {
      const cols = n === 3 ? 12 : 9, rows = n === 3 ? 7 : 5;
      slab(0,l.y,0,l.w,l.h,l.d,l.top,l.side,cols,rows);
      const rim=[[-l.w/2,l.y+.018,-l.d/2],[l.w/2,l.y+.018,-l.d/2],
        [l.w/2,l.y+.018,l.d/2],[-l.w/2,l.y+.018,l.d/2],[-l.w/2,l.y+.018,-l.d/2]];
      line(rim,n===3?pal[3]:pal[1],n===3?1.5:1,n===3?10:4,.85);
      if (n === 0) return;
      const cw = l.w / cols, cd = l.d / rows;
      for (let i=0;i<cols;i++) for (let j=0;j<rows;j++) {
        const x=-l.w/2+i*cw, z=-l.d/2+j*cd, gap=.035;
        const brightness=.72+random(i*31+j*7+n*100)*.42;
        const color=shade(n===3 ? pal[1] : pal[0],brightness);
        polygon([[x+gap,l.y+.012,z+gap],[x+cw-gap,l.y+.012,z+gap],[x+cw-gap,l.y+.012,z+cd-gap],[x+gap,l.y+.012,z+cd-gap]],color);
      }
      const x = ((t / duration * 4 + n*.22) % 1 - .5) * l.w;
      line([[x,l.y+.035,-l.d/2],[x,l.y+.035,l.d/2]],pal[3],1.6,9,.9);
    });
    // Light rises through the vertical connections between the stacked layers.
    for(let i=0;i<14;i++){
      const x=(i/13-.5)*4.1,z=1.38;
      line([[x,layers[0].y,z],[x,layers[3].y,z]],pal[1],.8,3,.65);
      const q=(t/duration*3+i/14)%1;
      dot([x,layers[0].y+q*(layers[3].y-layers[0].y),z],pal[3],.025,8);
    }
    for(let i=0;i<18;i++){
      const x=(i/17-.5)*5.1;
      line([[x,-1.47,1.8],[x,-1.47,2.15],[x*1.18,-1.47,2.55]],pal[1],1,2,.8);
      const q=(t/duration*3+i/18)%1;
      dot([x*(1+q*.18),-1.44,1.8+q*.75],pal[3],.035,7);
    }
  }
  function wafer(t, pal) {
    const r=3.15, y=-.5, count=80;
    const rim=[];
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      rim.push([r*Math.cos(a),y,r*Math.sin(a)]);
    }
    polygon(rim,"#30265b");
    queue[queue.length-1].depth=-100;
    for(let i=0;i<count;i++){
      const a=i*tau/count,b=(i+1)*tau/count;
      const p=[r*Math.cos(a),y,r*Math.sin(a)], q=[r*Math.cos(b),y,r*Math.sin(b)];
      polygon([p,q,[q[0],y-.18,q[2]],[p[0],y-.18,p[2]]],pal[2],pal[0]);
      line([p,q],pal[3],1.3,6,.85);
    }
    const step=.39;
    for(let i=-8;i<=8;i++) for(let j=-8;j<=8;j++){
      const x=i*step,z=j*step, s=.16;
      if(Math.hypot(Math.abs(x)+s,Math.abs(z)+s)>r-.08) continue;
      const scan=Math.cos(t*tau/duration)*r;
      const glow=.7+random(i*91+j*17+400)*.52+Math.max(0,1-Math.abs(x-scan)*2)*.5;
      polygon([[x-s,y+.025,z-s],[x+s,y+.025,z-s],[x+s,y+.025,z+s],[x-s,y+.025,z+s]],shade(pal[1],glow),pal[0]);
      if((i+j+40)%3===0) line([[x-s*.6,y+.04,z],[x+s*.6,y+.04,z]],pal[3],.8,2,.65);
    }
    const a=t*tau/duration;
    for(let i=0;i<8;i++){
      const rad=.45+i*.35, angle=a*(i%2?1:-1)+i*.8;
      dot([rad*Math.cos(angle),y+.08,rad*Math.sin(angle)],pal[3],.045,10);
    }
    const scanX=Math.cos(a)*r*.95, extent=Math.sqrt(r*r-scanX*scanX);
    line([[scanX,y+.07,-extent],[scanX,y+.07,extent]],pal[3],1.5,12,.85);
    const ring=[];
    for(let i=0;i<=count;i++){
      const angle=i*tau/count;
      ring.push([(r+.12)*Math.cos(angle),y-.04,(r+.12)*Math.sin(angle)]);
    }
    line(ring,pal[3],1.2,8,.8);
  }
  function waves(t, pal) {
    const nx=32,nz=20;
    function point(i,j,layer=0) {
      const x=(i/nx-.5)*7,z=(j/nz-.5)*4.7;
      const v=Math.sin(x*1.45-t*tau/duration*3+layer*.8)*Math.cos(z*.75+t*tau/duration);
      return [x, -.9+v*.62+layer*.27, z];
    }
    for(let layer=0;layer<2;layer++){
      for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){
        const p=point(i,j,layer),q=point(i+1,j,layer),r=point(i+1,j+1,layer),s=point(i,j+1,layer);
        const brightness=.72+(p[1]+1.6)*.34;
        polygon([p,q,r,s],shade(layer ? pal[1] : pal[0],brightness),null,layer ? .34 : .78);
      }
      for(let j=0;j<=nz;j++){
        const pts=[];for(let i=0;i<=nx;i++)pts.push(point(i,j,layer));
        line(pts,layer?pal[3]:pal[1],layer ? .9 : .7,layer?4:1,layer ? .8 : .65);
      }
      for(let i=0;i<=nx;i+=2){
        const pts=[];for(let j=0;j<=nz;j++)pts.push(point(i,j,layer));
        line(pts,pal[1],.7,0,.65);
      }
    }
    for(let i=0;i<12;i++){
      const x=(i/11*nx+t/duration*nx*2)%nx;
      dot(point(x,nz/2,1),pal[3],.035,7);
    }
    const crest=[];
    for(let i=0;i<=nx;i++) crest.push(point(i,nz*.68,1));
    line(crest,pal[3],1.4,8,.9);
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    width=rect.width;height=rect.height;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  }
  function draw() {
    if(!width || !height)return;
    const mobile=width<700,pal=palettes[scene], phase=time*tau/duration;
    const yaw=.35+Math.sin(phase)*.48+pointerX*.22+(scene===1?Math.sin(phase)*.45:0);
    const pitch=.56+Math.cos(phase)*.10+pointerY*.12;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    viewDir=[-sy*cp,sp,cy*cp];
    const scale=mobile?Math.min(width*.095,height*.10):Math.min(width*.071,height*.115);
    const ox=width*(mobile ? .5 : .70),oy=height*(mobile ? .66 : .51);
    project = ([x,y,z]) => {
      const xx=x*cy+z*sy, zz=-x*sy+z*cy;
      const yy=y*cp-zz*sp, depth=y*sp+zz*cp;
      const f=18/(18-depth);
      return {x:ox+xx*scale*f,y:oy-yy*scale*f,z:depth,f};
    };
    ctx.clearRect(0,0,width,height);
    const bg=ctx.createRadialGradient(ox,oy,0,ox,oy,Math.max(width,height)*.70);
    bg.addColorStop(0,shade(pal[0],.46));bg.addColorStop(.48,"#0a1727");bg.addColorStop(1,"#040a14");
    ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    for(let i=0;i<95;i++){
      const x=random(i+20)*width,y=random(i+230)*height;
      ctx.globalAlpha=.18+random(i+80)*.35;
      ctx.fillStyle=i%4===0?pal[3]:"#7094ae";
      ctx.beginPath();ctx.arc(x,y,.45+random(i+100)*.85,0,tau);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.strokeStyle=pal[0];ctx.lineWidth=.7;ctx.globalAlpha=.38;
    for(let i=-12;i<=12;i++){
      for(const points of [[[i,-2.2,-12],[i,-2.2,12]],[[-12,-2.2,i],[12,-2.2,i]]]){
        const p=points.map(project);ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);ctx.lineTo(p[1].x,p[1].y);ctx.stroke();
      }
    }
    ctx.globalAlpha=1;queue=[];
    [die,wafer,waves][scene](time,pal);
    queue.sort((a,b)=>a.depth-b.depth);
    for(const item of queue){
      ctx.globalAlpha=item.alpha;ctx.shadowBlur=0;
      ctx.beginPath();
      if(item.type==="dot"){
        ctx.fillStyle=item.color;ctx.shadowColor=item.color;ctx.shadowBlur=item.glow;
        ctx.arc(item.p[0].x,item.p[0].y,item.radius,0,tau);ctx.fill();
      }else{
        ctx.moveTo(item.p[0].x,item.p[0].y);
        for(let i=1;i<item.p.length;i++)ctx.lineTo(item.p[i].x,item.p[i].y);
        if(item.type==="poly"){
          ctx.closePath();ctx.fillStyle=item.color;ctx.fill();
          if(item.edge){ctx.strokeStyle=item.edge;ctx.lineWidth=.65;ctx.stroke();}
        }else{
          ctx.strokeStyle=item.color;ctx.lineWidth=item.size;ctx.shadowColor=item.color;ctx.shadowBlur=item.glow;ctx.stroke();
        }
      }
    }
    ctx.shadowBlur=0;ctx.globalAlpha=1;
  }
  function updateControls() {
    scrub.value=String(Math.round(time/duration*1000));
    document.getElementById("time").textContent=time.toFixed(1)+" s";
    play.textContent=playing?"Pause":"Play";
    play.setAttribute("aria-pressed",String(playing));
  }
  function schedule() {
    if(playing && frameId===null) frameId=requestAnimationFrame(tick);
  }
  function tick(now) {
    frameId=null;
    if(!playing){last=null;return;}
    const dt=last===null?0:Math.max(0,Math.min((now-last)/1000,.05));last=now;
    time=(time+dt)%duration;
    pointerX+=(targetX-pointerX)*.06;pointerY+=(targetY-pointerY)*.06;
    if(lastPaint===null || now-lastPaint>=33){
      draw();updateControls();lastPaint=now;
    }
    schedule();
  }
  document.querySelectorAll("[data-scene]").forEach(btn=>btn.addEventListener("click",()=>{
    scene=Number(btn.dataset.scene);time=0;last=null;
    document.querySelectorAll("[data-scene]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
    document.getElementById("scene-label").textContent="Study 0"+(scene+1);
    document.getElementById("scene-title").textContent=studies[scene][0];
    document.getElementById("scene-description").textContent=studies[scene][1];
    updateControls();draw();
  }));
  play.addEventListener("click",()=>{playing=!playing;last=null;lastPaint=null;updateControls();schedule();});
  document.getElementById("restart").addEventListener("click",()=>{time=0;last=null;updateControls();draw();});
  scrub.addEventListener("input",()=>{time=Number(scrub.value)/1000*duration;playing=false;last=null;updateControls();draw();});
  canvas.parentElement.addEventListener("pointermove",e=>{
    if(reduced.matches)return;
    const r=canvas.getBoundingClientRect();
    targetX=((e.clientX-r.left)/r.width-.5)*2;targetY=((e.clientY-r.top)/r.height-.5)*2;
    if(!playing){pointerX=targetX;pointerY=targetY;draw();}
  });
  canvas.parentElement.addEventListener("pointerleave",()=>{targetX=0;targetY=0;if(!playing){pointerX=0;pointerY=0;draw();}});
  reduced.addEventListener("change",()=>{if(reduced.matches){playing=false;updateControls();draw();}});
  document.addEventListener("visibilitychange",()=>{last=null;});
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();updateControls();schedule();
})();
