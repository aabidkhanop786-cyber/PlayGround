(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const state = { player:{x:1.6,y:6.7}, companion:{x:4.2,y:5.7}, keys:{}, joy:{x:0,y:0,active:false}, camera:0, zoom:1, dragAngle:0, time:0, last:0, sound:false, audio:null, spark:0, done:new Set(), prompt:null, drag:null, toastTimer:0, emote:0, talk:0, walk:0 };
  const views = [{name:'ISOMETRIC VIEW',scale:1,angle:0},{name:'CLOSE VIEW',scale:1.24,angle:-.13},{name:'OVERHEAD VIEW',scale:.91,angle:.16}];
  const props = [
    {id:'sofa',name:'the sofa',x:3.1,y:3.0,r:.95,label:'Take a breather',lines:['A soft landing after a long day. You both take a moment to unwind.','You settle into the cushions and trade a comfortable smile.']},
    {id:'tea',name:'the tea tray',x:5.9,y:4.0,r:.82,label:'Make some tea',lines:['A warm cup of tea is just the thing. The room feels a little cozier.','You pour two cups and let the quiet evening stretch out.']},
    {id:'books',name:'the bookshelf',x:8.75,y:2.55,r:.82,label:'Browse the books',lines:['You find an old travel book and start imagining your next little adventure.','A favorite story catches your eye. You share a passage out loud.']},
    {id:'window',name:'the window',x:6.2,y:1.15,r:.9,label:'Look at the sunset',lines:['The last coral light of day paints the rooftops gold.','The city lights blink on below a violet evening sky.']},
    {id:'chair',name:'the reading chair',x:9.55,y:6.35,r:.82,label:'Rest in the chair',lines:['A quiet corner, a good book, and absolutely nowhere else to be.','You relax in the chair and enjoy the hush of the evening.']},
    {id:'bed',name:'the bed',x:9.2,y:4.2,r:.87,label:'Fluff the pillows',lines:['You straighten the pillows and make the room feel just right for a restful night.','The fresh duvet is ready for whenever you decide to call it a night.']},
    {id:'plant',name:'the plant',x:1.0,y:3.2,r:.75,label:'Check the plant',lines:['A little water, and this leafy friend looks happier already.','The plant is thriving in the warm evening light.']}
  ];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function resize(){const d=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0)}
  addEventListener('resize',resize); resize();
  function projection(x,y){const w=canvas.clientWidth,h=canvas.clientHeight,view=views[state.camera],base=Math.min(w/14.5,h/10.5)*state.zoom*view.scale;let dx=x-5.5,dy=y-4.1,a=view.angle+state.dragAngle;const rx=dx*Math.cos(a)-dy*Math.sin(a),ry=dx*Math.sin(a)+dy*Math.cos(a);return{x:w*.5+(rx-ry)*base*.69,y:h*.49+(rx+ry)*base*.37,unit:base}}
  function poly(points,fill,stroke=null,lw=1){ctx.beginPath();points.forEach((p,i)=>{const q=projection(p[0],p[1]);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
  function ellipse(x,y,rx,ry,color){const p=projection(x,y);ctx.beginPath();ctx.ellipse(p.x,p.y,rx*p.unit,ry*p.unit,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
  function line(a,b,color,width){const p=projection(a[0],a[1]),q=projection(b[0],b[1]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
  function roundRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  function drawRoom(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#383743');bg.addColorStop(.52,'#79615c');bg.addColorStop(1,'#302f39');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    // dusk beyond the broad window
    const win=projection(5.9,.55);const wu=win.unit;ctx.save();ctx.translate(win.x,win.y);
    roundRect(-1.6*wu,-1.6*wu,3.35*wu,1.53*wu,8*wu,'#453a4b');
    const sky=ctx.createLinearGradient(0,-1.48*wu,0,-.08*wu);sky.addColorStop(0,'#7c6285');sky.addColorStop(.57,'#d58c78');sky.addColorStop(1,'#e6b486');roundRect(-1.48*wu,-1.48*wu,3.08*wu,1.3*wu,4*wu,sky);
    ctx.fillStyle='#ffe0aa';ctx.beginPath();ctx.arc(.63*wu,-.82*wu,.2*wu,0,Math.PI*2);ctx.fill();
    for(let i=0;i<11;i++){let bx=(-1.43+i*.29)*wu,bh=(.14+(i*37%8)/25)*wu;ctx.fillStyle=['#594d62','#625266','#514a5a'][i%3];ctx.fillRect(bx,-.18*wu-bh,.2*wu,bh);for(let j=0;j<2;j++){ctx.fillStyle='#f6d29a';ctx.fillRect(bx+(.04+j*.08)*wu,-.18*wu-bh+.06*wu,.025*wu,.035*wu)}}
    ctx.fillStyle='#403744';ctx.fillRect(-1.49*wu,-.15*wu,3.1*wu,.15*wu);ctx.fillStyle='#ae7965';ctx.fillRect(-.06*wu,-1.48*wu,.08*wu,1.3*wu);ctx.fillRect(-1.49*wu,-.82*wu,3.1*wu,.07*wu);ctx.restore();
    // room floor and warm border
    poly([[-.1,-.15],[11.1,-.15],[11.1,8.35],[-.1,8.35]],'#745f59','#b9997e',3);
    for(let x=0;x<11;x++)for(let y=0;y<8;y++)poly([[x,y],[x+1,y],[x+1,y+1],[x,y+1]],(x+y)%2?'#9b7969':'#a48270','#a98b78',.6);
    // sunset light pool
    poly([[4.3,.8],[7.3,.8],[10.3,6.2],[5.4,6.7]],'rgba(243,175,126,.13)');
    // left console and artwork on wall
    poly([[.35,1.2],[2.65,1.2],[2.65,1.43],[.35,1.43]],'#533f3d');poly([[.48,1.37],[.62,1.37],[.62,2.4],[.48,2.4]],'#4b3b39');poly([[2.38,1.37],[2.52,1.37],[2.52,2.4],[2.38,2.4]],'#4b3b39');
    const art=projection(1.65,.85);ctx.save();ctx.translate(art.x,art.y);roundRect(-.42*art.unit,-.55*art.unit,.84*art.unit,.86*art.unit,3*art.unit,'#4e4044');roundRect(-.35*art.unit,-.48*art.unit,.7*art.unit,.72*art.unit,2*art.unit,'#dda17c');ctx.fillStyle='#f5cb91';ctx.beginPath();ctx.arc(.1*art.unit,-.13*art.unit,.19*art.unit,0,Math.PI*2);ctx.fill();ctx.restore();
    // rug
    poly([[2.15,3.55],[7.25,3.55],[7.25,7.4],[2.15,7.4]],'#a76f68','#c18d78',2);poly([[2.38,3.78],[7.02,3.78],[7.02,7.18],[2.38,7.18]],'#b77e71','#d0a08a',1);
    for(let j=0;j<6;j++)line([2.6,4.05+j*.48],[6.8,4.05+j*.48],'rgba(237,193,157,.22)',1);
  }
  function drawBed(){
    // bed frame, soft cast shadow, plush duvet
    poly([[7.65,2.55],[10.6,2.55],[10.6,5.25],[7.65,5.25]],'rgba(26,23,29,.28)');
    poly([[7.55,2.28],[10.2,2.28],[10.2,4.88],[7.55,4.88]],'#55464a');
    poly([[7.63,2.38],[10.13,2.38],[10.13,4.75],[7.63,4.75]],'#d2bcb0');
    poly([[7.63,2.4],[10.1,2.4],[10.1,3.2],[7.63,3.2]],'#f0ddd0');
    poly([[7.82,2.53],[8.65,2.53],[8.65,2.98],[7.82,2.98]],'#f6e8df');poly([[9.03,2.53],[9.85,2.53],[9.85,2.98],[9.03,2.98]],'#f7e9df');
    poly([[7.64,3.18],[10.12,3.18],[10.12,4.7],[7.64,4.7]],'#a9878d');poly([[7.64,3.18],[8.42,3.18],[8.42,4.7],[7.64,4.7]],'#c5a1a0');
    for(let i=0;i<3;i++)line([8.6+i*.42,3.35],[8.6+i*.42,4.55],'rgba(255,235,222,.28)',1);
  }
  function drawSofa(){
    poly([[2.0,2.05],[4.65,2.05],[4.65,3.72],[2,3.72]],'rgba(30,22,25,.32)');
    poly([[1.8,1.85],[4.35,1.85],[4.35,3.35],[1.8,3.35]],'#665057');
    poly([[1.7,1.82],[4.45,1.82],[4.45,2.35],[1.7,2.35]],'#98737a');
    poly([[1.7,2.25],[2.15,2.25],[2.15,3.4],[1.7,3.4]],'#80636b');poly([[4.0,2.25],[4.45,2.25],[4.45,3.4],[4,3.4]],'#80636b');
    poly([[2.05,2.22],[4.1,2.22],[4.1,3.25],[2.05,3.25]],'#b38b89');poly([[2.1,2.27],[3.1,2.27],[3.1,3.16],[2.1,3.16]],'#c69b94');poly([[3.16,2.27],[4.04,2.27],[4.04,3.16],[3.16,3.16]],'#c19992');
    poly([[2.25,2.33],[2.93,2.33],[2.93,2.8],[2.25,2.8]],'#e1b992');poly([[3.25,2.35],[3.86,2.35],[3.86,2.81],[3.25,2.81]],'#d8b5a1');
    // sofa legs
    for(const [x,y] of [[1.95,3.14],[4.2,3.14]])poly([[x,y],[x+.13,y],[x+.13,y+.27],[x,y+.27]],'#44353a');
  }
  function drawBookshelf(){
    poly([[8.1,.55],[9.85,.55],[9.85,.83],[8.1,.83]],'#493b3b');poly([[8.18,.69],[8.34,.69],[8.34,2.34],[8.18,2.34]],'#5a4240');poly([[9.65,.69],[9.81,.69],[9.81,2.34],[9.65,2.34]],'#5a4240');
    for(let row=0;row<3;row++){const y=.83+row*.48;poly([[8.25,y],[9.75,y],[9.75,y+.09],[8.25,y+.09]],'#70544a');for(let i=0;i<7;i++){const x=8.33+i*.19,h=.25+((i*3+row*2)%4)*.045;poly([[x,y-h],[x+.13,y-h],[x+.13,y],[x,y]],['#c79370','#82908c','#d2b883','#a96f68','#6f7886'][((i+row)%5)],'#ffffff18',.5)}}
  }
  function drawChair(){
    poly([[8.9,5.85],[10.45,5.85],[10.45,7.55],[8.9,7.55]],'rgba(28,21,24,.3)');
    poly([[9.0,5.72],[10.35,5.72],[10.35,6.45],[9,6.45]],'#55424a');poly([[9.12,5.78],[10.23,5.78],[10.23,6.28],[9.12,6.28]],'#85636b');
    poly([[9.0,6.22],[10.35,6.22],[10.35,7.12],[9,7.12]],'#805e67');poly([[9.15,6.3],[10.2,6.3],[10.2,7.02],[9.15,7.02]],'#b18583');
    poly([[9.03,7],[9.16,7],[9.16,7.38],[9.03,7.38]],'#544149');poly([[10.2,7],[10.32,7],[10.32,7.38],[10.2,7.38]],'#544149');
  }
  function drawPlants(x,y,scale=1){const p=projection(x,y),u=p.unit*scale;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#bb8c73';ctx.beginPath();ctx.moveTo(-.25*u,-.08*u);ctx.lineTo(.25*u,-.08*u);ctx.lineTo(.19*u,.22*u);ctx.lineTo(-.18*u,.22*u);ctx.closePath();ctx.fill();ctx.fillStyle='#d5a28a';ctx.fillRect(-.2*u,-.08*u,.4*u,.055*u);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;ctx.strokeStyle=['#809879','#95a67e','#688873'][i%3];ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,-.08*u);ctx.quadraticCurveTo(Math.cos(a)*.1*u,-.31*u,Math.cos(a)*(.18+(i%3)*.035)*u,-(.32+(i%2)*.12)*u);ctx.stroke();ctx.fillStyle=i%2?'#879b78':'#a0aa7e';ctx.beginPath();ctx.ellipse(Math.cos(a)*.16*u,-(.32+(i%2)*.12)*u,.08*u,.13*u,a,0,Math.PI*2);ctx.fill()}ctx.restore()}
  function drawSideTable(){poly([[5.15,3.2],[6.35,3.2],[6.35,3.55],[5.15,3.55]],'#73564b');poly([[5.25,3.45],[5.4,3.45],[5.4,4.15],[5.25,4.15]],'#59433e');poly([[6.1,3.45],[6.25,3.45],[6.25,4.15],[6.1,4.15]],'#59433e');}
  function drawTea(){const p=projection(5.72,3.25),u=p.unit;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#d8bea7';ctx.beginPath();ctx.ellipse(0,0,.4*u,.2*u,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#79574e';ctx.beginPath();ctx.ellipse(-.07*u,-.04*u,.12*u,.065*u,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e7d2bd';ctx.beginPath();ctx.ellipse(-.07*u,-.06*u,.085*u,.045*u,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e7d2bd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(.12*u,-.03*u,.07*u,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.fillStyle='#a76f68';ctx.beginPath();ctx.ellipse(.19*u,.09*u,.09*u,.055*u,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawLamp(){const p=projection(1.1,4.3),u=p.unit;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(255,194,131,.11)';ctx.beginPath();ctx.ellipse(0,-.12*u,.9*u,.85*u,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#624b48';ctx.fillRect(-.035*u,-.7*u,.07*u,.65*u);ctx.fillStyle='#e9bf91';ctx.beginPath();ctx.moveTo(-.28*u,-.63*u);ctx.lineTo(.28*u,-.63*u);ctx.lineTo(.18*u,-1.02*u);ctx.lineTo(-.18*u,-1.02*u);ctx.closePath();ctx.fill();ctx.fillStyle='#e6c19a';ctx.beginPath();ctx.ellipse(0,.01*u,.28*u,.1*u,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  function drawAvatar(x,y,kind,phase=0){const p=projection(x,y),u=p.unit;ellipse(x,y+.05,.34,.2,'rgba(22,18,24,.35)');ctx.save();ctx.translate(p.x,p.y);ctx.scale(u,u);
    // little fully clothed low-poly people, warm and friendly
    const sway=Math.sin(phase)*.025;ctx.fillStyle=kind==='player'?'#d7a47f':'#9ca8a3';ctx.beginPath();ctx.roundRect(-.19+sway,-.72,.38,.55,.13);ctx.fill();
    ctx.fillStyle=kind==='player'?'#54616b':'#6a5667';ctx.beginPath();ctx.moveTo(-.19,-.25);ctx.lineTo(.19,-.25);ctx.lineTo(.22,.04);ctx.lineTo(-.22,.04);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d9ad91';ctx.beginPath();ctx.arc(0,-.86,.19,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=kind==='player'?'#594747':'#453b43';ctx.beginPath();ctx.arc(0,-.92,.195,Math.PI,Math.PI*2);ctx.lineTo(.17,-.82);ctx.quadraticCurveTo(0,-.76,-.17,-.82);ctx.closePath();ctx.fill();
    ctx.fillStyle='#352b31';ctx.beginPath();ctx.arc(-.065,-.85,.014,0,Math.PI*2);ctx.arc(.065,-.85,.014,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#9b645c';ctx.lineWidth=.012;ctx.beginPath();ctx.arc(0,-.81,.035,.15,Math.PI-.15);ctx.stroke();
    ctx.strokeStyle=kind==='player'?'#d7a47f':'#9ca8a3';ctx.lineWidth=.075;ctx.lineCap='round';const arm=Math.sin(phase)*.04;ctx.beginPath();ctx.moveTo(-.15,-.62);ctx.lineTo(-.23,-.33+arm);ctx.moveTo(.15,-.62);ctx.lineTo(.23,-.33-arm);ctx.stroke();
    ctx.strokeStyle='#393943';ctx.lineWidth=.07;ctx.beginPath();ctx.moveTo(-.1,.02);ctx.lineTo(-.12,.24+Math.sin(phase)*.04);ctx.moveTo(.1,.02);ctx.lineTo(.12,.24-Math.sin(phase)*.04);ctx.stroke();ctx.restore();
    if(kind==='companion'){const d=Math.hypot(x-state.player.x,y-state.player.y);if(d<2.1){ctx.save();ctx.font=`${Math.max(12,u*.24)}px sans-serif`;ctx.textAlign='center';ctx.fillStyle='#f0c99a';ctx.fillText('✦',p.x,p.y-u*1.25);ctx.restore()}}
  }
  function drawRoom(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#383743');bg.addColorStop(.52,'#79615c');bg.addColorStop(1,'#302f39');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const win=projection(5.9,.55);const wu=win.unit;ctx.save();ctx.translate(win.x,win.y);
    roundRect(-1.6*wu,-1.6*wu,3.35*wu,1.53*wu,8*wu,'#453a4b');const sky=ctx.createLinearGradient(0,-1.48*wu,0,-.08*wu);sky.addColorStop(0,'#7c6285');sky.addColorStop(.57,'#d58c78');sky.addColorStop(1,'#e6b486');roundRect(-1.48*wu,-1.48*wu,3.08*wu,1.3*wu,4*wu,sky);ctx.fillStyle='#ffe0aa';ctx.beginPath();ctx.arc(.63*wu,-.82*wu,.2*wu,0,Math.PI*2);ctx.fill();
    for(let i=0;i<11;i++){let bx=(-1.43+i*.29)*wu,bh=(.14+(i*37%8)/25)*wu;ctx.fillStyle=['#594d62','#625266','#514a5a'][i%3];ctx.fillRect(bx,-.18*wu-bh,.2*wu,bh);for(let j=0;j<2;j++){ctx.fillStyle='#f6d29a';ctx.fillRect(bx+(.04+j*.08)*wu,-.18*wu-bh+.06*wu,.025*wu,.035*wu)}}
    ctx.fillStyle='#403744';ctx.fillRect(-1.49*wu,-.15*wu,3.1*wu,.15*wu);ctx.fillStyle='#ae7965';ctx.fillRect(-.06*wu,-1.48*wu,.08*wu,1.3*wu);ctx.fillRect(-1.49*wu,-.82*wu,3.1*wu,.07*wu);ctx.restore();
    poly([[-.1,-.15],[11.1,-.15],[11.1,8.35],[-.1,8.35]],'#745f59','#b9997e',3);
    for(let x=0;x<11;x++)for(let y=0;y<8;y++)poly([[x,y],[x+1,y],[x+1,y+1],[x,y+1]],(x+y)%2?'#9b7969':'#a48270','#a98b78',.6);
    poly([[4.3,.8],[7.3,.8],[10.3,6.2],[5.4,6.7]],'rgba(243,175,126,.13)');
    poly([[.35,1.2],[2.65,1.2],[2.65,1.43],[.35,1.43]],'#533f3d');poly([[.48,1.37],[.62,1.37],[.62,2.4],[.48,2.4]],'#4b3b39');poly([[2.38,1.37],[2.52,1.37],[2.52,2.4],[2.38,2.4]],'#4b3b39');
    const art=projection(1.65,.85);ctx.save();ctx.translate(art.x,art.y);roundRect(-.42*art.unit,-.55*art.unit,.84*art.unit,.86*art.unit,3*art.unit,'#4e4044');roundRect(-.35*art.unit,-.48*art.unit,.7*art.unit,.72*art.unit,2*art.unit,'#dda17c');ctx.fillStyle='#f5cb91';ctx.beginPath();ctx.arc(.1*art.unit,-.13*art.unit,.19*art.unit,0,Math.PI*2);ctx.fill();ctx.restore();
    poly([[2.15,3.55],[7.25,3.55],[7.25,7.4],[2.15,7.4]],'#a76f68','#c18d78',2);poly([[2.38,3.78],[7.02,3.78],[7.02,7.18],[2.38,7.18]],'#b77e71','#d0a08a',1);for(let j=0;j<6;j++)line([2.6,4.05+j*.48],[6.8,4.05+j*.48],'rgba(237,193,157,.22)',1);
  }
  function drawWorld(){drawRoom();drawLamp();const items=[['sofa',3.3,drawSofa],['books',1.5,drawBookshelf],['window',1.1,()=>{}],['plant',3.3,()=>drawPlants(1,3.2)],['plant2',7.4,()=>drawPlants(10.3,1.1,.8)],['side',4.2,drawSideTable],['tea',4.4,drawTea],['bed',4.9,drawBed],['chair',7.2,drawChair],['player',state.player.y,()=>drawAvatar(state.player.x,state.player.y,'player',state.walk)],['companion',state.companion.y,()=>drawAvatar(state.companion.x,state.companion.y,'companion',state.walk*.7)]];items.sort((a,b)=>a[1]-b[1]).forEach(i=>i[2]());
    props.forEach(o=>{const p=projection(o.x,o.y);if(Math.hypot(o.x-state.player.x,o.y-state.player.y)<o.r+0.25){ctx.save();ctx.globalAlpha=.6+Math.sin(state.time*4)*.22;ctx.strokeStyle='#f0c995';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y-9,p.unit*.18,0,Math.PI*2);ctx.stroke();ctx.restore()}});
    if(state.emote>0){const p=projection(state.player.x,state.player.y);ctx.save();ctx.globalAlpha=Math.min(1,state.emote*2);ctx.font=`${Math.max(18,p.unit*.45)}px sans-serif`;ctx.textAlign='center';ctx.fillStyle='#f6c6a3';ctx.fillText(state.emote>0.6?'♡':'✦',p.x,p.y-p.unit*1.5);ctx.restore()}
  }
  function nearestProp(){let found=null,best=Infinity;for(const p of props){const d=Math.hypot(p.x-state.player.x,p.y-state.player.y);if(d<p.r&&d<best){best=d;found=p}}return found}
  function say(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}
  function soundNote(freq,duration=.25){if(!state.sound)return;try{const ac=state.audio||(state.audio=new (window.AudioContext||window.webkitAudioContext)());if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(.045,ac.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+duration);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+duration)}catch(_){}}
  function interact(){const p=nearestProp();if(!p){say('Wander a little closer to something to interact.');return}const first=!state.done.has(p.id);state.done.add(p.id);if(first){state.spark++;$('sparkCount').textContent=state.spark;$('progressFill').style.width=`${Math.min(100,state.spark/3*100)}%`;$('progressText').textContent=`${Math.min(state.spark,3)} of 3 moments`;soundNote(523,.22);setTimeout(()=>soundNote(659,.3),90)}else soundNote(392,.2);$('missionTitle').textContent=state.spark>=3?'A lovely evening':'Make yourself at home';$('missionSubtitle').textContent=state.spark>=3?'You made three little moments together. Keep exploring.':'One small moment at a time.';say(p.lines[Math.floor(Math.random()*p.lines.length)]);state.talk=2.3;state.emote=1.2}
  function emote(){state.emote=1.5;state.spark=Math.min(3,state.spark+(!state.done.has('emote')?1:0));state.done.add('emote');$('sparkCount').textContent=state.spark;$('progressFill').style.width=`${Math.min(100,state.spark/3*100)}%`;$('progressText').textContent=`${Math.min(state.spark,3)} of 3 moments`;say('A little friendly wave brings a smile.');soundNote(587,.28)}
  function update(dt){state.time+=dt;if(state.emote>0)state.emote=Math.max(0,state.emote-dt);const k=state.keys;let vx=(k.d||k.ArrowRight?1:0)-(k.a||k.ArrowLeft?1:0),vy=(k.s||k.ArrowDown?1:0)-(k.w||k.ArrowUp?1:0);vx+=state.joy.x;vy+=state.joy.y;const mag=Math.hypot(vx,vy);if(mag>1){vx/=mag;vy/=mag}if(mag>.04){state.player.x=clamp(state.player.x+vx*dt*2.35,.35,10.6);state.player.y=clamp(state.player.y+vy*dt*2.35,.35,7.9);state.walk+=dt*9}const d=Math.hypot(state.player.x-state.companion.x,state.player.y-state.companion.y);if(d>1.3){const speed=Math.min(dt*1.35,d-1.05);state.companion.x+=(state.player.x-state.companion.x)/d*speed;state.companion.y+=(state.player.y-state.companion.y)/d*speed}const close=nearestProp();const prompt=$('prompt');if(close){$('promptText').textContent=close.label;prompt.classList.add('visible')}else prompt.classList.remove('visible');const clockMinute=Math.floor((state.time*1.25)%60).toString().padStart(2,'0');$('clock').textContent=`8:${clockMinute} PM`}
  function frame(now){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;update(dt);ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);drawWorld();requestAnimationFrame(frame)}requestAnimationFrame(frame);
  function setJoy(e){const rect=$('joystick').getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=32;const len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max}state.joy.x=dx/max;state.joy.y=dy/max;$('joyStick').style.transform=`translate(${dx}px,${dy}px)`}
  const joy=$('joystick');joy.addEventListener('pointerdown',e=>{e.preventDefault();state.joy.active=true;joy.setPointerCapture(e.pointerId);setJoy(e)});joy.addEventListener('pointermove',e=>{if(state.joy.active)setJoy(e)});const resetJoy=()=>{state.joy.active=false;state.joy.x=state.joy.y=0;$('joyStick').style.transform='translate(0,0)'};joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
  addEventListener('keydown',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(key))e.preventDefault();state.keys[key]=true;if(key==='e'&&!e.repeat)interact();if(key===' '&&!e.repeat)emote();if(key==='Escape')$('helpModal').hidden=true});addEventListener('keyup',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;state.keys[key]=false});
  $('interactButton').addEventListener('click',interact);$('emoteButton').addEventListener('click',emote);$('cameraButton').addEventListener('click',()=>{state.camera=(state.camera+1)%views.length;state.dragAngle=0;$('viewName').textContent=views[state.camera].name;say(`Camera: ${views[state.camera].name.toLowerCase()}`)});$('zoomIn').addEventListener('click',()=>state.zoom=clamp(state.zoom+.1,.75,1.4));$('zoomOut').addEventListener('click',()=>state.zoom=clamp(state.zoom-.1,.75,1.4));
  canvas.addEventListener('pointerdown',e=>{if(e.target!==canvas)return;state.drag={x:e.clientX,y:e.clientY,lastX:e.clientX};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!state.drag)return;const dx=e.clientX-state.drag.lastX;state.dragAngle=clamp(state.dragAngle+dx*.004,-.7,.7);state.drag.lastX=e.clientX});canvas.addEventListener('pointerup',()=>state.drag=null);canvas.addEventListener('pointercancel',()=>state.drag=null);
  $('soundButton').addEventListener('click',()=>{state.sound=!state.sound;$('soundButton').classList.toggle('active',state.sound);$('soundButton').textContent=state.sound?'♫':'♩';if(state.sound){soundNote(523,.22);setTimeout(()=>soundNote(659,.3),110);say('Soft interaction sounds on.')}else say('Sound off.')});$('helpButton').addEventListener('click',()=>$('helpModal').hidden=false);$('closeHelp').addEventListener('click',()=>$('helpModal').hidden=true);$('gotIt').addEventListener('click',()=>$('helpModal').hidden=true);$('helpModal').addEventListener('click',e=>{if(e.target===$('helpModal'))$('helpModal').hidden=true});
})();

