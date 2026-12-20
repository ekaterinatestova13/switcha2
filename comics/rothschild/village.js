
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
for(const key of ['waiting','doctor','boys','lone','street','porch','leeches','powders','ledger','coffin','procession','priest']) places[key]='village-'+key;
places.ledger='village-accounts';
places.boys='village-chase';
places.river='village-bank';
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

const responses = new Map();

// The choice changes the reader's candle count, never Chekhov's prose.
const suggestions = {
  2: ['Ротшильд','Яков обидел меня. Как мне ответить?',
    ['Скажите ему, что уважаете его талант.', 'Потребуйте, чтобы Якова прогнали из оркестра.'],0,
    'Ротшильд говорит об уважении к таланту Якова.'],
  5: ['Яков','Марфа спрашивает, помню ли я ту вербу. Что мне сказать?',
    ['Помню. И дочку нашу помню.', 'Это тебе мерещится.'],1,
    'Как ни старался Яков, вспомнить ни девочку, ни вербу ему не удалось.'],
  9: ['Яков','Ротшильд боится подойти. Как мне его окликнуть?',
    ['Подойди, ничего. Подойди!', 'Уходи, сегодня я не играю.'],0,
    'На этот раз Яков ласково зовёт Ротшильда к себе.']
};
const markerKey='svecha-violin-ribbon-2';
let losses=0;
const panel=find('.book-panel');
const extras=find('.extras');
function clearPanel(){
  const tools=extras.querySelector('details');if(tools){tools.hidden=true;find('.tools').append(tools);}
  panel.hidden=true;
  musicHold=false;
  document.body.style.overflow='';
  soundAt();
}
function showPanel(title,copy,button='Продолжить'){
  panel.querySelector('h2').textContent=title;
  panel.querySelector('p').textContent=copy;
  const tools=extras.querySelector('details');if(tools){tools.hidden=true;find('.tools').append(tools);}
  extras.replaceChildren();
  panel.hidden=false;
  const dismiss=find('.dismiss');
  dismiss.textContent=button;
  dismiss.onclick=clearPanel;
  dismiss.focus({preventScroll:true});
  document.body.style.overflow='hidden';
}
function extra(label,act){
  const button=document.createElement('button');
  button.textContent=label;button.onclick=act;extras.append(button);
}
function ribbon(){
  try{
    localStorage.setItem(markerKey,JSON.stringify({role,id:scenes[index].id,index,answers:[...responses].map(([n,r])=>[scenes[n].chapter,r.option])}));
    return true;
  }catch{return false;}
}
function pauseBook(){
  const stored=ribbon();
  musicHold=true;soundAt();
  showPanel(stored?'Закладка на месте':'Пауза',stored?'Вернуться к этому месту можно с обложки в этом браузере.':'Браузер запретил сохранение. Можно продолжить в этой вкладке.');
  const tools=find('.tools details');
  extras.append(tools);tools.hidden=false;tools.open=true;
}
function home(){
  if(parent===window)location.href='../../';
  else notify('svecha:home');
}
find('.home').onclick=home;
let askingBook=false;
find('.lot').onclick=()=>{
  if(parent===window){location.href='../../?card=rothschild';return;}
  askingBook=true;soundAt();notify('svecha:lot');
};
find('.mark').onclick=pauseBook;
function scoreTitle(){
  return {wedding:'Свадебный танец',solo:'Последняя мелодия'}[playingScore]||(scenes[index]?.place==='river'?'У реки':'Звуки городка');
}
let playingScore='';
function countLights(){
  losses=[...responses.values()].filter(r=>!r.correct).length;
  candles.forEach((c,i)=>c.classList.toggle('out',i<losses));
  find('.candles').setAttribute('aria-label','Свечей горит: '+(3-losses));

}
function wrongEnding(){
  if(parent!==window)notify('svecha:alternative');
  else {sessionStorage.removeItem(readingPlace);location.href='../../?ending=author&role='+role;}
}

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
      if(n===4){
        if(/пьяв|пияв/.test(copy)) place='clinic';
        else if(beat<2||actor==='Яков') place='waiting';
        else if(actor==='Фельдшер'||beat===2)place='doctor';
        else place='clinic';
      }
      if(n===5 && /обмыли|кладбищ/.test(copy)) place='procession';
      if(n===6)place=copy.startsWith('Ротшильд помертвел')?'boys':actor||beat>=2?'street':'lone';
      if(n===8) place=beat===0?'bedside':beat===1?'powders':'porch';
      const choice=suggestions[n];
      if(choice && ((n===2&&actor==='Ротшильд')||(n===5&&copy.includes('мерещится'))||(n===9&&copy.includes('Подойди, ничего')))){
        scenes.push({chapter:n,place,text:choice[1],choice});
      }
      if(n===10) place=copy.startsWith('И теперь')?'dawn':'priest';
      // Split only at actual changes of narrator, speech and inner monologue.
      const segments=actor?[...item.children].map(node=>[node.textContent,node.matches('.speech')?actor:'']):
        copy.split(/(«Ишь ты, выдра!»|Зачем люди делают всегда именно не то, что нужно\?|Зачем вообще люди мешают жить друг другу\?|«Ваххх!\.\.»)/).map((text,i)=>[text,i%2?n===10?'Ротшильд':'Яков':'',i%2 && n!==10]);
      const attribution=[];
      for(const [part,who,thought] of segments){
        const text=part.trim().replace(/^—\s*/,'');
        if(!text)continue;
        if(actor&&!who){attribution.push(text);continue;}
        for(const passage of chunks(text,who?100:170)){
          scenes.push({chapter:n,place,actor:who,thought,text:passage});
        }
      }
      if(attribution.length) scenes.at(-1).aside=attribution.join(' ');
    }

  }
  // Mark the performances in the actual text, independently of the background painting.
  let playing='';
  for(const scene of scenes){
    if(scene.place==='wedding'&&/на свадьбах/.test(scene.text))playing='wedding';
    if(scene.place==='porch'&&/заиграл/.test(scene.text)||scene.place==='gate'&&/И опять заиграл/.test(scene.text)||scene.place==='dawn'&&/оставил флейту/.test(scene.text))playing='solo';
    if(scene.choice||/Ротшильду;|Скрипнула щеколда/.test(scene.text)||!['wedding','porch','gate','dawn'].includes(scene.place))playing='';
    scene.music=playing;
  }
  scenes.push({chapter:11,place:'dawn',text:'За окном уже светает. Пора закрыть книгу.'});
  scenes.forEach((scene,i)=>scene.id=scene.chapter+'-'+i);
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
  waiting:{Яков:[.675,.45]},doctor:{Фельдшер:[.47,.262]},clinic:{Фельдшер:[.228,.34],Яков:[.861,.492]},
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
  const current=scenes[index];
  const focus=current.choice?faces[current.place]?.[current.choice[0]]:null;
  const x=anchor?.[0]??focus?.[0]??({ledger:.26,doctor:.595,waiting:.66,workroom:.54}[current.place]??.5);
  const side=x>.5?.63:.37;
  const limit=Math.max(0,(w*zoom-innerWidth)/2);
  const pan=Math.min(limit,Math.max(-limit,(.5-x)*w*zoom+(anchor?side-.5:0)*innerWidth-lateral*w/100));
  const tilt=Math.max(0,Math.min((h*zoom-screen.offsetHeight)/2,progress*h*.042));
  scenery.style.transform='translate('+pan+'px,'+(-tilt)+'px) scale('+zoom+')';
  if(!anchor) return;
  const mx=innerWidth*.5+(x-.5)*w*zoom+pan;
  const my=scenery.offsetTop+(anchor[1]-.5)*h*zoom-tilt;
  const top=Math.min(screen.offsetHeight-Math.max(56,telling.offsetHeight)-62, Math.max(my+26,screen.offsetHeight*(innerWidth<700?.56:.53)));
  const width=Math.min(innerWidth*.84,420);
  const left=Math.max(innerWidth*.06,Math.min(innerWidth*.94-width,mx-width*(x>.5?.76:.24)));
  telling.style.setProperty('--box-x',left+'px');
  telling.style.setProperty('--box-y',top+'px');
  telling.style.setProperty('--bubble-width',width+'px');
  telling.style.setProperty('--tail',Math.max(28,Math.min(width-28,mx-left))+'px');
  telling.style.setProperty('--height',Math.max(18,top-my-11)+'px');
}

