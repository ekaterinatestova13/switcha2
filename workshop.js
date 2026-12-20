function nameWork(element, key, title) {
  let icon;
  if (['violin', 'dog', 'sisters'].includes(key)) {
    icon = document.createElement('span');
    icon.className = 'motif-icon motif-' + key;
  } else {
    const svg = 'http://www.w3.org/2000/svg';
    icon = document.createElementNS(svg, 'svg');
    icon.setAttribute('class', 'motif-icon');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', '#f4cc91');
    icon.setAttribute('stroke-width', '1.7');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
    const use = document.createElementNS(svg, 'use');
    use.setAttribute('href', 'assets/work-icons.svg#' + key);
    icon.append(use);
  }
  icon.setAttribute('aria-hidden', 'true');
  element.replaceChildren(icon, title);
}

function createWorkshop({ settings, sound, onSelect, onSave, onFinish, onReturnToShelf, onReturnToCabinet, onReadingReset }) {
  const ui = Object.fromEntries([
    'experience', 'work-picker', 'work-picker-title', 'work-list', 'workshop', 'chapter-name',
    'work-title', 'work-context', 'author-reply', 'author-line', 'ask-author', 'original-details',
    'work-quote', 'work-compare', 'editable', 'edit-question', 'hint', 'hint-text',
    'edit-options', 'draft', 'draft-label', 'draft-line', 'draft-effect', 'next-edit', 'advance',
    'reset', 'saved-draft', 'saved-lines', 'notes', 'notes-title', 'notes-text',
    'notes-quote', 'notes-source', 'notes-date', 'open-notes', 'prologue', 'prologue-title',
    'prologue-text', 'enter-prologue', 'hear-manuscript', 'voice-note', 'branch-note',
    'manuscript-page', 'manuscript-title', 'manuscript-quote', 'enter-manuscript', 'miniature',
    'miniature-frame', 'miniature-line', 'scene-sound', 'comparison', 'comparison-body', 'previous-edit',
    'notes-biography', 'notes-music', 'miniature-intro', 'edit-navigation', 'edit-progress',
    'companion', 'companion-name', 'notes-context', 'notes-facts', 'book-downloads', 'book-epub', 'book-txt', 'violin-audio', 'opening-audio',
    'manuscript-label', 'shelf-welcome', 'shelf-biography', 'companion-face', 'hint-title', 'open-fortune', 'external-book', 'scene-painting', 'ending', 'maya-replay',
    'graphic-reader', 'graphic-reader-scene', 'read-graphic-novel'
  ].map(id => [id, document.getElementById(id)]));

  const museum = 'https://yalta-museum.ru/ru/ekspozitsija-dom-muzeja-ap-chehova.html';
  const general = ['Кто такой Чехов?', 'Антон Чехов (1860–1904) родился в Таганроге, выучился в Москве на врача и стал писателем. В Ялте он поселился из-за здоровья. На Белой даче работал над рассказами и пьесами. Игровая ночь объединяет тексты разных лет.', '', 'https://www.prlib.ru/history/618987', museum];
  const miniatures = {
    violin: {
      cue: 'Услышать скрипку', sound: 'violin',
      intro: 'Яков делает гробы, а на свадьбах играет на скрипке. Марфа — его жена. Ротшильд играет на флейте в том же оркестре. Яков часто с ним ссорится.',
      captions: ['Дома Марфа снимает скрипку со стены. Что эта вещь значит для Якова?', 'Яков на пороге. У калитки остановился Ротшильд.', 'Скрипка у Ротшильда. Что станет с мелодией в твоём финале?'],
    },
    dog: {
      cue: 'Услышать шпица', sound: 'dog',
      captions: ['Анна идёт по набережной. За ней бежит белый шпиц.', 'Шпиц у столика Гурова. Теперь есть повод заговорить.', 'Анна и Гуров у моря. Послушай, как меняется пауза.'],
    },
    sisters: {
      cue: 'Услышать чашки и стук', sound: 'sisters',
      captions: ['Ольга, Маша и Ирина готовятся к именинам Ирины.', 'Ольга ставит чашку рядом с пустым стулом.', 'В дверь стучат. У сестёр осталась секунда наедине.'],
    },
  };
  const chekhovBooks = ['violin', 'dog', 'sisters'];
  const comicBooks = new Set(['violin', 'dog', 'sisters', 'nose', 'coat', 'inspector', 'heart', 'eggs', 'master']);
  const packagedBooks = new Set([...chekhovBooks, 'nose', 'coat', 'inspector', 'listen', 'cloud', 'meetings', 'idiot', 'crime', 'brothers']);
  const hintNames = { chekhov: 'Чехова', gogol: 'Гоголя', bulgakov: 'Булгакова', dostoevsky: 'Достоевского', mayakovsky: 'Маяковского' };
  const showFortune = createFortune();
  const graphicReader = ui['graphic-reader'];
  const graphicFrame = graphicReader.querySelector('iframe');
  let readingAttempt = 0;
  document.querySelector('#reading-to-cabinet').addEventListener('click', () => {
    try {
      graphicFrame.contentDocument?.dispatchEvent(new Event('svecha:save-place'));
      graphicFrame.contentDocument?.querySelector('#finale-audio')?.pause();
    } finally {
      graphicReader.close('cabinet');
      ui.workshop.hidden = true;
      ui.prologue.hidden = true;
      ui['manuscript-page'].hidden = true;
      ui['work-picker'].hidden = true;
      onReturnToCabinet();
      if(graphicReader.hasAttribute('data-immersive')) graphicFrame.removeAttribute('src');
      void sound.start();
    }
  });
  window.addEventListener('resize', () => {
    if (graphicReader.open) {
      graphicReader.style.setProperty('--reading-header-height', document.querySelector('.top').getBoundingClientRect().height + 'px');
    }
  });
  let comicComplete = false;
  let comicStages = 0;
  let pullingBook = false;
  let readingComic = false;
  let key;
  let part = 0;
  let task = 0;
  let selections = [];
  let archive = [];
  let savedChoices = [];
  let finished = false;
  let noteOpener;
  let reacting = false;
  let reviewing = false;
  let manuscriptRead = false;
  const work = () => workshopWorks[key];
  const chapter = () => playableChapter(key, part, savedChoices, selections);

  function mood(value) {
    // Restart the acting beat when the same trial is repeated.
    delete ui.experience.dataset.mood;
    void ui.experience.offsetWidth;
    ui.experience.dataset.mood = value;
    const face = { attention: 'внимательно смотрит', warm: 'улыбается', wry: 'смотрит с иронией', thought: 'задумался', anger: 'сердится' };
    ui['companion-face'].setAttribute('aria-label', `${ui['companion-name'].textContent} ${face[value] || face.attention}`);
  }

  function say(line, expression = 'attention') {
    ui['author-line'].textContent = line;
    mood(expression);
  }

  function openNotes(opener, place) {
    const current = work();
    const active = current && (finished ? current.chapters.at(-1) : chapter());
    const intro = current && ui.workshop.hidden;
    const guest = guestAuthors[ui.experience.dataset.author];
    const factsByChapter = chapterFacts[key];
    const reading = place || (current
      ? [`${current.title} · ${intro ? 'О произведении' : active.title}`, intro ? current.history || current.prologue : '',
        active.quote, current.source, current.chronology,
        current.facts || factsByChapter[Math.min(part, factsByChapter.length - 1)]]
      : guest ? [guest.name, '', '', guest.source, '', guest.facts] : general);
    const [title, body, quote, source, chronology, facts = []] = reading;
    ui['notes-context'].textContent = title;
    ui['notes-text'].textContent = body;
    ui['notes-text'].hidden = !body;
    ui['notes-facts'].replaceChildren(...facts.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    ui['notes-facts'].hidden = !facts.length;
    ui['notes-quote'].textContent = quote;
    ui['notes-quote'].hidden = !quote;
    ui['notes-source'].href = source;
    ui['notes-date'].href = chronology || source;
    ui['notes-date'].textContent = current ? 'История произведения' : 'Подробнее о месте';
    ui['notes-date'].hidden = !chronology;
    ui['notes-music'].hidden = key !== 'violin';
    ui['notes-biography'].textContent = 'Биография автора';
    const external = officialEditions[key];
    ui['external-book'].hidden = !external;
    if (external) {
      ui['external-book'].textContent = external[0];
      ui['external-book'].href = external[1];
    }
    ui['book-downloads'].hidden = !packagedBooks.has(key);
    if (packagedBooks.has(key)) {
      for (const format of ['epub', 'txt']) {
        const link = ui[`book-${format}`];
        link.href = `assets/books/${key}.${format}`;
        link.download = `${current.title}.${format}`;
      }
    }
    noteOpener = opener;
    ui.notes.showModal();
  }

  function fillShelf() {
    ui['work-list'].replaceChildren();
    const guest = guestAuthors[ui.experience.dataset.author];
    const reader=document.querySelector('.autograph').textContent;
    ui['shelf-welcome'].textContent = guest?.welcome || (reader
      ? '— Ну вот, '+reader+', теперь ваша очередь выбирать.'
      : '— Теперь ваша очередь выбирать.');
    ui['shelf-biography'].textContent = 'Биография автора';
    const books = guest?.books || chekhovBooks;
    const easy = settings.level() === 'easy';
    const message = document.querySelector('#shelf-level-message');
    message.hidden = !easy;
    message.textContent = books.some(id => comicBooks.has(id))
      ? 'Лёгкое чтение · истории в картинках'
      : 'Для этих книг комиксы ещё готовятся. Для чтения выбери «Вдумчиво» или «С полями» в настройках.';
    books.forEach(id => {
      const item = workshopWorks[id];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice work-card';
      button.dataset.work = id;
      const comicPending = (!guest && id!=='violin') || (easy && !comicBooks.has(id));
      button.disabled = comicPending;
      const title = document.createElement('strong');
      nameWork(title, id, item.title);
      const dates = document.createElement('span');
      dates.className = 'work-date';
      dates.textContent = item.date;
      const pitch = document.createElement('span');
      pitch.className = 'work-blurb';
      pitch.textContent = comicPending ? 'Комикс готовится' : item.pitch;
      const cover = document.createElement('span');
      cover.className = 'work-cover';
      cover.append(title, dates);
      button.append(cover, pitch);
      ui['work-list'].append(button);
    });
  }

  function showShelf() {
    fillShelf();
    ui['work-picker'].hidden = false;
    ui['work-picker-title'].focus({ preventScroll: true });
    mood('attention');
  }

  function readManuscript() {
    if (!sound.canNarrate()) {
      ui['voice-note'].textContent = 'Голос можно включить в настройках звука.';
      ui['voice-note'].hidden = false;
      return;
    }
    ui['voice-note'].hidden = true;
    if (ui['opening-audio'].paused) sound.play('intro');
    else ui['opening-audio'].pause();
  }

  function fillTask(focus = false) {
    const entry = chapter();
    const item = entry.tasks[task];
    const level = settings.level();
    ui.workshop.dataset.reading = level;
    ui['maya-replay'].hidden = key !== 'listen' || part !== 0 || task !== 0 || selections[0] === undefined;
    ui['edit-question'].textContent = item.ask;
    ui['hint-text'].textContent = item.hint;
    ui['hint-title'].textContent = `Подсказка ${hintNames[ui.experience.dataset.author] || hintNames.chekhov}`;
    ui.hint.open = false;
    ui['work-compare'].hidden = level !== 'deep';
    ui.comparison.hidden = level !== 'deep';
    ui['comparison-body'].replaceChildren();
    if (level === 'deep') {
      item.options.forEach(([label, sample, effect]) => {
        const row = document.createElement('tr');
        const title = document.createElement('th');
        title.scope = 'row';
        title.textContent = label;
        const result = document.createElement('td');
        result.textContent = effect;
        row.append(title, result);
        ui['comparison-body'].append(row);
      });
    }
    ui['edit-navigation'].hidden = entry.tasks.length < 2;
    ui['edit-progress'].textContent = `${task + 1} / ${entry.tasks.length}`;
    ui['previous-edit'].disabled = task === 0;
    ui['edit-options'].replaceChildren();
    item.options.forEach(([label, sample], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice work-card';
      button.dataset.option = index;
      button.setAttribute('aria-pressed', String(selections[task] === index));
      const heading = document.createElement('strong');
      heading.textContent = label;
      const line = document.createElement('span');
      line.textContent = sample;
      button.append(heading, line);
      ui['edit-options'].append(button);
    });
    ui['next-edit'].disabled = task === entry.tasks.length - 1 || (level === 'easy' && selections[task] === undefined);
    const complete = entry.tasks.every((_, index) => selections[index] !== undefined);
    ui.advance.hidden = !complete;
    ui.advance.textContent = part === work().chapters.length - 1 ? 'Сохранить сцену и встретить рассвет' : 'Сохранить сцену и продолжить';
    if (focus) {
      ui['edit-question'].scrollIntoView({ block: 'center', behavior: 'instant' });
      ui['edit-options'].querySelector('button').focus({ preventScroll: true });
    }
  }

  function showDraft(index, react) {
    const [label, line, effect, cut, ending, response, expression] = chapter().tasks[task].options[index];
    ui.draft.hidden = false;
    ui['draft-label'].textContent = cut ? 'Вычеркнутая строка' : 'Игровой черновик';
    ui['draft-line'].textContent = line;
    ui['draft-line'].classList.toggle('cut-line', Boolean(cut));
    ui['draft-effect'].textContent = effect;
    if (key === 'listen' && part === 0 && task === 0) {
      const reading = mayaDelivery[index];
      ui.miniature.dataset.delivery = reading.key;
      ui['miniature-line'].textContent = reading.caption;
      ui['miniature-frame'].setAttribute('aria-label', reading.caption);
      if (react) {
        reacting = true;
        sound.readLine(reading.sound);
        say(reading.reaction, index === 0 ? 'thought' : 'warm');
      }
      return;
    }
    if (react) {
      reacting = true;
      const hearMusic = key === 'violin' && part === 2 && task === chapter().tasks.length - 1 && index === 0 && savedChoices[1][0] === 1;
      sound.play(hearMusic ? 'violin' : 'paper');
      say(response || effect, expression || (work().author ? index === 0 ? 'warm' : 'thought' : cut ? 'wry' : 'warm'));
    }
  }

  function showChapter() {
    sound.stopReading();
    reacting = false;
    task = 0;
    selections = [];
    const entry = chapter();
    const art = miniatures[key];
    const previous = archive.at(work().author ? -2 : -1);
    const guest = guestAuthors[work().author];
    ui.miniature.hidden = false;
    ui.miniature.open = settings.level() === 'easy';
    ui.miniature.dataset.work = key;
    ui.miniature.dataset.frame = work().imageIndex ?? part;
    const delivery = key === 'listen' && part > 0 ? mayaDelivery[savedChoices[0]?.[0]] : null;
    if (delivery) ui.miniature.dataset.delivery = delivery.key;
    else delete ui.miniature.dataset.delivery;
    const emptyGate = key === 'violin' && part === 2 && savedChoices[1][0] === 0;
    ui.miniature.toggleAttribute('data-empty-gate', emptyGate);
    const caption = emptyGate ? 'Яков снова прогнал Ротшильда. У калитки решается, можно ли ещё что-то исправить.'
      : delivery ? entry.context : art?.captions[part] || (previous ? `В прошлой сцене: ${previous[2]}` : entry.context);
    ui['miniature-frame'].setAttribute('aria-label', caption);
    ui['miniature-line'].textContent = caption;
    ui['miniature-intro'].textContent = part === 0 ? art?.intro || '' : '';
    ui['miniature-intro'].hidden = part !== 0 || !art?.intro;
    ui['scene-sound'].hidden = !art;
    ui['scene-sound'].textContent = key === 'violin' && !ui['violin-audio'].paused ? 'Остановить скрипку' : art?.cue || '';
    if (key === 'violin' && part > 0) ui.experience.dataset.manuscript = 'gate';
    nameWork(ui['chapter-name'], key, `${work().title} · ${work().date}`);
    ui['work-title'].textContent = entry.title;
    ui['companion-name'].textContent = guest?.name || 'Антон Чехов';
    ui['work-context'].textContent = previous && !work().continueChapter
      ? `${entry.context} В прошлой сцене: ${previous[2]}` : entry.context;
    ui['ask-author'].textContent = key === 'violin' && part === 0 ? 'Что эта деталь расскажет о Якове?'
      : entry.question?.[0] || 'Спросить автора';
    ui['scene-painting'].hidden = key !== 'idiot' || part !== 1;
    ui['branch-note'].hidden = true;
    ui['work-quote'].textContent = entry.quote;
    ui['work-compare'].textContent = entry.compare;
    ui['original-details'].open = settings.level() === 'medium';
    ui['draft-line'].classList.remove('cut-line');
    ui.draft.hidden = true;
    ui.advance.hidden = true;
    ui.editable.hidden = false;
    ui['author-reply'].hidden = false;
    ui.companion.hidden = false;
    ui['work-quote'].hidden = !entry.quote;
    ui['original-details'].querySelector('summary').textContent = entry.quote ? 'Строка из оригинала' : 'Что меняет выбор';
    ui['original-details'].hidden = !entry.quote && settings.level() !== 'deep';
    ui['saved-draft'].hidden = true;
    ui.ending.hidden = true;
    ui.reset.hidden = true;
    ui['open-fortune'].hidden = true;
    fillTask();
    say(entry.opening || 'Прочтём это место и посмотрим, что можно изменить.');
    ui.workshop.hidden = false;
    ui['work-title'].focus({ preventScroll: true });
  }

  function selectTask(index) {
    sound.play('paper');
    task = index;
    reacting = false;
    ui['branch-note'].hidden = true;
    fillTask(true);
    const selection = selections[task];
    ui.draft.hidden = selection === undefined;
    if (selection !== undefined) showDraft(selection, false);
  }

  function showEnding(comic = false, answeredAll = true) {
    sound.stopReading();
    finished = true;
    const final = comic ? undefined : archive.at(-1);
    ui.workshop.hidden = false;
    ui['chapter-name'].textContent = 'Рассвет · Сеанс завершён';
    ui['work-title'].textContent = final?.[4] || work().title;
    ui['work-context'].textContent = final?.[2] || '';
    ui.workshop.dataset.reading = settings.level();
    ui['author-reply'].hidden = true;
    ui.companion.hidden = true;
    ui['original-details'].hidden = true;
    ui['branch-note'].hidden = true;
    ui.editable.hidden = true;
    ui['edit-navigation'].hidden = true;
    ui.miniature.hidden = true;
    ui.advance.hidden = true;
    ui.draft.hidden = false;
    const readingQuote = key === 'violin'
      ? '«Скрипку отдайте Ротшильду.»'
      : work().openingQuote || work().chapters[0].quote;
    ui['draft-label'].textContent = comic
      ? readingQuote ? 'Из произведения' : 'О произведении'
      : 'Строка, которую ты оставил';
    ui['draft-line'].textContent = comic ? readingQuote || work().pitch : final[1];
    ui['draft-effect'].textContent = comic
      ? answeredAll ? 'Все вопросы пройдены. Можно вытянуть цитату на память.' : 'Можно вытянуть цитату или вернуться к чтению в другой раз.'
      : 'За шторами светает. На сегодня рукопись закрыта.';
    ui['draft-line'].classList.remove('cut-line');
    ui['saved-lines'].replaceChildren();
    archive.forEach(([label, line, effect, cut]) => {
      const item = document.createElement('li');
      item.textContent = `${label}: ${line}`;
      item.classList.toggle('cut-line', Boolean(cut));
      ui['saved-lines'].append(item);
    });
    ui['saved-draft'].hidden = comic;
    ui['saved-draft'].open = false;
    ui.ending.hidden = false;
    ui.reset.hidden = false;
    ui['open-fortune'].hidden = false;
    ui['work-title'].focus({ preventScroll: true });
    onFinish();
    if(key==='violin'){
      void sound.start().then(()=>{if(ui.experience.dataset.phase==='dawn')sound.readLine('assets/voices/goodnight.wav');});
    }
  }

  function reset() {
    sound.stopReading();
    readingComic = false;
    comicComplete = false;
    comicStages = 0;
    graphicFrame.removeAttribute('src');
    reviewing = false;
    manuscriptRead = false;
    ui['violin-audio'].pause();
    ui['opening-audio'].pause();
    key = undefined;
    part = 0;
    finished = false;
    archive = [];
    savedChoices = [];
    ui.workshop.hidden = true;
    ui.ending.hidden = true;
    ui['work-picker'].hidden = true;
    ui.prologue.hidden = true;
    ui['manuscript-page'].hidden = true;
    delete ui.experience.dataset.work;
    delete ui.experience.dataset.mood;
    delete ui.experience.dataset.manuscript;
  }

  function showPrologue() {
    ui['work-picker'].hidden = true;
    ui['manuscript-page'].hidden = true;
    ui.workshop.hidden = true;
    ui.prologue.hidden = false;
    nameWork(ui['prologue-title'], key, work().title);
    ui['prologue-text'].textContent = work().prologue;
    ui['enter-prologue'].textContent = reviewing ? 'Вернуться к сцене' : 'К первой сцене';
    ui['prologue-title'].focus();
  }

  function showManuscript(previewingComic = false) {
    ui.prologue.hidden = true;
    ui['work-picker'].hidden = true;
    ui.workshop.hidden = true;
    nameWork(ui['manuscript-title'], key, work().title);
    const quote = work().openingQuote || work().chapters[0].quote;
    ui['manuscript-label'].textContent = quote ? 'Рукопись · Строка из оригинала' : 'Рукопись · Завязка';
    ui['manuscript-quote'].textContent = quote || work().pitch;
    ui['hear-manuscript'].hidden = key !== 'violin';
    ui['read-graphic-novel'].hidden = settings.level() !== 'easy' || !comicBooks.has(key);
    ui['voice-note'].hidden = true;
    ui['manuscript-page'].hidden = false;
    sound.play('paper');
    if (!previewingComic && !manuscriptRead && key === 'violin' && sound.canNarrate()) {
      manuscriptRead = true;
      sound.play('intro');
    }
    ui['manuscript-title'].focus();
  }

  function openGraphicNovel() {
    if (settings.level() === 'easy' && !comicBooks.has(key)) return;
    ui['opening-audio'].pause();
    const comic = comicBooks.has(key) && settings.level() === 'easy';
    const page = key === 'violin' ? (comic ? 'index' : 'medium') : (comic ? 'comic-' : 'text-') + key;
    if (!graphicReader.open) {
      readingAttempt += 1;
      finished = false;
      comicComplete = false;
    }
    const immersive = key==='violin' && comic;
    graphicReader.toggleAttribute('data-immersive', immersive);
    const guestRole=document.querySelector('#opening').dataset.guestRole==='female'?'female':'male';
    if(immersive){
      sound.stopPreview();
      sound.stop();
    }
    const resumeMark=graphicReader.hasAttribute('data-resume');
    graphicReader.removeAttribute('data-resume');
    const url = immersive ? 'comics/rothschild/village.html?v=terrace1&role='+guestRole+(resumeMark?'&resume=1':'') : 'comics/rothschild/' + page + '.html?mode=reading&level=' + settings.level() +
      '&v=reader6&attempt=' + readingAttempt + '#chapter-1';
    graphicFrame.title = 'Читать «' + work().title + '»';
    document.querySelector('#graphic-reader-title').textContent = work().title;
    graphicReader.querySelector('form button').setAttribute('aria-label', 'Закрыть чтение');
    if (!graphicReader.open || graphicFrame.getAttribute('src') !== url) graphicFrame.src = url;
    ui['graphic-reader-scene'].hidden = readingComic;
    if (!graphicReader.open) {
      sound.stop();
      graphicReader.returnValue = '';
      graphicReader.style.setProperty('--reading-header-height', document.querySelector('.top').getBoundingClientRect().height + 'px');
      graphicReader.show();
    }
  }

  function back(showGreeting) {
    sound.stopReading();
    ui['opening-audio'].pause();
    if (readingComic && finished && !ui.workshop.hidden) {
      showManuscript(true);
      openGraphicNovel();
      return;
    }
    if (!ui.workshop.hidden) {
      reviewing = true;
      showPrologue();
    } else if (!ui.prologue.hidden) {
      showManuscript();
    } else {
      ui['manuscript-page'].hidden = true;
      showGreeting();
      showShelf();
    }
  }

  ui['work-list'].addEventListener('click', async event => {
    const card = event.target.closest('[data-work]');
    if (!card || card.disabled || pullingBook) return;
    pullingBook = true;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion !== 'reduced') {
      const cover = card.querySelector('.work-cover');
      const pull = cover.animate([{ transform: getComputedStyle(cover).transform },
        { transform: 'translateY(-28px) rotateY(-12deg) scale(1.09)' }], { duration: 230, easing: 'ease-out' });
      await pull.finished.catch(() => {});
    }
    pullingBook = false;
    if (!card.isConnected || ui['work-picker'].hidden || (settings.level() === 'easy' && !comicBooks.has(card.dataset.work))) return;
    const resume = key === card.dataset.work;
    if (!resume) reset();
    key = card.dataset.work;
    ui.experience.dataset.work = key;
    onSelect(work(), resume);
    readingComic = true;
    showManuscript(readingComic);
    openGraphicNovel();
  });
  ui['read-graphic-novel'].addEventListener('click', openGraphicNovel);
  ui['graphic-reader-scene'].addEventListener('click', () => {
    graphicReader.close();
    ui['enter-manuscript'].click();
  });
  function finishReading(completed = false) {
    if (!key || finished) return false;
    if (graphicReader.open) {
      graphicFrame.contentWindow?.postMessage({type:'svecha:pause-village'},location.origin);
      graphicFrame.contentDocument?.dispatchEvent(new Event('svecha:save-place'));
      graphicReader.close('finish');
      if(graphicReader.hasAttribute('data-immersive')) graphicFrame.removeAttribute('src');
    }
    comicComplete = completed && settings.level() === 'easy' && comicBooks.has(key);
    part = work().chapters.length;
    ui['manuscript-page'].hidden = true;
    ui['work-picker'].hidden = true;
    ui.prologue.hidden = true;
    showEnding(true, completed);
    return true;
  }
  document.querySelector('#end-reading').addEventListener('click', () => {
    finishReading(Boolean(graphicFrame.contentDocument?.querySelector('#comic-finale:not([hidden])')));
  });
  graphicReader.addEventListener('close', () => {
    if (graphicReader.returnValue === 'cabinet' || graphicReader.returnValue === 'finish') return;
    graphicFrame.contentDocument?.querySelector('#finale-audio')?.pause();
    void sound.start();
    if (readingComic && finished && !ui['manuscript-page'].hidden) {
      ui['manuscript-page'].hidden = true;
      showEnding(true);
      return;
    }
    if (readingComic && !finished) {
      ui['manuscript-page'].hidden = true;
      onReturnToShelf();
      showShelf();
      ui['work-list'].querySelector('[data-work="' + key + '"]').focus({ preventScroll: true });
      return;
    }
    if (!ui['manuscript-page'].hidden) ui['read-graphic-novel'].focus();
  });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== graphicFrame.contentWindow || !readingComic || !graphicReader.open) return;
    const { type, completed, stages } = event.data || {};
    if(type==='svecha:home'){location.assign('./');return;}
    if(type==='svecha:cabinet'||type==='svecha:alternative'){
      document.querySelector('#reading-to-cabinet').click();
      if(type==='svecha:alternative')alternativeEnding();
      return;
    }
    if (type === 'svecha:reader-ready') {
      comicStages = 0;
      onReadingReset();
      if(graphicReader.hasAttribute('data-immersive')) graphicFrame.contentWindow.postMessage({type:'svecha:village-sound',...settings.readingAudio()},location.origin);
      return;
    }
    if (type === 'svecha:rothschild-progress') {
      if (Number.isInteger(stages) && stages === comicStages + 1 && stages <= 3) {
        comicStages = stages;
        onSave(comicStages, comicStages === 3);
      }
      return;
    }
    if (type !== 'svecha:rothschild-finished' && type !== 'svecha:rothschild-fortune') return;
    if (type === 'svecha:rothschild-fortune' && completed !== true) return;
    if (finishReading(completed === true) && type === 'svecha:rothschild-fortune') ui['open-fortune'].click();
  });
  ui['hear-manuscript'].addEventListener('click', readManuscript);
  ui['scene-painting'].addEventListener('click', () => document.querySelector('#painting-view').showModal());
  ui['open-fortune'].addEventListener('click', event => {
    showFortune(ui.experience.dataset.author || 'chekhov', key, event.currentTarget,
      { easy: settings.level() === 'easy', completedComic: comicComplete });
  });
  for (const event of ['playing', 'pause', 'ended']) {
    ui['opening-audio'].addEventListener(event, () => {
      ui['hear-manuscript'].textContent = ui['opening-audio'].paused
        ? 'Послушать начало' : 'Остановить рассказчика';
    });
  }
  ui['enter-manuscript'].addEventListener('click', () => {
    openGraphicNovel();
  });
  ui['enter-prologue'].addEventListener('click', () => {
    sound.play('paper');
    ui.prologue.hidden = true;
    if (reviewing) {
      ui.workshop.hidden = false;
      reviewing = false;
      if (finished) onFinish();
      else fillTask();
      ui['work-title'].focus();
    } else {
      showChapter();
    }
  });
  ui['maya-replay'].addEventListener('click', () => {
    const reading = mayaDelivery[selections[0]];
    if (reading) sound.readLine(reading.sound);
  });
  ui['scene-sound'].addEventListener('click', () => {
    if (key === 'violin' && !ui['violin-audio'].paused) {
      ui['violin-audio'].pause();
      return;
    }
    sound.play(miniatures[key].sound);
    ui.miniature.removeAttribute('data-listening');
    void ui.miniature.offsetWidth;
    ui.miniature.setAttribute('data-listening', '');
  });
  for (const event of ['playing', 'pause', 'ended']) {
    ui['violin-audio'].addEventListener(event, () => {
      if (key === 'violin') ui['scene-sound'].textContent = ui['violin-audio'].paused
        ? miniatures.violin.cue : 'Остановить скрипку';
    });
  }
  ui['edit-options'].addEventListener('click', event => {
    const button = event.target.closest('[data-option]');
    if (!button) return;
    const index = Number(button.dataset.option);
    const previous = chapter().tasks;
    selections[task] = index;
    const updated = chapter().tasks;
    let replaced = false;
    updated.forEach((item, taskIndex) => {
      if (item !== previous[taskIndex] && selections[taskIndex] !== undefined) {
        delete selections[taskIndex];
        replaced = true;
      }
    });
    ui['branch-note'].hidden = !replaced;
    if (replaced) ui['branch-note'].textContent = 'Следующий выбор изменился. Посмотри, что герой может сделать дальше.';
    fillTask();
    const selected = ui['edit-options'].querySelector(`[data-option="${index}"]`);
    selected.focus({ preventScroll: true });
    showDraft(index, true);
  });
  ui['next-edit'].addEventListener('click', () => selectTask(task + 1));
  ui['previous-edit'].addEventListener('click', () => selectTask(task - 1));
  ui['ask-author'].addEventListener('click', () => {
    const entry = chapter();
    const current = selections[task];
    if (current !== undefined && !reacting) {
      showDraft(current, true);
    } else {
      const guidance = key === 'violin' && part === 0
        ? 'С тетрадью зритель сперва увидит, как Яков считает убытки. Со скрипкой — что у него есть дело, которое он любит.'
        : entry.question?.[1] || (settings.level() === 'deep' ? entry.compare : entry.tasks[task].hint);
      say(guidance, 'thought');
    }
  });
  ui.advance.addEventListener('click', () => {
    const entry = chapter();
    if (finished || !entry.tasks.every((_, i) => selections[i] !== undefined)) return;
    entry.tasks.forEach((item, index) => archive.push(item.options[selections[index]]));
    savedChoices.push([...selections]);
    part += 1;
    sound.play('paper');
    onSave(part, part === work().chapters.length);
    if (part === work().chapters.length) showEnding();
    else showChapter();
  });
  document.querySelectorAll('[data-context-notes]').forEach(button => {
    button.addEventListener('click', () => openNotes(button));
  });
  ui.notes.addEventListener('close', () => noteOpener?.focus({ preventScroll: true }));
  document.addEventListener('svecha:level', () => {
    if (graphicReader.open) {
      if (key==='violin' && graphicReader.hasAttribute('data-immersive')!==(settings.level()==='easy')) {
        graphicFrame.contentDocument?.dispatchEvent(new Event('svecha:save-place'));
        openGraphicNovel();
      } else if (settings.level() === 'easy' && !comicBooks.has(key)) {
        graphicFrame.contentDocument?.dispatchEvent(new Event('svecha:save-place'));
        graphicReader.close();
      } else {
        graphicFrame.contentWindow.postMessage({ type: 'svecha:reading-level', level: settings.level() }, location.origin);
      }
    }
    if (!ui['work-picker'].hidden) fillShelf();
    if (key && !finished && !ui.workshop.hidden) {
      ui.miniature.open = settings.level() === 'easy';
      ui['original-details'].open = settings.level() === 'medium';
      ui['original-details'].hidden = !chapter().quote && settings.level() !== 'deep';
      fillTask();
    }
  });
  document.addEventListener('svecha:theme', () => {
    if (graphicReader.open) graphicFrame.contentWindow.postMessage({ type: 'svecha:reading-theme' }, location.origin);
  });

  return {
    chooseBook(bookKey) {
      if(bookKey!=='violin' || pullingBook) return;
      const resume=key===bookKey;
      if(!resume) reset();
      key=bookKey;
      ui.experience.dataset.work=key;
      onSelect(work(),resume);
      readingComic=true;
      openGraphicNovel();
    },
    showShelf, hideShelf: () => { ui['work-picker'].hidden = true; }, reset, openNotes, back, finishReading,
    finishStandalone(bookKey) {
      key = bookKey;
      readingComic = true;
      ui.experience.dataset.work = key;
      onSelect(work());
      finishReading();
    },
    openComicFortune(opener, bookKey = 'violin') {
      let completedComic = false;
      try {
        completedComic = comicBooks.has(bookKey) && sessionStorage.getItem('svecha-' + bookKey + '-completed') === 'true';
      } catch {
        // The standalone card remains available without the completion mark.
      }
      const owner = Object.entries(guestAuthors).find(([,profile]) => profile.books.includes(bookKey))?.[0] || 'chekhov';
      return showFortune(owner, bookKey, opener, { easy: settings.level() === 'easy', completedComic });
    },
  };
}
