// Deform the lips from the same painted frame. The nose, beard and
// pince-nez retain the original pixels throughout the line.
function makeFaceRig(sheet, centerX=407, centerY=241, tilt=.365) {
  const lipWidth=82, lipHeight=36;
  const source=document.createElement('canvas');
  const patch=document.createElement('canvas');
  source.width=patch.width=lipWidth;
  source.height=patch.height=lipHeight;
  const original=source.getContext('2d');
  const texture=patch.getContext('2d');
  original.translate(lipWidth/2,lipHeight/2);
  original.rotate(tilt);
  original.drawImage(sheet,-centerX,-centerY);
  const mask=texture.createRadialGradient(41,17,3,41,17,29);
  mask.addColorStop(0,'black');
  mask.addColorStop(.64,'black');
  mask.addColorStop(1,'transparent');

  return (ctx,unused,cues,frame)=>{
    if(!cues) return;
    const [opening,rounding]=mouthPose(cues,frame);
    if(opening<.025) return;
    const center=17;
    const lowerLip=opening*4.8;
    texture.clearRect(0,0,lipWidth,lipHeight);
    texture.drawImage(source,0,0);
    for(let row=8;row<28;row++){
      const delta=row-center;
      const weight=(1-easeBetween(Math.abs(delta),1,11));
      const sourceY=delta<0?row:Math.max(center,row-weight*lowerLip);
      const contraction=rounding*opening*1.4*weight;
      texture.drawImage(source,0,sourceY,lipWidth,1.08,contraction,row,lipWidth-2*contraction,1.09);
    }
    const core=texture.createRadialGradient(41,19,0,41,19,12+6*(1-rounding));
    core.addColorStop(0,'#1d0e0ec2');
    core.addColorStop(.7,'#2113159d');
    core.addColorStop(1,'#29131100');
    texture.save();
    texture.translate(41,18.3);
    texture.scale(1,.17+opening*.19);
    texture.translate(-41,-17.4);
    texture.globalAlpha=opening;
    texture.fillStyle=core;
    texture.fillRect(13,0,55,36);
    texture.restore();
    texture.globalCompositeOperation='destination-in';
    texture.fillStyle=mask;
    texture.fillRect(0,0,lipWidth,lipHeight);
    texture.globalCompositeOperation='source-over';
    ctx.save();
    ctx.translate(centerX,centerY);
    ctx.rotate(-tilt);
    ctx.drawImage(patch,-lipWidth/2,-lipHeight/2);
    ctx.restore();
  };
}

function mouthPose(cues,frame) {
    let a=0, o=0;
    for(let i=Math.floor(frame)-2;i<=Math.ceil(frame)+2;i++){
      const v=cues[i]||0, w=Math.max(0,1-Math.abs(i-frame)/2.3);
      a+=Math.abs(v)*w;
      if(v<0) o+=Math.abs(v)*w;
    }
    if(a<1.6) return [0,0];
    const gap=Math.min(.91,(a-1)/22);
    return [gap,o/a];
}

function nightSprite(file) {
  const img=new Image();
  img.src='assets/'+file;
  return img;
}
const guestHands=nightSprite('guest-hands.png');

const lanternCat=nightSprite('cat-lantern.png');
const stride=nightSprite('stride.webp');
let catCels, strideCels;

function prepareCatCels(sheet=lanternCat) {
  const tileWidth=sheet.naturalWidth/4;
  const tileHeight=sheet===stride?326:sheet.naturalHeight/3;
  return Array.from({length:12},(_,cell)=>{
    const tile=document.createElement('canvas');
    tile.width=tileWidth;
    tile.height=tileHeight;
    const g=tile.getContext('2d',{willReadFrequently:true});
    g.drawImage(sheet,cell%4*tileWidth,Math.floor(cell/4)*tileHeight,tileWidth,tileHeight,0,0,tileWidth,tileHeight);
    const picture=g.getImageData(0,0,tileWidth,tileHeight);
    let low=0;
    for(let i=0;i<picture.data.length;i+=4){
      const alpha=picture.data[i+3];
      const red=picture.data[i],green=picture.data[i+1],blue=picture.data[i+2];
      if(sheet===stride){
        // Attenuate the pale translucent matte outside the painted fur.
        picture.data[i+3]=255*(1-easeBetween(green,169,194))*easeBetween(alpha,80,164);
      }else if(red>160 && green<38 && blue<34) picture.data[i+3]=0;
      else picture.data[i+3]=Math.round(alpha*easeBetween(alpha,38,190));
      if(picture.data[i+3]>143) low=Math.max(low,Math.floor(i/4/tileWidth));
    }
    g.putImageData(picture,0,0);
    return {tile,low};
  });
}

