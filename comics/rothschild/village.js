
const find = selector => document.querySelector(selector);
const screen = find('.screen');
const scenery=find('.scenery');
const landscape=find('.landscape');
const oldPage=find('.page-opening');
const spread=find('.paper-spread');
const ink=find('.book-ink');
const picture=find('.book-picture');
const telling=find('.telling');
const objectWhisper=find('.object-whisper');
const room=find('.details-room');
const role=new URLSearchParams(location.search).get('role')==='female'?'female':'male';
document.documentElement.dataset.role=role;
const openingLength=1.44;
const readingPlace='svecha-wayfarer-place-'+role;
const places={
  lane:'village-lane',workroom:'village-workroom',wedding:'village-wedding-room',
  bedside:'village-bedside',clinic:'village-clinic',river:'village-riverbank',
  gate:'village-fiddle',dawn:'village-dawn-fiddle'
};
const locations=['lane','wedding','bedside','clinic','bedside','lane','river','gate','gate','dawn','dawn'];
const asset=place=>'../../assets/'+places[place]+'.jpg';
let musicHold=false, previousStage='', lateral=0, lookFrom=null;
const line = find('.line');
const audibleLine = find('.audible-line');
const speaker = find('.speaker');
const prompts = find('.prompts');
const speed = find('.speed');
const candles = [...document.querySelectorAll('.candles i')];
const audio = { solo: find('.solo'), wedding: find('.wedding') };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let music=true;
let soundEnabled=true;
let printingInk;
let musicLevel = .42;
let effectsLevel = .7;
let audioContext;
let scenes = [];
let index = -1;
let frame;
let printing;
let progress = 0;
let saved = 0;
const responses = new Map();

const suggestions = {
  2: ['Ротшильд', ['Скажите ему, что вам обидно.', 'Помолчите. Может быть, он сам услышит.'],
    ['Мне обидно, Яков. Я тоже играю как умею.', 'Ротшильд опускает флейту. На миг в зале слышны одни шаги.']],
  5: ['Яков', ['Спросите Марфу про вербу.', 'Дайте ей самой договорить.'],
    ['Марфа, а верба ещё стоит там, у реки?', 'Яков задерживается у постели. Марфа вспоминает речку и маленькую девочку.']],
  9: ['Яков', ['Позовите его поближе.', 'Сыграйте ему ещё раз.'],
    ['Подойди, Ротшильд. Послушай, какая у неё нынче мелодия.', 'Яков берёт скрипку. Ротшильд остаётся у калитки и слушает.']],
};

function notify(type, data={}) {
  if (parent!==window) parent.postMessage({type,...data}, location.origin);
}

function chunks(input) {
  const words=input.trim().replace(/\s+/g,' ').split(' ');
  const result=[];
  let current='';
  const limit=innerWidth<600?205:385;
  for(const word of words){
    if(current.length+word.length>limit && current){
      result.push(current);current='';
    }
    current += (current?' ':'')+word;
  }
  if(current) result.push(current);
  return result;
}

function readStory(source) {
  const doc=new DOMParser().parseFromString(source,'text/html');
  const chapters=[...doc.querySelectorAll('.chapter')];
  for(const [number,chapter] of chapters.entries()){
    const place=locations[number];
    const items=[...chapter.querySelectorAll('.overprint,.passage .narration,.passage .utterance')];
    for(const [beat,item] of items.entries()){
      const actor=item.closest('.dialogue')?.querySelector('.speaker')?.textContent || '';
      const location=number===0 && beat>=1?'workroom':place;
      for(const passage of chunks(item.textContent)){
        scenes.push({chapter:number+1,place:location,actor,text:passage});
      }
    }
    const choice=suggestions[number+1];
    if(choice) scenes.push({chapter:number+1,place,text:'Что подскажете?',choice});
  }
  scenes.push({chapter:11,place:'dawn',text:'За окном уже светает.'});
  for(let beginning=0;beginning<scenes.length;){
    let ending=beginning+1;
    while(ending<scenes.length && scenes[ending].place===scenes[beginning].place) ending++;
    for(let beat=beginning;beat<ending;beat++) {
      scenes[beat].start=beginning;
      scenes[beat].length=ending-beginning;
    }
    beginning=ending;
  }
}

