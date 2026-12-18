'use strict';

const icons = {
  swords: '<path d="m14.5 17.5 3 3m-1.5-6-4 4m3.5-3.5L4 4l1.2 5.4 7.3 7.3M9.5 17.5l-3 3m1.5-6 4 4m1.5-5.5L20 4l-1.2 5.4-4.2 4.2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.4 2 .9L19 5l2 3.4-1.7 1.8v3.6l1.7 1.8-2 3.4-2.3-1.3-2 .9L14 21h-4l-.7-2.4-2-.9L5 19l-2-3.4 1.7-1.8v-3.6L3 8.4 5 5l2.3 1.3 2-.9z"/>',
  restart: '<path d="M3 11a9 9 0 1 1 2.2 6.9M3 4v7h7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="M12 22s7-3.6 7-10.1V5l-7-3-7 3v6.9C5 18.4 12 22 12 22Z"/><path d="m9 12 2 2 4-4"/>',
  crown: '<path d="m3 7 4.5 4L12 5l4.5 6L21 7l-2 11H5zM6 21h12"/>',
  axe: '<path d="m6 20 9-11m-4-6 7 2 3 6-6 1-5-4 1-5ZM8 18l-3-2-2 3 3 2z"/>',
  wand: '<path d="m5 21 12-12m-3 3 3 3M6 3v6M3 6h6m9-3v4m-2-2h4m-1 12v4m-2-2h4"/>',
  flame: '<path d="M12 22a7 7 0 0 0 7-7c0-3-1.3-5.7-3-7-.1 2-1 3-2 3 0-4-2-7-4-9 .2 4-1.7 6.8-3.3 9A7 7 0 0 0 12 22Z"/><path d="M12 22c-2 0-3-1.6-3-3s1.2-2.9 3-4c1.8 1.1 3 2.6 3 4s-1 3-3 3Z"/>',
  bow: '<path d="M5 19 19 5M5 19c7 1 15-7 14-14-7-1-15 7-14 14Zm11-14h3v3M9 15l-4-4M9 15l4 4"/>',
  bag: '<path d="m8 3 4 1 4-1-2 5h-4zM10 8c-4 3-7 6-7 9 0 2 2 4 5 4h8c3 0 5-2 5-4 0-3-3-6-7-9m-5 0h6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  arrow: '<path d="m9 5 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  pencil: '<path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const marks = ['axe', 'shield', 'wand', 'flame', 'bow', 'crown'];
const victoryHeroes = ['dragon', 'wizard', 'knight', 'goblin', 'ghost', 'mimic'];
const storageKey = 'manchkin-party-v1';
const maxPlayers = victoryHeroes.length;
const maxBonus = 999;
const maxItems = 30;
const playersElement = document.querySelector('#players');
const dialog = document.querySelector('#dialog');
const dialogBody = document.querySelector('#dialog-body');
const saveStatus = document.querySelector('#save-status');
const celebration = document.querySelector('#celebration');
const celebrationStatus = document.querySelector('#celebration-status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const victoryScene = document.querySelector('#victory-scene');
const celebrationDuration = 5550;
let celebrationTimer;
let fireFrame;

function createPlayer(id, name = `Игрок ${id}`) {
  return { id, name, level: 1, bonus: 0, items: [] };
}

function loadParty() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.players?.length > maxPlayers) {
      return {
        ...saved,
        players: saved.players.slice(0, maxPlayers),
        archivedPlayers: [...(saved.archivedPlayers ?? []), ...saved.players.slice(maxPlayers)],
      };
    }
    if (saved?.players?.length) return saved;
  } catch {
    saveStatus.textContent = 'Сохранённую партию не удалось загрузить';
  }
  return { goal: 10, players: [1, 2, 3].map(id => createPlayer(id)) };
}

