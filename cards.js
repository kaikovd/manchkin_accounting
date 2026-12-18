'use strict';

const catalogKey = 'manchkin-card-catalog-v1';
const editionOptions = [classicEdition, 'Манчкин: Вторая редакция', 'Манчкин 2: Дикий Топор'];
const decks = ['Двери', 'Сокровища', 'Подземелья', 'Другая'];
const collator = new Intl.Collator('ru');
const textLengths = {
  title: 160, original: 160, edition: 120, deck: 30, type: 120, source: 500,
  description: 2400, timing: 800, outcome: 800, notes: 1600,
};
const numberFields = {
  bonus: 'Бонус к силе', monsterLevel: 'Уровень монстра', levelReward: 'Награда уровней',
  treasureReward: 'Награда сокровищ', gold: 'Цена в золотых',
};
const details = {
  timing: 'Когда играть', outcome: 'Штраф, награда или особенности', notes: 'Заметки', ...numberFields,
};
const search = document.querySelector('#card-search');
const editionFilter = document.querySelector('#edition-filter');
const deckFilter = document.querySelector('#deck-filter');
const list = document.querySelector('#card-list');
const dialog = document.querySelector('#card-dialog');
const form = document.querySelector('#card-form');
const formStatus = document.querySelector('#card-form-status');
const status = document.querySelector('#catalog-status');

let editingId;
let localCards = new Map();

function validateCard(record) {
  if (!record || typeof record.id !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(record.id)) {
    throw new Error('У записи должен быть корректный ID.');
  }
  const card = { id: record.id };
  for (const [field, length] of Object.entries(textLengths)) {
    const value = record[field] ?? '';
    if (typeof value !== 'string' || value.length > length) {
      throw new Error(`Недопустимое поле ${field} в записи ${record.id}.`);
    }
    const trimmed = value.trim();
    if (trimmed) card[field] = trimmed;
  }
  if (!card.title || !card.edition || !card.description || !decks.includes(card.deck)) {
    throw new Error('У каждой карты должны быть название, издание, колода и описание.');
  }
  for (const field of Object.keys(numberFields)) {
    if (record[field] == null) continue;
    const value = record[field];
    if (!Number.isSafeInteger(value) || (field !== 'bonus' && value < 0)) {
      throw new Error(`Недопустимое значение «${numberFields[field]}».`);
    }
    card[field] = value;
  }
  if (card.source) {
    try {
      const url = new URL(card.source);
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error();
      card.source = url.href;
    } catch {
      throw new Error('Источник должен быть ссылкой HTTP или HTTPS.');
    }
  }
  return card;
}

function readCatalog(data) {
  if (data?.version !== 1 || !Array.isArray(data.cards)) {
    throw new Error('Ожидается JSON с version: 1 и массивом cards.');
  }
  const records = new Map();
  for (const entry of data.cards) {
    const card = validateCard(entry);
    if (records.has(card.id)) throw new Error(`Повторяющийся ID: ${card.id}.`);
    records.set(card.id, card);
  }
  return records;
}

function allCards() {
  const cards = new Map(starterCards.map(card => [card.id, card]));
  for (const [id, card] of localCards) cards.set(id, card);
  return [...cards.values()].sort((first, second) => collator.compare(first.title, second.title));
}

function saveCatalog(cards) {
  localStorage.setItem(catalogKey, JSON.stringify({ version: 1, cards: [...cards.values()] }));
  localCards = cards;
}

