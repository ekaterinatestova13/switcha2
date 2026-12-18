const embeddedEasy = window.parent !== window && ['easy','reading'].includes(new URLSearchParams(location.search).get('mode'));
if (embeddedEasy) window.parent.postMessage({ type: 'svecha:reader-ready' }, location.origin);
const finale = document.querySelector('#comic-finale');
const finaleProgress = document.querySelector('#finale-progress');
const finaleAudio = document.querySelector('#finale-audio');
const finaleFrame = finale.querySelector('.finale-frame');
const finishButton = document.querySelector('#finish-comic');
const questionTotal = document.querySelectorAll('.reading-question').length;
let completed = false;
const quizzes = [...document.querySelectorAll('.reading-quiz')];
const readerCandles = [...document.querySelectorAll('.reader-candles li')];
const stageStatus = document.querySelector('#comic-stage-status');
let completedStages = 0;
const reactionCasts = {
  dog: [
    ['Анна Сергеевна', 'Собеседница Гурова, с которой он знакомится в Ялте.'],
    ['Дмитрий Гуров', 'Москвич, приехавший отдыхать на юг.'],
    ['Белый шпиц', 'Собака Анны. Именно она даёт повод заговорить.'],
  ],
  sisters: [
    ['Ольга', 'Старшая сестра, учительница гимназии.'],
    ['Маша', 'Средняя сестра, жена учителя Кулыгина.'],
    ['Ирина', 'Младшая сестра, именинница в первом действии.'],
  ],
  nose: [
    ['Иван Яковлевич', 'Цирюльник, который находит нос в хлебе.'],
    ['Майор Ковалёв', 'Коллежский асессор, который называет себя майором и дорожит своим чином.'],
    ['Квартальный', 'Полицейский, который встречает цирюльника на мосту и разыскивает нос.'],
  ],
  coat: [
    ['Акакий Акакиевич', 'Чиновник, чью тихую жизнь меняет новая шинель.', 0],
  ],
  inspector: [
    ['Хлестаков', 'Молодой чиновник, которого приняли за ревизора.', 50],
    ['Городничий', 'Управляет городом и больше всего боится проверки.', 100],
  ],
  heart: [
    ['Шарик', 'Бездомный пёс, нашедший приют у профессора.'],
    ['Преображенский', 'Профессор, который проводит операцию и пытается справиться с её последствиями.'],
    ['Шариков', 'Человек, которым становится Шарик после операции.'],
  ],
  eggs: [
    ['Профессор Персиков', 'Зоолог, который обнаруживает необычный луч.', 0],
  ],
  master: [
    ['Воланд', 'Незнакомец, который начинает разговор на Патриарших.', 50],
    ['Маргарита', 'Любит Мастера и решается просить Воланда о помощи.', 100],
  ],
  idiot: [
    ['Князь Мышкин', 'Возвращается в Россию и встречает людей, которые спорят о цене сочувствия.', 0],
  ],
  crime: [
    ['Соня Мармеладова', 'Слышит признание Раскольникова и остаётся рядом с ним.', 50],
  ],
  brothers: [
    ['Алёша Карамазов', 'Младший брат, к которому идут говорить по душам.', 100],
  ],
  listen: [
    ['Голос стихотворения', 'Зовёт прислушаться и спрашивает, зачем людям звёзды.', 0],
  ],
  cloud: [
    ['Герой поэмы', 'Ждёт Марию и обращает свою боль в разговор с целым миром.', 50],
  ],
  meetings: [
    ['Посетитель', 'Пытается попасть на приём, пока все заняты заседаниями.', 100],
  ],
};
const workKey = document.body.dataset.work;
const reactionAtlases = {
  coat: 'gogol-reactions', inspector: 'gogol-reactions', heart: 'heart-reactions',
  eggs: 'bulgakov-reactions', master: 'bulgakov-reactions',
  idiot: 'dostoevsky-reactions', crime: 'dostoevsky-reactions', brothers: 'dostoevsky-reactions',
  listen: 'mayakovsky-reactions', cloud: 'mayakovsky-reactions', meetings: 'mayakovsky-reactions',
};
if (reactionAtlases[workKey]) {
  document.body.style.setProperty('--reaction-sheet', 'url(art/' + reactionAtlases[workKey] + '.jpg)');
}
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
try {
  if (!document.body.classList.contains('medium-reader')) {
    sessionStorage.removeItem('svecha-' + (workKey || 'violin') + '-completed');
  }
} catch {
  // Reading is available when browser storage is disabled.
}
const reactionCast = reactionCasts[workKey];
if (reactionCast) {
  const cast = document.createElement('section');
  cast.className = 'story-cast';
  const heading = document.createElement('h2');
  heading.textContent = 'Главные персонажи';
  const cards = document.createElement('ul');
  reactionCast.forEach(([name, description, x], index) => {
    const card = document.createElement('li');
    const portrait = document.createElement('span');
    portrait.className = 'story-portrait';
    portrait.style.setProperty('--reaction-x', (x ?? index * 50) + '%');
    portrait.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong');
    title.textContent = name;
    const copy = document.createElement('p');
    copy.textContent = description;
    card.append(portrait, title, copy);
    cards.append(card);
  });
  cast.append(heading, cards);
  document.querySelector('.chapter').before(cast);
  for (const [index, quiz] of quizzes.entries()) {
    const portraitIndex = index % reactionCast.length;
    const [name, , x = portraitIndex * 50] = reactionCast[portraitIndex];
    for (const result of quiz.querySelectorAll('.answer-result')) {
      if (result.querySelector('.reward')) continue;
      const reward = document.createElement('div');
      reward.className = 'reward literary-reward';
      reward.setAttribute('aria-hidden', 'true');
      reward.style.setProperty('--reaction-x', x + '%');
      reward.innerHTML = '<span class="reward-portrait"></span><span class="reward-stars"><i></i><i></i><i></i></span><span class="reward-tag reward-tag-correct"></span><span class="reward-tag reward-tag-retry"></span>';
      const isDog = (workKey === 'dog' && portraitIndex === 2) || (workKey === 'heart' && portraitIndex === 0);
      reward.querySelector('.reward-tag-correct').textContent = name + (isDog ? ' виляет хвостом' : ' улыбается');
      reward.querySelector('.reward-tag-retry').textContent = name + (isDog ? ' опускает уши' : ' хмурится');
      result.prepend(reward);
    }
  }
}