let party = loadParty();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(party));
    saveStatus.textContent = 'Партия сохраняется в этом браузере';
  } catch {
    saveStatus.textContent = 'Браузер не сохранил изменения';
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function playerCountText(count) {
  if (count === 1) return '1 игрок';
  return count < 5 ? `${count} игрока` : `${count} игроков`;
}

function addPlayer() {
  let id = 1;
  while (party.players.some(player => player.id === id)) id += 1;
  party.players.push(createPlayer(id));
}

function totalBonus(player) {
  return player.items.reduce((total, item) => total + item.bonus, player.bonus);
}

function counter(field, name) {
  return `<div class="counter" role="group" aria-label="${name}">
    <span class="counter-label">${name}</span>
    <div class="stepper">
      <button class="step" data-action="step" data-field="${field}" data-delta="-1" aria-label="${name}: уменьшить" type="button">−</button>
      <output data-value="${field}" aria-label="${name}"></output>
      <button class="step" data-action="step" data-field="${field}" data-delta="1" aria-label="${name}: увеличить" type="button">+</button>
    </div>
  </div>`;
}

function updateCard(card, player) {
  const bonus = totalBonus(player);
  const targetReached = player.level === party.goal;
  const status = card.querySelector('.player-sub');
  status.textContent = targetReached ? 'Целевой уровень достигнут' : `Уровень ${player.level} из ${party.goal}`;
  status.dataset.target = targetReached;
  card.classList.toggle('at-goal', targetReached);
  card.querySelector('[data-action="replay-victory"]').hidden = player.level !== 10 && !targetReached;
  card.querySelector('[data-value="level"]').textContent = player.level;
  const bonusValue = card.querySelector('[data-value="bonus"]');
  bonusValue.textContent = `+${bonus}`;
  bonusValue.dataset.wide = bonus >= 100;
  card.querySelector('[data-value="power"]').textContent = player.level + bonus;
  card.querySelector('.inventory-count').textContent = player.items.length || '';
  card.querySelector('[data-field="level"][data-delta="-1"]').disabled = player.level <= 1;
  card.querySelector('[data-field="level"][data-delta="1"]').disabled = targetReached;
  card.querySelector('[data-field="bonus"][data-delta="-1"]').disabled = player.bonus <= 0;
  card.querySelector('[data-field="bonus"][data-delta="1"]').disabled = player.bonus >= maxBonus;
}

function renderPlayers() {
  const count = party.players.length;
  playersElement.dataset.count = count;
  document.querySelector('#player-count').textContent = playerCountText(party.players.length);
  document.querySelector('#level-goal').textContent = `Цель — ${party.goal}-й уровень`;
  document.querySelector('[data-action="add"]').disabled = party.players.length >= maxPlayers;
  playersElement.innerHTML = party.players.map(player => {
    const color = (player.id - 1) % marks.length;
    const name = escapeHtml(player.name);
    return `<article class="player" data-player="${player.id}" data-color="${color}" aria-labelledby="player-name-${player.id}">
      <header class="player-head">
        <span class="player-mark">${icon(marks[color])}</span>
        <div class="player-title">
          <h3 id="player-name-${player.id}" title="${name}">${name}</h3>
          <div class="player-status">
            <span class="player-sub"></span>
            <button type="button" class="replay-button" data-action="replay-victory" hidden>Повторить салют</button>
          </div>
        </div>
        <button class="icon-button" data-action="rename" aria-label="Настроить игрока: ${name}">${icon('more')}</button>
      </header>
      <div class="counters">${counter('level', 'Уровень')}${counter('bonus', 'Бонус шмоток')}</div>
      <button class="inventory-button" data-action="items" aria-label="Предметы: ${name}">
        ${icon('bag')} <span>Предметы</span><span class="inventory-count"></span>${icon('arrow')}
      </button>
      <div class="power">${icon('swords')} <span>Боевая сила</span><output data-value="power" aria-label="Боевая сила"></output></div>
    </article>`;
  }).join('');
  party.players.forEach((player, index) => updateCard(playersElement.children[index], player));
}

function dialogContent(title, html) {
  document.querySelector('#dialog-title').textContent = title;
  dialogBody.innerHTML = html;
  if (!dialog.open) dialog.showModal();
}

function dialogActions(label) {
  return `<div class="dialog-actions">
    <button class="button button-outline" type="button" data-action="close">Отмена</button>
    <button class="button button-primary" type="submit">${label}</button>
  </div>`;
}

function showSettings() {
  dialogContent('Настройки партии', `<form data-form="settings">
    <div class="fields">
      <label class="field">Количество игроков
        <input name="count" type="number" min="1" max="${maxPlayers}" required value="${party.players.length}">
      </label>
      <label class="field">Целевой уровень
        <select name="goal">
          <option value="10"${party.goal === 10 ? ' selected' : ''}>10</option>
          <option value="20"${party.goal === 20 ? ' selected' : ''}>20</option>
        </select>
      </label>
    </div>
    <p class="dialog-note" data-settings-note role="status">Можно добавить до ${maxPlayers} игроков.</p>
    ${dialogActions('Сохранить')}
  </form>`);
}

function showRename(player) {
  const remove = party.players.length > 1
    ? '<button class="button button-danger" type="button" data-action="remove">Удалить игрока</button>'
    : '';
  dialogContent('Настроить игрока', `<form data-form="rename" data-player="${player.id}">
    <label class="field">Имя игрока
      <input name="name" required maxlength="32" value="${escapeHtml(player.name)}">
    </label>
    <div class="dialog-actions">${remove}<button class="button button-primary" type="submit">Сохранить</button></div>
  </form>`);
  const input = dialogBody.querySelector('input');
  input.focus();
  input.select();
}

function showItems(player, index = -1) {
  const editing = player.items[index];
  const items = player.items.map((item, i) => `<li>
    <span class="item-name">${escapeHtml(item.name)}</span><strong>+${item.bonus}</strong>
    <button class="icon-button" type="button" data-action="edit-item" data-index="${i}" aria-label="Изменить предмет: ${escapeHtml(item.name)}">${icon('pencil')}</button>
    <button class="icon-button" type="button" data-action="delete-item" data-index="${i}" aria-label="Убрать предмет: ${escapeHtml(item.name)}">${icon('trash')}</button>
  </li>`).join('');
  const full = player.items.length >= maxItems && !editing;
  dialogContent(`Предметы · ${player.name}`, `<form data-form="items" data-player="${player.id}" data-index="${index}">
    ${items ? `<ul class="item-list">${items}</ul>` : ''}
    <p class="dialog-note">Бонус от предметов: +${totalBonus(player) - player.bonus}. Бонус с кнопок на карточке: +${player.bonus}.</p>
    ${full
      ? `<p class="dialog-note">Добавлено максимальное число предметов (${maxItems}).</p>`
      : `<div class="fields item-fields">
          <label class="field">Название предмета
            <input name="name" placeholder="Например, меч" required maxlength="48" value="${escapeHtml(editing?.name ?? '')}">
          </label>
          <label class="field">Бонус
            <input name="bonus" type="number" min="1" max="99" required value="${editing?.bonus ?? 1}">
          </label>
        </div>
        <div class="dialog-actions">
          ${editing ? '<button class="button button-outline" type="button" data-action="items">Отмена</button>' : ''}
          <button class="button button-primary" type="submit">${editing ? 'Сохранить предмет' : 'Добавить предмет'}</button>
        </div>`}
  </form>`);
}

function showReset() {
  dialogContent('Обнулить игру?', `<form data-form="reset">
    <p class="dialog-note">У всех игроков будет 1-й уровень. Предметы и бонусы сбросятся, имена и настройки сохранятся.</p>
    ${dialogActions('Обнулить')}
  </form>`);
}

function showRemove(player) {
  dialogContent(`Удалить игрока «${player.name}»?`, `<form data-form="remove" data-player="${player.id}">
    <p class="dialog-note">Уровень, предметы и бонусы этого игрока будут удалены.</p>
    ${dialogActions('Удалить игрока')}
  </form>`);
}

function findPlayer(element) {
  return party.players.find(player => player.id === Number(element.closest('[data-player]')?.dataset.player));
}

function clearCelebration() {
  window.clearTimeout(celebrationTimer);
  window.cancelAnimationFrame(fireFrame);
  celebration.replaceChildren();
  celebrationStatus.textContent = '';
}

function flameSprite(stops) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 96;
  const context = sprite.getContext('2d');
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  stops.forEach(([position, color]) => gradient.addColorStop(position, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, 96, 96);
  return sprite;
}

function animateFire(canvas, muzzle) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const flame = flameSprite([[0, '#fff3bb'], [.22, '#ffc24cdb'], [.56, '#f76a1b75'], [1, '#e3250b00']]);
  const ember = flameSprite([[0, '#fff5ca'], [.23, '#ffbe5bcc'], [.58, '#fb572440'], [1, '#fb572400']]);
  const particles = [];
  const start = performance.now();
  let previous = start;

  function draw(now) {
    const elapsed = now - start;
    const step = Math.min((now - previous) / 1000, .04);
    previous = now;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    if (elapsed > 850 && elapsed < 2550) {
      const { x, y } = muzzle.getBoundingClientRect();
      const scale = Math.min(width, height);
      const speed = Math.max(x, width * .44) * 1.65;
      const count = Math.ceil(step * 620);
      for (let i = 0; i < count; i += 1) {
        const spark = i % 4 === 0;
        particles.push({
          x, y: y + (Math.random() - .5) * 14,
          vx: -speed * (.53 + Math.random() * .94),
          vy: (Math.random() - .54) * speed * .42,
          size: spark ? 5 + Math.random() * 15 : scale * (.046 + Math.random() * .075),
          age: Math.random() * step,
          lifespan: spark ? .55 + Math.random() * 1.25 : .27 + Math.random() * .59,
          spark,
        });
      }
    }

    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.age += step;
      const progress = particle.age / particle.lifespan;
      if (progress >= 1) {
        particles.splice(i, 1);
        continue;
      }
      particle.x += particle.vx * step;
      particle.y += particle.vy * step;
      particle.vy -= 175 * step;
      const size = particle.size * (particle.spark ? 1 - progress * .45 : .6 + progress * 2.7);
      context.globalAlpha = (1 - progress) ** (particle.spark ? .8 : 1.45) * (particle.spark ? .9 : .3);
      context.drawImage(particle.spark ? ember : flame, particle.x - size / 2, particle.y - size / 2, size, size);
    }

    if (elapsed < 2550 || particles.length) fireFrame = window.requestAnimationFrame(draw);
  }

  fireFrame = window.requestAnimationFrame(draw);
}

