const mediumLevel = document.body.dataset.readingLevel || 'medium';
document.body.dataset.layout = mediumLevel === 'deep' ? 'notes' : 'book';
const levelLabels = {easy:'Легко',medium:'Вдумчиво',deep:'С полями'};
const coverAuthor = document.querySelector('.cover-copy p');
coverAuthor.textContent = coverAuthor.textContent.replace(/ · (?:Легко|Вдумчиво|С полями)$/, '') + ' · ' + levelLabels[mediumLevel];
document.querySelector('#reading-mode-label').textContent = levelLabels[mediumLevel] + ' · ' + (document.body.dataset.excerpt === 'true' ? 'Фрагменты произведения' : 'Полный текст');
