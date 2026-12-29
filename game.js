(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const W = 1000, H = 650;
  const keys = new Set();
  const rooms = [
    {name:'LIVING ROOM',x:25,y:25,w:335,h:260,color:'#e9e9d8'},
    {name:'KITCHEN',x:365,y:25,w:275,h:260,color:'#e9efe1'},
    {name:'BEDROOM',x:645,y:25,w:330,h:260,color:'#f1e7dc'},
    {name:'BATHROOM',x:25,y:370,w:285,h:255,color:'#e2eff0'},
    {name:'DINING ROOM',x:315,y:370,w:325,h:255,color:'#f0eadc'},
    {name:'STUDY',x:645,y:370,w:330,h:255,color:'#e8e7dc'}
  ];
  // Interior partitions contain generous doorways, so every room is reachable.
  const walls = [
    {x:360,y:25,w:5,h:104},{x:360,y:195,w:5,h:90},
    {x:640,y:25,w:5,h:105},{x:640,y:198,w:5,h:87},
    {x:25,y:285,w:120,h:5},{x:220,y:285,w:260,h:5},{x:550,y:285,w:230,h:5},{x:850,y:285,w:125,h:5},
    {x:25,y:365,w:120,h:5},{x:220,y:365,w:260,h:5},{x:550,y:365,w:230,h:5},{x:850,y:365,w:125,h:5},
    {x:310,y:370,w:5,h:68},{x:310,y:525,w:5,h:100},
    {x:640,y:370,w:5,h:74},{x:640,y:530,w:5,h:95}
  ];
  const furniture = [
    {x:55,y:64,w:122,h:57,type:'sofa',color:'#87a78e'}, {x:58,y:141,w:115,h:72,type:'rug',color:'#d8bd8c'},
    {x:230,y:70,w:80,h:55,type:'table',color:'#d3aa76'}, {x:265,y:220,w:48,h:36,type:'plant',color:'#6e9a6e'},
    {x:388,y:51,w:98,h:35,type:'counter',color:'#c7a37d'}, {x:524,y:50,w:84,h:38,type:'counter',color:'#b8c5a5'},
    {x:540,y:115,w:62,h:51,type:'stove',color:'#bdc6b8'}, {x:407,y:218,w:53,h:37,type:'plant',color:'#719771'},
    {x:674,y:60,w:128,h:65,type:'bed',color:'#c58f80'}, {x:831,y:51,w:93,h:55,type:'wardrobe',color:'#b99572'},
    {x:833,y:216,w:57,h:38,type:'plant',color:'#719771'}, {x:694,y:218,w:55,h:34,type:'table',color:'#d4b28b'},
    {x:64,y:415,w:90,h:58,type:'bath',color:'#a9c8c9'}, {x:201,y:550,w:66,h:42,type:'plant',color:'#6e9a6e'},
    {x:363,y:425,w:130,h:85,type:'dining',color:'#be986d'}, {x:546,y:544,w:65,h:44,type:'plant',color:'#779772'},
    {x:677,y:428,w:110,h:62,type:'desk',color:'#b18b67'}, {x:844,y:523,w:90,h:78,type:'bookcase',color:'#a9805f'},
    {x:813,y:65,w:30,h:58,type:'plant',color:'#719771'}
  ];
  const missions = [
    {pickup:{x:270,y:170},from:'Living Room',drop:{x:570,y:204},to:'Kitchen',count:4,people:['👵🏽','👨🏽','👩🏽','🧒🏽'],quote:'“চলো চলো! আমার খুব ক্ষিদে পেয়েছে!”',by:'— Dida, probably'},
    {pickup:{x:725,y:191},from:'Bedroom',drop:{x:805,y:505},to:'Study',count:2,people:['👩🏽','👧🏽'],quote:'“দাদা, একটু আস্তে চালাও!”',by:'— The back seat critics'},
    {pickup:{x:183,y:558},from:'Bathroom',drop:{x:490,y:558},to:'Dining Room',count:1,people:['👴🏽'],quote:'“চা-টা নিয়ে যাই, কী বলো?”',by:'— Dadu, with snacks'}
  ];
  const car = {x:100,y:205,angle:-Math.PI/2,speed:0};
  let missionIndex=0, phase='pickup', carried=[], running=false, startedAt=0, elapsed=0, deliveries=0, lastTime=0, soundOn=true, honkTimer=0;
  const dialogues=['“আস্তে চালা, বাবু!”','“এই যে, এই ঘরেই নামাবি!”','“বাহ, কী সুন্দর ড্রাইভার!”','“ওই ফুলদানিটা বাঁচিয়ে!”','“চলো, চলো!”','“ঠিকঠাক চালাও কিন্তু!”'];
  const passengerEmojis=['👵🏽','👨🏽','👩🏽','🧒🏽'];
  function current(){return missions[Math.min(missionIndex,missions.length-1)];}
  function setQuote(text,by){$('quoteText').textContent=text;$('quoteBy').textContent=by||'— The Bose family';}
  function setDialogue(text){$('dialogueText').textContent=text;}
  function formatTime(s){const n=Math.floor(s);return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
  function near(point){return Math.hypot(car.x-point.x,car.y-point.y)<58;}
  function updateHUD(){
    const m=current();const target=phase==='pickup'?m.pickup:m.drop;const targetName=phase==='pickup'?m.from:m.to;
    $('passengers').textContent=carried.length;$('seatCount').textContent=`${carried.length} / 4`;
    $('seatDots').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('filled',i<carried.length));
    $('seatMeter').style.width=`${carried.length*25}%`;
    $('familyRow').innerHTML=carried.length?carried.map((p,i)=>`<span class="family-person" title="Passenger ${i+1}">${p}</span>`).join(''):'<span class="empty-seat">Your passengers will be right here.</span>';
    $('missionTitle').innerHTML=phase==='pickup'?`The family’s<br>waiting!`:`Next stop:<br>${m.to}!`;
    $('missionDescription').textContent=phase==='pickup'?`Drive to the blue circle in the ${m.from} to pick up ${m.count===1?'your passenger':`${m.count} family members`}.`:`Now take ${carried.length===1?'your passenger':'everyone'} to the ${m.to}.`;
    $('routeFrom').textContent=m.from;$('routeFromHint').textContent=phase==='pickup'?'Pick up family':'Family aboard!';$('routeTo').textContent=m.to;$('routeToHint').textContent=phase==='pickup'?'Drop off family':'Drop off family';
    document.querySelectorAll('.route-stop')[0].classList.toggle('complete',phase==='drop');
    document.querySelectorAll('.route-stop')[0].classList.toggle('active',phase==='pickup');
    document.querySelectorAll('.route-stop')[1].classList.toggle('active',phase==='drop');
    $('missionLabel').textContent=phase==='pickup'?'FAMILY PICKUP':'FAMILY DROP-OFF';
    const banner=phase==='pickup'?`Find the ${m.from}`:`To the ${m.to} we go!`;
    $('directionText').textContent=near(target)?(phase==='pickup'?'Press E to pick everyone up':'Press E to drop everyone off'):banner;
    $('directionBanner').querySelector('.direction-arrow').textContent=phase==='pickup'?'↗':'↘';
    const action=$('actionButton');const ready=near(target);action.disabled=!ready;action.classList.toggle('ready',ready);action.innerHTML=ready?`<span>◎</span> ${phase==='pickup'?'Pick up the family':'Drop off passengers'}`:`<span>◎</span> Get close to the ${phase==='pickup'?'pickup':'drop-off'}`;
    $('levelText').textContent=`DAY ${String(missionIndex+1).padStart(2,'0')}`;
  }
  function drawRoom(room){
    ctx.fillStyle=room.color;ctx.fillRect(room.x,room.y,room.w,room.h);
    // subtle floorboards
    ctx.save();ctx.beginPath();ctx.rect(room.x,room.y,room.w,room.h);ctx.clip();ctx.strokeStyle='#ffffff38';ctx.lineWidth=1;
    for(let y=room.y+15;y<room.y+room.h;y+=27){ctx.beginPath();ctx.moveTo(room.x,y);ctx.lineTo(room.x+room.w,y);ctx.stroke();}
    for(let x=room.x+30;x<room.x+room.w;x+=87){ctx.beginPath();ctx.moveTo(x,room.y);ctx.lineTo(x,room.y+room.h);ctx.stroke();}
    ctx.restore();ctx.strokeStyle='#d3d1c2';ctx.lineWidth=2;ctx.strokeRect(room.x,room.y,room.w,room.h);
    ctx.fillStyle='#849083';ctx.font='800 10px "DM Sans"';ctx.letterSpacing='1.5px';ctx.fillText(room.name,room.x+13,room.y+20);
  }
  function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function drawFurniture(f){
    ctx.save();ctx.shadowColor='#403f3020';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
    if(f.type==='plant'){
      ctx.shadowBlur=0;ctx.fillStyle='#aa8064';ctx.beginPath();ctx.moveTo(f.x+7,f.y+f.h-10);ctx.lineTo(f.x+f.w-7,f.y+f.h-10);ctx.lineTo(f.x+f.w-12,f.y+f.h);ctx.lineTo(f.x+12,f.y+f.h);ctx.fill();
      for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#68916b':'#82a67a';ctx.beginPath();ctx.ellipse(f.x+f.w/2+(i-2)*7,f.y+f.h/2-(i%2)*5,6,12,(i-2)*.24,0,Math.PI*2);ctx.fill();}ctx.restore();return;
    }
    rounded(f.x,f.y,f.w,f.h,8,f.color);ctx.shadowColor='transparent';
    if(f.type==='sofa'){rounded(f.x+7,f.y+7,f.w-14,f.h-14,6,'#a4b9a2');ctx.fillStyle='#e3e3d1';ctx.fillRect(f.x+f.w/2-1,f.y+8,2,f.h-16);}
    else if(f.type==='rug'){ctx.setLineDash([4,4]);ctx.strokeStyle='#f8eed5';ctx.lineWidth=2;ctx.strokeRect(f.x+7,f.y+7,f.w-14,f.h-14);ctx.setLineDash([]);}
    else if(f.type==='bed'){rounded(f.x+7,f.y+8,f.w-14,17,5,'#f1e4ce');ctx.fillStyle='#f9f2e7';ctx.fillRect(f.x+12,f.y+11,26,10);ctx.fillStyle='#e7c7b9';ctx.fillRect(f.x+7,f.y+35,f.w-14,22);}
    else if(f.type==='counter'){ctx.fillStyle='#efeee1';ctx.fillRect(f.x+7,f.y+6,f.w-14,6);ctx.fillStyle='#a5bba0';ctx.beginPath();ctx.arc(f.x+f.w-16,f.y+f.h/2,5,0,Math.PI*2);ctx.fill();}
    else if(f.type==='stove'){ctx.strokeStyle='#eef1e8';ctx.lineWidth=2;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(f.x+18+(i%2)*25,f.y+15+Math.floor(i/2)*21,6,0,Math.PI*2);ctx.stroke();}}
    else if(f.type==='table'||f.type==='dining'){ctx.fillStyle='#f1d8ae';if(f.type==='dining'){for(let i=0;i<4;i++){rounded(f.x+17+i%2*79,f.y+12+Math.floor(i/2)*52,29,25,5,'#dfc5a0');}}else{ctx.beginPath();ctx.arc(f.x+f.w/2,f.y+f.h/2,9,0,Math.PI*2);ctx.fill();}}
    else if(f.type==='wardrobe'||f.type==='bookcase'){ctx.strokeStyle='#e5c7a3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(f.x+f.w/2,f.y+5);ctx.lineTo(f.x+f.w/2,f.y+f.h-5);ctx.stroke();ctx.fillStyle='#f2d89e';ctx.beginPath();ctx.arc(f.x+f.w/2-5,f.y+f.h/2,2,0,7);ctx.arc(f.x+f.w/2+5,f.y+f.h/2,2,0,7);ctx.fill();}
    else if(f.type==='desk'){rounded(f.x+7,f.y+8,f.w-14,14,4,'#d7c09a');ctx.fillStyle='#f4f0e2';ctx.fillRect(f.x+17,f.y+34,30,18);ctx.fillStyle='#80917c';ctx.fillRect(f.x+56,f.y+32,20,20);}
    else if(f.type==='bath'){rounded(f.x+10,f.y+9,f.w-20,f.h-18,18,'#d8ece8');ctx.strokeStyle='#f9ffff';ctx.lineWidth=3;ctx.strokeRect(f.x+15,f.y+14,f.w-30,f.h-28);}
    ctx.restore();
  }
  function drawMarker(point,type,time){const pulse=1+Math.sin(time/230)*.11;ctx.save();ctx.translate(point.x,point.y);ctx.scale(pulse,pulse);ctx.fillStyle=type==='pickup'?'#65aaa0':'#e99a6b';ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(0,0,31,0,7);ctx.fill();ctx.globalAlpha=.36;ctx.beginPath();ctx.arc(0,0,22,0,7);ctx.fill();ctx.globalAlpha=1;ctx.beginPath();ctx.arc(0,0,14,0,7);ctx.fillStyle=type==='pickup'?'#67aaa0':'#e69467';ctx.fill();ctx.strokeStyle='#fff9ed';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='white';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(type==='pickup'?'♟':'⌂',0,1);ctx.restore();}
  function drawCar(){ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);ctx.shadowColor='#24372b55';ctx.shadowBlur=10;ctx.shadowOffsetY=5;
    // wheels
    ctx.fillStyle='#39453d';rounded(-16,-18,8,15,3,'#39453d');rounded(8,-18,8,15,3,'#39453d');rounded(-16,7,8,15,3,'#39453d');rounded(8,7,8,15,3,'#39453d');
    rounded(-13,-25,26,50,9,'#e98758');ctx.shadowColor='transparent';
    rounded(-9,-17,18,14,5,'#b9d1c6');rounded(-9,6,18,11,5,'#f6d4ad');
    ctx.fillStyle='#f8e6c6';ctx.fillRect(-10,-23,6,3);ctx.fillRect(4,-23,6,3);
    ctx.fillStyle='#f4c568';ctx.fillRect(-10,22,5,2);ctx.fillRect(5,22,5,2);
    if(carried.length){for(let i=0;i<Math.min(carried.length,4);i++){ctx.fillStyle=['#365f49','#d66d4e','#516f9a','#926a85'][i];ctx.beginPath();ctx.arc(-5+(i%2)*10,-4+Math.floor(i/2)*6,2.4,0,7);ctx.fill();}}
    ctx.restore();}
  function drawWorld(time){
    ctx.clearRect(0,0,W,H);ctx.fillStyle='#e6e2d4';ctx.fillRect(0,0,W,H);
    // outside garden border
    ctx.fillStyle='#d8e4d2';ctx.fillRect(0,0,W,650);ctx.fillStyle='#f0eee3';ctx.fillRect(12,12,976,626);
    rooms.forEach(drawRoom);
    // foyer, central hallway and connecting lanes
    ctx.fillStyle='#efe9d8';ctx.fillRect(145,286,75,79);ctx.fillRect(480,286,70,79);ctx.fillRect(780,286,70,79);
    ctx.fillStyle='#83907c';ctx.font='800 9px "DM Sans"';ctx.fillText('HALLWAY',474,327);
    // wall bands emphasize the room edges while retaining doorway gaps
    ctx.fillStyle='#d7d4c7';walls.forEach(w=>{ctx.fillRect(w.x,w.y,w.w,w.h);ctx.fillStyle='#c9c6b9';ctx.fillRect(w.x,w.y,w.w,2);ctx.fillStyle='#d7d4c7';});
    furniture.forEach(drawFurniture);
    const m=current(), target=phase==='pickup'?m.pickup:m.drop;
    drawMarker(target,phase,time);
    // small passengers waiting at pickup
    if(phase==='pickup')m.people.forEach((p,i)=>{ctx.font='17px sans-serif';ctx.textAlign='center';ctx.fillText(p,m.pickup.x-8+(i%2)*17,m.pickup.y-26+Math.floor(i/2)*12);});
    drawCar();
  }
  function blocked(x,y){const r=15;if(x<34||x>966||y<34||y>616)return true;for(const f of furniture){if(x+r>f.x&&x-r<f.x+f.w&&y+r>f.y&&y-r<f.y+f.h)return true;}for(const w of walls){if(x+r>w.x&&x-r<w.x+w.w&&y+r>w.y&&y-r<w.y+w.h)return true;}return false;}
  function doAction(){if(!running)return;const m=current(),target=phase==='pickup'?m.pickup:m.drop;if(!near(target))return;if(phase==='pickup'){carried=m.people.slice();phase='drop';setQuote(m.quote,m.by);setDialogue(['“সবাই উঠে পড়ো!”','“দারুণ! সবাই সিটবেল্ট বেঁধেছ?”','“চলো, এবার গন্তব্যে!”'][missionIndex%3]);}else{carried=[];deliveries++;missionIndex++;if(missionIndex>=missions.length){finish();return;}phase='pickup';const next=current();setQuote(next.quote,next.by);setDialogue('“এই বাড়িটা তো আস্ত একটা শহর!”');}updateHUD();}
  function finish(){running=false;$('finishOverlay').classList.remove('hidden');$('finishTime').textContent=formatTime(elapsed);$('finishDeliveries').textContent=deliveries;$('finishSummary').textContent=`${deliveries} safe drop-offs, zero grumpy passengers. Dida is very proud.`;setDialogue('“বাড়ি পৌঁছে গেলাম! বাহ!”');}
  function reset(){missionIndex=0;phase='pickup';carried=[];deliveries=0;elapsed=0;car.x=200;car.y=240;car.angle=-Math.PI/2;car.speed=0;running=true;startedAt=performance.now();lastTime=startedAt;$('finishOverlay').classList.add('hidden');$('startOverlay').classList.add('hidden');setQuote(missions[0].quote,missions[0].by);setDialogue('“আস্তে চালা, বাবু!”');updateHUD();}
  function tick(now){const dt=Math.min(.04,(now-lastTime)/1000||0);lastTime=now;if(running){elapsed=(now-startedAt)/1000;const forward=keys.has('ArrowUp')||keys.has('w')||keys.has('W'),back=keys.has('ArrowDown')||keys.has('s')||keys.has('S'),left=keys.has('ArrowLeft')||keys.has('a')||keys.has('A'),right=keys.has('ArrowRight')||keys.has('d')||keys.has('D');const steering=(left?-1:0)+(right?1:0);
      if(forward)car.speed=Math.min(155,car.speed+235*dt);else if(back)car.speed=Math.max(-85,car.speed-220*dt);else car.speed*=Math.pow(.08,dt);
      if(Math.abs(car.speed)>5)car.angle+=steering*2.35*dt*(car.speed>=0?1:-1);
      const nx=car.x+Math.cos(car.angle)*car.speed*dt,ny=car.y+Math.sin(car.angle)*car.speed*dt;
      if(!blocked(nx,car.y))car.x=nx;else car.speed*=-.2;if(!blocked(car.x,ny))car.y=ny;else car.speed*=-.2;
      $('timer').textContent=formatTime(elapsed);if(Math.random()<.0009)setDialogue(dialogues[Math.floor(Math.random()*dialogues.length)]);updateHUD();}
    drawWorld(now);requestAnimationFrame(tick);
  }
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key);if((e.key==='e'||e.key==='E'||e.key===' ')&&!e.repeat)doAction();if(e.key==='h'||e.key==='H'){setDialogue('HONK!');honkTimer=performance.now();}});
  window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>keys.clear());
  $('startButton').addEventListener('click',reset);$('replayButton').addEventListener('click',reset);$('actionButton').addEventListener('click',doAction);$('mobileAction').addEventListener('pointerdown',e=>{e.preventDefault();doAction();});
  document.querySelectorAll('.mobile-controls [data-key]').forEach(button=>{const key=button.dataset.key;button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(key);});['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,()=>keys.delete(key)));});
  $('soundButton').addEventListener('click',()=>{soundOn=!soundOn;$('soundButton').innerHTML=`♫ <span>Sound ${soundOn?'on':'off'}</span>`;if(soundOn)setDialogue('“শুনতে পাচ্ছ? ইঞ্জিন রেডি!”');});
  updateHUD();requestAnimationFrame(tick);
})();