function addVictoryParticles(layer, hero) {
  const count = hero === 'knight' ? 22 : 36;
  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement('i');
    const angle = Math.random() * Math.PI * 2;
    const radius = 15 + Math.random() * 46;
    particle.style.setProperty('--x', `${Math.cos(angle) * radius}vw`);
    particle.style.setProperty('--y', `${Math.sin(angle) * radius}vh`);
    particle.style.setProperty('--size', `${6 + Math.random() * 17}px`);
    particle.style.setProperty('--delay', `${.8 + Math.random() * 1.2}s`);
    particle.style.setProperty('--spin', `${180 + Math.random() * 540}deg`);
    layer.append(particle);
  }
}

function celebrate(player) {
  clearCelebration();
  const hero = victoryHeroes[party.players.indexOf(player)];
  const heading = player.level === party.goal ? 'Победа!' : 'Новый рубеж!';
  const message = `${player.name} · ${player.level}-й уровень`;
  const scene = victoryScene.content.firstElementChild.cloneNode(true);
  scene.dataset.hero = hero;
  const picture = scene.querySelector('img');
  picture.src = `assets/victory-${hero}.webp`;
  picture.width = hero === 'dragon' ? 1260 : 512;
  picture.height = hero === 'dragon' ? 710 : 512;
  scene.querySelector('[data-icon="crown"]').innerHTML = icon('crown');
  scene.querySelector('strong').textContent = heading;
  scene.querySelector('.victory-player').textContent = message;
  celebration.append(scene);
  celebrationStatus.textContent = `${heading} ${message}`;
  if (!reducedMotion.matches) {
    if (hero === 'dragon') animateFire(scene.querySelector('canvas'), scene.querySelector('.victory-muzzle'));
    else addVictoryParticles(scene.querySelector('.victory-particles'), hero);
  }
  celebrationTimer = window.setTimeout(clearCelebration, celebrationDuration);
}