const readingQuestionLevel = document.body.dataset.readingLevel;
const editionQuestions = typeof readerQuestionBank === 'undefined'
  ? undefined
  : readerQuestionBank[readingQuestionLevel]?.[workKey];
if (editionQuestions) {
  [...document.querySelectorAll('.reading-question')].forEach((question, index) => {
    const [prompt, supported, alternative] = editionQuestions[index].split('|');
    question.querySelector('h4').textContent = prompt;
    const options = [...question.querySelectorAll('.answers button')];
    options.slice(2).forEach(option => option.remove());
    for (const [optionIndex, option] of options.slice(0, 2).entries()) {
      // Alternate the position of the strongly supported interpretation.
      const correct = optionIndex === index % 2;
      option.dataset.correct = String(correct);
      option.textContent = correct ? supported : alternative;
      option.dataset.feedback = correct
        ? supported
        : readingQuestionLevel === 'deep'
          ? 'Сверь эту трактовку с тем, что герой делает и говорит в этой части.'
          : 'Вернись к сцене и проверь, чем текст подтверждает выбор.';
    }
  });
}

function updateStages() {
  const previous = completedStages;
  completedStages = quizzes.filter(quiz =>
    [...quiz.querySelectorAll('.reading-question')].every(question => question.dataset.result === 'correct')
  ).length;
  for (const quiz of quizzes) {
    for (const button of quiz.querySelectorAll('.answers button')) {
      button.disabled = button.closest('.reading-question').dataset.result === 'correct';
    }
  }
  readerCandles.forEach((candle, index) => {
    const state = index < completedStages ? 'spent' : index === completedStages ? 'lit' : 'waiting';
    candle.dataset.state = state;
    const label = { spent: 'погасла', lit: 'горит', waiting: 'не горит' }[state];
    candle.setAttribute('aria-label', `Свеча ${index + 1} ${label}`);
    if (state === 'lit') candle.setAttribute('aria-current', 'step');
    else candle.removeAttribute('aria-current');
  });
  if (previous === completedStages) return;
  const candle = readerCandles[completedStages - 1];
  candle.dataset.extinguishing = '';
  setTimeout(() => delete candle.dataset.extinguishing, 1800);
  stageStatus.textContent = completedStages === quizzes.length
    ? 'Третья свеча погасла. Все три ступени пройдены.'
    : `Свеча ${completedStages} погасла. Пройдено частей: ${completedStages} из ${quizzes.length}.`;
  if (embeddedEasy) {
    window.parent.postMessage({ type: 'svecha:rothschild-progress', stages: completedStages }, location.origin);
  }
}