// Two passes on the same copper plate. Edges print first, then cross-hatching.
// Both are made only once, from the exact landscape used at the end of the move.
function engraveStreet(image) {
  const hatch=document.createElement('canvas'), outline=document.createElement('canvas');
  const w=hatch.width=outline.width=1152, h=hatch.height=outline.height=648;
  const pen=hatch.getContext('2d'), nib=outline.getContext('2d');
  if(!pen||!nib)return;
  pen.drawImage(image,0,0,w,h);
  const impression=pen.getImageData(0,0,w,h), lines=nib.createImageData(w,h);
  const data=impression.data, contours=lines.data;
  const tones=new Float32Array(w*h);
  for(let n=0;n<tones.length;n++){
    const i=n*4;
    tones[n]=(data[i]*.32+data[i+1]*.56+data[i+2]*.12)/255;
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const n=y*w+x, i=n*4, t=tones[n];
    const edge=Math.max(0,tones[n-1]+tones[n+1]+tones[n-w]+tones[n+w]-4*t);
    const bend=Math.sin(x*.057)+Math.cos(y*.11)*.45;
    const cut=Math.sin((x+y*1.65)*.61+bend);
    const cross=Math.sin((x-y*1.1)*.70-bend);
    const density=.72-t+.24*cut+.17*cross+1.6*edge;
    data[i]=62;data[i+1]=29;data[i+2]=13;
    data[i+3]=240*ease(.04,.69,density);
    contours[i]=50;contours[i+1]=26;contours[i+2]=16;
    contours[i+3]=255*ease(.03,.38,edge);
  }
  pen.putImageData(impression,0,0);
  nib.putImageData(lines,0,0);
  hatch.className='hatching';
  picture.prepend(outline,hatch);
  picture.style.backgroundImage='none';
}