function paintCat(ctx,frame,x,y,width,light){
  const {tile,low}=frame>=12?strideCels[frame-12]:catCels[frame];
  const height=width*tile.height/tile.width;
  ctx.save();
  ctx.translate(x,y);
  ctx.save();
  ctx.scale(width*.53,width*.095);
  const shade=ctx.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#160d18bd');shade.addColorStop(.52,'#1b112354');shade.addColorStop(1,'#150c1200');
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  ctx.filter='brightness('+light+') saturate(.62) hue-rotate(-12deg)';
  ctx.drawImage(tile,-width/2,-height*low/tile.height,width,height);
  ctx.restore();
}

function distantCat(ctx,t,world){
  if(!lanternCat.naturalWidth) return;
  catCels??=prepareCatCels();
  world.entered??=t;
  const enter=world.flee!=null || matchMedia('(prefers-reduced-motion: reduce)').matches?1:easeBetween(t-world.entered,.24,2.4);
  const elapsed=world.flee==null?-1:t-world.flee;
  const u=Math.max(0,Math.min(1,(elapsed-.46)/6.7));
  const run=easeBetween(u,0,1);
  const x=388-50*enter-277*run;
  const y=251+10*enter+17*Math.sin(run*Math.PI*.85)-1*run;
  const width=23+4*enter+5*run;
  const wash=[0,0,0,1,1,2,2,5,2,2,5,2,2,5,2,3,3,4,5,2,1,0];
  const walk=enter<1||u>0&&u<1;
  if(stride.naturalWidth)strideCels??=prepareCatCels(stride);
  const cycle=(388-x)*.45;
  const frame=walk?(strideCels?12+Math.floor(cycle)%12:8+Math.floor(cycle/3)%4):elapsed<0?wash[Math.floor(t*3)%wash.length]:u>=1?6:7;
  ctx.save();
  ctx.clip(new Path2D('M0 0H690V388H0Z M372 205H417V303H378L372 280Z M0 0H130V232L120 244L75 266L73 293L68 293L68 268L29 261L22 298H14V264H0Z M111 247L117 243L124 269H120Z'),'evenodd');
  const light=(.61+.28*enter)*(.46+.54*(1-easeBetween(run,.12,.87)))*(walk?.78:1);
  paintCat(ctx,frame,x,y+(walk?.35*Math.sin(cycle*Math.PI/3):0),width*(walk?1.32:1),light);
  ctx.restore();
}

const streetAnimals=nightSprite('animals.webp');
function streetCel(ctx,n,x,y,w,brightness=1,flip=false){
  if(!streetAnimals.naturalWidth)return;
  const d=streetAnimals.width/4;
  ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
  ctx.scale(1,.17);
  const sh=ctx.createRadialGradient(0,0,0,0,0,w*.45);
  sh.addColorStop(0,'#1a0b17bc');sh.addColorStop(1,'#18091500');
  ctx.fillStyle=sh;ctx.fillRect(-w/2,-w/2,w,w);ctx.scale(1,1/.17);
  ctx.filter='brightness('+brightness+') sepia(.24) saturate(.79)';
  const bottom=n<8?.986:n<12?.827:.82;
  ctx.drawImage(streetAnimals,n%4*d+1,Math.floor(n/4)*d+1,d-2,d-2,-w/2,-w*bottom,w,w);
  ctx.restore();
}
function catAtCafe(ctx,t,p) {
  if(p<5.12) return;
  const f=easeBetween(p,5.12,6.45);
  const x=561+71*Math.sin(f*2.15);
  ctx.save();
  ctx.clip(new Path2D('M591 230L577 264L581 288L592 332L584 354L584 388H690V230Z'));
  streetCel(ctx,Math.floor(f*34)%8,x,266+122*f,46+81*f,.68+.23*f);
  ctx.restore();
}
const wings=nightSprite('pigeon-takeoff.png');
function pigeons(ctx,t,world,still){
  for(const [x,y,delay,w] of [[70,250,0,23],[84,272,3.8,25]]){
    const elapsed=world.takeoff==null?-1:t-world.takeoff-delay*.054;
    if(elapsed>1.95 || (still&&elapsed>=0)) continue;
    const cycle=((still?0:t-Math.max(0,elapsed))+delay)%15, flip=cycle>7.5;
    const phase=cycle%7.5;
    const travel=easeBetween(phase,.25,3);
    const step=Math.floor(travel*21);
    const peck=[11,12,13,13,14,15,8,8,8];
    const pose=phase<3?8+step%4:peck[Math.floor((phase-3)*6)%peck.length];
    const cx=x+(flip?1-travel:travel)*13;
    if(elapsed<0){
      streetCel(ctx,pose,cx,y+.38*Math.sin(step*1.6),w,.76,flip);
      continue;
    }
    const u=elapsed, size=w*(1.12+.32*Math.sin(u*2.7));
    const dx=cx-30*u-(37-delay*3)*u*u,dy=y-8-100*u-56*u*u;
    if(!wings.naturalWidth){streetCel(ctx,9,dx,dy,w,.73,true);continue;}
    const cell=wings.naturalWidth/4, frame=Math.floor(60*u)%16;
    ctx.save();ctx.translate(dx,dy);ctx.rotate(.37);
    ctx.filter='brightness(.79) sepia(.24)';
    ctx.drawImage(wings,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,-size*.5,-size*[.65,.58,.47,.47][Math.floor(frame/4)],size,size);
    ctx.restore();
  }
}

