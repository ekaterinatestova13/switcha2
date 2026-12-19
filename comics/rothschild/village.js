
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
const openingLength=2.15;
const readingPlace='svecha-lamplight-place-'+role;
const places={
  lane:'village-lane',workroom:'village-workroom',wedding:'village-wedding-room',
  bedside:'village-bedside',clinic:'village-clinic',river:'village-riverbank',
  gate:'village-fiddle',dawn:'village-dawn-fiddle'
};
for(const key of ['street','porch','leeches','powders','ledger','coffin','procession','priest']) places[key]='village-'+key;
const locations=['lane','wedding','bedside','clinic','bedside','lane','river','gate','gate','dawn','dawn'];
const asset=place=>'../../assets/'+places[place]+'.jpg';
let musicHold=false, previousStage='', lateral=0, lookFrom=null;
const line = find('.line');
const audibleLine = find('.audible-line');
const speaker = find('.speaker');
const prompts = find('.prompts');
const speed = find('.speed');
const candles = [...document.querySelectorAll('.candles i')];
const audio=Object.fromEntries([...document.querySelectorAll('audio')].map(a=>[a.className,a]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let music=true;
let soundEnabled=parent===window;
try{
  const prefs=JSON.parse(localStorage.getItem('svecha-settings')||'{}');
  soundEnabled=prefs.sound!==false;
}catch{}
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

function chunks(input,limit) {
  const words=input.trim().replace(/\s+/g,' ').split(' ');
  const result=[];
  let current='';

  for(const word of words){
    if(current && (current.length+word.length>limit || (current.length>limit*.62 && /[.!?…]$/.test(current)))){
      result.push(current);current='';
    }
    current += (current?' ':'')+word;
  }
  if(current) result.push(current);
  return result;
}

function readStory(source) {
  const doc=new DOMParser().parseFromString(source,'text/html');
  for(const [number,chapter] of [...doc.querySelectorAll('.chapter')].entries()){
    const n=number+1;
    const items=[...chapter.querySelectorAll('.overprint,.passage .narration,.passage .utterance')];
    let place=locations[number];
    for(const [beat,item] of items.entries()){
      const actor=item.closest('.dialogue')?.querySelector('.speaker')?.textContent.trim() || '';
      const copy=item.textContent.trim();
      if(n===1 && beat) place='workroom';
      if(n===2 && copy.startsWith('Яков никогда')) place='ledger';
      if(n===3 && !beat) place='ledger';
      if(n===3 && beat) place='bedside';
      if(n===4 && beat>=6) place='powders';
      if(n===5 && /обмыли|кладбищ/.test(copy)) place='procession';
      if(n===6 && (actor||beat>=2)) place='street';
      if(n===8) place=beat===0?'bedside':beat===1?'powders':'porch';
      if(n===10) place=copy.startsWith('И теперь')?'dawn':'priest';
      // Split only at actual changes of narrator, speech and inner monologue.
      const segments=actor?[...item.children].map(node=>[node.textContent,node.matches('.speech')?actor:'']):
        copy.split(/(«Ишь ты, выдра!»|Зачем люди делают всегда именно не то, что нужно\?|Зачем вообще люди мешают жить друг другу\?|«Ваххх!\.\.»)/).map((text,i)=>[text,i%2?n===10?'Ротшильд':'Яков':'',i%2 && n!==10]);
      const attribution=[];
      for(const [part,who,thought] of segments){
        const text=part.trim().replace(/^—\s*/,'');
        if(!text)continue;
        if(actor&&!who){attribution.push(text);continue;}
        for(const passage of chunks(text,who?115:innerWidth<600?170:258)){
          scenes.push({chapter:n,place,actor:who,thought,text:passage});
        }
      }
      if(attribution.length) scenes.at(-1).aside=attribution.join(' ');
    }
    const choice=suggestions[n];
    if(choice) scenes.push({chapter:n,place:n===2?'wedding':n===5?'bedside':place,text:'Что подскажете?',choice});
  }
  scenes.push({chapter:11,place:'dawn',text:'За окном уже светает. Пора закрыть книгу.'});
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

// Normalized locations of the speakers' mouths in the illustration.
const faces={
  workroom:{Яков:[.195,.19]},wedding:{Яков:[.29,.34],Ротшильд:[.69,.418]},
  bedside:{Яков:[.55,.411],Марфа:[.436,.428]},
  clinic:{Фельдшер:[.228,.34],Яков:[.861,.492]},
  powders:{Фельдшер:[.393,.34],Яков:[.686,.425]},
  street:{Яков:[.421,.31],Ротшильд:[.654,.304]},river:{Яков:[.16,.43]},
  gate:{Яков:[.215,.331],Ротшильд:[.721,.298]},priest:{Яков:[.349,.43],Батюшка:[.532,.374]},
  dawn:{Ротшильд:[.485,.254]}
};
function frameSpeech(actor,thought){
  const scene=scenes[index];
  const anchor=faces[scene.place]?.[actor];
  telling.toggleAttribute('data-dialogue',!!anchor);
  telling.toggleAttribute('data-thought',!!thought);
  speaker.textContent=actor;
  scenery.style.setProperty('--focus',anchor?anchor[0]*100+'%':'50%');
  activeMouth=anchor;
  if(anchor) lateral=0;
  requestPaint();
}
let activeMouth=null;
function composeFrame(){
  const {clientWidth:w,clientHeight:h}=scenery;
  const anchor=activeMouth;
  const zoom=reduced.matches?1:1.02+progress*.105+(anchor ? .095 : 0);
  const x=anchor?.[0]??.5;
  const side=x>.5?.63:.37;
  const limit=(w*zoom-innerWidth)/2;
  const pan=Math.min(limit,Math.max(-limit,(.5-x)*w*zoom+(anchor?side-.5:0)*innerWidth-lateral*w/100));
  const tilt=Math.min((h*zoom-screen.offsetHeight)/2,progress*h*.042);
  scenery.style.transform='translate('+pan+'px,'+(-tilt)+'px) scale('+zoom+')';
  if(!anchor) return;
  const mx=innerWidth*.5+(x-.5)*w*zoom+pan;
  const my=screen.offsetHeight*.5+(anchor[1]-.5)*h*zoom-tilt;
  const top=Math.max(my+34,screen.offsetHeight*(innerWidth<700?.59:.56));
  const width=Math.min(innerWidth*.84,420);
  const left=Math.max(innerWidth*.06,Math.min(innerWidth*.94-width,mx-width*(x>.5?.76:.24)));
  telling.style.setProperty('--box-x',left+'px');
  telling.style.setProperty('--box-y',top+'px');
  telling.style.setProperty('--bubble-width',width+'px');
  telling.style.setProperty('--tail',Math.max(28,Math.min(width-28,mx-left))+'px');
  telling.style.setProperty('--height',Math.max(18,top-my-11)+'px');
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
      letter.style.setProperty('--dx',(6+Math.sin(drift)*5.5).toFixed(2));
      letter.style.setProperty('--dy',(-8+Math.cos(drift)*5.1).toFixed(2));
      letter.style.setProperty('--turn',(Math.cos(drift)*67).toFixed(1));
      cluster.append(letter);
    }
    ink.append(cluster,document.createTextNode(' '));
  }
  const glyphs=[...ink.querySelectorAll('i')];
  const started=performance.now()+150;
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
      const role=option===0?actor:'';
      responses.set(sceneIndex,{actor:role,text:results[option]});
      frameSpeech(role,false);
      showText(results[option]);
      prompts.replaceChildren();
    };
    prompts.append(button);
  }
}