function printStreet(t){
  const reducedView=reduced.matches;
  const width=spread.offsetWidth;
  const approach=ease(.17,.58,t);
  const dive=ease(.51,.995,t);
  const colour=ease(.58,.95,t);
  const ash=ease(.09,.49,t);
  // Origin sits exactly on the centre of the printed street. Finish at
  // composeFrame's scale, including when a portrait screen crops the street.
  const fit=scenery.offsetWidth*1.02/(width*.272);
  const start=Math.min(.164,Math.max(0,(width-innerWidth)/width)*.43);
  const shift=start-(start+.163)*approach;
  const scale=Math.exp(Math.log(1.48)*approach+Math.log(fit/1.48)*dive);
  spread.style.transform=reducedView?'none':'scale('+scale+')';
  spread.style.translate=(-50+100*(reducedView?start:shift))+'% -50%';
  picture.style.setProperty('--edge',(11*(1-ease(.85,.995,t))+.05)+'%');
  picture.style.setProperty('--colour',colour);
  picture.style.setProperty('--lines',ease(.16,.50,t));
  picture.style.setProperty('--radius',(ease(.03,.53,t)*122)+'%');
  screen.toggleAttribute('data-awake',!reducedView && t>.39);
  picture.style.setProperty('--breath',reducedView?0:ease(.39,.66,t));
  picture.style.setProperty('--lamps',reducedView?0:ease(.35,.52,t)*(1-ease(.76,.94,t)));
  picture.style.opacity=String(ease(.025,.19,t));
  ink.style.setProperty('--ash',reducedView?0:ash);
  oldPage.style.opacity=String(1-ease(reducedView ? .72 : .975,1,t));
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
      letter.style.setProperty('--dx',(10+Math.sin(drift)*4).toFixed(2));
      letter.style.setProperty('--dy',(-4+Math.cos(drift)*4.3).toFixed(2));
      letter.style.setProperty('--lag',(number%9*.042).toFixed(3));
      letter.style.setProperty('--turn',(Math.cos(drift)*67).toFixed(1));
      cluster.append(letter);
    }
    ink.append(cluster,document.createTextNode(' '));
  }
  const glyphs=[...ink.querySelectorAll('i')];
  const started=performance.now()+150;
  let lit=0;
  function paintInk(now) {
    const shown=reduced.matches?glyphs.length:Math.floor((now-started)*speed.value/1000);
    while(lit<Math.min(shown,glyphs.length)) glyphs[lit++].classList.add('visible');
    if(shown<glyphs.length) printingInk=requestAnimationFrame(paintInk);
  }
  printingInk=requestAnimationFrame(paintInk);
  const street=new Image();
  street.onload=()=>engraveStreet(street);
  street.src=asset('lane');
  picture.style.backgroundImage='url("'+street.src+'")';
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