function setPaper(text){
  const words=text.split(' ');
  let number=0;
  for(const word of words){
    const cluster=document.createElement('span');
    cluster.className='book-word';
    for(const char of word){
      const letter=document.createElement('i');
      const drift=number++*1.771;
      letter.textContent=char;
      letter.style.setProperty('--dx',(Math.sin(drift)*5.5).toFixed(2));
      letter.style.setProperty('--dy',(-1.7+Math.cos(drift)*5.8).toFixed(2));
      letter.style.setProperty('--turn',(Math.cos(drift)*67).toFixed(1));
      cluster.append(letter);
    }
    ink.append(cluster,document.createTextNode(' '));
  }
  const glyphs=[...ink.querySelectorAll('i')];
  const started=performance.now()+360;
  function paintInk(now) {
    const shown=reduced.matches?glyphs.length:Math.floor((now-started)*speed.value/1000);
    for(let i=0;i<Math.min(shown,glyphs.length);i++) glyphs[i].classList.add('visible');
    if(shown<glyphs.length) printingInk=requestAnimationFrame(paintInk);
  }
  printingInk=requestAnimationFrame(paintInk);
  picture.style.backgroundImage='url("'+asset('lane')+'")';
}

function showText(text) {
  cancelAnimationFrame(printing);
  audibleLine.textContent=text;
  line.textContent='';
  const started=performance.now();
  function write(now) {
    const count=reduced.matches?text.length:Math.floor((now-started)*speed.value/1000);
    line.textContent=text.slice(0,count);
    if(count<text.length) printing=requestAnimationFrame(write);
  }
  printing=requestAnimationFrame(write);
}

function choose(data, sceneIndex){
  prompts.replaceChildren();
  if(!data) return;
  const [actor,options,results]=data;
  for(const [option,text] of options.entries()){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=text;
    button.onclick=()=>{
      responses.set(sceneIndex,{actor,text:results[option]});
      speaker.textContent=actor;
      telling.toggleAttribute('data-dialogue',true);
      showText(results[option]);
      prompts.replaceChildren();
    };
    prompts.append(button);
  }
}

function soundAt(chapter){
  const wanted=chapter===2?audio.wedding:audio.solo;
  for(const player of Object.values(audio)){
    player.volume=musicLevel*(player===audio.wedding?.67:.47);
    if(player===wanted && music && soundEnabled && !musicHold && !screen.hasAttribute('data-opening') && !document.hidden) {
      if(player.paused) void player.play().catch(()=>{});
    } else player.pause();
  }
}

function save(){
  try {sessionStorage.setItem(readingPlace,String(Math.max(0,index)));}
  catch { /* The story also works without storage. */ }
}

function enter(next){
  const scene=scenes[next];
  if(!scene) return;
  index=next;
  if(previousStage!==scene.place){
    landscape.style.backgroundImage='url("'+asset(scene.place)+'")';
    scenery.dataset.place=scene.place;
    previousStage=scene.place;
    lateral=0;
    objectWhisper.textContent='';
  }
  telling.dataset.stage=scene.place;
  room.hidden=scene.place!=='workroom';
  const restored=responses.get(index);
  const actor=restored?.actor||scene.actor||'';
  speaker.textContent=actor;
  telling.toggleAttribute('data-dialogue',Boolean(actor));
  showText(restored?.text||scene.text);
  choose(restored?null:scene.choice,next);
  find('.abacus').hidden=!(scene.chapter===3 && /счет|счёт|костяш/i.test(scene.text));
  find('.finish').hidden=scene.chapter!==11;
  find('.back').disabled=false;
  find('.forward').disabled=next===scenes.length-1;
  const spent=scene.chapter>=11?3:scene.chapter>=8?2:scene.chapter>=4?1:0;
  for(let n=0;n<3;n++) candles[n].classList.toggle('out',n<spent);
  find('.candles').setAttribute('aria-label','Свечей горит: '+(3-spent));
  while(saved<spent) notify('svecha:rothschild-progress',{stages:++saved});
  soundAt(scene.chapter);
  save();
}

function ease(from,to,value){
  const f=Math.max(0,Math.min(1,(value-from)/(to-from)));
  return f*f*(3-2*f);
}

