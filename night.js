// The background stays fixed. All facial movement is in local face coordinates.
function makeFaceRig(sheet) {
  function region(x,y,w,h) {
    const tile=document.createElement('canvas');
    tile.width=w; tile.height=h;
    const c=tile.getContext('2d');
    c.translate(w/2,h/2); c.rotate(.33);
    c.drawImage(sheet,-x,-y);
    return tile;
  }
  const blink=region(836+376,158,180,76);
  const closed=region(408,244,184,158);
  const open=region(412,470+251,184,158);
  const round=region(836+404,470+252,184,158);
  function feather(tile) {
    const c=tile.getContext('2d');
    c.setTransform(tile.width/2,0,0,tile.height/2,tile.width/2,tile.height/2);
    c.globalCompositeOperation='destination-in';
    const fade=c.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(.52,'black'); fade.addColorStop(1,'transparent');
    c.fillStyle=fade;c.fillRect(-1,-1,2,2);
    c.globalCompositeOperation='source-over';c.resetTransform();
  }
  feather(blink);
  const jaw=document.createElement('canvas');
  jaw.width=184;jaw.height=158;
  const g=jaw.getContext('2d');
  // Warp rows of the painted phonemes around the top lip. Below it the
  // chin follows the jaw, above it the moustache rises with the cheeks.
  function articulate(a,o) {
    g.clearRect(0,0,184,158);
    g.drawImage(closed,0,0);
    const extension=18*a;
    g.globalAlpha=Math.min(1,a*3.6);
    for(let i=0;i<158;i++){
      const v=i-79;
      const weight=1-easeBetween(Math.abs(v),26,76);
      const u=v-extension*.32*weight;
      const gap=8+extension;
      const source=u+(26-gap)*Math.max(-1,Math.min(1,u/gap))*weight;
      const y=Math.max(0,Math.min(157,source+79));
      const muscle=1+.045*(1-a)*weight;
      g.drawImage(open,0,y,184,1,92-92*muscle,i,184*muscle,1);
      if(o>0){
        const opacity=g.globalAlpha;
        g.globalAlpha=opacity*o;
        g.drawImage(round,0,y,184,1,0,i,184,1);
        g.globalAlpha=opacity;
      }
    }
    g.globalAlpha=1;
    feather(jaw);
  }
  return (ctx,t,cues,frame)=>{
    const phase=t%4.77;
    const eyelids=easeBetween(phase,1.56,1.63)*(1-easeBetween(phase,1.69,1.78));
    function layer(tile,x,y,alpha) {
      ctx.save();
      ctx.translate(x,y); ctx.rotate(-.33);
      ctx.globalAlpha=alpha;
      ctx.drawImage(tile,-tile.width/2,-tile.height/2);
      ctx.restore();
    }
    if(eyelids) layer(blink,376,158,eyelids);
    if(!cues) return;
    const [gap,rounding]=mouthPose(cues,frame);
    if(!gap) return;
    articulate(gap,rounding);
    layer(jaw,408,244,Math.min(1,gap*5));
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

// Profile on the walk. Stretch the actual shadow between the lips and let
// displacement fall to zero before it reaches the glasses and collar.
function profileRig(img) {
  const plate=document.createElement('canvas'), patch=document.createElement('canvas');
  plate.width=patch.width=146;
  plate.height=patch.height=150;
  const src=plate.getContext('2d'), pen=patch.getContext('2d');
  src.translate(73,57);
  src.rotate(.344);
  src.drawImage(img,-1049,-357);
  pen.setTransform(73,0,0,75,73,75);
  const mask=pen.createRadialGradient(0,0,.26,0,0,1);
  mask.addColorStop(0,'black');
  mask.addColorStop(1,'transparent');
  pen.resetTransform();
  return (ctx,cues,frame)=>{
    if(!cues) return;
    const [gap,rounded]=mouthPose(cues,frame);
    if(!gap) return;
    pen.clearRect(0,0,146,150);
    for(let i=0;i<150;i++){
      const v=i-57, k=1-easeBetween(Math.abs(v),8,65);
      const u=v-6*gap*k;
      const shift=gap*8*k*Math.max(-1,Math.min(1,u/(2+8*gap)));
      const inset=6*k*gap*rounded;
      pen.drawImage(plate,0,57+u-shift,146,1,inset*.6,i,146-inset*2,1);
    }
    pen.globalCompositeOperation='destination-in';
    pen.fillStyle=mask;
    pen.fillRect(0,0,146,150);
    pen.globalCompositeOperation='source-over';
    ctx.save();
    ctx.scale(690/img.width,388/img.height);
    ctx.translate(1049,357);
    ctx.rotate(-.344);
    ctx.drawImage(patch,-73,-57);
    ctx.restore();
  };
}

function nightSprite(file) {
  const img=new Image();
  img.src='assets/'+file;
  return img;
}
const nightSprites={
  cat:nightSprite('paw.png'),hand:nightSprite('touch.png'),walk:nightSprite('walkers.png')
};
let walkers;
function walkingFrames(img) {
  const tile=document.createElement('canvas');
  tile.width=img.naturalWidth;
  tile.height=img.naturalHeight;
  const c=tile.getContext('2d');
  c.drawImage(img,0,0);
  // Remove translucent studio haze in the sprite gutter once at decode time.
  const pixels=c.getImageData(0,0,tile.width,tile.height);
  const a=pixels.data;
  for(let i=0;i<a.length;i+=4) a[i+3]*=easeBetween(a[i+3],157,247);
  c.putImageData(pixels,0,0);
  return tile;
}
function passingCouple(ctx,elapsed){
  const img=nightSprites.walk;
  if(!img.naturalWidth) return;
  walkers ??= walkingFrames(img);
  const time=elapsed*.82;
  const z=1/(1+time*.069), size=126*z;
  const x=292-150*z,y=198+106*z;
  const step=Math.floor(time*8)%8;
  const w=img.naturalWidth/4;
  const heights=[.99,.968,.927,.92,.886,.85,.793,.78];
  const h=heights[step]*w;
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle='#160f19a8';
  ctx.beginPath();ctx.ellipse(-size*.08,0,size*.35,size*.045,-.07,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.91;
  const offset=[.51,.49,.5,.5,.49,.5,.47,.47][step];
  ctx.drawImage(walkers,step%4*w,Math.floor(step/4)*w,w,h,-size*offset*w/h,-size,size*w/h,size);
  ctx.restore();
}

function encounter(ctx,p,t,world) {
  const {cat,hand}=nightSprites;
  const elapsed=world.scratch===null ? -1 : t-world.scratch;
  const arrival=easeBetween(p,7.16,7.89);
  const retreat=Math.max(easeBetween(elapsed,.38,1.46),easeBetween(p,8.05,8.59));
  const contact=world.hover || elapsed>=0;
  const approach=contact ? easeBetween(t-world.touch,0,.7) : 0;
  const jumped=easeBetween(elapsed,.18,.48);
  const x=534-163*arrival+245*retreat;
  const y=-101+275*arrival-370*retreat;
  const h=219+21*arrival;
  if(retreat<1 && cat.naturalWidth){
    ctx.save();
    ctx.translate(x+Math.sin(t*2.7)*3,y+Math.sin(t*3)*1.8);
    ctx.rotate(.045*Math.sin(t*2.2)+retreat*1.6);
    const pose=elapsed>.13 ? 3 : approach>.5 ? 2 : arrival>.86 ? 1:0;
    const w=cat.naturalWidth/2,sh=cat.naturalHeight/2;
    ctx.shadowColor='#160b08bd';ctx.shadowOffsetX=6;ctx.shadowOffsetY=10;ctx.shadowBlur=14;
    ctx.drawImage(cat,pose%2*w,Math.floor(pose/2)*sh,w,sh,-h*.5,-h*.5,h,h);
    ctx.restore();
  }
  if(!hand.naturalWidth) return;
  const reach=approach*(1-jumped);
  const sw=hand.naturalWidth,sh=hand.naturalHeight/2;
  ctx.save();
  ctx.shadowColor='#1608059c';ctx.shadowBlur=21;ctx.shadowOffsetY=22;
  if(reach>0) {
    ctx.translate(706-374*reach+14*Math.sin(t*4),235-89*reach+9*Math.cos(t*4));
    ctx.rotate(.085+.045*Math.sin(t*3));
    ctx.drawImage(hand,0,0,sw,sh*.85,0,-131,508,216);
  }
  if(elapsed>=0 && p<9.21) {
    const turn=Math.min(easeBetween(elapsed,.49,1),1-easeBetween(p,8.74,9.21));
    ctx.translate(702-429*turn,347-107*turn);
    ctx.rotate(-.08+.012*Math.sin(3*t));
    ctx.drawImage(hand,0,sh*.9,sw,sh*1.1,0,-125,463,255);
  }
  ctx.restore();
}


function coffee(ctx,img,t,still){
  if(still) return;
  for(const [x,y] of [[353,229],[400,28],[453,49],[542,31],[219,53]]){
    lightAt(ctx,x,y,43,.19+.067*Math.sin(t*5+x)+.035*Math.sin(t*12));
  }
  // The pane and guests stay registered. Move the entire chin and beard with
  // a feathered displacement, never sampling another picture of the room.
  const beat=Math.pow(Math.max(0,Math.sin(t*1.25)),.3)*(.5+.5*Math.sin(16*t));
  const sway=Math.sin(t*1.7);
  for(const [x,y,w,h,dx,dy] of [[411,159,36,26,-beat*.65,beat*1.6],[428,203,53,51,2*sway,3*sway],[240,183,44,43,-sway*1.6,-sway*2.7]]){
    for(let i=0;i<h;i++){
      const weight=Math.sin(Math.PI*i/h)**2;
      ctx.drawImage(img,(x+dx*weight)*img.width/690,(y+i+dy*weight)*img.height/388,w*img.width/690,img.height/388,x,y+i,w,1.08);
    }
  }
  for(let i=0;i<13;i++){
    const f=(t*.33+i/13)%1;
    const u=271+Math.sin(7*f+t)*5*f;
    lightAt(ctx,u,190-f*31,3+6*f,.036*Math.sin(Math.PI*f));
  }
}

function gardenDoor(ctx,img,hall,p,t,world,still){
  const open=easeBetween(p,14.55,15.14);
  if(open && hall.naturalWidth){
    const x=400,y=181,w=42,h=88;
    ctx.save();
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.drawImage(hall,hall.width*.35,0,hall.width*.27,hall.height,x,y,w,h);
    ctx.translate(x,y);
    ctx.transform(1-open*.94,open*.34,0,1,0,0);
    ctx.drawImage(img,x*img.width/690,y*img.height/388,w*img.width/690,h*img.height/388,0,0,w,h);
    ctx.restore();
    lightAt(ctx,436,230,47,.23*open);
  }
  if(world.peek && hall.naturalWidth){
    ctx.save();
    ctx.beginPath();ctx.arc(506,210,17,Math.PI,0);ctx.lineTo(523,225);ctx.lineTo(489,225);ctx.closePath();
    ctx.clip();ctx.drawImage(hall,473,189,65,38);ctx.restore();
    lightAt(ctx,506,210,35,.29);
  }
  if(still) return;
  for(let i=0;i<12;i++){
    const f=.5+.5*Math.sin(t*1.6+i*3.1);
    lightAt(ctx,32+(i*107)%654+Math.sin(t*.8+i)*12,264+48*Math.cos(t*.56+i*8),3.3,f*.52);
  }
}

function studyLife(ctx,img,t){
  const slide=Math.sin(t*Math.PI)*3.2;
  for(let y=116;y<161;y++){
    const x=314;
    const dx=slide*(y-116)/40;
    ctx.drawImage(img,(x-16)*img.width/690,y*img.height/388,32*img.width/690,img.height/388,x-16+dx,y,32,1.08);
  }
  ctx.save();
  ctx.translate(314.2,81.6);
  ctx.rotate(t*Math.PI/30);
  ctx.fillStyle='#673e17';ctx.fillRect(-.32,-18,.64,22);ctx.restore();
  for(let y=0;y<267;y+=2){
    const x=625+.14*y;
    const dx=4*(1+Math.sin(t*1.2+y*.01))*y/267;
    ctx.drawImage(img,x*img.width/690,y*img.height/388,(690-x)*img.width/690,2*img.height/388,x-dx,y,690-x+dx,2.1);
  }
  for(let i=0;i<7;i++) lightAt(ctx,608+i*8,145+3*Math.sin(i*12),3.7,.3+.22*Math.sin(t*2+i));
  const flicker=.35+.05*Math.sin(t*8)+.06*Math.sin(t*12);
  lightAt(ctx,594,210,17,flicker);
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


const yaltaMuseum='https://yalta-museum.ru/ru/';
const museumBio=yaltaMuseum+'biografija-ap-chehova.html';
const houseTour=yaltaMuseum+'ekspozitsija-dom-muzeja-ap-chehova.html';
const whiteDacha=yaltaMuseum+'dom-muzej-ap-chehova-v-jalte.html';
const melikhovo='https://www.culture.ru/institutes/38233/muzei-zapovednik-melikhovo';
const fieldNotes={
  sea:['Десять тысяч карточек','В 1890 году на Сахалине Чехов расспрашивал жителей и заносил ответы на карточки. Из этих наблюдений выросла книга «Остров Сахалин». В музее называют примерное число карточек — десять тысяч.',museumBio],
  cup:['Кто такой Антоша Чехонте?','В 1880 году в «Стрекозе» появился первый печатный текст Чехова. Годом раньше он поступил на медицинский факультет Московского университета. Антоша Чехонте и Человек без селезёнки — две его подписи в юмористической прессе.',museumBio],
  doctor:['Два занятия','Из письма Алексею Суворину от 11 сентября 1888 года. «Медицина — моя законная жена, а литература — любовница». Встреча у кафе и беседа с гостем придуманы для сеанса.','https://ru.wikisource.org/wiki/Письма._(1887_-_сентябрь_1888)_(Чехов)'],
  bench:['Каким был врачебный участок','Во время холерной эпидемии Чехов организовал в Мелихове два медицинских пункта. За помощью обращались жители 25 окрестных деревень и рабочие фабрики. За семь мелиховских лет Чехов построил три школы.',melikhovo],
  roses:['Сад-дилетант','«Сад будет необыкновенный», — передаёт слова Чехова музей. Заказы на растения он начал делать в ноябре 1898 года. Многие посадки делал сам. Не всё приживалось. Так и менялся первоначальный замысел.',yaltaMuseum+'publish/jarkie-tsvety-v-osennem-chehovskom-sadu.html'],
  door:['Белая дача в Аутке','9 сентября 1899 года здесь справили новоселье Чехов, его мать Евгения Яковлевна и сестра Мария Павловна. Вход нарисован по фотографии музея. Нажмите на ручку или листайте дальше.',yaltaMuseum+'istorija-doma-muzeja-ap-chehova.html'],
  window:['Заглянуть в дом','За стеклом в игре видна прихожая. На музейных фотографиях можно сравнить подлинные комнаты с нашим ночным домом. Ракурс из окна — художественное допущение.',whiteDacha],
  family:['Сестра Маша','У Чехова была одна сестра, Мария Павловна. Она сохранила обстановку комнат брата и его литературный архив. Это заметка из будущего по отношению к нашей прогулке.',yaltaMuseum+'istorija-doma-muzeja-ap-chehova.html'],
  dog:['Потерянный сторож','Музей рассказывает, как гипсовая собака, подарок поклонниц Чехова, потерялась при ремонте. Ей уже нашли замену, когда местный «зелёный патруль» обнаружил подлинник в развалинах старой постройки.',yaltaMuseum+'../userfiles/files/chteniya_chekhov_2022.pdf#page=15'],
  chair:['Минута тишины','Для столовой приобрели венские стулья. Один оказался в кабинете. За письменным столом у Чехова стояло лёгкое венское кресло. Здесь можно присесть и послушать дом.',houseTour],
  letter:['Вместо подписи','В «Осколках» и «Будильнике» Чехов печатал юмористические рассказы. Для читателей он был Антошей Чехонте, для пациентов — доктором Чеховым.',museumBio],
  essay:['Судьба рассказа','На Белой даче написана «Дама с собачкой». Наша встреча с кошкой у кафе — вольная перекличка с рассказом. Персонажи за соседними столиками вымышлены.',whiteDacha],
  clock:['Кабинет для писания','В 1900 году здесь ещё стоял стол из светлого дерева, привезённый из Мелихова. Его заменили только в 1904-м. Часы, лампа, книжный шкаф и расстановка в игре продолжают образ первого портрета.',houseTour],
  art:['Левитан в кабинете','Среди фотографий и картин в кабинете были работы Исаака Левитана, близкого друга Чехова. Пейзажи на этой иллюстрации передают атмосферу комнаты и не воспроизводят музейные полотна.',houseTour]
};

function createPromenade({scene,sound,rewind,renderStop,openCard,closeCard,shelf,chapter}){
  const find=s=>scene.querySelector(s);
  const objects=find('.night-objects'), hint=find('.night-hint'), note=find('.night-note');
  const caption=find('#shore-speech'), replies=find('.shore-replies'), menu=find('#shore-menu');
  const track=find('.shore-track'), place=document.querySelector('#episode-place');
  const reading=document.querySelector('#maya-reading');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const world={objects,hover:false,touch:0,scratch:null,rest:0,peek:false};
  const painter=createCoastPainter(find('.promenade-art'),world);
  let active=false, position=0, limit=8, zone='', moving, speechTimer, restFrame, startled;
  let landing=false, lastStep=0, lastSound=0, unlocked=false, speaking=false;
  const answers=[];
  const stops=[8,10.22,12.06,14.04,19];
  const panels=['Набережная','У окна кафе','Кошка у террасы','Встреча','Вдоль моря','Сад Белой дачи','Прихожая','Кабинет'];
  const choices=()=>[
    ['doctor','paw','writer'],
    answers[0]==='doctor'?['village','two']:answers[0]==='writer'?['two','island']:['village','island'],
    answers[1]==='village'?['schools','garden']:answers[1]==='island'?['garden','letter']:['book','letter']
  ];
  const section=p=>p<4.48?0:p<6.48?1:p<7.18?0:p<9.28?2:p<10.6?3:p<12.45?4:p<15.55?5:p<17?6:7;
  const noteKeys=['sea','cup','doctor','doctor','sea','roses','family','clock'];
  function showNote(key){
    const [title,copy,url]=fieldNotes[key];
    note.querySelector('h3').textContent=title;
    note.querySelector('p').textContent=copy;
    note.querySelector('a').href=url;
    note.classList.toggle('at-right',['bench','family','dog','chair'].includes(key));
    note.hidden=false;
  }
  note.querySelector('button').onclick=()=>{note.hidden=true;world.peek=false;};
  function distance(){return (scene.offsetHeight-find('.stage').offsetHeight)/(9+limit);}
  function page(p){return (9+p)*distance();}
  function extend(){
    limit=stops[unlocked ? answers.length+1 : 0];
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
    speaking=true;
    afterLine=then;
    const asking=key.startsWith('ask-');
    const words=nightLines[key.replace(/^ask-/,'')];
    const guest=asking || key==='ouch';
    caption.textContent='— '+(Array.isArray(words)?words[asking?0:1]:words);
    caption.classList.toggle('visitor',guest);
    const audible=sound.canNarrate();
    if(audible){
      reading.addEventListener('ended',finishLine);
      sound.readLine('assets/voices/'+key+'.wav');
    }
    if(!guest) painter.speak(key,audible);
    speechTimer=setTimeout(finishLine,voiceCues[key].length*1000/speechRate+(audible?950:100));
  }
  function offer(index){
    replies.replaceChildren();
    for(const key of choices()[index]){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=nightLines[key][0];
      b.onclick=()=>{
        answers.length=index;
        answers.push(key);
        extend();
        hint.textContent='';
        replies.replaceChildren();
        const finish=()=>{
          extend();
          if(index===2) {
            item('О Белой даче',[57,45,8,15],'door');
            item('Открыть дверь за ручку',[56.5,60,10,12],'door',()=>travel(16.06));
          }
          hint.textContent=index===0?'Пройтись вместе ↓':index===1?'В сад ↓':'К крыльцу ↓';
        };
        if(index===2) objects.replaceChildren();
        // A guest can scroll back even while a reply is playing.
        line('ask-'+key,()=>line(key,finish));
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
    world.scratch=Math.max(now,world.touch+.65);
    hint.textContent='';
    sound.purr(false);
    painter.move(position,landing);
    const token=world.scratch;
    startled=setTimeout(()=>{
      if(!active || token!==world.scratch) return;
      sound.play('paper');
      line('ouch');
      unlocked=true;
      extend();
      objects.replaceChildren();
      travel(8.49);
    },(token-now+.19)*1000);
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
      } else if(key) {
        showNote(key);
        if(key==='window') world.peek=true;
      }
    }
    b.onpointerenter=enter;
    b.onfocus=enter;
    b.onpointerleave=()=>{
      if(key==='cat' && world.scratch===null){world.hover=false;sound.purr(false);}
    };
    b.onclick=()=>{enter();act?.();};
    objects.append(b);
  }
  function shelves(){
    note.hidden=true;
    sound.play('paper');
    travel(19);
  }


  function arrange(p){
    const part=section(p);
    const subject=part===3 && p>=9.61 ? 0 : part===4 && p>=11.68 ? 1 : part===5 && p>=13.65 && p<14.34 ? 2 : -1;
    const mode=subject>=0?'talk'+subject:p>=14.34&&part===5?'door':part===2&&p>=7.74?'cat':part===7&&p>=18.18?'shelf':p>=6.48&&part===0?'return':String(part);
    if(mode==='0') {
      const station=p<.8?0:p<1.6?1:2;
      if(world.station!==station){world.station=station;renderStop(station);}
    }
    if(mode===zone) return;
    zone=mode;
    clearTimeout(startled);
    if(world.scratch!==null && !unlocked) world.scratch=null;
    stopSpeech();
    cancelAnimationFrame(restFrame);
    world.rest=0;world.peek=false;world.hover=false;
    sound.purr(false);
    painter.speak(null);
    caption.textContent='';
    replies.replaceChildren();
    closeCard();
    note.hidden=true;
    objects.replaceChildren();
    chapter(part<5?0:part<7?1:2);
    place.textContent=panels[part];
    caption.parentElement.classList.toggle('conversation',subject>=0);
    caption.parentElement.classList.toggle('in-garden',subject===2);
    hint.textContent='';
    menu.hidden=part>=2;
    if(subject>=0){
      if(answers[subject]){
        caption.classList.remove('visitor');
        caption.textContent='— '+nightLines[answers[subject]][1];
        hint.textContent='Листайте дальше ↓';
      }else if(subject===0){
        line('inspect');
      }
      offer(subject);
    }
    if(part===0 && mode!=='return'){
      item('Остров Сахалин',[70,43,29,25],'sea');
      hint.textContent='Вдоль моря ↓';
    }else if(part===1){
      item('Подписи Чехова',[55,27,22,44],'cup');
      hint.textContent='Под окном кто-то мурлычет… ↓';
    }else if(mode==='return'){
      hint.textContent='Что-то мягкое коснулось ботинка… ↓';
    }else if(mode==='cat' && !unlocked){
      item('Погладить кошку',[38,19,32,55],'cat',scratch);
      hint.textContent='Погладьте кошку';
    }else if(part===4 && subject<0){
      item('Заглянуть в записную книжку путешественника',[0,30,30,55],'sea');
      hint.textContent='Пройтись с Чеховым ↓';
    }else if(part===5){
      if(subject<0 || (answers.length===3 && !speaking)) {
        item('Присесть на скамью',[9,70,15,20],'bench',sit);
        item('Что растёт в саду',[74,57,22,30],'roses');
        item('Заглянуть в окно',[69,48,9,13],'window',()=>{world.peek=true;});
        item('О Белой даче',[57,45,8,15],'door');
        item('Открыть дверь за ручку',[56.5,60,10,12],'door',()=>{
          if(answers.length===3) travel(16.06);
          else {note.hidden=true;travel(14.03);}
        });
        if(subject<0) hint.textContent=p<13.65?'Осмотритесь в саду ↓':'Откройте дверь или листайте ↓';
      }
    }else if(part===6){
      item('Присесть на стул',[4,48,16,50],'chair',sit);
      item('Сторож у печи',[21,54,15,39],'dog');
      item('Семейные фотографии',[9,8,12,36],'family');
      item('Войти в кабинет',[44,15,23,69],null,()=>travel(17.4));
      hint.textContent='За резной дверью — кабинет ↓';
    }else if(part===7){
      item('Книжная полка',[2,10,34,72],null,shelves);
      item('Часы с маятником',[39,9,13,39],'clock',()=>sound.play('clock-bell'));
      item('Конверт на столе',[56,67,13,11],'letter',()=>sound.play('paper'));
      item('Ночные огни Ялты',[79,9,16,34],'essay',()=>sound.play('wind'));
      item('Пейзажи на стене',[57,7,13,37],'art');
      hint.textContent='Рассмотрите предметы или подойдите к книгам ↓';
    }
    sound.locate(part>=6?'study':part===5?'outside':'coast');
  }
  function display(p){
    position=p;
    arrange(p);
    track.style.transform='scaleX('+p/19+')';
    painter.move(p,landing);
  }
  function scroll(){
    if(!active) return;
    const value=window.scrollY/distance()-9;
    if(value<-.003){ rewind(Math.max(0,1+value/9));return; }
    const p=Math.min(limit,Math.max(0,value));
    if(p>=18.995){
      position=17.73;
      chapter(3);
      shelf();
      return;
    }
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
    if(Math.abs(p-position)>.065) {note.hidden=true;world.peek=false;}
    if(p<7.74 && unlocked) {
      world.scratch=null;unlocked=false;answers.length=0;extend();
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
    reset(){answers.length=0;unlocked=false;world.scratch=null;position=0;},
    enter(resume){
      if(!resume) this.reset();
      extend();
      active=true;landing=false;zone='';
      world.station=-1;renderStop(0);
      display(resume?position:0);
      window.scrollTo({top:page(position),behavior:'instant'});
      painter.show(true);
    },
    leave(){
      if(!active)return;
      active=false;stopTravel();stopSpeech();sound.purr(false);
      cancelAnimationFrame(restFrame);clearTimeout(startled);
      painter.show(false);
      scene.style.removeProperty('--route-length');
      window.scrollTo({top:0,behavior:'instant'});
    },
    notes(){
      if(section(position)===0) return false;
      showNote(noteKeys[section(position)]);
      return true;
    },
    back(){
      if(!note.hidden){note.hidden=true;world.peek=false;return true;}
      if(position<.01)return false;
      travel([0,1.3,3,5.3,6.83,7.99,8.52,10,11.27,12.95,14.04,14.5,16.05,17.45].findLast(x=>x<position-.08)??0);
      return true;
    },
    map(){rewind(.695);},
    rewind(){rewind(.92);}
  };
}