new ResizeObserver(requestPaint).observe(telling);
function choose(data, sceneIndex){
  prompts.replaceChildren();
  const face=find('.reaction');
  face.hidden=!data;
  telling.toggleAttribute('data-advice',!!data);
  if(!data)return;
  const [actor,,options,right,fact]=data;
  face.dataset.actor=actor;
  const result=responses.get(sceneIndex);
  face.dataset.result=result?result.correct?'yes':'no':'ask';
  face.textContent=result?result.correct?'Верно · все огни на месте':'Мимо · одна свеча погасла':'Ваш совет';
  if(result){
    if(losses>=3)extraEnding();
    return;
  }
  options.forEach((text,option)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=text;
    button.onclick=()=>{
      if(sceneIndex!==index||responses.has(index))return;
      responses.set(index,{correct:option===right,text:fact,option});
      countLights();showText(fact);choose(data,index);requestPaint();
      if(option!==right){
        if(!reduced.matches) candles.findLast(c=>c.classList.contains('out'))?.animate(
          [{opacity:1},{opacity:.4},{opacity:1}],{duration:240,easing:'ease-out'});
        touchWood();
      }
      save();
    };
    prompts.append(button);
  });
}
function extraEnding(){
  const exit=document.createElement('button');
  exit.textContent='Все три погасли · К Чехову';
  exit.onclick=wrongEnding;
  prompts.append(exit);
}
let fadeFrame;
function soundAt(){
  const place=scenes[index]?.place;
  const playing=soundEnabled&&!musicHold&&!askingBook&&!screen.hasAttribute('data-opening')&&!document.hidden;
  playingScore=scenes[index]?.music||'';
  const outside=['lane','street','boys','gate','porch','lone'].includes(place);
  const levels={cart:ambientLevel*(outside?.59:0),hens:natureLevel*(outside?.19:0),
    marsh:place==='river'?natureLevel*.35:0, water:place==='river'?ambientLevel*.55:0,
    fire:ambientLevel*(['bedside','ledger','workroom','priest'].includes(place)?.65:0),
    glass:effectsLevel*(['clinic','doctor','waiting','powders'].includes(place)?.66:0)};
  const targets=[];
  for(const [id,player] of Object.entries(audio)){
    const target=levels[id]??(playingScore===id&&music?musicLevel*.55:0);
    const silence=!playing||!target;
    if(silence){player.muted=true;player.pause();player.volume=0;continue;}
    if(target&&player.paused){player.volume=0;void player.play().catch(()=>{});}
    player.muted=false;
    targets.push([player,player.volume,target]);
  }
  cancelAnimationFrame(fadeFrame);
  const at=performance.now();
  function fade(now){
    const t=ease(0,720,now-at);
    for(const [player,from,target] of targets){
      player.volume=from+(target-from)*t;
      if(t===1&&!target)player.pause();
    }
    if(t<1)fadeFrame=requestAnimationFrame(fade);
  }
  fadeFrame=requestAnimationFrame(fade);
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
  try {sessionStorage.setItem(readingPlace,JSON.stringify({index,answers:[...responses].map(([n,r])=>[scenes[n].chapter,r.option])}));}
  catch { /* The story also works without storage. */ }
}

const wickCanvas=find('.last-flame');
const wickContext=wickCanvas.getContext('2d');
const endingFlame=makeFlame();
let wickAnimation;
function extinguish(){
  const began=performance.now();
  function draw(now){
    const t=(now-began)/1000;
    const glow=reduced.matches?0:1-ease(1.28,1.97,t);
    wickContext.clearRect(0,0,640,600);
    wickContext.save();
    wickContext.translate(320,196);
    endingFlame(wickContext,t,glow);
    wickContext.restore();
    if(glow)wickAnimation=requestAnimationFrame(draw);
  }
  draw(began);
}
function enter(next){
  const scene=scenes[next];
  if(!scene) return;
  index=next;
  if(previousStage!==scene.place){
    landscape.style.backgroundImage='url("'+asset(scene.place)+'")';
    scenery.dataset.place=scene.place;
    animateSetting(scene.place);
    if(!reduced.matches && previousStage) {
      scenery.getAnimations().filter(a=>a.id==='exposure').forEach(a=>a.cancel());
      scenery.animate([{filter:'brightness(.78)'},{filter:'brightness(1)'}],
        {duration:280,easing:'ease-out',id:'exposure'});
    }
    previousStage=scene.place;
    lateral=0;
    objectWhisper.textContent='';
  }
  closeDetail();
  objectWhisper.textContent='';
  telling.dataset.stage=scene.place;
  room.hidden=scene.place!=='workroom';
  const restored=responses.get(index);
  const actor=scene.actor||'';
  frameSpeech(actor,scene.thought);
  find('.aside').textContent=scene.aside||'';
  showText(restored?.text||scene.text);
  choose(scene.choice,next);
  find('.abacus').hidden=!(scene.place==='ledger');
  find('.finish').hidden=scene.chapter!==11;
  find('.back').disabled=false;
  find('.forward').hidden=next===scenes.length-1;
  screen.toggleAttribute('data-dawn',scene.chapter===11);
  cancelAnimationFrame(wickAnimation);
  if(scene.chapter===11)extinguish();
  countLights();
  soundAt(scene.chapter);
  save();
}