function encounter(ctx,p,t,world) {
  const img=guestHands;
  if(!img.naturalWidth) return;
  const female=document.querySelector('#opening').dataset.guestRole==='female';
  const elapsed=world.scratch===null ? -1 : t-world.scratch;
  const contact=world.hover || elapsed>=0;
  if(!contact || p>9.2) return;
  const reach=easeBetween(t-world.touch,0,.62);
  const recoil=easeBetween(elapsed,.035,.28);
  const examine=easeBetween(elapsed,.38,.95);
  const settled=examine*(1-easeBetween(p,8.86,9.2));
  const halfWidth=img.naturalWidth/2;
  const column=female?halfWidth:0;
  const split=img.naturalHeight*.46;
  const x=696-330*reach+186*recoil-210*settled;
  const y=188+easeBetween(p,7.22,7.95)*10+34*recoil-18*settled;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.05+.035*Math.sin(t*5)*(1-recoil)-.11*recoil);
  ctx.shadowColor='#1608059c';ctx.shadowBlur=17;ctx.shadowOffsetY=16;
  if(elapsed<.24) ctx.drawImage(img,column,0,halfWidth,split,0,-148,384,257);
  else ctx.drawImage(img,column,split,halfWidth,img.naturalHeight-split,0,-100,398,326);
  ctx.restore();
}

function coffee(ctx,img,t,still,world){
  pigeons(ctx,t,world,still);
  if(still)return;
  for(const [x,y,r] of [[353,226,34],[468,31,34],[513,35,32],[365,160,20],[678,177,22],[346,65,21],[369,65,19],[534,80,17],[565,77,18],[636,67,23],[617,124,18],[295,84,12],[315,86,13]]){
    const pulse=.33+.106*Math.sin(t*5+x)+.063*Math.sin(t*11+y);
    lightAt(ctx,x,y,r,pulse);lightAt(ctx,x,y,r*.2,pulse*.78);
  }
  // The plume bends from the rose on the brim. The dress stays still.
  ctx.save();
  ctx.clip(new Path2D('M213 115Q183 80 157 107Q166 101 176 104Q155 109 155 119Q164 114 173 116Q154 122 163 136L179 131L205 121Z'));
  ctx.translate(209,116);ctx.rotate(.013*Math.sin(t*2.4)+.007*Math.sin(t*3.1));
  ctx.drawImage(img,-209,-116,690,388);
  ctx.restore();
  for(let i=0;i<11;i++){
    const f=(t*.33+i/11)%1;
    lightAt(ctx,273+Math.sin(7*f+t)*5*f,187-f*28,3+6*f,.036*Math.sin(Math.PI*f));
  }
}

function gardenDoor(ctx,img,hall,p,t,world,still){
  const swing=easeBetween(p,14.53,15.23)*1.51;
  // Dim the old spill on the porch while leaving the painted stone intact.
  ctx.save();
  ctx.globalCompositeOperation='multiply';
  const twilight=ctx.createRadialGradient(421,191,0,421,191,64);
  twilight.addColorStop(0,'#a4a0b7ad');
  twilight.addColorStop(1,'#c6c8e900');
  ctx.fillStyle=twilight;
  ctx.fillRect(356,126,130,130);
  ctx.restore();
  if(swing && hall.naturalWidth){
    // Left leaf only. The right leaf and both railings stay on the painted plate.
    ctx.save();
    ctx.scale(690/1672,388/941);
    const x=975, y=479, width=51, height=173;
    ctx.beginPath();
    ctx.rect(x,y,width,height);
    ctx.clip();
    ctx.fillStyle='#190f0c';
    ctx.fillRect(x,y,width,height);
    ctx.globalAlpha=.6;
    ctx.drawImage(hall,hall.width*.40,0,hall.width*.19,hall.height,x,y,width,height);
    ctx.globalAlpha=1;
    const front=Math.max(2,width*Math.cos(swing));
    const recede=11*Math.sin(swing);
    for(let column=0;column<width;column++){
      const u=column/width;
      const offset=front*u;
      ctx.drawImage(img,x+column,y,1.15,height,x+offset,y+recede*u,front/width+.45,height-2*recede*u);
    }
    const edge=x+front;
    const thickness=4.5*Math.sin(swing);
    const oak=ctx.createLinearGradient(edge,0,edge+thickness,0);
    oak.addColorStop(0,'#382113'); oak.addColorStop(.72,'#785237'); oak.addColorStop(1,'#332014');
    ctx.fillStyle=oak;
    ctx.beginPath();
    ctx.moveTo(edge,y+recede);ctx.lineTo(edge+thickness,y+recede+1);
    ctx.lineTo(edge+thickness,y+height-recede-1);ctx.lineTo(edge,y+height-recede);
    ctx.closePath();ctx.fill();
    ctx.restore();
  }
  if(world.look===1 && hall.naturalWidth){
    ctx.save();
    ctx.beginPath();ctx.arc(506,210,17,Math.PI,0);ctx.lineTo(523,225);ctx.lineTo(489,225);ctx.closePath();
    ctx.clip();ctx.drawImage(hall,490,214,317,260,488,194,36,32);ctx.restore();
    lightAt(ctx,506,210,35,.29);
  }
  if(still) return;
  // The chosen shapes sit well inside the hanging cedar tips.
  ctx.save();
  ctx.clip(cedarTips);
  ctx.drawImage(img,.6*Math.sin(t*1.17),1.1*Math.sin(t*1.25),690,388);
  ctx.restore();
  for(let i=0;i<12;i++){
    const f=.5+.5*Math.sin(t*1.6+i*3.1);
    lightAt(ctx,32+(i*107)%654+Math.sin(t*.8+i)*12,264+48*Math.cos(t*.56+i*8),3.3,f*.52);
  }
}

