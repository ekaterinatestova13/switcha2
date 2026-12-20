// One set of secondary actions for the desk, the walk and the embedded reader.
// Keep the original buttons and handlers, including their disabled/hidden states.
(() => {
  function toolbar(selector, actions) {
    const bar = document.querySelector(selector);
    if (!bar) return;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'film-menu';
    trigger.title = 'Меню';
    trigger.setAttribute('aria-label', 'Меню');
    trigger.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 8h18M3 16h18"/></svg>';
    const list = document.createElement('div');
    list.className = 'film-actions';
    list.id = 'actions-' + selector.slice(1);
    list.setAttribute('role','group');
    list.setAttribute('aria-label','Меню сеанса');
    list.hidden = true;
    trigger.setAttribute('aria-controls',list.id);
    trigger.setAttribute('aria-expanded','false');
    for (const [target,label] of actions) {
      const control = bar.querySelector(target);
      if (!control) continue;
      control.classList.add('in-film-menu');
      if(control.classList.contains('opening-help'))control.hidden=false;
      const action = document.createElement('button');
      action.type='button';
      action.textContent=label;
      const sync = () => {
        action.hidden=control.hidden;
        action.disabled=control.disabled;
      };
      new MutationObserver(sync).observe(control,{attributes:true,attributeFilter:['hidden','disabled']});
      sync();
      action.onclick=()=>{ close(true); control.click(); };
      list.append(action);
    }
    function close(focus=false){
      if(list.hidden) return;
      list.hidden=true;
      trigger.setAttribute('aria-expanded','false');
      if(focus) trigger.focus({preventScroll:true});
    }
    trigger.onclick=()=>{
      if(!list.hidden) return close(true);
      list.hidden=false;
      trigger.setAttribute('aria-expanded','true');
      list.querySelector('button:not([hidden]):enabled')?.focus({preventScroll:true});
    };
    document.addEventListener('keydown',e=>{
      if(!list.hidden && e.key==='Escape'){
        e.preventDefault(); e.stopPropagation(); close(true);
      }
    },true);
    for(const event of ['pointerdown','focusin']) document.addEventListener(event,e=>{
      if(!trigger.contains(e.target) && !list.contains(e.target)) close();
    });
    window.addEventListener('scroll',()=>close(),{passive:true});
    bar.append(trigger,list);
  }
  toolbar('.opening-tools', [['.opening-settings','Настройки'],['#opening-score','Что звучит'],['.opening-help','Как проходит ночь'],['.jump-end','В конец']]);
  toolbar('.game-tools', [['#open-settings','Настройки'],['#music-info','Что звучит'],['#end-session','В конец']]);
  toolbar('.tools', [['.mix','Настройки звука'],['.hear','Что звучит']]);
})();