function changeLevel(player, delta) {
  const previous = player.level;
  player.level = Math.max(1, Math.min(party.goal, previous + delta));
  if (player.level === previous) return false;
  const card = playersElement.querySelector(`[data-player="${player.id}"]`);
  updateCard(card, player);
  save();
  if (previous < player.level && (player.level === party.goal || player.level === 10)) {
    celebrate(player);
  }
  return true;
}

function changeBonus(player, delta) {
  const previous = player.bonus;
  player.bonus = Math.max(0, Math.min(maxBonus, previous + delta));
  if (player.bonus === previous) return false;
  updateCard(playersElement.querySelector(`[data-player="${player.id}"]`), player);
  save();
  return true;
}

function storeItem(player, item, index = -1) {
  if (index < 0 && player.items.length >= maxItems) return false;
  if (index < 0) player.items.push(item);
  else player.items[index] = item;
  updateCard(playersElement.querySelector(`[data-player="${player.id}"]`), player);
  save();
  return true;
}

function handleStep(button, player) {
  const { field, delta } = button.dataset;
  const card = button.closest('.player');
  if (field === 'level') {
    changeLevel(player, Number(delta));
  } else {
    changeBonus(player, Number(delta));
  }
  if (button.disabled && document.activeElement === button) {
    card.querySelector(`[data-field="${field}"]:not(:disabled)`).focus();
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const player = findPlayer(button);
  switch (button.dataset.action) {
    case 'step': handleStep(button, player); break;
    case 'replay-victory': celebrate(player); break;
    case 'settings': showSettings(); break;
    case 'reset': showReset(); break;
    case 'rename': showRename(player); break;
    case 'remove': showRemove(player); break;
    case 'close': dialog.close(); break;
    case 'items':
      showItems(player);
      dialogBody.querySelector('input')?.focus();
      break;
    case 'edit-item':
      showItems(player, Number(button.dataset.index));
      dialogBody.querySelector('input').focus();
      break;
    case 'delete-item': {
      const index = Number(button.dataset.index);
      player.items.splice(index, 1);
      save();
      renderPlayers();
      showItems(player);
      (dialogBody.querySelector('input') ?? dialog.querySelector('[data-action="close"]')).focus();
      break;
    }
    case 'add': {
      addPlayer();
      save();
      renderPlayers();
      showRename(party.players.at(-1));
      break;
    }
  }
});

