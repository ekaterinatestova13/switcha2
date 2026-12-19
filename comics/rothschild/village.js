
const find = selector => document.querySelector(selector);
const screen = find('.screen');
const scenery = find('.scenery');
const oldPage = find('.page-opening');
const line = find('.line');
const audibleLine = find('.audible-line');
const speaker = find('.speaker');
const prompts = find('.prompts');
const speed = find('.speed');
const candles = [...document.querySelectorAll('.candles i')];
const audio = { solo: find('.solo'), wedding: find('.wedding') };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let music = true;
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
  for(const [number, chapter] of chapters.entries()) {
    const figure=chapter.querySelector('.composition');
    const art=figure.getAttribute('style').match(/url\('([^']+)'\)/)[1];
    if(!/^art\/[a-z\d-]+\.jpg$/.test(art)) continue;
    const half=figure.classList.contains('left')?'left':figure.classList.contains('right')?'right':'';
    const items=chapter.querySelectorAll('.overprint,.passage .narration,.passage .utterance');
    for(const text of items){
      for(const passage of chunks(text.textContent)){
        scenes.push({chapter:number+1, art,half, actor:text.closest('.dialogue')?.querySelector('.speaker')?.textContent || '',text:passage});
      }
    }
    const choice=suggestions[number+1];
    if(choice) scenes.push({chapter:number+1, art,half, text:'Что подскажете?', choice});
  }
  scenes.push({chapter:11,art:'art/rothschild-finale.jpg',half:'',text:'За окном уже светает.'});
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
      showText(results[option]);
      prompts.replaceChildren();
    };
    prompts.append(button);
  }
}

function soundAt(chapter){
  const wanted=chapter===2?audio.wedding:audio.solo;
  for(const player of Object.values(audio)){
    player.volume=musicLevel*(player===audio.wedding?.72:.58);
    if(player===wanted && music && !document.hidden) {
      if(player.paused) void player.play().catch(()=>{});
    } else player.pause();
  }
}

function save(){
  try {sessionStorage.setItem('svecha-village-place',String(Math.max(0,index)));}
  catch { /* The story also works without storage. */ }
}

function enter(next){
  const scene=scenes[next];
  if(!scene) return;
  index=next;
  const art='url("'+scene.art+'")';
  scenery.style.backgroundImage=art;
  scenery.style.backgroundSize=scene.half?'max(200vw, 178svh) max(100svh, 56.25vw)':'cover';
  scenery.style.backgroundPosition=(scene.half||'center')+' center';
  const restored=responses.get(index);
  speaker.textContent=restored?.actor||scene.actor||'';
  showText(restored?.text||scene.text);
  choose(restored?null:scene.choice,next);
  find('.abacus').hidden=!(scene.chapter===3 && /счет|счёт|костяш/i.test(scene.text));
  find('.finish').hidden=scene.chapter!==11;
  find('.back').disabled=next===0;
  find('.forward').disabled=next===scenes.length-1;
  const spent=scene.chapter>=11?3:scene.chapter>=8?2:scene.chapter>=4?1:0;
  for(let n=0;n<3;n++) candles[n].classList.toggle('out',n<spent);
  find('.candles').setAttribute('aria-label','Свечей горит: '+(3-spent));
  while(saved<spent) notify('svecha:rothschild-progress',{stages:++saved});
  soundAt(scene.chapter);
  save();
}

function paint(){
  frame=undefined;
  if(!scenes.length) return;
  const position=scrollY/(innerHeight*.83);
  const next=Math.max(0,Math.min(scenes.length-1,Math.floor(position+.08)));
  if(next!==index) enter(next);
  progress=Math.max(0,Math.min(1,position-next));
  const opening=next===0 && position<.72;
  screen.toggleAttribute('data-opening',opening);
  oldPage.style.opacity=String(Math.max(0,1-position*1.38));
  oldPage.style.transform=reduced.matches?'none':'scale('+(1+position*.95)+')';
  scenery.style.transform=reduced.matches?'none':'scale('+(1.01+progress*.18)+') translateY('+(-1.5*progress)+'%)';
  if(opening && position>.18){
    const dissolve=Math.min(1,(position-.18)/.5);
    line.style.filter='blur('+(dissolve*7)+'px)';
    line.style.letterSpacing=dissolve*.27+'em';
    line.style.opacity=String(1-dissolve);
  }else{
    line.style.filter='';
    line.style.letterSpacing='';
    line.style.opacity='';
  }
}

function navigate(step){
  music = find('.hear').getAttribute('aria-pressed')==='true';
  soundAt(scenes[index]?.chapter);
  const next=Math.max(0,Math.min(scenes.length-1,index+step));
  window.scrollTo({top:(next+.018)*innerHeight*.83,behavior:'instant'});
}

function clickAbacus(){
  if(!music || !effectsLevel) return;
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

find('.abacus').onclick=clickAbacus;
find('.forward').onclick=()=>navigate(1);
find('.back').onclick=()=>navigate(-1);
find('.hear').onclick=()=>{
  music=!music;
  find('.hear').setAttribute('aria-pressed',String(music));
  soundAt(scenes[index]?.chapter);
};
find('.reveal').onclick=()=>{
  cancelAnimationFrame(printing);
  line.textContent=audibleLine.textContent;
};
speed.oninput=()=>{
  try {localStorage.setItem('svecha-village-speed',speed.value);}
  catch { /* The control works for this visit. */ }
};
find('.finish').onclick=()=>{
  for(const player of Object.values(audio)) player.pause();
  try {sessionStorage.removeItem('svecha-village-place');} catch {}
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
    for(const player of Object.values(audio)) player.pause();
  }
  if(event.data?.type==='svecha:village-sound'){
    music=event.data.enabled;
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
  find('.path').style.height='calc('+scenes.length+' * 83svh)';
  notify('svecha:reader-ready');
  let restore=0;
  try {
    speed.value=localStorage.getItem('svecha-village-speed')??44;
    restore=Number(sessionStorage.getItem('svecha-village-place'))||0;
  }catch { /* The story starts on its first page. */ }
  if(restore) window.scrollTo({top:Math.min(restore,scenes.length-1)*innerHeight*.83,behavior:'instant'});
  paint();
}).catch(()=>{
  showText('Не удалось открыть страницы. Можно открыть рассказ через меню «Чтение».');
});