function paint(){
  frame=undefined;
  if(!scenes.length) return;
  const position=scrollY/(innerHeight*.83);
  const walking=Math.max(0,position-openingLength);
  const next=Math.max(0,Math.min(scenes.length-1,Math.floor(walking+.08)));
  const opening=position<openingLength;
  const wasOpening=screen.hasAttribute('data-opening');
  screen.toggleAttribute('data-opening',opening);
  if(next!==index) enter(next);
  else if(wasOpening!==opening) soundAt(scenes[next]?.chapter);
  const current=scenes[next];
  progress=Math.max(0,Math.min(1,(walking-current.start)/current.length));
  const atlas=ease(.19,.62,position/openingLength);
  const dive=ease(.44,.98,position/openingLength);
  const ash=ease(.37,.84,position/openingLength);
  oldPage.hidden=!opening;
  oldPage.style.opacity=String(1-ease(.73,1,position/openingLength));
  spread.style.transform=reduced.matches?'none':'scale('+(1+dive*5.2)+')';
  spread.style.translate=reduced.matches?'-50% -50%':'calc(-50% - '+dive*13+'%) -50%';
  picture.style.opacity=String(atlas);
  picture.style.mixBlendMode=dive>.64?'normal':'multiply';
  ink.style.setProperty('--ash', String(ash));
  scenery.style.setProperty('--gaze',50+lateral+'%');
  scenery.style.transform=reduced.matches?'none':
    'translateX('+(-lateral*.32)+'%) scale('+(1.025+.22*progress+Math.abs(lateral)*.001)+') translateY('+(-3.2*progress)+'%)';
}