function soundAt(chapter){
  const place=scenes[index]?.place;
  const playing=soundEnabled&&!musicHold&&!screen.hasAttribute('data-opening')&&!document.hidden;
  const song=place==='wedding'?'wedding':place==='procession'?'procession':['porch','gate','dawn'].includes(place)?'solo':'';
  for(const [id,player] of Object.entries(audio)){
    const ambient=id==='hens'||id==='cart';
    const volume=ambient?(id==='hens'?natureLevel*.38:ambientLevel*.55):musicLevel*.55;
    const wanted=ambient?place==='lane':song===id && music;
    player.muted=!playing||!wanted||volume===0;
    player.volume=volume;
    if(!player.muted){
      if(player.paused && (!player.ended||player.loop)) void player.play().catch(()=>{});
    }else if(!player.paused)player.pause();
  }
  if(audioContext) effectsBus.gain.value=playing?effectsLevel:0;
}
let ambientLevel=.55,natureLevel=.45,effectsBus;
function prepareEffects(){
  if(!audioContext){
    audioContext=new AudioContext();
    effectsBus=audioContext.createGain();
    effectsBus.connect(audioContext.destination);
  }
  effectsBus.gain.value=soundEnabled?effectsLevel:0;
  void audioContext.resume();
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
    animateSetting(scene.place);
    if(!reduced.matches) scenery.animate([{filter:'brightness(.44) blur(4px)'},{filter:'none'}],{duration:720,easing:'ease-out'});
    previousStage=scene.place;
    lateral=0;
    objectWhisper.textContent='';
  }
  closeDetail();
  objectWhisper.textContent='';
  telling.dataset.stage=scene.place;
  room.hidden=scene.place!=='workroom';
  const restored=responses.get(index);
  const actor=restored?.actor||scene.actor||'';
  frameSpeech(actor,scene.thought);
  find('.aside').textContent=scene.aside||'';
  showText(restored?.text||scene.text);
  choose(restored?null:scene.choice,next);
  find('.abacus').hidden=!(scene.place==='ledger');
  find('.finish').hidden=scene.chapter!==11;
  find('.back').disabled=false;
  find('.forward').hidden=next===scenes.length-1;
  const spent=scene.chapter>=11?3:2;
  screen.toggleAttribute('data-dawn',spent===3);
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
  if(!scenes.length || screen.hasAttribute('data-closing')) return;
  const position=scrollY/(screen.offsetHeight*.83);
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
  const dive=ease(.63,1,position/openingLength);
  const ash=ease(.15,.72,position/openingLength);
  oldPage.hidden=!opening;
  oldPage.style.opacity=String(1-ease(.85,1,position/openingLength));
  spread.style.transform=reduced.matches?'none':'scale('+(1+dive**2*5.2)+')';
  spread.style.translate=reduced.matches?'-50% -50%':'calc(-50% - '+dive*13+'%) -50%';
  picture.style.opacity=String(atlas);
  picture.style.mixBlendMode=dive>.64?'normal':'multiply';
  ink.style.setProperty('--ash', String(ash));
  find('.paper-town').style.setProperty('--rise',atlas);
  composeFrame();
}