dialog.addEventListener('input', event => {
  const form = event.target.form;
  if (event.target.name === 'name') event.target.setCustomValidity('');
  if (form?.dataset.form !== 'settings') return;
  const count = Number(form.elements.count.value);
  const goal = Number(form.elements.goal.value);
  const notes = [];
  if (count >= 1 && count < party.players.length) {
    notes.push(`Будут удалены игроки: ${party.players.slice(count).map(player => player.name).join(', ')}.`);
  }
  if (party.players.slice(0, count).some(player => player.level > goal)) {
    notes.push(`Уровни выше ${goal} будут снижены до ${goal}.`);
  }
  form.querySelector('[data-settings-note]').textContent = notes.join(' ') || `Можно добавить до ${maxPlayers} игроков.`;
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const player = findPlayer(form);
  const name = data.get('name')?.trim();
  if (data.has('name') && !name) {
    form.elements.name.setCustomValidity('Введите название или имя.');
    form.elements.name.reportValidity();
    return;
  }

  switch (form.dataset.form) {
    case 'settings': {
      const count = Number(data.get('count'));
      party.goal = Number(data.get('goal'));
      party.players.splice(count);
      while (party.players.length < count) addPlayer();
      for (const member of party.players) member.level = Math.min(member.level, party.goal);
      break;
    }
    case 'rename': player.name = name; break;
    case 'remove': party.players = party.players.filter(member => member !== player); break;
    case 'reset':
      clearCelebration();
      party.players = party.players.map(member => createPlayer(member.id, member.name));
      break;
    case 'items': {
      const index = Number(form.dataset.index);
      const item = { name, bonus: Number(data.get('bonus')) };
      storeItem(player, item, index);
      showItems(player);
      (dialogBody.querySelector('input') ?? dialog.querySelector('[data-action="close"]')).focus();
      return;
    }
  }
  dialog.close();
  save();
  renderPlayers();
  if (player) (playersElement.querySelector(`[data-player="${player.id}"] [data-action="rename"]`) ?? document.querySelector('[data-action="add"]')).focus();
});

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});
renderPlayers();

window.addEventListener('load', () => {
  for (const hero of victoryHeroes.slice(1)) {
    const picture = new Image();
    picture.fetchPriority = 'low';
    picture.src = `assets/victory-${hero}.webp`;
  }
}, { once: true });