function ease(from,to,value){
  const f=Math.max(0,Math.min(1,(value-from)/(to-from)));
  return f*f*(3-2*f);
}

let lastHeight=screen.offsetHeight, lastPosition=null;
function paint(){
  frame=undefined;
  if(!scenes.length || screen.hasAttribute('data-closing')) return;
  const currentHeight=screen.offsetHeight;
  // Closing the reader can produce one last resize with a zero-height iframe.
  if(!currentHeight) return;
  if(lastPosition!==null&&currentHeight!==lastHeight){
    scrollTo({top:lastPosition*currentHeight*.83,behavior:'instant'});
  }
  lastHeight=currentHeight;
  const position=scrollY/(currentHeight*.83);
  lastPosition=position;
  const walking=Math.max(0,position-openingLength);
  let next=Math.max(0,Math.min(scenes.length-1,Math.floor(walking+.08)));
  const stop=scenes.findIndex((s,n)=>s.choice&&(!responses.has(n)||losses===3&&s.chapter===9));
  if(stop>=0 && next>stop){
    next=stop;lastPosition=openingLength+next+.01;
    scrollTo({top:(openingLength+next+.01)*screen.offsetHeight*.83,behavior:'instant'});
  }
  find('.forward').disabled=next===stop;
  if(!viewDetail.hidden && next!==index)closeDetail();
  const opening=position<openingLength;
  // Let the street breathe between the printed words and the next paragraph.
  screen.toggleAttribute('data-first-view',!opening && next===0);
  const wasOpening=screen.hasAttribute('data-opening');
  screen.toggleAttribute('data-opening',opening);
  if(next!==index) enter(next);
  else if(wasOpening!==opening) soundAt(scenes[next]?.chapter);
  const current=scenes[next];
  progress=Math.max(0,Math.min(1,(walking-current.start)/current.length));
  oldPage.hidden=!opening;
  if(opening) {
    lateral=0;
    printStreet(position/openingLength);
  }
  if(wasOpening!==opening) {
    const button=find('.forward');
    button.textContent=opening?'Войти в рассказ →':'Вперёд →';
    button.setAttribute('aria-label',button.textContent.replace(' →',''));
  }
  composeFrame();
}

// The arrows follow the same path as scrolling. Wheel and touch take over immediately.
let pageMotion=0;
function releasePage(){
  cancelAnimationFrame(pageMotion);
  pageMotion=0;
}
for(const event of ['pointerdown','wheel','touchstart','keydown']){
  window.addEventListener(event,releasePage,{capture:true,passive:true});
}
function crossPage(target){
  releasePage();
  const from=scrollY/(screen.offsetHeight*.83);
  const started=performance.now();
  const duration=reduced.matches?0:Math.min(3700,530+Math.abs(target-from)*1460);
  function travel(now){
    const t=duration?ease(0,duration,now-started):1;
    scrollTo({top:(from+(target-from)*t)*screen.offsetHeight*.83,behavior:'instant'});
    pageMotion=t<1?requestAnimationFrame(travel):0;
  }
  travel(started);
}

function navigate(step){
  if(!panel.hidden){clearPanel();return;}
  if(!viewDetail.hidden){closeDetail();return;}
  if(step<0 && responses.delete(index)){
    candles.forEach(c=>c.getAnimations().forEach(animation=>animation.cancel()));
    enter(index);requestPaint();
    return;
  }
  if(step>0&&find('.forward').disabled)return;

  if(screen.hasAttribute('data-opening') && step>0) {
    crossPage(openingLength+.018);
    return;
  }
  soundAt(scenes[index]?.chapter);
  if(step<0 && screen.hasAttribute('data-opening') && scrollY>2){crossPage(0);return;}
  if(step<0 && screen.hasAttribute('data-opening')){if(parent===window)home();else notify('svecha:cabinet');return;}
  if(step<0 && index===0) {
    crossPage(0);
    return;
  }
  if(step>0 && index===scenes.length-1){find('.finish').click();return;}
  const next=Math.max(0,Math.min(scenes.length-1,index+step));
  window.scrollTo({top:(openingLength+next+.018)*screen.offsetHeight*.83,behavior:reduced.matches?'instant':'smooth'});
}