function navigate(step){

  if(screen.hasAttribute('data-opening') && step>0) {
    window.scrollTo({top:(openingLength+.018)*screen.offsetHeight*.83,behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  soundAt(scenes[index]?.chapter);
  if(step<0 && index===0) {
    window.scrollTo({top:0,behavior:'instant'});
    return;
  }
  if(step>0 && index===scenes.length-1){find('.finish').click();return;}
  const next=Math.max(0,Math.min(scenes.length-1,index+step));
  window.scrollTo({top:(openingLength+next+.018)*screen.offsetHeight*.83,behavior:reduced.matches?'instant':'smooth'});
}

function clickAbacus(){
  if(!soundEnabled || !effectsLevel) return;
  prepareEffects();
  for(let tick=0;tick<6;tick++){
    const seed=audioContext.createBuffer(1,.052*audioContext.sampleRate,audioContext.sampleRate);
    const samples=seed.getChannelData(0);
    const pitch=520+tick*49;
    for(let i=0;i<samples.length;i++){
      const time=i/audioContext.sampleRate;
      samples[i]=.11*(Math.sin(time*2*Math.PI*pitch)+.32*(Math.random()*2-1))*Math.exp(-time*110);
    }
    const source=audioContext.createBufferSource();
    source.buffer=seed;
    source.connect(effectsBus);
    source.start(audioContext.currentTime+tick*.072);
  }
}

function touchWood(){
  if(!soundEnabled || !effectsLevel) return;
  prepareEffects();
  const tap=audioContext.createBuffer(1,.17*audioContext.sampleRate,audioContext.sampleRate);
  const samples=tap.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const t=i/audioContext.sampleRate;
    samples[i]=.15*(Math.sin(t*2*Math.PI*181)*.8+(Math.random()-.5)*.8)*Math.exp(-t*48);
  }
  const knock=audioContext.createBufferSource();
  knock.buffer=tap;
  knock.connect(effectsBus);
  knock.start();
}
find('.coffin').onclick=()=>{
  touchWood();
  inspectDetail('coffin');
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
  lateral=Math.max(-55,Math.min(55,lookFrom.pan-dx/scenery.clientWidth*100));
  requestPaint();
});
for(const event of ['pointerup','pointercancel','lostpointercapture']) screen.addEventListener(event,()=>{lookFrom=null;});

find('.abacus').onclick=clickAbacus;
find('.forward').onclick=()=>navigate(1);
find('.back').onclick=()=>navigate(-1);
function displaySound(){
  find('.mute').setAttribute('aria-pressed',String(soundEnabled));
  find('.mute').textContent=soundEnabled?'Звук':'Тишина';
}
find('.mute').onclick=()=>{
  if(parent!==window)return notify('svecha:mute');
  soundEnabled=!soundEnabled;
  try{
    const pref=JSON.parse(localStorage.getItem('svecha-settings')||'{}');
    pref.sound=soundEnabled;
    localStorage.setItem('svecha-settings',JSON.stringify(pref));
  }catch{}
  displaySound();soundAt(scenes[index]?.chapter);
};
find('.mix').hidden=parent===window;
find('.mix').onclick=()=>notify('svecha:mixer');
document.addEventListener('pointerdown',()=>soundAt(scenes[index]?.chapter),{passive:true});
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
  screen.setAttribute('data-closing','');
  document.body.style.overflow='hidden';
  musicHold=true;soundAt(11);
  find('.finish').disabled=true;
  setTimeout(()=>{
  try {sessionStorage.removeItem(readingPlace);} catch {}
  if(parent===window) location.href='../../index.html?finish=violin';
  else notify('svecha:rothschild-finished',{completed:true});
  },reduced.matches?0:2110);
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
    soundAt(0);
  }
  if(event.data?.type==='svecha:village-sound'){
    soundEnabled=event.data.enabled;
    natureLevel=(event.data.nature??45)/100;
    ambientLevel=(event.data.ambient??55)/100;
    displaySound();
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
  find('.path').style.height='calc(100svh + '+((scenes.length-1+openingLength+.16)*83)+'svh)';
  notify('svecha:reader-ready');
  let restore=0;
  try {
    const pref=JSON.parse(localStorage.getItem('svecha-settings')||'{}').mix||{};
    musicLevel=(pref.music??60)/100;effectsLevel=(pref.effects??70)/100;
    natureLevel=(pref.nature??45)/100;ambientLevel=(pref.ambient??55)/100;
    speed.value=localStorage.getItem('svecha-village-speed')??44;
    restore=Number(sessionStorage.getItem(readingPlace))||0;
  }catch { /* The story starts on its first page. */ }
  if(!Number.isFinite(restore)||restore<0) restore=0;
  if(restore) window.scrollTo({top:(openingLength+Math.min(restore,scenes.length-1))*screen.offsetHeight*.83,behavior:'instant'});
  displaySound();paint();
}).catch(()=>{
  showText('Не удалось открыть страницы. Можно открыть рассказ через меню «Чтение».');
});
