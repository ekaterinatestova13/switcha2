const readingWork = document.body.dataset.work || 'violin';
const isGraphicStory = !document.body.classList.contains('medium-reader');
const hasComic = ['violin', 'dog', 'sisters', 'nose', 'coat', 'inspector', 'heart', 'eggs', 'master'].includes(readingWork);
const readingParameters = new URLSearchParams(location.search);
const readingStateKey = 'svecha-reading-' + readingWork + '-1';
let readingPreferences = {};
let readingState = {};
function readStored(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}
readingPreferences = readStored('svecha-settings');
readingState = readStored(readingStateKey);
delete readingState.answers;
delete readingState.quizVersion;
if (!Array.isArray(readingState.notes)) readingState.notes = [];
function saveReadingState() {
  try {
    localStorage.setItem(readingStateKey, JSON.stringify(readingState));
    return true;
  } catch {
    readingNotice.textContent = 'Браузер не смог сохранить запись. Проверь, разрешено ли хранение данных сайта.';
    return false;
  }
}
const initialReadingLevel = isGraphicStory ? 'easy' : readingParameters.get('level') || readingPreferences.level || 'medium';
document.body.dataset.readingLevel = ['easy','medium','deep'].includes(initialReadingLevel) ? initialReadingLevel : 'medium';
document.body.dataset.readingTheme = readingPreferences.readingTheme === 'dark' ? 'dark' : 'light';
document.body.dataset.layout = document.body.dataset.readingLevel === 'deep' ? 'notes' : 'book';
function readingPage(value) {
  if (value === 'easy') return readingWork === 'violin' ? 'index.html' : 'comic-' + readingWork + '.html';
  return readingWork === 'violin' ? 'medium.html' : 'text-' + readingWork + '.html';
}
if (hasComic && !isGraphicStory && document.body.dataset.readingLevel === 'easy') {
  const comicUrl = new URL(location.href);
  comicUrl.pathname = comicUrl.pathname.replace(/[^/]+$/, readingPage('easy'));
  location.replace(comicUrl.href);
}
const readingToolbar = document.createElement('section');
readingToolbar.className = 'reading-toolbar';
readingToolbar.setAttribute('aria-label', 'Управление чтением');
readingToolbar.innerHTML = '<button type="button" id="reading-bookmark">Поставить закладку</button><button type="button" id="reading-resume" hidden>Вернуться к закладке</button><button type="button" id="reading-clear-bookmark" hidden>Сбросить закладку</button><button type="button" id="reading-notes" hidden>Мои заметки</button><p id="reading-notice" role="status"></p>';
document.querySelector('.comic-stages').after(readingToolbar);
const readingNotice = document.querySelector('#reading-notice');
function changeReadingLevel(value) {
  savePlaceAutomatically();
  const target = new URL(location.href);
  target.pathname = target.pathname.replace(/[^/]+$/, readingPage(value));
  target.searchParams.delete('layout');
  target.searchParams.set('level',value);
  target.searchParams.set('resume','1');
  target.hash = '';
  location.assign(target.href);
}
window.addEventListener('message',event=>{
  if (event.origin===location.origin && event.source===window.parent && event.data?.type==='svecha:reading-theme') {
    document.body.dataset.readingTheme = readStored('svecha-settings').readingTheme === 'dark' ? 'dark' : 'light';
  }
  if (event.origin===location.origin && event.source===window.parent && event.data?.type==='svecha:reading-level' &&
      ['easy','medium','deep'].includes(event.data.level) && event.data.level!==document.body.dataset.readingLevel) changeReadingLevel(event.data.level);
});
const passages = [...document.querySelectorAll('.original-paragraph, .narration, .utterance, .overprint, .story-caption')];
passages.forEach((p,index)=>{p.dataset.readingPassage=String(index);if(!p.id)p.id='passage-'+index;});
const normalizeReadingText = text => text.replace(/\s+/gu,' ').trim();
const passageTexts = passages.map(p=>p.textContent);
for (const note of readingState.notes) {
  if (!note.quote || passageTexts[note.index]?.includes(note.quote)) continue;
  const index = passageTexts.findIndex(text => text.includes(note.quote));
  if (index >= 0) note.index = index;
}
function currentPassage() {
  const top = Math.max(window.innerHeight*.28, readingToolbar.getBoundingClientRect().bottom + 8);
  return passages.find(p=>p.getBoundingClientRect().bottom>top) || passages.at(-1);
}
function setBookmark(automatic = false) {
  const passage=currentPassage();
  if(!passage)return;
  const previous = { ...readingState };
  delete readingState.skipAutoBookmark;
  readingState.bookmark = {
    text: normalizeReadingText(passage.textContent).slice(0, 100),
    index: passages.indexOf(passage),
    chapter: passage.closest('.chapter')?.id,
    format: isGraphicStory ? 'comic' : 'text',
    date: Date.now(),
    automatic,
    edition: document.body.dataset.bookmarkEdition || '',
  };
  readingState.bookmarkChangedAt = readingState.bookmark.date;
  if(saveReadingState()){
    readingNotice.textContent='Закладка сохранена в этом браузере.';
    renderBookmark();
  } else readingState = previous;
}
function savePlaceAutomatically() {
  if (!readingState.skipAutoBookmark && (!readingState.bookmark || readingState.bookmark.automatic)) setBookmark(true);
}
const bookmarkButton = document.querySelector('#reading-bookmark');
const resumeBookmark = document.querySelector('#reading-resume');
const clearBookmark = document.querySelector('#reading-clear-bookmark');
function renderBookmark() {
  resumeBookmark.hidden = clearBookmark.hidden = !readingState.bookmark;
}
document.addEventListener('svecha:save-place', savePlaceAutomatically);
renderBookmark();
bookmarkButton.addEventListener('click', () => setBookmark());
clearBookmark.addEventListener('click', () => {
  const previous = { ...readingState };
  delete readingState.bookmark;
  readingState.skipAutoBookmark = true;
  readingState.bookmarkChangedAt = Date.now();
  if (!saveReadingState()) {
    readingState = previous;
    return;
  }
  renderBookmark();
  readingNotice.textContent = 'Закладка сброшена.';
  bookmarkButton.focus();
});
resumeBookmark.addEventListener('click', () => {
  const saved = readingState.bookmark;
  if (!saved) return;
  const sameEdition = (saved.edition || '') === (document.body.dataset.bookmarkEdition || '');
  const sameFormat = !saved.format || saved.format === (isGraphicStory ? 'comic' : 'text');
  const passage = saved.text && passages.find(p => normalizeReadingText(p.textContent).includes(saved.text));
  const target = passage || (sameEdition && sameFormat && passages[saved.index]) || document.getElementById(saved.chapter);
  if (target) {
    target.scrollIntoView({ block: 'start' });
    readingNotice.textContent = 'Продолжай отсюда.';
  }
});
if(readingState.bookmark)readingNotice.textContent='Есть закладка. Можно продолжить с сохранённого места.';
window.addEventListener('storage', event => {
  if (event.key !== readingStateKey) return;
  const next = readStored(readingStateKey);
  readingState.bookmark = next.bookmark;
  readingState.skipAutoBookmark = next.skipAutoBookmark;
  readingState.bookmarkChangedAt = next.bookmarkChangedAt;
  renderBookmark();
});
const notesDialog=document.createElement('dialog');
notesDialog.className='reading-dialog';
notesDialog.innerHTML='<form method="dialog"><button class="close-reading-dialog" aria-label="Закрыть заметки">×</button></form><h2>Мои заметки</h2><p>Заметки сохраняются в этом браузере.</p><div id="reading-notes-list"></div><form id="reading-note-form" hidden><blockquote id="reading-note-quote"></blockquote><label>Твоя мысль<textarea id="reading-note-copy" rows="4" maxlength="1600"></textarea></label><button type="submit">Сохранить заметку</button></form>';
document.body.append(notesDialog);
const noteButton=document.createElement('button');
noteButton.type='button'; noteButton.className='reading-add-note';noteButton.textContent='Записать мысль';noteButton.hidden=true;
document.body.append(noteButton);
let selectedPassage;
let editingNote;
const noteForm=notesDialog.querySelector('#reading-note-form');
const noteCopy=notesDialog.querySelector('#reading-note-copy');
function renderNotes(){
  renderMarginNotes();
  const list=notesDialog.querySelector('#reading-notes-list');
  list.replaceChildren();
  readingState.notes.forEach(note=>{
    const item=document.createElement('article');
    const quote=document.createElement('blockquote');quote.textContent=note.quote;
    const copy=document.createElement('p');copy.textContent=note.copy;
    const edit=document.createElement('button');edit.type='button';edit.textContent='Изменить';edit.addEventListener('click',()=>openNote(note));
    const remove=document.createElement('button');remove.type='button';remove.textContent='Удалить';remove.addEventListener('click',()=>{
      readingState.notes=readingState.notes.filter(n=>n.id!==note.id);saveReadingState();renderNotes();renderHighlights();
    });
    item.append(quote,copy,edit,remove);list.append(item);
  });
  if(!readingState.notes.length)list.textContent='Пока нет заметок.';
}
function renderMarginNotes() {
  for (const chapter of document.querySelectorAll('.chapter')) {
    const layout = chapter.querySelector('.medium-layout');
    if (!layout) continue;
    let margin = layout.querySelector('.margin-note');
    if (!margin) {
      margin = document.createElement('aside');
      margin.className = 'margin-note';
      layout.prepend(margin);
    }
    margin.replaceChildren();
    const heading = document.createElement('p');
    heading.textContent = 'Заметки к этой части';
    margin.append(heading);
    const notes = readingState.notes.filter(note => passages[note.index]?.closest('.chapter') === chapter);
    if (!notes.length) {
      const help = document.createElement('p');
      help.textContent = 'Выдели фразу в тексте и запиши свою мысль.';
      margin.append(help);
    }
    const add = document.createElement('button');
    add.type = 'button';
    add.textContent = 'Добавить заметку';
    add.addEventListener('click', () => {
      const index = passages.findIndex(passage => passage.closest('.chapter') === chapter);
      renderNotes();
      openNote({ id: String(Date.now()), index, quote: '', copy: '' });
    });
    margin.append(add);
    for (const note of notes) {
      const quote = document.createElement('blockquote'); quote.textContent = note.quote;
      const copy = document.createElement('p'); copy.textContent = note.copy;
      const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = 'Изменить заметку';
      edit.addEventListener('click', () => { renderNotes(); openNote(note); });
      if (note.quote) margin.append(quote);
      margin.append(copy, edit);
    }
  }
}
function openNote(note){
  editingNote=note;noteForm.hidden=false;
  notesDialog.querySelector('#reading-note-quote').textContent=note.quote;
  notesDialog.querySelector('#reading-note-quote').hidden = !note.quote;
  noteCopy.value=note.copy || '';
  if(!notesDialog.open)notesDialog.showModal();
  noteCopy.focus();
}
document.addEventListener('selectionchange',()=>{
  if(document.body.dataset.readingLevel!=='deep')return;
  const selection=window.getSelection();
  const text=selection?.toString().trim();
  const node=selection?.anchorNode?.parentElement?.closest('[data-reading-passage]');
  const end=selection?.focusNode?.parentElement?.closest('[data-reading-passage]');
  if(!text || !node || node!==end){noteButton.hidden=true;return;}
  selectedPassage={index:Number(node.dataset.readingPassage),quote:text};
  noteButton.hidden=false;
});
noteButton.addEventListener('click',()=>{
  if(!selectedPassage)return;
  renderNotes();openNote({id:Date.now()+'-'+Math.random().toString(36).slice(2),...selectedPassage,copy:''});
});
noteForm.addEventListener('submit',event=>{
  event.preventDefault();if(!editingNote)return;
  const note={...editingNote,copy:noteCopy.value.trim()};
  if (!note.copy && !note.quote) {
    noteCopy.focus();
    return;
  }
  const old=readingState.notes.findIndex(n=>n.id===note.id);
  if(old>=0)readingState.notes[old]=note;else readingState.notes.push(note);
  const saved = saveReadingState();
  renderNotes();renderHighlights();noteForm.hidden=true;noteButton.hidden=true;
  if (saved) readingNotice.textContent = note.quote ? 'Выделение сохранено.' : 'Заметка сохранена.';
});
function renderHighlights(){
  if (document.body.dataset.readingLevel !== 'deep') return;
  passages.forEach((p,index)=>{
    const text=passageTexts[index];
    const spans=readingState.notes.filter(n=>n.index===index && n.quote).map(n=>({note:n,start:text.indexOf(n.quote)})).filter(s=>s.start>=0).sort((a,b)=>a.start-b.start);
    p.replaceChildren();let offset=0;
    for(const span of spans){
      if(span.start<offset)continue;
      p.append(document.createTextNode(text.slice(offset,span.start)));
      const mark=document.createElement('mark');mark.textContent=span.note.quote;mark.title=span.note.copy || 'Заметка';mark.tabIndex=0;
      mark.addEventListener('click',()=>{renderNotes();openNote(span.note);});
      mark.addEventListener('keydown',e=>{if(e.key==='Enter'){renderNotes();openNote(span.note);}});
      p.append(mark);offset=span.start+span.note.quote.length;
    }
    p.append(document.createTextNode(text.slice(offset)));
  });
}
document.querySelector('#reading-notes').hidden=document.body.dataset.readingLevel!=='deep';
document.querySelector('#reading-notes').addEventListener('click',()=>{renderNotes();noteForm.hidden=true;notesDialog.showModal();});
renderHighlights();
renderMarginNotes();
window.addEventListener('DOMContentLoaded',()=>{
  if (readingParameters.get('resume') === '1' && readingState.bookmark) resumeBookmark.click();
});
const readerFooter = document.querySelector('footer');
if (readerFooter?.querySelector('a[href^="https:"]')) {
  const sourceDialog = document.createElement('dialog');
  sourceDialog.className = 'reading-dialog reading-source-dialog';
  sourceDialog.setAttribute('aria-labelledby', 'reading-source-title');
  sourceDialog.innerHTML = '<form method="dialog"><button class="close-reading-dialog" aria-label="Закрыть источник" autofocus>×</button></form><h2 id="reading-source-title">Источник текста</h2>';
  sourceDialog.append(...readerFooter.childNodes);
  const opener = document.createElement('button');
  opener.type = 'button';
  opener.className = 'reading-source-toggle';
  opener.textContent = 'Источник текста';
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', () => sourceDialog.showModal());
  sourceDialog.addEventListener('close', () => opener.focus({ preventScroll: true }));
  readerFooter.append(opener, sourceDialog);
}
for (const dialog of document.querySelectorAll('.reading-dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}