function navigate(step){
  music=find('.hear').getAttribute('aria-pressed')==='true';
  if(screen.hasAttribute('data-opening') && step>0) {
    window.scrollTo({top:(openingLength+.018)*innerHeight*.83,behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  soundAt(scenes[index]?.chapter);
  if(step<0 && index===0) {
    window.scrollTo({top:0,behavior:'instant'});
    return;
  }
  const next=Math.max(0,Math.min(scenes.length-1,index+step));
  window.scrollTo({top:(openingLength+next+.018)*innerHeight*.83,behavior:'instant'});
}

function clickAbacus(){
  if(!soundEnabled || !effectsLevel) return;
  audioContext??=new AudioContext();
  void audioContext.resume();
  for(let tick=0;tick<6;tick++){
    const seed=audioContext.createBuffer(1,.052*audioContext.sampleRate,audioContext.sampleRate);
    const samples=seed.getChannelData(0);
    const pitch=520+tick*49;
    for(let i=0;i<samples.length;i++){
      const time=i/audioContext.sampleRate;
      samples[i]=.11*effectsLevel*(Math.sin(time*2*Math.PI*pitch)+.32*(Math.random()*2-1))*Math.exp(-time*110);
    }
    const source=audioContext.createBufferSource();
    source.buffer=seed;
    source.connect(audioContext.destination);
    source.start(audioContext.currentTime+tick*.072);
  }
}

function touchWood(){
  if(!soundEnabled || !effectsLevel) return;
  audioContext??=new AudioContext();
  void audioContext.resume();
  const tap=audioContext.createBuffer(1,.17*audioContext.sampleRate,audioContext.sampleRate);
  const samples=tap.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const t=i/audioContext.sampleRate;
    samples[i]=.15*effectsLevel*(Math.sin(t*2*Math.PI*181)*.8+(Math.random()-.5)*.8)*Math.exp(-t*48);
  }
  const knock=audioContext.createBufferSource();
  knock.buffer=tap;
  knock.connect(audioContext.destination);
  knock.start();
}
find('.coffin').onclick=()=>{
  touchWood();
  objectWhisper.textContent='Под ладонью шершавый край неструганой доски.';
};
find('.stove').onclick=()=>{
  objectWhisper.textContent='За дверцей печи догорает полено.';
  room.querySelector('.stove-light').animate([{opacity:.55},{opacity:1},{opacity:.63}],{duration:500});
};
find('.beetle').onclick=()=>{
  objectWhisper.textContent='Жучок остановился у стыка двух досок.';
  const insect=room.querySelector('.wood-beetle');
  const movement=insect.getAnimations()[0];
  if(movement){movement.pause();setTimeout(()=>movement.play(),1800);}
};
screen.addEventListener('pointerdown',event=>{
  if(screen.hasAttribute('data-opening') || event.target.closest('button, a, input, summary')) return;
  lookFrom={x:event.clientX,y:event.clientY,id:event.pointerId,pan:lateral};
});
screen.addEventListener('pointermove',event=>{
  if(lookFrom?.id!==event.pointerId) return;
  const dx=event.clientX-lookFrom.x,dy=event.clientY-lookFrom.y;
  if(Math.abs(dx)<9 || Math.abs(dy)>Math.abs(dx)) return;
  if(!screen.hasPointerCapture(event.pointerId)) screen.setPointerCapture(event.pointerId);
  lateral=Math.max(-20,Math.min(20,lookFrom.pan-dx/innerWidth*50));
  requestPaint();
});
for(const event of ['pointerup','pointercancel','lostpointercapture']) screen.addEventListener(event,()=>{lookFrom=null;});

find('.abacus').onclick=clickAbacus;
find('.forward').onclick=()=>navigate(1);
find('.back').onclick=()=>navigate(-1);
find('.hear').onclick=()=>{
  music=!music;
  musicHold=false;
  find('.hear').setAttribute('aria-pressed',String(music));
  soundAt(scenes[index]?.chapter);
};
find('.reveal').onclick=()=>{
  cancelAnimationFrame(printing);
  line.textContent=audibleLine.textContent;
  if(screen.hasAttribute('data-opening')){
    cancelAnimationFrame(printingInk);
    ink.querySelectorAll('i').forEach(letter=>letter.classList.add('visible'));
  }
};
speed.oninput=()=>{
  try {localStorage.setItem('svecha-village-speed',speed.value);}
  catch { /* The control works for this visit. */ }
};
find('.finish').onclick=()=>{
  for(const player of Object.values(audio)) player.pause();
  try {sessionStorage.removeItem(readingPlace);} catch {}
  if(parent===window) location.href='../../index.html';
  else notify('svecha:rothschild-finished',{completed:true});
};
document.addEventListener('keydown',event=>{
  if(event.target.matches('input,button,summary,a')) return;
  if(event.key==='ArrowRight' || event.key==='ArrowLeft'){
    event.preventDefault();
    navigate(event.key==='ArrowRight'?1:-1);
  }
});
function requestPaint(){frame??=requestAnimationFrame(paint);}
window.addEventListener('scroll',requestPaint,{passive:true});
window.addEventListener('resize',requestPaint);
document.addEventListener('visibilitychange',()=>soundAt(scenes[index]?.chapter));
window.addEventListener('pagehide',()=>{
  for(const player of Object.values(audio)) player.pause();
});
window.addEventListener('message', event=>{
  if(event.source!==parent || event.origin!==location.origin) return;
  if(event.data?.type==='svecha:pause-village'){
    musicHold=true;
    for(const player of Object.values(audio)) player.pause();
  }
  if(event.data?.type==='svecha:village-sound'){
    soundEnabled=event.data.enabled;
    music=event.data.enabled && event.data.music!==0;
    musicHold=false;
    musicLevel=(event.data.music??42)/100;
    effectsLevel=(event.data.effects??70)/100;
    find('.hear').setAttribute('aria-pressed',String(music));
    soundAt(scenes[index]?.chapter);
  }
});
fetch('index.html').then(response=>{
  if(!response.ok) throw new Error('В рассказе не открылись страницы.');
  return response.text();
}).then(source=>{
  readStory(source);
  for(const name of ['lane','workroom','wedding']) {
    const painting=new Image();
    painting.src=asset(name);
  }
  setPaper(scenes[0].text);
  find('.path').style.height='calc('+(scenes.length+openingLength)+' * 83svh)';
  notify('svecha:reader-ready');
  let restore=0;
  try {
    speed.value=localStorage.getItem('svecha-village-speed')??44;
    restore=Number(sessionStorage.getItem(readingPlace))||0;
  }catch { /* The story starts on its first page. */ }
  if(restore) window.scrollTo({top:(openingLength+Math.min(restore,scenes.length-1))*innerHeight*.83,behavior:'instant'});
  paint();
}).catch(()=>{
  showText('Не удалось открыть страницы. Можно открыть рассказ через меню «Чтение».');
});