function textElement(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function searchText(value) {
  return String(value ?? '').toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function renderCard(card) {
  const entry = document.createElement('details');
  entry.className = 'catalog-panel catalog-card';
  entry.dataset.card = card.id;
  entry.append(textElement('summary', card.title));
  const meta = [card.original, card.edition, card.deck, card.type].filter(Boolean).join(' · ');
  entry.append(textElement('p', meta, 'catalog-meta'), textElement('p', card.description));

  const facts = document.createElement('dl');
  facts.className = 'catalog-facts';
  for (const [field, label] of Object.entries(details)) {
    if (card[field] == null) continue;
    facts.append(textElement('dt', label), textElement('dd', card[field]));
  }
  if (facts.childElementCount) entry.append(facts);

  const footer = document.createElement('div');
  footer.className = 'catalog-card-footer';
  const edit = textElement('button', 'Изменить', 'button button-outline');
  edit.type = 'button';
  edit.addEventListener('click', () => editCard(card));
  footer.append(edit);
  if (card.source) {
    const source = textElement('a', 'Источник');
    source.href = card.source;
    source.target = '_blank';
    source.rel = 'noopener';
    footer.append(source);
  }
  entry.append(footer);
  return entry;
}

function renderResults() {
  const query = searchText(search.value).trim().split(/\s+/).filter(Boolean);
  const matches = allCards().filter(card => {
    if (editionFilter.value && card.edition !== editionFilter.value) return false;
    if (deckFilter.value && card.deck !== deckFilter.value) return false;
    const haystack = searchText(Object.values(card).join(' '));
    return query.every(word => haystack.includes(word));
  });
  const result = matches.map(renderCard);
  if (!result.length) result.push(textElement('p', 'Подходящих карт нет. Измени поиск или добавь карту.'));
  list.replaceChildren(...result);
  document.querySelector('#card-count').textContent = `Найдено: ${matches.length} из ${allCards().length}`;
}

function renderCatalog() {
  const editions = [...new Set([...editionOptions, ...allCards().map(card => card.edition)])].sort(collator.compare);
  const previous = editionFilter.value;
  editionFilter.replaceChildren(new Option('Все издания', ''), ...editions.map(name => new Option(name)));
  editionFilter.value = editions.includes(previous) ? previous : '';
  document.querySelector('#known-editions').replaceChildren(...editions.map(name => new Option(name)));
  renderResults();
}

function editCard(card) {
  form.reset();
  editingId = card?.id;
  formStatus.textContent = '';
  document.querySelector('#card-dialog-title').textContent = card ? 'Изменить запись' : 'Добавить карту';
  form.elements.edition.value = classicEdition;
  for (const field of [...Object.keys(textLengths), ...Object.keys(numberFields)]) {
    if (card?.[field] != null) form.elements.namedItem(field).value = card[field];
  }
  dialog.showModal();
  form.elements.title.focus();
}

function generateId() {
  return 'local-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), word => word.toString(16).padStart(8, '0')).join('');
}

function submitCard(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  for (const field of Object.keys(numberFields)) data[field] = data[field] === '' ? null : Number(data[field]);
  try {
    const card = validateCard({ ...data, id: editingId ?? generateId() });
    const updated = new Map(localCards);
    updated.set(card.id, card);
    saveCatalog(updated);
    dialog.close();
    search.value = '';
    editionFilter.value = '';
    deckFilter.value = '';
    renderCatalog();
    const entry = list.querySelector(`[data-card="${card.id}"]`);
    entry.open = true;
    entry.querySelector('summary').focus();
    status.textContent = 'Карта сохранена.';
  } catch (error) {
    formStatus.textContent = error.message || 'Не удалось сохранить карту.';
  }
}

async function importCards(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const records = readCatalog(JSON.parse(await file.text()));
    const updated = new Map(localCards);
    for (const [id, card] of records) updated.set(id, card);
    saveCatalog(updated);
    renderCatalog();
    status.textContent = `Импортировано карт: ${records.size}.`;
  } catch (error) {
    status.textContent = `Импорт не выполнен. ${error.message}`;
  }
}

function exportCards() {
  const json = JSON.stringify({ version: 1, cards: allCards() }, null, 2);
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manchkin-cards.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

try {
  const saved = localStorage.getItem(catalogKey);
  if (saved) localCards = readCatalog(JSON.parse(saved));
} catch {
  status.textContent = 'Не удалось загрузить сохранённые записи каталога.';
}

search.addEventListener('input', renderResults);
editionFilter.addEventListener('change', renderResults);
deckFilter.addEventListener('change', renderResults);
document.querySelector('#new-card').addEventListener('click', () => editCard());
document.querySelector('#cancel-card').addEventListener('click', () => dialog.close());
document.querySelector('#import-cards').addEventListener('change', importCards);
document.querySelector('#export-cards').addEventListener('click', exportCards);
form.addEventListener('submit', submitCard);
renderCatalog();