const cedarTips=new Path2D(
  'M139 190Q180 194 219 199L209 208L183 207L165 202Z M246 198L307 190L320 194L285 204L260 208Z'
);
const originalClock=nightSprite('studyroom.jpg');
const pendulumShape=new Path2D(
  'M755 262H767V307L770 311V331C780 334 786 343 786 355C786 369 775 380 762 380C747 380 737 369 737 355C737 344 743 334 753 331V308L755 305Z'
);
function studyPendulum(ctx,t){
  if(!originalClock.naturalWidth) return;
  ctx.save();
  ctx.scale(690/1672,388/941);
  ctx.translate(761,264);
  ctx.rotate(.075*Math.sin(t*Math.PI));
  ctx.translate(-761,-264);
  ctx.clip(pendulumShape);
  ctx.drawImage(originalClock,737,262,49,118,737,262,49,118);
  ctx.restore();
}

function studyLife(ctx,img,t){
  studyPendulum(ctx,t);
  // Only cloth pixels are sampled here. Timber, water and the view are fixed.
  const lace=new Path2D('M624 0H690V276H666L667 242L672 208L675 175L676 147L666 118L653 89L642 61L627 27Z');
  ctx.save();ctx.clip(lace);
  ctx.drawImage(img,-1.15*(1+Math.sin(t*1.35)),0,690,388);
  ctx.restore();
  for(let i=0;i<7;i++) lightAt(ctx,608+i*8,145+3*Math.sin(i*12),3.7,.3+.22*Math.sin(t*2+i));
  const flicker=.35+.05*Math.sin(t*8)+.06*Math.sin(t*12);
  lightAt(ctx,594,210,17,flicker);
  lightAt(ctx,540,236,14,.18+.12*Math.sin(t*7.9));
  lightAt(ctx,541,277,23,.12+.07*Math.sin(t*8.6));
  lightAt(ctx,594,314,35,.29+.13*Math.sin(t*7.7));
  // A small moth follows a wandering loop near the lamp, beating its wings.
  const x=588+36*Math.sin(2*t)+14*Math.sin(4.6*t),y=169+28*Math.cos(2.6*t);
  ctx.save();ctx.translate(x,y);ctx.rotate(.8*Math.cos(2*t));
  ctx.fillStyle='#573623';ctx.fillRect(-.65,-2,1.3,4);
  for(const d of [1,-1]){
    ctx.save();ctx.scale(d*(.14+.86*Math.abs(Math.cos(t*20))),1);
    const wing=ctx.createLinearGradient(0,0,4,-2);
    wing.addColorStop(0,'#80512f');wing.addColorStop(.58,'#ecd09b');wing.addColorStop(1,'#b68c64');
    ctx.fillStyle=wing;
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(6,-6,5,-1);ctx.quadraticCurveTo(3,3,0,1);ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function createPromenade({scene,sound,rewind,renderStop,openCard,closeCard,shelf,chapter}){
  const find=s=>scene.querySelector(s);
  const objects=find('.night-objects'), hint=find('.night-hint');
  const caption=find('#shore-speech'), replies=find('.shore-replies'), menu=find('#shore-menu');
  const track=find('.shore-track'), place=document.querySelector('#episode-place');
  const reading=document.querySelector('#maya-reading');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const world={objects,hover:false,touch:0,scratch:null,rest:0,look:0,pan:0,folio:null};
  const painter=createCoastPainter(find('.promenade-art'),world);
  let active=false, position=0, limit=8, zone='', moving, speechTimer, restFrame, startled;
  let landing=false, lastStep=0, lastSound=0, unlocked=false, speaking=false;
  let openingBook=false, bookTimer;
  const answers=[];
  const heard=new Set();
  const role=()=>document.querySelector('#opening').dataset.guestRole||'male';
  const guestWords=key=>role()==='male' ? (maleGuestLines[key] ?? nightLines[key][0]) : nightLines[key][0];
  const stops=[8,10.22,12.06,14.04,19];
  const panels=['Набережная','У столиков кафе','Кошка у террасы','Встреча','Вдоль моря','Сад Белой дачи','Прихожая','Кабинет'];
  let exchange='',fromBookmark=false;
  const choices=()=>[
    ['doctor','paw','writer'], ['visit','local','wander'], ['view','garden','letter']
  ];
  const forbidden=new Set(['interrupt','print','spoiler']);
  function breakPact(key){
    const veil=document.createElement('div');
    veil.className='broken-oath';
    veil.innerHTML='<small>Договор расторгнут</small><p></p><button>Зажечь свечу снова</button>';
    veil.querySelector('p').textContent=nightLines[key][1];
    veil.querySelector('button').onclick=()=>{veil.remove();resetSession();};
    document.body.append(veil);sound.stop();
    veil.querySelector('button').focus({preventScroll:true});
  }
  const section=p=>p<4.48?0:p<6.48?1:p<7.18?0:p<9.28?2:p<10.6?3:p<12.45?4:p<15.55?5:p<17?6:7;
  function distance(){return (scene.offsetHeight-find('.stage').offsetHeight)/(9+limit);}
  function page(p){return (9+p)*distance();}
  function extend(){
    limit=fromBookmark?19:stops[unlocked ? answers.length+1 : 0];
    scene.style.setProperty('--route-length',(9+limit)*100+'svh');
  }
  function stopSpeech(){
    clearTimeout(speechTimer);
    reading.removeEventListener('ended',finishLine);
    sound.stopReading();
    painter.speak(null);
    speaking=false;
  }
  let afterLine;
  function finishLine(){
    if(!speaking) return;
    stopSpeech();
    afterLine?.();
  }
  function line(key,then){
    stopSpeech();
    speaking=true;world.voice=key;
    afterLine=then;
    const asking=key.startsWith('ask-');
    const subject=key.replace(/^ask-/,'');
    const words=nightLines[subject];
    const guest=asking || key==='ouch';
    const trackKey=guest && role()==='male' ? 'male-'+key : key;
    caption.textContent='— '+(asking ? guestWords(subject) : Array.isArray(words) ? words[1] : words);
    caption.dataset.speaker=guest?(role()==='male'?'Вы · гость':'Вы · гостья'):key==='inspect'?'Незнакомец':'Антон Чехов';
    caption.classList.toggle('visitor',guest);
    const audible=sound.canNarrate();
    if(audible){
      reading.addEventListener('ended',finishLine);
      sound.readLine('assets/voices/'+trackKey+'.wav?v=night2');
    }
    if(!guest) painter.speak(key,audible);
    speechTimer=setTimeout(finishLine,voiceCues[trackKey].length*1000/speechRate+(audible?950:100));
  }
  function offer(index,second=false){
    replies.replaceChildren();
    const list=second?['village','practice','two']:choices()[index];
    const trap=['interrupt','print','spoiler'][index];
    for(const key of second?list:[...list,trap]){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=guestWords(key);
      b.onclick=()=>{
        if(forbidden.has(key)){
          replies.replaceChildren();
          line('ask-'+key,()=>line(key,()=>breakPact(key)));
          return;
        }
        if(index===1 && !second){
          exchange=key;replies.replaceChildren();
          line('ask-'+key,()=>line(key,()=>offer(1,true)));
          return;
        }
        answers.length=index;
        answers.push(key);
        extend();
        hint.textContent='';
        replies.replaceChildren();
        const finish=()=>{
          extend();
          if(index===2) {
            item('Открыть дверь за ручку',[56.5,52,10,20],null,()=>travel(16.06));
          }
          hint.textContent=index===0?'Пройтись вместе ↓':index===1?'В сад ↓':'К крыльцу ↓';
        };
        if(index===2) objects.replaceChildren();
        // A guest can scroll back even while a reply is playing.
        line('ask-'+key,()=>line(key,index===2 && key!=='book'?()=>line('invite',finish):finish));
      };
      replies.append(b);
    }
  }
  function stopTravel(){cancelAnimationFrame(moving);}
  function travel(target){
    stopTravel();
    const from=position, begin=performance.now();
    const step=now=>{
      const f=still.matches?1:Math.min(1,(now-begin)/Math.min(2600,700+Math.abs(target-from)*780));
      window.scrollTo({top:page(from+(target-from)*easeBetween(f,0,1)),behavior:'instant'});
      if(f<1) moving=requestAnimationFrame(step);
    };
    moving=requestAnimationFrame(step);
  }
  function scratch(){
    if(world.scratch!==null) return;
    const now=performance.now()/1000;
    if(!world.hover) world.touch=now;
    const mobile=matchMedia('(pointer:coarse)').matches;
    world.scratch=Math.max(now+.13,world.touch+(mobile?1.52:.69));
    hint.textContent='';
    if(mobile) setTimeout(()=>sound.purr(false),1200);
    else sound.purr(false);
    painter.move(position,landing);
    const token=world.scratch;
    startled=setTimeout(()=>{
      if(!active || token!==world.scratch) return;
      sound.play('slap');
      line('ouch');
      unlocked=true;
      extend();
      objects.replaceChildren();
      travel(8.73);
    },(token-now+.42)*1000);
  }
  function sit(){
    const from=world.rest, end=from>.5?0:1;
    const begin=performance.now();
    sound.play('floor');
    cancelAnimationFrame(restFrame);
    function frame(t){
      const f=still.matches?1:easeBetween(t-begin,0,840);
      world.rest=from+(end-from)*f;
      painter.move(position,landing);
      if(f<1) restFrame=requestAnimationFrame(frame);
    }
    restFrame=requestAnimationFrame(frame);
  }
  function item(label,rect,key,act){
    const b=document.createElement('button');
    b.type='button'; b.className='night-target';
    b.setAttribute('aria-label',label);
    const [x,y,w,h]=rect;
    Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
    function enter(){
      if(key==='cat'){
        if(!world.hover && world.scratch===null) {
          world.hover=true;world.touch=performance.now()/1000;
          sound.purr(true);
        }
      }
    }
    b.onpointerenter=enter;
    b.onpointerleave=()=>{
      if(key==='cat' && world.scratch===null){world.hover=false;sound.purr(false);}
    };
    b.onfocus=e=>{if(e.target.matches(':focus-visible'))enter();};
    b.onclick=()=>{enter();act?.();};
    objects.append(b);
  }
  function shelves(){
    sound.play('paper');
    travel(18.86);
  }
  function speakOnce(key) {
    if(!heard.has(key) && !speaking) {
      heard.add(key);
      line(key);
    }
  }
  function talkBench(){
    sit();
    if(world.rest>.5) return;
    line('bench',()=>{
      for(const key of ['quiet','remember','third']){
        const option=document.createElement('button');
        option.textContent=guestWords(key);
        option.onclick=()=>{
          replies.replaceChildren();
          line('ask-'+key,()=>line(key));
        };
        replies.append(option);
      }
    });
  }
  function lookAt(target) {
    world.look=world.look===target?0:target;
    painter.move(position,landing);
    if(world.look===0) objects.querySelector('.look-back')?.remove();
    else if(!objects.querySelector('.look-back')){
      const back=document.createElement('button');
      back.className='look-back';
      back.type='button';
      back.textContent='К общему виду';
      back.onclick=()=>lookAt(world.look);
      objects.append(back);
    }
  }
  function examine(what){
    sound.play('paper');
    world.inspect={what,at:performance.now()/1000};
    objects.querySelector('.look-back')?.remove();
    const back=document.createElement('button');
    back.type='button';back.className='look-back';back.textContent=what==='letter'?'Отложить письмо':'В прихожую';
    back.onclick=()=>{world.inspect=null;back.remove();stopSpeech();caption.textContent='';hint.textContent='';painter.move(position,landing);};
    objects.append(back);
    objects.querySelectorAll('.night-target').forEach(button=>button.disabled=true);
    back.addEventListener('click',()=>objects.querySelectorAll('.night-target').forEach(button=>button.disabled=false));
    hint.textContent='';
    if(what==='family') line('family');
    else {
      caption.textContent='';
      setTimeout(()=>{if(world.inspect?.what==='letter')line('private',()=>{caption.textContent='';});},1550);
    }
    painter.move(position,landing);
  }
  function chooseSpines(){
    const rack=document.createElement('div');
    rack.className='cabinet-spines';
    const list=[['violin','Скрипка Ротшильда'],['dog','Дама с собачкой'],['sisters','Три сестры']];
    for(const [index,[key,title]] of list.entries()) {
      const book=document.createElement('button');
      book.type='button';
      book.title=title;
      book.setAttribute('aria-label',title);
      book.dataset.volume=key;
      if(index!==0){
        book.disabled=true;
        book.title=title+' · Скоро';
      }
      book.onclick=()=>{
        if(openingBook || index!==0) return;
        openingBook=true;hint.textContent='';objects.replaceChildren();
        const motion=still.matches?0:2.6;
        world.folio={index,role:role(),start:performance.now()/1000};
        painter.move(position,landing);
        sound.play('paper',.24);
        if(key==='violin') line('seat-'+role());
        const narration=key==='violin'?voiceCues['seat-'+role()].length/speechRate:0;
        const duration=Math.max(motion+.16,narration+.19);
        bookTimer=setTimeout(()=>{
          if(!active || !openingBook) return;
          shelf(key);
        },duration*1000);
      };
      rack.append(book);
    }
    objects.append(rack);
    hint.textContent='Достаньте «Скрипку Ротшильда» с полки';speakOnce('books');
  }

  function arrange(p){
    const part=section(p);
    const subject=part===3 && p>=9.61 ? 0 : part===4 && p>=11.68 ? 1 : part===5 && p>=13.65 && p<14.34 ? 2 : -1;
    const mode=p<1.38?'lamp':subject>=0?'talk'+subject:p>=14.34&&part===5?'door':part===2&&p>=7.74?'cat':part===7&&p>=18.18?'shelf':p>=6.48&&part===0?'return':String(part);
    if(mode==='0'||mode==='lamp') {
      const station=p<.8?0:p<1.6?1:2;
      if(world.station!==station){world.station=station;renderStop(station);}
    }
    if(mode===zone){
      if(part===1)hint.textContent=p<5.12?'У столиков кафе ↓':'Кто-то вышел из-за стула… ↓';
      if(part===6 && p>16.28) speakOnce('welcome');
      return;
    }
    zone=mode;
    clearTimeout(bookTimer);openingBook=false;world.folio=null;
    clearTimeout(startled);
    if(world.scratch!==null && !unlocked) world.scratch=null;
    if(!(part===7 && zone==='7' && world.voice==='welcome')) stopSpeech();
    if((part===6 && p>16.28) || (part===7 && mode==='7')) speakOnce('welcome');
    cancelAnimationFrame(restFrame);
    world.inspect=null;world.rest=0;world.hover=false;world.look=0;world.pan=0;
    sound.purr(false);
    painter.speak(null);
    if(!speaking) caption.textContent='';
    replies.replaceChildren();
    closeCard();
    objects.replaceChildren();
    chapter(0);sound.terrace(part===1);
    sound.setAuthor(part<6?'alley':'chekhov');
    place.textContent=panels[part];
    caption.parentElement.classList.toggle('conversation',subject>=0);
    caption.parentElement.classList.toggle('in-garden',subject===2);
    hint.textContent='';
    menu.hidden=true;
    if(subject>=0){
      if(answers[subject]){
        caption.classList.remove('visitor');
        caption.textContent='— '+nightLines[answers[subject]][1];
        hint.textContent='Листайте дальше ↓';
      }else if(subject===0){
        line('inspect',()=>offer(subject));
      }
      if(subject!==0 && !answers[subject]) {
        line(subject===1?'yalta':'where',()=>offer(subject));
      }else if(answers[subject]) offer(subject,subject===1 && !!exchange);
    }
    if(part===0 && mode!=='return'){
      if(mode==='lamp' && world.flee==null){
        item('Кошка у фонаря',[46,59,6,9],null,()=>{
          world.flee=performance.now()/1000;
          objects.replaceChildren();painter.move(position,landing);
        });
      }
      hint.textContent='Вдоль моря ↓';
    }else if(part===1){
      if(world.takeoff==null)item('Вспугнуть голубей',[7,57,10,16],null,()=>{
        world.takeoff=performance.now()/1000;
        objects.replaceChildren();painter.move(position,landing);
      });
      hint.textContent=p<5.12?'У столиков кафе ↓':'Кто-то вышел из-за стула… ↓';
    }else if(mode==='return'){
      hint.textContent='Что-то мягкое коснулось ботинка… ↓';
    }else if(mode==='cat' && !unlocked){
      item('Погладить кошку',[36,19,44,55],'cat',scratch);
      hint.textContent='Погладьте кошку';
    }else if(part===4 && subject<0){

      hint.textContent='Пройтись с Чеховым ↓';
    }else if(part===5){
      if(subject<0 || ((fromBookmark||answers.length===3) && !speaking)) {
        item('Присесть на скамью',[9,70,15,20],null,talkBench);
        item('Посмотреть сад',[79,62,18,22],null,()=>lookAt(2));
        item('Осмотреть террасу',[20,51,13,16],null,()=>lookAt(-2));
        item('Заглянуть в окно',[69,48,9,13],null,()=>lookAt(1));
        item('Открыть дверь за ручку',[57.5,51,8,20],null,()=>{
          if(fromBookmark||answers.length===3) travel(16.06);
          else travel(14.03);
        });
        if(subject<0) hint.textContent=p<13.65?'Осмотритесь в саду ↓':'Откройте дверь или листайте ↓';
        if(p>=14.34) speakOnce('arrival');
      }
    }else if(part===6){
      item('Присесть на стул',[4,48,16,50],null,sit);
      item('Гипсовый мопс',[21,54,15,39],null,()=>{
        world.pan=-.16;
        line('dog',()=>{
          caption.dataset.speaker='Из истории музея';
          caption.textContent='В 1980 году мопса украли. Через полгода туристы нашли его под прошлогодними листьями у водопада Учан-Су. Сторож вернулся домой.';
        });
        painter.move(position,landing);
      });
      item('Семейные фотографии',[3,8,14,39],null,()=>examine('family'));
      item('Войти в кабинет',[44,15,23,69],null,()=>{line('welcome');heard.add('welcome');travel(17.4);});
      hint.textContent='Осмотритесь ↔　За дверью — кабинет ↓';
    }else if(part===7){
      if(mode==='shelf') {chooseSpines();return sound.locate('study');}
      item('Подойти к книжной полке',[2,10,28,69],null,shelves);
      item('Послушать часы',[39,9,13,39],null,()=>sound.play('clock-bell'));
      item('Конверт на столе',[56,67,13,11],null,()=>examine('letter'));
      item('Керосиновая лампа',[83,46,9,28],null,()=>line('lamp'));
      item('Посмотреть в окно',[81,9,12,29],null,()=>{lookAt(2);line('window');});
      item('Рассмотреть пейзажи',[57,7,13,37],null,()=>{lookAt(1);line('levitan');});
      hint.textContent='Рассмотрите кабинет · полка слева ↓';
    }
    sound.locate(part>=6?'study':part===5?'outside':'coast');
  }
  function display(p){
    position=p;
    arrange(p);
    track.style.transform='scaleX('+p/19+')';
    painter.move(p,landing);
  }
  const stage=find('#promenade');
  let drag;
  stage.addEventListener('pointerdown',event=>{
    if(position<12.45 || position>=18.18 || event.target.closest('.look-back,.shore-replies button,a')) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,pan:world.pan};
  });
  stage.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId) return;
    const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
    if(Math.abs(dx)<9 || Math.abs(dy)>Math.abs(dx)) return;
    if(!stage.hasPointerCapture(event.pointerId)) stage.setPointerCapture(event.pointerId);
    world.pan=Math.max(-.46,Math.min(.46,drag.pan-dx/stage.clientWidth));
    painter.move(position,landing);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(name,()=>{drag=undefined;});
  function scroll(){
    if(!active||document.querySelector('.broken-oath')) return;
    const value=window.scrollY/distance()-9;
    if(value<-.003){ rewind(Math.max(0,1+value/9));return; }
    const p=Math.min(limit,Math.max(0,value));

    if(Math.abs(p-position)<.001) return;
    if(landing){landing=false;closeCard();}
    const now=performance.now();
    const walking=p<2 || p>10.72 && p<14.7 || p>15.56 && p<16.9;
    if(walking && Math.abs(p-lastStep)>.19 && now-lastSound>378){
      sound.play(p>15?'floor':'footstep');lastStep=p;lastSound=now;
    }
    for(const [at,key] of [[2.3,'gull'],[4.93,'china'],[8.47,'approach'],[8.83,'approach'],[14.62,'door'],[16.45,'floor']]){
      if(p>=at && position<at && p-at<.8) sound.play(key);
    }
    if(p<7.74 && unlocked) {
      world.scratch=null;fromBookmark=false;unlocked=false;answers.length=0;extend();
    }
    display(p);
  }
  for(const name of ['wheel','touchstart','keydown','pointerdown'])window.addEventListener(name,stopTravel,{passive:true});
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',()=>{if(active) window.scrollTo({top:page(position),behavior:'instant'});});
  find('#shore-pier').onclick=()=>{
    landing=!landing;
    closeCard();
    painter.move(position,landing);
  };
  return {
    reset(){fromBookmark=false;world.entered=null;exchange='';world.flee=null;world.takeoff=null;answers.length=0;heard.clear();unlocked=false;world.scratch=null;position=0;},
    enter(resume){
      if(!resume) this.reset();
      extend();
      active=true;landing=false;zone='';
      world.station=-1;renderStop(0);
      display(resume?position:0);
      window.scrollTo({top:page(position),behavior:'instant'});
      painter.show(true);
    },
    resumeShelf(){
      this.reset();unlocked=true;fromBookmark=true;position=18.94;
    },
    leave(){
      if(!active)return;
      active=false;sound.terrace(false);stopTravel();stopSpeech();sound.purr(false);
      clearTimeout(bookTimer);openingBook=false;world.folio=null;
      cancelAnimationFrame(restFrame);clearTimeout(startled);
      painter.show(false);
      scene.style.removeProperty('--route-length');
      window.scrollTo({top:0,behavior:'instant'});
    },
    notes(){
      if(section(position)===0 || section(position)>=5) return false;
      return true;
    },
    back(){
      if(world.inspect){objects.querySelector('.look-back')?.click();return true;}
      if(position<.01)return false;
      travel([0,1.3,3,5.3,6.83,7.99,8.52,10,11.27,12.95,14.04,14.5,16.05,17.45].findLast(x=>x<position-.08)??0);
      return true;
    },
    map(){rewind(.695);},
    rewind(){rewind(.92);}
  };
}