function clickAbacus(){
  if(!soundEnabled || !effectsLevel) return;
  prepareEffects();
  const seed=audioContext.createBuffer(1,.052*audioContext.sampleRate,audioContext.sampleRate);
  const samples=seed.getChannelData(0);
  const pitch=520;
  for(let i=0;i<samples.length;i++){
    const time=i/audioContext.sampleRate;
    samples[i]=.11*(Math.sin(time*2*Math.PI*pitch)+.32*(Math.random()*2-1))*Math.exp(-time*110);
  }
  const source=audioContext.createBufferSource();
  source.buffer=seed;
  source.connect(effectsBus);
  source.start(audioContext.currentTime);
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

find('.abacus').onclick=()=>{
  showPanel('Счёты Якова','Тысяча рублей под четыре процента. Переложите четыре костяшки по десять рублей.');
  const rail=document.createElement('div');rail.className='rail';
  extras.append(rail);
  let total=0;
  for(let i=0;i<4;i++){
    const bead=document.createElement('button');bead.setAttribute('aria-label','Прибавить десять рублей');
    bead.onclick=()=>{bead.disabled=true;bead.classList.add('counted');clickAbacus();total+=10;
      panel.querySelector('p').textContent=total<40?total+' рублей. Ещё '+(4-total/10)+' из четырёх.':'Сорок рублей процентов. Яков и эти деньги записал в убыток, хотя никогда их не получал.';};
    rail.append(bead);
  }
};
find('.forward').onclick=()=>navigate(1);
find('.back').onclick=()=>navigate(-1);
function displaySound(){
  find('.mute').setAttribute('aria-pressed',String(soundEnabled));
  find('.mute').title=soundEnabled?'Выключить звук':'Включить звук';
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
  showPanel(scoreTitle(),playingScore?'Инструментальная миниатюра для игры «Свеча» · синтезированная запись.':'Слышны только звуки окружающего мира. Музыка появится по ходу рассказа.');
  extra(music?'Выключить музыку':'Включить музыку',()=>{music=!music;clearPanel();});
};
line.addEventListener('click',()=>find('.reveal').click());
ink.addEventListener('click',()=>find('.reveal').click());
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
  try {sessionStorage.setItem(readingPlace+'-last',sessionStorage.getItem(readingPlace));sessionStorage.removeItem(readingPlace);localStorage.removeItem(markerKey);} catch {}
  if(parent===window) location.href='../../index.html?finish=violin';
  else notify('svecha:rothschild-finished',{completed:true});
  },reduced.matches?0:2110);
};
document.addEventListener('keydown',event=>{
  if(!panel.hidden){if(event.key==='Escape')clearPanel();return;}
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
  if(event.data?.type==='svecha:resume-lot'){askingBook=false;soundAt();}
  if(event.data?.type==='svecha:pause-village'){
    musicHold=true;
    soundAt(0);
  }
  if(event.data?.type==='svecha:village-sound'){
    soundEnabled=event.data.enabled;
    natureLevel=(event.data.nature??45)/100;
    ambientLevel=(event.data.ambient??55)/100;
    displaySound();
    musicHold=!panel.hidden&&panel.querySelector('h2').textContent.includes('Закладка');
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
    const marked=new URLSearchParams(location.search).has('resume');
    const data=JSON.parse((marked?localStorage.getItem(markerKey):sessionStorage.getItem(readingPlace))||'null');
    restore=data?.index||0;
    for(const [chapter,option] of data?.answers||[]){
      const n=scenes.findIndex(s=>s.chapter===chapter&&s.choice);
      if(n<0||![0,1].includes(option))continue;
      const choice=scenes[n].choice;
      responses.set(n,{option,text:choice[4],correct:choice[3]===option});
    }
    countLights();
  }catch { /* The story starts on its first page. */ }
  if(!Number.isFinite(restore)||restore<0) restore=0;
  if(restore) window.scrollTo({top:(openingLength+Math.min(restore,scenes.length-1))*screen.offsetHeight*.83,behavior:'instant'});
  displaySound();paint();
}).catch(()=>{
  showText('Не удалось открыть страницы. Обновите страницу.');
});
