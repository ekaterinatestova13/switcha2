// The guest's name lives only in this page, never in the URL or in requests.
function makeAutograph(root,sound,accept) {
  const find=s=>root.querySelector(s);
  const dialog=find('#typecase'), input=find('#guest-name'), keys=find('.keys');
  const signature=find('.autograph'), drop=find('.ink-drop'), hand=find('.writing-hand');
  const layouts=[['йцукенгшщзхъ','фывапролджэ','ячсмитьбюё'],['qwertyuiop','asdfghjkl','zxcvbnm'],['1234567890','-_.@!?#&','()/+,:']];
  let layout=0, caps=true;
  const carriage=find('.type-carriage');
  function advance(){
    const n=input.value.length;
    carriage.style.setProperty('--shift',(Math.min(n,24)*-.24)+'%');
    carriage.style.setProperty('--letter',Math.min(2.4,58/Math.max(1,n))+'cqw');
  }
  function strike(returning=false) {
    sound.play(returning?'carriage':'key');
    carriage.getAnimations().forEach(animation=>animation.cancel());
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      carriage.animate(
        returning?[{translate:'-11px 0'},{translate:'13px 0'},{translate:'0 0'}]
          :[{translate:'2px 0'},{translate:'0 0'}],
        {duration:returning?430:95,easing:'ease-out'}
      );
    }
    advance();
  }
  const redraw=()=>{
    keys.replaceChildren();
    for(const row of [...layouts[layout],[layout===0?'ABC':'АБВ',layout===2?'abc':'123','Пробел','Ввод']]){
      const group=document.createElement('div');
      keys.append(group);
      const list=[...row];
      if(row===layouts[layout][2]) {list.unshift('⇧');list.push('⌫');}
      for(const key of list){
        const b=document.createElement('button');
        b.type=key==='Ввод'?'submit':'button';
        b.textContent=key.length===1 ? key.toUpperCase():key;
        if(key==='Ввод') b.disabled=!input.value.trim();
        if(key==='⇧') {b.setAttribute('aria-label','Заглавные'); b.setAttribute('aria-pressed',caps);}
        if(key==='⌫') b.setAttribute('aria-label','Стереть');
        b.addEventListener('click',()=>{
          if(key==='Ввод') return;
          strike();
          if(key==='⇧') caps=!caps;
          else if(['123','abc','АБВ','ABC'].includes(key)) layout=key==='АБВ'?0:key==='123'?2:1;
          else {
            const a=input.selectionStart, z=input.selectionEnd;
            const glyph=key==='Пробел'?' ':caps?key.toUpperCase():key;
            if(key==='⌫') input.setRangeText('',a===z ? Math.max(0,a-1):a,z,'end');
            else if(input.value.length-z+a<input.maxLength) input.setRangeText(glyph,a,z,'end');
            caps=!input.value;
          }
          advance();input.focus({preventScroll:true});
          redraw();
        });
        group.append(b);
      }
    }
  };
  let questionMode=false, signedName='';
  const question=document.querySelector('#fortune-question');
  const home=dialog.parentNode;
  const roles=dialog.querySelector('.type-roles');
  const toggle=find('.keyboard-switch'), nativeSubmit=find('.native-submit');
  function keyboardMode(native) {
    dialog.classList.toggle('native',native);
    toggle.setAttribute('aria-pressed',String(native));
    toggle.textContent=native?'Печатная машинка':'Клавиатура телефона';
    nativeSubmit.hidden=!native;
    input.inputMode=native?'text':'none';
  }
  toggle.onclick=()=>{
    input.blur();
    keyboardMode(!dialog.classList.contains('native'));
    input.focus({preventScroll:true});
  };
  function openKeyboard(asking){
    keyboardMode(false);
    questionMode=asking;
    roles.hidden=asking;
    input.maxLength=asking?100:24;
    input.value=asking?question.value:signedName;
    input.placeholder=asking?'Ваш вопрос книге':'Имя или ник';
    dialog.setAttribute('aria-label',input.placeholder);
    dialog.querySelector('label[for=guest-name]').textContent=input.placeholder;
    caps=!input.value;
    if(asking) document.body.append(dialog);
    redraw();
    carriage.querySelector('.paper-label').textContent=asking?'Ваш вопрос книге':'Назови себя';
    advance();
    dialog.showModal();
    input.focus({preventScroll:true});
  }
  question.onclick=()=>openKeyboard(true);
  question.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();openKeyboard(true);}
  };
  dialog.addEventListener('close',()=>{
    if(questionMode){
      home.append(dialog);
      input.value=signedName;
      questionMode=false;
    }
  });
  find('.sign-pact').onclick=()=>openKeyboard(false);

  find('.fold').onclick=()=>dialog.close();
  input.oninput=()=>{caps=!input.value;strike();redraw();};
  let duration=0, preparing=false;
  const canvas=document.createElement('canvas');
  const metrics=canvas.getContext('2d');
  function fit() {
    if(!signature.textContent) return;
    signature.style.fontSize='';
    const styles=getComputedStyle(signature);
    const base=parseFloat(styles.fontSize);
    const available=signature.parentElement.clientWidth;
    metrics.font=styles.fontWeight+' '+base+'px '+styles.fontFamily;
    const text=metrics.measureText(signature.textContent);
    const rendered=Math.max(signature.scrollWidth,text.actualBoundingBoxLeft+text.actualBoundingBoxRight+base*.4);
    if(rendered>available*.9) signature.style.fontSize=base*available*.9/rendered+'px';
  }
  new ResizeObserver(fit).observe(signature.parentElement);
  dialog.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const name=input.value.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim();
    if(!name || preparing) return;
    if(questionMode){
      strike(true);
      question.value=name;
      question.dispatchEvent(new Event('input',{bubbles:true}));
      dialog.close();
      return;
    }
    signedName=name;
    preparing=true;
    strike(true);
    root.dataset.guestRole=dialog.querySelector('[name=guest-role]:checked').value;
    signature.textContent=name;
    signature.style.clipPath='inset(-50% 100% -50% -18%)';
    if(document.fonts) await document.fonts.load('400 30px "Marck Script"',name).catch(()=>{});
    preparing=false;
    if(!dialog.open || signature.textContent!==name) return;
    dialog.close();
    fit();
    duration=Math.min(2600,800+name.length*128);
    accept();
  };

  // Pools feather into the fibres; the lens follows the actual end of the name.
  const bloom=find('.ink-bloom canvas');
  const c=bloom.getContext('2d');
  c.translate(360,360);
  c.fillStyle='#090608';
  for(let i=0;i<200;i++){
    const a=2*Math.PI*i/200;
    const r=258+14*Math.sin(7*a)+11*Math.cos(11*a)+Math.random()*12;
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.91);
  }
  c.closePath();c.fill();
  for(let i=0;i<2400;i++){
    const a=Math.random()*Math.PI*2;
    const r=215+Math.pow(Math.random(),3)*116;
    c.globalAlpha=.12+Math.random()*.8;
    c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*.91,1+Math.random()**4*11,0,Math.PI*2);c.fill();
  }
  return {
    write(t,rest){
      const f=Math.max(0,Math.min(1,(t-380)/duration));
      const end=(t-380-duration)/740;
      const approach=1-easeBetween(t,0,380);
      const lift=easeBetween(end,0,.52);
      const retreat=easeBetween(end,.88,1.38);
      const x=50+(f-.5)*100*signature.offsetWidth/signature.parentElement.offsetWidth;
      const tip=x+lift*3+retreat*150;
      const y=68+Math.sin(f*signature.textContent.length*10)*10*(1-lift)-lift*71;
      signature.style.clipPath=f===1?'none':'inset(-50% '+(100-f*100)+'% -50% -18%)';
      hand.style.left=(tip+approach*(rest-x))+'%';
      hand.style.top=(y-35*approach-30*retreat)+'%';
      hand.style.rotate=(Math.sin(f*20)*2-1+lift*6)+'deg';
      drop.style.left=(x+3)+'%';
      drop.style.top=(-3+71*easeBetween(end,.64,1)**2)+'%';
      drop.style.opacity=easeBetween(end,.46,.64);
      drop.classList.toggle('landed',end>=1);
      return end;
    },
    origin(){
      if(!signature.textContent) return '50% 50%';
      const box=signature.parentElement, pact=box.parentElement, table=pact.parentElement;
      return [(pact.offsetLeft+box.offsetLeft+drop.offsetLeft)/table.offsetWidth,
        (pact.offsetTop+box.offsetTop+drop.offsetTop)/table.offsetHeight].map(x=>x*100+'%').join(' ');
    },
    clear(){
      signedName=signature.textContent=input.value='';
      caps=true;
      preparing=false;
      delete root.dataset.guestRole;
      drop.style.opacity=0;
      if(dialog.open) dialog.close();
    }
  };
}
