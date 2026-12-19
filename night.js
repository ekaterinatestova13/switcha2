// Deform the lips from the same painted frame. The nose, beard and
// pince-nez retain the original pixels throughout the line.
function makeFaceRig(sheet, centerX=407, centerY=237, tilt=.32) {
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
  const mask=texture.createRadialGradient(41,17,3,41,17,38);
  mask.addColorStop(0,'black');
  mask.addColorStop(.64,'black');
  mask.addColorStop(1,'transparent');

  return (ctx,unused,cues,frame)=>{
    if(!cues) return;
    const [opening,rounding]=mouthPose(cues,frame);
    if(opening<.025) return;
    const center=17;
    const lowerLip=1.5+opening*4.9;
    texture.clearRect(0,0,lipWidth,lipHeight);
    texture.drawImage(source,0,0);
    for(let row=8;row<28;row++){
      const delta=row-center;
      const weight=(1-easeBetween(Math.abs(delta),1,11));
      const sourceY=row-weight*lowerLip*(delta>=0?.86:-.27);
      const contraction=rounding*opening*3*weight;
      texture.drawImage(source,0,sourceY,lipWidth,1.08,contraction,row,lipWidth-2*contraction,1.09);
    }
    const core=texture.createRadialGradient(40,18,0,40,18,12+6*(1-rounding));
    core.addColorStop(0,'#1d0e0ec2');
    core.addColorStop(.7,'#2113159d');
    core.addColorStop(1,'#29131100');
    texture.save();
    texture.translate(41,17.4);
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
let catCels;

function prepareCatCels() {
  const tileWidth=lanternCat.naturalWidth/4;
  const tileHeight=lanternCat.naturalHeight/3;
  return Array.from({length:12},(_,cell)=>{
    const tile=document.createElement('canvas');
    tile.width=tileWidth;
    tile.height=tileHeight;
    const g=tile.getContext('2d',{willReadFrequently:true});
    g.drawImage(lanternCat,cell%4*tileWidth,Math.floor(cell/4)*tileHeight,tileWidth,tileHeight,0,0,tileWidth,tileHeight);
    const picture=g.getImageData(0,0,tileWidth,tileHeight);
    let low=0;
    for(let i=0;i<picture.data.length;i+=4){
      const alpha=picture.data[i+3];
      const red=picture.data[i],green=picture.data[i+1],blue=picture.data[i+2];
      if(red>160 && green<38 && blue<34) picture.data[i+3]=0;
      else picture.data[i+3]=Math.round(alpha*easeBetween(alpha,38,190));
      if(picture.data[i+3]>143) low=Math.max(low,Math.floor(i/4/tileWidth));
    }
    g.putImageData(picture,0,0);
    return {tile,low};
  });
}

function distantCat(ctx,t){
  if(!lanternCat.naturalWidth || t>11.4) return;
  catCels??=prepareCatCels();
  const loop=[0,1,2,2,5,3,4,5,0];
  const washFrames=[0,.44,.28,.16,.28,.20,.31,.32,.5];
  const travel=easeBetween(t,5.9,10.95);
  const x=306-249*travel;
  const y=243+31*travel;
  const width=39+16*travel;
  let index=0, next=0, blend=0;
  if(t>5.3) {
    const stride=(t-5.93)*(3.5+3.1*travel);
    index=t<5.94?7:8+Math.max(0,Math.floor(stride))%4;
    next=index;
  } else {
    let phase=t%washFrames.reduce((sum,part)=>sum+part,0);
    let i=0;
    while(phase>washFrames[i] && i<loop.length-1) phase-=washFrames[i++];
    index=loop[i];next=loop[(i+1)%loop.length];
    blend=easeBetween(phase/washFrames[i],.67,1);
  }
  ctx.save();
  // At the last step the first bench upright hides the cat.
  ctx.beginPath();ctx.rect(60,200,370,116);ctx.clip();
  const occlusion=1-easeBetween(travel,.94,1);
  ctx.globalAlpha=occlusion*.47;
  ctx.fillStyle='#160b14';
  ctx.beginPath();ctx.ellipse(x+3,y+1,width*.28,3.8,.06,0,2*Math.PI);ctx.fill();
  function pose(i,weight) {
    const {tile,low}=catCels[i];
    const height=width*tile.height/tile.width;
    ctx.globalAlpha=occlusion*weight;
    ctx.drawImage(tile,x-width*.5,y-height*low/tile.height,width,height);
  }
  ctx.filter='brightness(.86) saturate(.8)';
  pose(index,1);
  if(blend) pose(next,blend);
  ctx.restore();
}

function catAtCafe(ctx,t,p) {
  if(!lanternCat.naturalWidth || p<5.55) return;
  catCels??=prepareCatCels();
  const stride=easeBetween(p,5.55,6.48);
  const x=628-285*stride;
  const y=347+63*stride;
  const width=45+36*stride;
  const frame=8+Math.floor(stride*19+t*.6)%4;
  const {tile,low}=catCels[frame];
  const height=width*tile.height/tile.width;
  ctx.save();
  ctx.globalAlpha=.38;
  ctx.fillStyle='#231713';
  ctx.beginPath();ctx.ellipse(x,y+1,width*.34,3.8,.04,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
  ctx.drawImage(tile,x-width*.5,y-height*low/tile.height,width,height);
  ctx.restore();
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

function coffee(ctx,img,t,still){
  if(still) return;
  for(const [x,y] of [[353,229],[462,30],[506,40],[366,169],[676,180]]){
    lightAt(ctx,x,y,32,.19+.067*Math.sin(t*5+x)+.035*Math.sin(t*12));
  }
  ctx.save();
  ctx.clip(new Path2D('M88 306Q118 303 152 283L161 291Q132 310 111 323L90 324Z'));
  ctx.drawImage(img,Math.sin(t*1.35)*1.3,1.3*Math.sin(t*1.1),690,388);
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

const folioGrip=nightSprite('folio-grip.png');
const shelfVolumes=[
  {x:89,y:224,w:35,h:166},
  {x:125,y:229,w:35,h:166},
  {x:161,y:237,w:37,h:161}
];
function pullFolio(ctx,img,folio,t){
  if(!folio || !folioGrip.naturalWidth) return;
  const {x,y,w,h}=shelfVolumes[folio.index];
  const elapsed=t-folio.start;
  const grab=easeBetween(elapsed,.08,.54);
  const draw=easeBetween(elapsed,.54,1.3);
  const hold=easeBetween(elapsed,1.24,1.57);
  const size=164+draw*218;
  const column=folioGrip.naturalWidth/2;
  const spriteHeight=folioGrip.naturalHeight;
  const viewX=x-38+(1-grab)*382+draw*75;
  const viewY=y-23+(1-grab)*30+draw*94+hold*18;
  ctx.save();
  ctx.scale(690/img.width,388/img.height);
  ctx.fillStyle='rgba(16,7,5,'+(draw*.94)+')';
  ctx.beginPath();
  ctx.moveTo(x,y);ctx.lineTo(x+w,y+3);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h-4);
  ctx.closePath();ctx.fill();
  ctx.translate(viewX,viewY);
  ctx.rotate(-.08*draw-.035*hold);
  if(elapsed<.49 && guestHands.naturalWidth) {
    const handWidth=guestHands.naturalWidth/2;
    const handHeight=guestHands.naturalHeight*.46;
    const rightColumn=folio.role==='female'?handWidth:0;
    ctx.drawImage(guestHands,rightColumn,0,handWidth,handHeight,23,54,258,198);
  } else {
    ctx.drawImage(folioGrip,folio.role==='female'?column:0,0,column,spriteHeight,0,0,size,size*spriteHeight/column);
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
  note.querySelector('button').onclick=()=>{note.hidden=true;};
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
    const subject=key.replace(/^ask-/,'');
    const words=nightLines[subject];
    const guest=asking || key==='ouch';
    const trackKey=guest && role()==='male' ? 'male-'+key : key;
    caption.textContent='— '+(asking ? guestWords(subject) : Array.isArray(words) ? words[1] : words);
    caption.dataset.speaker=guest?(role()==='male'?'Вы · гость':'Вы · гостья'):'Антон Чехов';
    caption.classList.toggle('visitor',guest);
    const audible=sound.canNarrate();
    if(audible){
      reading.addEventListener('ended',finishLine);
      sound.readLine('assets/voices/'+trackKey+'.wav');
    }
    if(!guest) painter.speak(key,audible);
    speechTimer=setTimeout(finishLine,voiceCues[trackKey].length*1000/speechRate+(audible?950:100));
  }
  function offer(index){
    replies.replaceChildren();
    for(const key of choices()[index]){
      const b=document.createElement('button');
      b.type='button';
      b.textContent=guestWords(key);
      b.onclick=()=>{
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
    world.scratch=Math.max(now+.13,world.touch+.69);
    hint.textContent='';
    sound.purr(false);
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
      } else if(key) {
        showNote(key);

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
      for(const key of ['quiet','remember']){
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
      back.textContent='Отойти';
      back.onclick=()=>lookAt(world.look);
      objects.append(back);
    }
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
      book.onclick=()=>{
        if(openingBook) return;
        openingBook=true;
        const motion=still.matches?0:1.55;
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
    speakOnce('books');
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
    clearTimeout(bookTimer);openingBook=false;world.folio=null;
    clearTimeout(startled);
    if(world.scratch!==null && !unlocked) world.scratch=null;
    stopSpeech();
    cancelAnimationFrame(restFrame);
    world.rest=0;world.hover=false;world.look=0;world.pan=0;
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
        line('inspect',()=>offer(subject));
      }
      if(subject!==0 || answers[0]) offer(subject);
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
      item('Погладить кошку',[36,19,44,55],'cat',scratch);
      hint.textContent='Погладьте кошку';
    }else if(part===4 && subject<0){
      item('Заглянуть в записную книжку путешественника',[0,30,30,55],'sea');
      hint.textContent='Пройтись с Чеховым ↓';
    }else if(part===5){
      if(subject<0 || (answers.length===3 && !speaking)) {
        item('Присесть на скамью',[9,70,15,20],null,talkBench);
        item('Посмотреть сад',[79,62,18,22],null,()=>lookAt(2));
        item('Осмотреть террасу',[20,51,13,16],null,()=>lookAt(-2));
        item('Заглянуть в окно',[69,48,9,13],null,()=>lookAt(1));
        item('Открыть дверь за ручку',[57.5,51,8,20],null,()=>{
          if(answers.length===3) travel(16.06);
          else {note.hidden=true;travel(14.03);}
        });
        if(subject<0) hint.textContent=p<13.65?'Осмотритесь в саду ↓':'Откройте дверь или листайте ↓';
        if(p>=14.34) speakOnce('arrival');
      }
    }else if(part===6){
      item('Присесть на стул',[4,48,16,50],'chair',sit);
      item('Сторож у печи',[21,54,15,39],null,()=>sound.play('floor'));
      item('Семейные фотографии',[3,8,14,39],null,()=>{lookAt(-1);line('family');});
      item('Войти в кабинет',[44,15,23,69],null,()=>travel(17.4));
      hint.textContent='За резной дверью — кабинет ↓';
    }else if(part===7){
      if(mode==='shelf') chooseSpines();
      else item('Подойти к книжной полке',[2,10,28,69],null,shelves);
      item('Послушать часы',[39,9,13,39],null,()=>sound.play('clock-bell'));
      item('Конверт на столе',[56,67,13,11],null,()=>sound.play('paper'));
      item('Керосиновая лампа',[83,46,9,28],null,()=>line('lamp'));
      item('Посмотреть в окно',[81,9,12,29],null,()=>{lookAt(2);line('window');});
      item('Рассмотреть пейзажи',[57,7,13,37],null,()=>{lookAt(1);line('levitan');});
      hint.textContent=mode==='shelf'?'':'Рассмотрите кабинет · полка слева ↓';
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
    if(position<12.45 || position>=18.18 || event.target.closest('button,a')) return;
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
    if(!active) return;
    const value=window.scrollY/distance()-9;
    if(value<-.003){ rewind(Math.max(0,1+value/9));return; }
    const p=Math.min(limit,Math.max(0,value));
    if(p>=18.995){
      chapter(3);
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
    if(Math.abs(p-position)>.065) note.hidden=true;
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
    reset(){answers.length=0;heard.clear();unlocked=false;world.scratch=null;position=0;},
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
      clearTimeout(bookTimer);openingBook=false;world.folio=null;
      cancelAnimationFrame(restFrame);clearTimeout(startled);
      painter.show(false);
      scene.style.removeProperty('--route-length');
      window.scrollTo({top:0,behavior:'instant'});
    },
    notes(){
      if(section(position)===0 || section(position)>=5) return false;
      showNote(noteKeys[section(position)]);
      return true;
    },
    back(){
      if(!note.hidden){note.hidden=true;return true;}
      if(position<.01)return false;
      travel([0,1.3,3,5.3,6.83,7.99,8.52,10,11.27,12.95,14.04,14.5,16.05,17.45].findLast(x=>x<position-.08)??0);
      return true;
    },
    map(){rewind(.695);},
    rewind(){rewind(.92);}
  };
}
