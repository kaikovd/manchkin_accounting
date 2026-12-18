'use strict';

const classicEdition = 'Классический Манчкин';
const russianFaq = 'https://hobbygames.ru/chastie-voprosi-po-manchkin';
const officialFaq = 'https://munchkin.game/gameplay/faq/';

const starterCards = [
  {
    id: 'classic-wandering-monster', title: 'Бродячая тварь', original: 'Wandering Monster',
    deck: 'Двери', type: 'Вмешательство в бой',
    description: 'Позволяет подбросить дополнительного монстра в идущий бой. Вместе с ней нужна карта монстра с руки.',
    timing: 'Во время боя.', source: 'https://hobbygames.ru/download/rules/munchkin-base-new-2026-rules.pdf#page=6',
  },
  {
    id: 'classic-mate', title: 'Гадкая парочка', original: 'Mate',
    deck: 'Двери', type: 'Вмешательство в бой',
    description: 'К выбранному монстру присоединяется его копия с теми же усилителями. Если вывести одного из боя, другой останется.',
    timing: 'Пока выбранный монстр участвует в бою.', source: russianFaq,
  },
  {
    id: 'classic-cheat', title: 'Чит!', original: 'Cheat!',
    deck: 'Двери', type: 'Модификатор снаряжения',
    description: 'Помогает использовать свою шмотку в обход ограничения. Привязан к выбранной шмотке и не переносится на другую.',
    source: russianFaq,
  },
  {
    id: 'classic-wishing-ring', title: 'Хотельное кольцо', original: 'Wishing Ring',
    deck: 'Сокровища', type: 'Разовая карта',
    description: 'Снимает проклятие. Если его мгновенный эффект уже произошёл, кольцо может снять продолжающееся действие, но не повернёт вспять завершившийся эффект.',
    source: russianFaq,
  },
  {
    id: 'classic-magic-lamp', title: 'Волшебная лампа', original: 'Magic Lamp',
    deck: 'Сокровища', type: 'Разовая карта',
    description: 'Убирает из боя одного монстра. По разъяснению издателя, за него можно получить сокровища, когда он был единственным монстром в бою.',
    timing: 'В бою в свой ход.', source: russianFaq,
  },
  {
    id: 'classic-doppleganger', title: 'Доппельгангер', original: 'Doppleganger',
    deck: 'Сокровища', type: 'Разовая карта',
    description: 'Добавляет к бою копию твоей боевой силы. Если твоя сила меняется, сила копии меняется вместе с ней.',
    source: officialFaq,
  },
  {
    id: 'classic-instant-wall', title: 'Стенка-мгновенка', original: 'Instant Wall',
    deck: 'Сокровища', type: 'Разовая карта',
    description: 'Помогает одному или двум манчкинам смыться по их решению.',
    timing: 'После решения смываться, до броска кубика.', source: russianFaq,
  },
  {
    id: 'classic-loaded-die', title: 'Читерский кубик', original: 'Loaded Die',
    deck: 'Сокровища', type: 'Разовая карта',
    description: 'Меняет результат броска на число, которое есть на грани кубика. Затем к новому результату применяются модификаторы.',
    timing: 'После броска.', source: russianFaq,
  },
].map(card => ({ edition: classicEdition, ...card }));