function playFinale() {
  if (!finaleFrame) return;
  finaleFrame.classList.remove('playing');
  void finaleFrame.offsetWidth;
  finaleFrame.classList.add('playing');
  let audioSettings;
  try {
    audioSettings = JSON.parse(localStorage.getItem('svecha-settings') || '{}');
  } catch {
    // Keep the default music level when the settings cannot be loaded.
  }
  const music = audioSettings?.mix?.music ?? audioSettings?.volume ?? 60;
  if (audioSettings?.sound === false || music === 0) return;
  if (Number.isFinite(music)) finaleAudio.volume = Math.max(0, Math.min(1, music / 100)) * .64;
  finaleAudio.currentTime = 0;
  void finaleAudio.play().catch(() => {});
}

function updateFinale(question) {
  if (completed) return;
  const rightAnswers = document.querySelectorAll('.reading-question[data-result="correct"]').length;
  if (rightAnswers < questionTotal) {
    finaleProgress.textContent = `${rightAnswers} из ${questionTotal} · Ответь на все вопросы, чтобы открыть финальный кадр.`;
    return;
  }
  completed = true;
  try {
    if (!document.body.classList.contains('medium-reader')) {
      sessionStorage.setItem('svecha-' + (document.body.dataset.work || 'violin') + '-completed', 'true');
    }
  } catch {
    // The finale still works inside the session when browser storage is unavailable.
  }
  finaleProgress.textContent = `${questionTotal} из ${questionTotal} · Финальный кадр открыт`;
  finale.hidden = false;
  if (!document.body.dataset.restoring) {
    playFinale();
    if (question.closest('#chapter-10')) finale.scrollIntoView({ block: 'center' });
  }
}

for (const quiz of quizzes) {
  const progress = quiz.querySelector('.quiz-progress');
  const questionCount = quiz.querySelectorAll('.reading-question').length;
  quiz.addEventListener('click', event => {
    const option = event.target.closest('button[data-feedback]');
    if (!option) return;
    const question = option.closest('.reading-question');
    if (option.disabled || question.dataset.result === 'correct') return;
    const feedback = question.querySelector('.feedback');
    const correct = option.dataset.correct === 'true';
    for (const button of question.querySelectorAll('button[data-feedback]')) {
      button.setAttribute('aria-pressed', String(button === option));
    }
    question.dataset.result = correct ? 'correct' : 'retry';
    progress.textContent = `${quiz.querySelectorAll('[data-result="correct"]').length} из ${questionCount} верно`;
    const word = document.createElement('strong');
    word.className = 'result-word';
    word.textContent = correct ? 'Точно!' : 'Попробуй ещё.';
    feedback.replaceChildren(word, ' ', option.dataset.feedback);
    updateStages();
    updateFinale(question);
  });
}
updateStages();

document.querySelector('#replay-finale').addEventListener('click', playFinale);

finishButton.hidden = false;
finishButton.addEventListener('click', () => {
  if (embeddedEasy) {
    window.parent.postMessage({ type: 'svecha:rothschild-finished', completed }, location.origin);
  } else {
    document.dispatchEvent(new Event('svecha:save-place'));
    const home = new URL('../../', location.href);
    home.searchParams.set('finish', workKey || 'violin');
    location.assign(home.href);
  }
});
if (embeddedEasy) {
  function notifySession(type) {
    window.parent.postMessage({ type, completed }, location.origin);
  }
  document.querySelector('#comic-fortune').addEventListener('click', event => {
    event.preventDefault();
    notifySession('svecha:rothschild-fortune');
  });
}
