const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const userId = (new URLSearchParams(location.search).get('userId') || safeStorageGet('waterBloomUserId') || 'main')
  .replace(/[^a-zA-Z0-9_-]/g, '')
  .slice(0, 80) || 'main';
safeStorageSet('waterBloomUserId', userId);

const LOCAL_STATE_KEY = `waterBloomState:${userId}`;
const LOCAL_PENDING_KEY = `waterBloomPending:${userId}`;
const LOCAL_REMINDER_KEY = `waterBloomLastReminder:${userId}`;
const LOCAL_BASE_KEY = `waterBloomServerBase:${userId}`;
// Remembers that this page is served from a static host (e.g. GitHub Pages) with no API.
const STATIC_HOST_KEY = 'waterBloomStaticHost';
const TIME_ZONE = 'Asia/Taipei';

const MAX_SINGLE_RECORD_ML = 1000;
const MAX_DAILY_TOTAL_ML = 6000;
const MIN_DAILY_GOAL_ML = 800;
const MAX_CUP_ML = MAX_SINGLE_RECORD_ML;
const MAX_DAY_RECORDS = 80;

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable in private mode; the app still works in memory.
  }
}

function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

const ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-8.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M7 4h9l-1 14a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3L7 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><path d="M6 4v3M18 4v3M4 9h16M6 6h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  sprout: '<svg viewBox="0 0 24 24"><path d="M12 21V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 12c-5-.3-7-3-7-7 5 .2 7.2 2.8 7 7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 15c5-.2 7-2.8 7-7-5 .2-7.2 2.8-7 7Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  medal: '<svg viewBox="0 0 24 24"><path d="m8 3 4 5 4-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="m10 14 1.3 1.3L15 11.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 13v-2l2.1-.5c.2-.7.5-1.3.8-1.9L5.8 6.7 7.2 5.3l1.9 1.1c.6-.3 1.2-.6 1.9-.8L11.5 3h2l.5 2.6c.7.2 1.3.5 1.9.8l1.9-1.1 1.4 1.4-1.1 1.9c.3.6.6 1.2.8 1.9l2.1.5v2l-2.1.5c-.2.7-.5 1.3-.8 1.9l1.1 1.9-1.4 1.4-1.9-1.1c-.6.3-1.2.6-1.9.8l-.5 2.1h-2l-.5-2.1c-.7-.2-1.3-.5-1.9-.8l-1.9 1.1-1.4-1.4 1.1-1.9c-.3-.6-.6-1.2-.8-1.9L4 13Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3C8 8 6 11 6 15a6 6 0 0 0 12 0c0-4-2-7-6-12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  water: '<svg viewBox="0 0 24 24"><path d="M4 15c2-2 4-2 6 0s4 2 6 0 3-2 4-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 19c2-2 4-2 6 0s4 2 6 0 3-2 4-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M8 7l1-3h6l1 3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4l11-11-4-4L4 16v4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m14 6 4 4" stroke="currentColor" stroke-width="2"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M12 7c-2-1.6-4.6-2.2-8-2v13c3.4-.2 6 .4 8 2 2-1.6 4.6-2.2 8-2V5c-3.4-.2-6 .4-8 2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 7v13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 15.4A7.5 7.5 0 0 1 8.6 4a8.5 8.5 0 1 0 11.4 11.4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M20 4C12 4 5 9 5 17c0 2 1 3 3 3 8 0 11-8 12-16Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 18c3-5 6-7 10-10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 21a7 7 0 0 0 7-7c0-4-3-6-5-10-.5 3-2.2 4.4-4 6.3C8.5 12 7 13.6 7 16a5 5 0 0 0 5 5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.3 5.9.8-4.2 4.1 1 5.8-5.3-2.8L6.7 19l1-5.8-4.2-4.1 5.9-.8L12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2ZM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8L18 16Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  arrowUp: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 21h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M20 4v7h-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
};

const CUP_ICONS = {
  leafCup: '<svg viewBox="0 0 48 48"><path d="M14 14h19l-2 22a7 7 0 0 1-7 6h-1a7 7 0 0 1-7-6l-2-22Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M12 20h23" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M25 30c3-5 6-7 12-7-1 6-5 9-12 7Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  bottle: '<svg viewBox="0 0 48 48"><path d="M20 5h8v8l4 5v20a5 5 0 0 1-5 5h-6a5 5 0 0 1-5-5V18l4-5V5Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M19 25h10M19 33h10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  mug: '<svg viewBox="0 0 48 48"><path d="M10 16h22v17a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8V16Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M32 20h3a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M15 22h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  tumbler: '<svg viewBox="0 0 48 48"><path d="M15 7h18l-3 34H18L15 7Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M13 14h22M17 25h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  straw: '<svg viewBox="0 0 48 48"><path d="M17 15h18l-3 27H20l-3-27Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M28 15 35 5h7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 24h12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  canteen: '<svg viewBox="0 0 48 48"><path d="M19 5h10v8a15 15 0 0 1 6 12v7a11 11 0 0 1-22 0v-7a15 15 0 0 1 6-12V5Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M19 11h10M17 27h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
};

const SOURCES = [
  {
    title: 'National Academies 水分 DRI',
    url: 'https://www.nationalacademies.org/read/10925/chapter/6',
    note: '成人 total water AI 與飲品約占 81% 的基準。'
  },
  {
    title: 'CDC Water and Healthier Drinks',
    url: 'https://www.cdc.gov/healthy-weight-growth/water-healthy-drinks/index.html',
    note: '活動量、炎熱氣候、發燒、腹瀉或嘔吐會增加水分需求。'
  },
  {
    title: 'Eat for Health 水分建議',
    url: 'https://www.eatforhealth.gov.au/nutrient-reference-values/nutrients/water',
    note: '孕期與哺乳期水分需求的 POC 參考。'
  },
  {
    title: 'Cleveland Clinic 水中毒提醒',
    url: 'https://my.clevelandclinic.org/health/diseases/water-intoxication',
    note: '短時間大量飲水可能太多，POC 以每筆 1000 ml 作為保護線。'
  }
];

const QUIZ_STEPS = [
  {
    id: 'basis',
    title: '先選一個成人飲品基準',
    note: 'NASEM 的 total water AI 包含食物水分；POC 以飲品份量做每日目標。',
    options: [
      { id: 'adultFemale', label: '成人女性基準', detail: '飲品約 2.2 L / day', ml: 2200, icon: 'drop' },
      { id: 'adultMale', label: '成人男性基準', detail: '飲品約 3.0 L / day', ml: 3000, icon: 'drop' },
      { id: 'pregnancy', label: '孕期基準', detail: '水分需求通常略提高', ml: 2300, icon: 'shield' },
      { id: 'lactation', label: '哺乳基準', detail: '需補足乳汁帶走的水分', ml: 2600, icon: 'shield' },
      { id: 'neutral', label: '先用中性目標', detail: '不想回答生理基準時使用', ml: 2400, icon: 'target' }
    ]
  },
  {
    id: 'activity',
    title: '今天的活動量',
    note: '活動量增加會提高流汗與呼吸水分流失。',
    options: [
      { id: 'low', label: '多半久坐', detail: '一般室內日', ml: 0, icon: 'clock' },
      { id: 'medium', label: '有走動或運動', detail: '約 30-60 分鐘', ml: 300, icon: 'sun' },
      { id: 'high', label: '明顯流汗', detail: '超過 60 分鐘或強度較高', ml: 600, icon: 'flame' }
    ]
  },
  {
    id: 'climate',
    title: '今天的環境',
    note: 'CDC 提到炎熱氣候會讓身體需要更多水分。',
    options: [
      { id: 'cool', label: '舒適室內', detail: '冷氣或涼爽環境', ml: 0, icon: 'home' },
      { id: 'warm', label: '偏熱或戶外', detail: '通勤、日曬、悶熱', ml: 300, icon: 'sun' },
      { id: 'hot', label: '高溫且流汗', detail: '長時間戶外或大量流汗', ml: 600, icon: 'flame' }
    ]
  },
  {
    id: 'condition',
    title: '今天身體狀況',
    note: '發燒、腹瀉或嘔吐可能增加水分需求；不舒服時以專業建議為準。',
    options: [
      { id: 'normal', label: '一般狀態', detail: '沒有額外不適', ml: 0, icon: 'check' },
      { id: 'fever', label: '發燒或很疲憊', detail: '暫時提高提醒目標', ml: 400, icon: 'shield' },
      { id: 'stomach', label: '腹瀉或嘔吐', detail: '建議留意電解質與就醫判斷', ml: 500, icon: 'shield' }
    ]
  }
];

const FLOWERS = [
  { id: 'sunbell', name: '晴鈴花', kind: '花', trait: '像小鈴鐺一樣記住每次補水。', shape: 'bell', rarity: 'common', colors: ['#f2c94c', '#f2994a', '#ffe49a'], core: '#c88700', leaf: '#5fa66a', soft: '#fff5dd', waterNeedMl: 1200 },
  { id: 'mistlotus', name: '霧藍蓮', kind: '水生花', trait: '在清晨水氣裡慢慢展開。', shape: 'lotus', rarity: 'uncommon', colors: ['#9fb7d9', '#d8e5f7', '#b8d8f2'], core: '#285f9d', leaf: '#6aa37c', soft: '#edf4fb', waterNeedMl: 1500 },
  { id: 'peachwood', name: '桃光木', kind: '小樹', trait: '葉片會泛出柔亮的粉色邊緣。', shape: 'herb', rarity: 'common', colors: ['#f6b1c3', '#ffd6df', '#f08fa8'], core: '#d65b72', leaf: '#84a96f', soft: '#fff0f4', waterNeedMl: 1300 },
  { id: 'stardew', name: '星露草', kind: '草花', trait: '每顆露珠都像被好好照顧的星點。', shape: 'star', rarity: 'rare', colors: ['#d7d0ef', '#b9c7e8', '#f6d365'], core: '#746b8f', leaf: '#72a889', soft: '#f2eff9', waterNeedMl: 1800 },
  { id: 'coralbell', name: '珊瑚鐘', kind: '花', trait: '橘紅色花瓣會一層一層垂下。', shape: 'bell', rarity: 'uncommon', colors: ['#ff8a65', '#ffd0bd', '#ffb088'], core: '#c85b38', leaf: '#619b72', soft: '#fff0ea', waterNeedMl: 1500 },
  { id: 'moonfern', name: '月苔蕨', kind: '蕨類', trait: '夜晚看起來像柔軟的月光羽毛。', shape: 'fern', rarity: 'common', colors: ['#c7d5aa', '#9fb7d9', '#d8e5f7'], core: '#6d87aa', leaf: '#7b9a65', soft: '#edf4fb', waterNeedMl: 1100 },
  { id: 'limecactus', name: '青檸仙人掌', kind: '多肉', trait: '不用太急，但每次澆水都會長出小花。', shape: 'cactus', rarity: 'uncommon', colors: ['#dff1e8', '#f2c94c', '#87c9a8'], core: '#1f7a5b', leaf: '#4f9b67', soft: '#edf8f2', waterNeedMl: 1700 },
  { id: 'snowberry', name: '雪莓藤', kind: '藤果', trait: '白色小莓果藏在霧綠葉片裡。', shape: 'berry', rarity: 'rare', colors: ['#f8fbff', '#d8e5f7', '#b9c7e8'], core: '#7a93ac', leaf: '#6d9f83', soft: '#eef2f7', waterNeedMl: 1900 },
  { id: 'cream-daisy', name: '奶油雛菊', kind: '花', trait: '溫柔但很有存在感的小圓花。', shape: 'daisy', rarity: 'common', colors: ['#ffe49a', '#fff5c2', '#f8d7a8'], core: '#a86f13', leaf: '#77a66a', soft: '#fff8e1', waterNeedMl: 1150 },
  { id: 'seaquiet', name: '靜海鳶尾', kind: '花', trait: '藍色花瓣像被海面撫平。', shape: 'orchid', rarity: 'rare', colors: ['#4f8ec5', '#b8d8f2', '#7eb1d7'], core: '#285f9d', leaf: '#5e9c86', soft: '#eaf4ff', waterNeedMl: 2000 },
  { id: 'violetlamp', name: '紫苑燈', kind: '花', trait: '花心像一盞小燈，亮得剛剛好。', shape: 'star', rarity: 'uncommon', colors: ['#9c89b8', '#d8cbed', '#b8a7d4'], core: '#6656b8', leaf: '#799a68', soft: '#f1ecfb', waterNeedMl: 1550 },
  { id: 'honeydaisy', name: '蜂蜜小菊', kind: '花', trait: '會把今天的規律收成甜甜的金色。', shape: 'daisy', rarity: 'common', colors: ['#f3b562', '#f8d7a8', '#f2c94c'], core: '#9d5f10', leaf: '#6f9c64', soft: '#fff1de', waterNeedMl: 1250 },
  { id: 'olivefern', name: '橄欖羽蕨', kind: '蕨類', trait: '一片一片把節奏梳理回來。', shape: 'fern', rarity: 'common', colors: ['#8fa36a', '#d7e2bf', '#a6ba7d'], core: '#607545', leaf: '#6f8753', soft: '#f2f6e9', waterNeedMl: 1100 },
  { id: 'tearose', name: '紅茶玫', kind: '花', trait: '顏色像一杯慢慢回溫的茶。', shape: 'orchid', rarity: 'uncommon', colors: ['#bd4a56', '#fa9aa5', '#ffd0d5'], core: '#7a2630', leaf: '#6c936b', soft: '#fae8ea', waterNeedMl: 1650 },
  { id: 'cloudgrass', name: '雲絮草', kind: '草花', trait: '柔軟白絮會在澆水後膨起。', shape: 'berry', rarity: 'common', colors: ['#f3f2ed', '#d7d0ef', '#cfc8bb'], core: '#746b8f', leaf: '#7fa16d', soft: '#f5f2ec', waterNeedMl: 1200 },
  { id: 'pinebud', name: '松針芽', kind: '幼木', trait: '小小一株也有森林的輪廓。', shape: 'herb', rarity: 'uncommon', colors: ['#4f7c5f', '#b5c9a3', '#d7e2bf'], core: '#34563e', leaf: '#4f7c5f', soft: '#edf5ea', waterNeedMl: 1600 },
  { id: 'galaxyorchid', name: '銀河蘭', kind: '花', trait: '深色花瓣裡藏著微亮的點。', shape: 'orchid', rarity: 'legend', colors: ['#475569', '#94a3b8', '#f6d365'], core: '#1f2937', leaf: '#5e8f80', soft: '#eef2f7', waterNeedMl: 2400 },
  { id: 'cinnabarleaf', name: '朱砂葉', kind: '觀葉', trait: '紅色葉脈像植物的心跳。', shape: 'herb', rarity: 'rare', colors: ['#d65b72', '#ffb3c0', '#f8d7a8'], core: '#8d2b3b', leaf: '#9c5b5b', soft: '#fff0f1', waterNeedMl: 1900 },
  { id: 'bluemint', name: '藍薄荷', kind: '香草', trait: '清涼的葉子會讓花園變得明亮。', shape: 'herb', rarity: 'common', colors: ['#87c9a8', '#dff1e8', '#9ed9c0'], core: '#1f7a5b', leaf: '#4fa47a', soft: '#edf8f2', waterNeedMl: 1150 },
  { id: 'lilycup', name: '鈴蘭杯', kind: '花', trait: '像倒扣的小杯子，接住每滴水。', shape: 'bell', rarity: 'rare', colors: ['#f8fbff', '#dff1e8', '#c7d5aa'], core: '#6d87aa', leaf: '#5d956d', soft: '#f3faf6', waterNeedMl: 2050 },
  { id: 'marigoldtower', name: '金盞塔', kind: '花', trait: '圓圓花瓣疊得像一座小塔。', shape: 'daisy', rarity: 'uncommon', colors: ['#f2c94c', '#d98200', '#fff5a8'], core: '#a86f13', leaf: '#6f9d60', soft: '#fff5dd', waterNeedMl: 1500 },
  { id: 'roselotus', name: '粉霞蓮', kind: '水生花', trait: '花瓣像日落前的粉色雲層。', shape: 'lotus', rarity: 'rare', colors: ['#ffd6df', '#f6b1c3', '#ffe49a'], core: '#d65b72', leaf: '#699c78', soft: '#fff0f4', waterNeedMl: 2100 },
  { id: 'bottletree', name: '墨綠瓶樹', kind: '小樹', trait: '胖胖的莖會把耐心存起來。', shape: 'cactus', rarity: 'uncommon', colors: ['#8fa36a', '#d7e2bf', '#f6d365'], core: '#607545', leaf: '#4f7355', soft: '#f1f5ea', waterNeedMl: 1750 },
  { id: 'pearlberry', name: '珍珠莓', kind: '藤果', trait: '會長出像珍珠一樣的小果實。', shape: 'berry', rarity: 'uncommon', colors: ['#fffdf8', '#d8e5f7', '#ffe49a'], core: '#a86f13', leaf: '#689a71', soft: '#f5f7ef', waterNeedMl: 1650 },
  { id: 'glowcactus', name: '微光仙掌', kind: '多肉', trait: '夜裡會開一朵很小的亮花。', shape: 'cactus', rarity: 'rare', colors: ['#f6d365', '#d7d0ef', '#fff5a8'], core: '#6656b8', leaf: '#527f62', soft: '#f2eff9', waterNeedMl: 2150 },
  { id: 'orangeholly', name: '暖橙蜀葵', kind: '花', trait: '一朵一朵往上長，像把今天點亮。', shape: 'star', rarity: 'uncommon', colors: ['#f2994a', '#ffb088', '#ffe49a'], core: '#c97816', leaf: '#6b985f', soft: '#fff0e5', waterNeedMl: 1550 },
  { id: 'whiteboat', name: '白舟花', kind: '花', trait: '白色花瓣像浮在水面的小船。', shape: 'lotus', rarity: 'common', colors: ['#fffdf8', '#dff3f4', '#d8e5f7'], core: '#2d8c9e', leaf: '#6aa37c', soft: '#f2fbfb', waterNeedMl: 1300 },
  { id: 'velvetleaf', name: '綠絨草', kind: '觀葉', trait: '葉面像絨布，喝飽水會變得很挺。', shape: 'herb', rarity: 'common', colors: ['#5fa66a', '#a6d8a6', '#d7e2bf'], core: '#1f7a5b', leaf: '#518f5c', soft: '#edf8f2', waterNeedMl: 1180 },
  { id: 'aurorastar', name: '霞光星花', kind: '花', trait: '花瓣從粉到金，像一小段日出。', shape: 'star', rarity: 'legend', colors: ['#fa9aa5', '#f6d365', '#d8cbed'], core: '#bd4a56', leaf: '#6d9f83', soft: '#fff1f2', waterNeedMl: 2600 },
  { id: 'rainmoss', name: '雨窗苔', kind: '苔植', trait: '水分越規律，苔面越像小小地毯。', shape: 'fern', rarity: 'common', colors: ['#c7d5aa', '#dff1e8', '#9ed9c0'], core: '#607545', leaf: '#6c9460', soft: '#f2f6e9', waterNeedMl: 1050 },
  { id: 'dewbell', name: '露鈴花', kind: '花', trait: '透明小花像清晨掛在葉尖的水珠。', shape: 'bell', rarity: 'common', colors: ['#dff3f4', '#9fd8e2', '#fffdf8'], core: '#2d8c9e', leaf: '#6aa37c', soft: '#f2fbfb', waterNeedMl: 1200 },
  { id: 'skyiris', name: '晴空鳶尾', kind: '花', trait: '藍白花瓣像乾淨天空被輕輕折起。', shape: 'orchid', rarity: 'uncommon', colors: ['#75b8d6', '#d8eef7', '#f6d365'], core: '#256f9f', leaf: '#5e9c86', soft: '#eef8fc', waterNeedMl: 1650 },
  { id: 'applemint', name: '蘋果薄荷', kind: '香草', trait: '圓亮葉片帶一點甜甜的清香。', shape: 'herb', rarity: 'common', colors: ['#a8d88f', '#dff1e8', '#f6d365'], core: '#607545', leaf: '#5f9f68', soft: '#f2f8ea', waterNeedMl: 1120 },
  { id: 'crystalfern', name: '水晶蕨', kind: '蕨類', trait: '葉脈像半透明玻璃，喝飽水會發亮。', shape: 'fern', rarity: 'rare', colors: ['#b8d8f2', '#f8fbff', '#d7d0ef'], core: '#6d87aa', leaf: '#6b9f91', soft: '#eef7fb', waterNeedMl: 2050 },
  { id: 'plumstar', name: '梅星花', kind: '花', trait: '深粉花瓣中間藏著一顆小星。', shape: 'star', rarity: 'uncommon', colors: ['#d65b72', '#ffd0d5', '#f6b1c3'], core: '#8d2b3b', leaf: '#6d9f83', soft: '#fff0f3', waterNeedMl: 1500 },
  { id: 'silverlotus', name: '銀露蓮', kind: '水生花', trait: '銀白花瓣會在水面上慢慢展開。', shape: 'lotus', rarity: 'rare', colors: ['#f8fbff', '#d8e5f7', '#94a3b8'], core: '#475569', leaf: '#6aa37c', soft: '#eef2f7', waterNeedMl: 2200 },
  { id: 'mangodaisy', name: '芒果小菊', kind: '花', trait: '橘黃花瓣像小小一口夏天。', shape: 'daisy', rarity: 'common', colors: ['#f2c94c', '#f2994a', '#fff5a8'], core: '#c97816', leaf: '#6f9d60', soft: '#fff5dd', waterNeedMl: 1180 },
  { id: 'jadecactus', name: '玉露仙掌', kind: '多肉', trait: '胖胖葉片把水分收藏得很安靜。', shape: 'cactus', rarity: 'common', colors: ['#c7d5aa', '#dff1e8', '#87c9a8'], core: '#1f7a5b', leaf: '#527f62', soft: '#edf8f2', waterNeedMl: 1450 },
  { id: 'rubyberry', name: '紅寶莓', kind: '藤果', trait: '灌溉越穩定，果實顏色越亮。', shape: 'berry', rarity: 'uncommon', colors: ['#bd4a56', '#fa9aa5', '#ffd0d5'], core: '#7a2630', leaf: '#689a71', soft: '#fae8ea', waterNeedMl: 1700 },
  { id: 'cloudorchid', name: '雲白蘭', kind: '花', trait: '花瓣像柔軟白雲，開得很安靜。', shape: 'orchid', rarity: 'common', colors: ['#fffdf8', '#f3f2ed', '#d8e5f7'], core: '#7a93ac', leaf: '#5e9c86', soft: '#f8f7f2', waterNeedMl: 1350 },
  { id: 'amberleaf', name: '琥珀葉', kind: '觀葉', trait: '葉片邊緣像被陽光染過。', shape: 'herb', rarity: 'uncommon', colors: ['#f3b562', '#d7e2bf', '#f8d7a8'], core: '#9d5f10', leaf: '#8fa36a', soft: '#fff1de', waterNeedMl: 1550 },
  { id: 'nightberry', name: '夜藍莓', kind: '藤果', trait: '深藍果實像夜裡的小燈。', shape: 'berry', rarity: 'rare', colors: ['#475569', '#94a3b8', '#b8d8f2'], core: '#1f2937', leaf: '#5f8f77', soft: '#eef2f7', waterNeedMl: 2050 },
  { id: 'greenteafern', name: '綠茶蕨', kind: '蕨類', trait: '像一杯淡淡綠茶，越養越舒展。', shape: 'fern', rarity: 'common', colors: ['#8fa36a', '#d7e2bf', '#c7d5aa'], core: '#607545', leaf: '#6f8753', soft: '#f2f6e9', waterNeedMl: 1080 },
  { id: 'pearlorchid', name: '珍珠蘭', kind: '花', trait: '花心像一顆小珍珠，會在成熟時亮起。', shape: 'orchid', rarity: 'rare', colors: ['#fffdf8', '#d7d0ef', '#f6d365'], core: '#a86f13', leaf: '#6aa37c', soft: '#f6f3fb', waterNeedMl: 2250 },
  { id: 'sunsetlotus', name: '晚霞蓮', kind: '水生花', trait: '花瓣像日落前最後一片暖光。', shape: 'lotus', rarity: 'legend', colors: ['#ff8a65', '#f6d365', '#fa9aa5'], core: '#bd4a56', leaf: '#699c78', soft: '#fff0ea', waterNeedMl: 2700 },
  { id: 'mintbell', name: '薄荷鈴', kind: '花', trait: '小鈴花會把補水聲收成清脆節奏。', shape: 'bell', rarity: 'common', colors: ['#87c9a8', '#dff1e8', '#f8fbff'], core: '#1f7a5b', leaf: '#4fa47a', soft: '#edf8f2', waterNeedMl: 1250 },
  { id: 'bluecrown', name: '藍冠花', kind: '花', trait: '成熟時花瓣會像小皇冠一樣張開。', shape: 'star', rarity: 'rare', colors: ['#4f8ec5', '#b8d8f2', '#d7d0ef'], core: '#285f9d', leaf: '#5e9c86', soft: '#eaf4ff', waterNeedMl: 2150 },
  { id: 'sugargrass', name: '糖霜草', kind: '草花', trait: '白色小花像灑在葉尖的糖霜。', shape: 'daisy', rarity: 'common', colors: ['#fffdf8', '#dff3f4', '#ffe49a'], core: '#2d8c9e', leaf: '#6d9f83', soft: '#f7fbf8', waterNeedMl: 1160 },
  { id: 'rosewoodbud', name: '玫木芽', kind: '幼木', trait: '細小枝芽會慢慢長成柔粉色樹冠。', shape: 'herb', rarity: 'uncommon', colors: ['#f6b1c3', '#d7e2bf', '#ffd6df'], core: '#d65b72', leaf: '#7b9a65', soft: '#fff0f4', waterNeedMl: 1750 },
  { id: 'auroracactus', name: '極光仙掌', kind: '多肉', trait: '稀有花色像一段小小極光。', shape: 'cactus', rarity: 'legend', colors: ['#9c89b8', '#87c9a8', '#f6d365'], core: '#6656b8', leaf: '#527f62', soft: '#f1ecfb', waterNeedMl: 2850 }
];

const MEDALS = [
  { id: 'first-sip', name: '第一口清水', desc: '完成第一筆喝水紀錄。', icon: 'drop', color: '#2d8c9e', soft: '#dff3f4', test: (s) => s.stats.totalRecords >= 1 },
  { id: 'three-sips', name: '三段補水', desc: '同一天記錄三次喝水。', icon: 'water', color: '#285f9d', soft: '#e6eef8', test: (s) => today(s).records.length >= 3 },
  { id: 'five-sips', name: '細水長流', desc: '同一天記錄五次喝水。', icon: 'water', color: '#1f7a5b', soft: '#dff1e8', test: (s) => today(s).records.length >= 5 },
  { id: 'quarter-day', name: '晨間起苗', desc: '今日達成 25% 目標。', icon: 'sprout', color: '#1f7a5b', soft: '#dff1e8', test: (s) => today(s).drunkMl >= s.dailyGoalMl * 0.25 },
  { id: 'half-day', name: '半日雨線', desc: '今日達成 50% 目標。', icon: 'target', color: '#a86f13', soft: '#f8edcf', test: (s) => today(s).drunkMl >= s.dailyGoalMl * 0.5 },
  { id: 'goal-day', name: '滿杯達標', desc: '今日達成每日飲水目標。', icon: 'check', color: '#1f7a5b', soft: '#dff1e8', test: (s) => today(s).drunkMl >= s.dailyGoalMl },
  { id: 'overflow-day', name: '多一點剛好', desc: '今日喝水超過 120% 目標。', icon: 'spark', color: '#bd4a56', soft: '#fae8ea', test: (s) => today(s).drunkMl >= s.dailyGoalMl * 1.2 },
  { id: 'first-irrigation', name: '第一次澆灌', desc: '把喝進去的水拿來灌溉。', icon: 'leaf', color: '#1f7a5b', soft: '#dff1e8', test: (s) => s.stats.totalIrrigatedMl > 0 },
  { id: 'rainmaker', name: '造雨師', desc: '累積灌溉 2000 ml。', icon: 'water', color: '#2d8c9e', soft: '#dff3f4', test: (s) => s.stats.totalIrrigatedMl >= 2000 },
  { id: 'reservoir', name: '小水庫', desc: '保留 1000 ml 可灌溉水量。', icon: 'drop', color: '#285f9d', soft: '#e6eef8', test: (s) => s.waterBankMl >= 1000 },
  { id: 'first-flower', name: '第一朵驚喜', desc: '成功種出第一株植物。', icon: 'sprout', color: '#1f7a5b', soft: '#dff1e8', test: (s) => s.collection.length >= 1 },
  { id: 'flower-three', name: '三色花圃', desc: '蒐集三株植物。', icon: 'leaf', color: '#a86f13', soft: '#f8edcf', test: (s) => s.collection.length >= 3 },
  { id: 'flower-eight', name: '小花園成形', desc: '蒐集八株植物。', icon: 'spark', color: '#bd4a56', soft: '#fae8ea', test: (s) => s.collection.length >= 8 },
  { id: 'rare-grower', name: '稀有園丁', desc: '種出稀有或傳說植物。', icon: 'star', color: '#6656b8', soft: '#f1ecfb', test: (s) => s.collection.some((item) => ['rare', 'legend'].includes(item.rarity)) },
  { id: 'cup-maker', name: '自備好杯', desc: '新增第一個自訂水杯。', icon: 'cup', color: '#2d8c9e', soft: '#dff3f4', test: (s) => s.stats.cupsCreated >= 1 },
  { id: 'cup-collector', name: '杯櫃整理師', desc: '新增三個自訂水杯。', icon: 'cup', color: '#a86f13', soft: '#f8edcf', test: (s) => s.stats.cupsCreated >= 3 },
  { id: 'icon-variety', name: '杯型收藏', desc: '擁有四種不同杯型圖示。', icon: 'star', color: '#285f9d', soft: '#e6eef8', test: (s) => new Set(s.cups.map((cup) => cup.icon)).size >= 4 },
  { id: 'quiz-planner', name: '依據派目標', desc: '使用快速測量設定目標。', icon: 'book', color: '#285f9d', soft: '#e6eef8', test: (s) => s.stats.usedQuiz },
  { id: 'manual-planner', name: '手感調水', desc: '使用手動模式設定目標。', icon: 'edit', color: '#73776f', soft: '#f3f2ed', test: (s) => s.stats.usedManual },
  { id: 'goal-editor', name: '會調整的人', desc: '更新過每日喝水目標。', icon: 'target', color: '#1f7a5b', soft: '#dff1e8', test: (s) => s.stats.goalEdits >= 1 },
  { id: 'morning-dew', name: '晨露第一杯', desc: '上午十點前完成喝水紀錄。', icon: 'sun', color: '#d98200', soft: '#fff0da', test: (s) => s.stats.morningLogs >= 1 },
  { id: 'night-spring', name: '夜間小泉', desc: '晚上九點後完成喝水紀錄。', icon: 'moon', color: '#475569', soft: '#eef2f7', test: (s) => s.stats.nightLogs >= 1 },
  { id: 'records-ten', name: '十次滴答', desc: '累積十筆喝水紀錄。', icon: 'clock', color: '#2d8c9e', soft: '#dff3f4', test: (s) => s.stats.totalRecords >= 10 },
  { id: 'records-thirty', name: '三十次水聲', desc: '累積三十筆喝水紀錄。', icon: 'water', color: '#bd4a56', soft: '#fae8ea', test: (s) => s.stats.totalRecords >= 30 },
  { id: 'calendar-backfill', name: '補水時光機', desc: '在月曆補記錄一次喝水。', icon: 'calendar', color: '#285f9d', soft: '#e6eef8', test: (s) => s.stats.calendarBackfills >= 1 },
  { id: 'calendar-three-days', name: '日期澆花師', desc: '三個不同日期都有喝水紀錄。', icon: 'calendar', color: '#1f7a5b', soft: '#dff1e8', test: (s) => Object.values(s.days || {}).filter((day) => (day.drunkMl || 0) > 0).length >= 3 },
  { id: 'streak-three', name: '三日不斷線', desc: '連續三天達標。', icon: 'flame', color: '#d98200', soft: '#fff0da', test: (s) => s.stats.bestStreak >= 3 },
  { id: 'streak-seven', name: '七日清流', desc: '連續七天達標。', icon: 'shield', color: '#1f7a5b', soft: '#dff1e8', test: (s) => s.stats.bestStreak >= 7 },
  { id: 'garden-visitor', name: '圖鑑翻閱者', desc: '查看花園與獎牌收藏。', icon: 'book', color: '#6656b8', soft: '#f1ecfb', test: (s) => s.stats.visitedTabs.includes('garden') && s.stats.visitedTabs.includes('medals') },
  { id: 'settings-keeper', name: '節奏校準', desc: '查看提醒或目標設定。', icon: 'settings', color: '#73776f', soft: '#f3f2ed', test: (s) => s.stats.visitedTabs.includes('settings') }
];

const DEFAULT_STATE = {
  version: 1,
  onboardingComplete: false,
  dailyGoalMl: 2200,
  goalMode: 'unset',
  hydrationPlan: null,
  reminderMinutes: 90,
  reminderEnabled: false,
  quietStart: '23:00',
  quietEnd: '08:00',
  waterBankMl: 0,
  cups: [
    { id: 'cup-mint', name: '薄荷水杯', icon: 'leafCup', amountMl: 250 },
    { id: 'cup-commute', name: '通勤水瓶', icon: 'bottle', amountMl: 600 },
    { id: 'cup-white', name: '暖白杯', icon: 'mug', amountMl: 350 }
  ],
  days: {},
  activePlant: null,
  collection: [],
  medals: [],
  stats: {
    totalDrunkMl: 0,
    totalIrrigatedMl: 0,
    totalRecords: 0,
    goalDays: 0,
    bestStreak: 0,
    currentStreak: 0,
    cupsCreated: 0,
    usedQuiz: false,
    usedManual: false,
    goalEdits: 0,
    morningLogs: 0,
    nightLogs: 0,
    calendarBackfills: 0,
    visitedTabs: ['home']
  }
};

let state = structuredClone(DEFAULT_STATE);
let storageMode = 'memory';
let activeScreen = 'home';
let selectedCupIcon = 'leafCup';
let selectedCalendarDate = todayKey();
let calendarMonthKey = todayKey().slice(0, 7);
let onboardingMode = 'start';
let quizStepIndex = 0;
let quizAnswers = {};
let medalQueue = [];
let reminderTimer = null;
let clockTimer = null;
let retryTimer = null;
let lastSeenDay = todayKey();
let syncChain = Promise.resolve();
let editingCupId = null;
let editCupIcon = 'leafCup';
let pendingConfirm = null;
let lastReminderAt = Number(safeStorageGet(LOCAL_REMINDER_KEY) || 0);
let swRegistration = null;
let conflictOpen = false;

function hydrateIcons(root = document) {
  $$('[data-icon]', root).forEach((node) => {
    const svg = ICONS[node.dataset.icon];
    if (svg) node.innerHTML = svg;
  });
}

function cupIcon(iconId) {
  return `<span class="cup-icon">${CUP_ICONS[iconId] || CUP_ICONS.leafCup}</span>`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

function shiftedDateKey(key, offset) {
  const date = new Date(`${key}T00:00:00+08:00`);
  date.setDate(date.getDate() + offset);
  return todayKey(date);
}

function dateFromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dateLabel(key) {
  if (key === todayKey()) return '今天';
  return dateFromKey(key).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' });
}

function monthLabel(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long' });
}

function shiftMonth(monthKey, offset) {
  const [year, month] = monthKey.split('-').map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return todayKey(date).slice(0, 7);
}

function isFutureDate(key) {
  return key > todayKey();
}

function clamp(number, min, max) {
  return Math.min(max, Math.max(min, number));
}

function formatMl(value) {
  return `${Math.round(value || 0).toLocaleString('zh-TW')} ml`;
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('zh-TW', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false });
}

function clockParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value || 0) % 24;
  const minute = Number(parts.find((part) => part.type === 'minute')?.value || 0);
  return { hour, minute, minutes: hour * 60 + minute, text: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

function minutesFromClock(text) {
  const [hour, minute] = String(text || '00:00').split(':').map(Number);
  return ((hour || 0) % 24) * 60 + (minute || 0);
}

function dateAtClock(key, clockText) {
  return new Date(`${key}T${clockText || '12:00'}:00+08:00`);
}

function weekdayLabel(key) {
  return ['日', '一', '二', '三', '四', '五', '六'][dateFromKey(key).getDay()];
}

function formatShortDate(isoOrDate) {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  return date.toLocaleDateString('zh-TW', { timeZone: TIME_ZONE, month: '2-digit', day: '2-digit' });
}

function formatLiters(value) {
  const liters = (value || 0) / 1000;
  return `${liters >= 100 ? Math.round(liters) : liters.toFixed(1)} L`;
}

function rarityLabel(rarity) {
  return {
    common: '常見',
    uncommon: '少見',
    rare: '稀有',
    legend: '傳說'
  }[rarity] || '常見';
}

function iconMarkup(name, className = 'button-icon') {
  return `<span class="${className}">${ICONS[name] || ICONS.drop}</span>`;
}

function emptyDay(key) {
  return { date: key, drunkMl: 0, irrigatedMl: 0, records: [], goalHitAt: null };
}

function dayForDate(key, s = state, create = true) {
  if (!s.days) s.days = {};
  if (!s.days[key] && create) s.days[key] = emptyDay(key);
  const day = s.days[key] || emptyDay(key);
  if (!Array.isArray(day.records)) day.records = [];
  return day;
}

function today(s = state) {
  return dayForDate(todayKey(), s);
}

function dayWaterBalance(key) {
  const day = dayForDate(key, state, false);
  return Math.max(0, Number(day.drunkMl || 0) - Number(day.irrigatedMl || 0));
}

function irrigationSourceDates(preferredDate = null) {
  const dates = Object.keys(state.days || {})
    .filter((key) => dayWaterBalance(key) > 0)
    .sort((a, b) => b.localeCompare(a));
  if (!preferredDate || !dates.includes(preferredDate)) return dates;
  return [preferredDate, ...dates.filter((key) => key !== preferredDate)];
}

function applyIrrigationSource(amount, preferredDate = null) {
  let remaining = amount;
  for (const key of irrigationSourceDates(preferredDate)) {
    if (remaining <= 0) break;
    const day = dayForDate(key);
    const available = dayWaterBalance(key);
    const used = Math.min(available, remaining);
    if (used <= 0) continue;
    day.irrigatedMl += used;
    remaining -= used;
  }
  return amount - remaining;
}

function activeFlower(s = state) {
  return FLOWERS.find((flower) => flower.id === s.activePlant?.targetFlowerId) || FLOWERS[0];
}

function plantProgress(plant = state.activePlant) {
  if (!plant) return 0;
  return clamp(Math.round(((plant.wateredMl || 0) / (plant.waterNeedMl || 1)) * 100), 0, 100);
}

function plantStage(plant = state.activePlant) {
  const progress = plantProgress(plant);
  if (progress >= 100) return 'bloom';
  if (progress >= 52) return 'bud';
  if (progress >= 16) return 'sprout';
  return 'seed';
}

function pickNextFlower(s = state) {
  const owned = new Set(s.collection.map((item) => item.flowerId));
  const pool = FLOWERS.filter((flower) => !owned.has(flower.id));
  const choices = pool.length ? pool : FLOWERS;
  const seed = [...`${todayKey()}-${s.collection.length}-${s.stats.totalIrrigatedMl}`].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return choices[seed % choices.length];
}

function createActivePlant(targetFlower = pickNextFlower()) {
  return {
    id: `plant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    targetFlowerId: targetFlower.id,
    startedAt: todayKey(),
    wateredMl: 0,
    waterNeedMl: targetFlower.waterNeedMl,
    stage: 'seed'
  };
}

function ensureState(rawState) {
  const merged = {
    ...structuredClone(DEFAULT_STATE),
    ...(rawState || {}),
    stats: {
      ...structuredClone(DEFAULT_STATE.stats),
      ...(rawState?.stats || {})
    }
  };
  merged.cups = Array.isArray(merged.cups) && merged.cups.length ? merged.cups : structuredClone(DEFAULT_STATE.cups);
  merged.days = merged.days && typeof merged.days === 'object' ? merged.days : {};
  merged.collection = Array.isArray(merged.collection) ? merged.collection : [];
  merged.medals = Array.isArray(merged.medals) ? merged.medals : [];
  merged.stats.visitedTabs = Array.isArray(merged.stats.visitedTabs) ? merged.stats.visitedTabs : ['home'];
  merged.reminderMinutes = Number(merged.reminderMinutes || 90);
  merged.reminderEnabled = Boolean(merged.reminderEnabled);
  merged.quietStart = /^\d{2}:\d{2}$/.test(merged.quietStart || '') ? merged.quietStart : '23:00';
  merged.quietEnd = /^\d{2}:\d{2}$/.test(merged.quietEnd || '') ? merged.quietEnd : '08:00';
  merged.dailyGoalMl = clamp(Math.round(Number(merged.dailyGoalMl) || 2200), MIN_DAILY_GOAL_ML, MAX_DAILY_TOTAL_ML);
  merged.waterBankMl = Math.max(0, Math.round(Number(merged.waterBankMl) || 0));
  for (const [key, day] of Object.entries(merged.days)) {
    if (!day || typeof day !== 'object') {
      merged.days[key] = emptyDay(key);
      continue;
    }
    day.date = key;
    day.drunkMl = Math.max(0, Math.round(Number(day.drunkMl) || 0));
    day.irrigatedMl = Math.max(0, Math.round(Number(day.irrigatedMl) || 0));
    day.records = Array.isArray(day.records) ? day.records : [];
  }
  today(merged);
  if (!merged.activePlant) merged.activePlant = createActivePlant(pickNextFlower(merged));
  if (!merged.activePlant.waterNeedMl) {
    merged.activePlant.waterNeedMl = activeFlower(merged).waterNeedMl;
  }
  computeStreaks(merged);
  return merged;
}

function renderPlantArt(flower, options = {}) {
  const stage = options.stage || 'bloom';
  const size = options.size || '';
  const locked = options.locked ? 'locked' : '';
  const style = [
    `--p1:${flower.colors[0]}`,
    `--p2:${flower.colors[1]}`,
    `--p3:${flower.colors[2]}`,
    `--core:${flower.core}`,
    `--leaf:${flower.leaf}`,
    `--soft-bg:${flower.soft}`
  ].join(';');
  return `
    <div class="plant-art ${size} ${locked} shape-${flower.shape} stage-${stage}" style="${style}" aria-hidden="true">
      <span class="soil"></span>
      <span class="stem"></span>
      <span class="leaf left"></span>
      <span class="leaf right"></span>
      <span class="bloom-head">
        <span class="petal p1"></span>
        <span class="petal p2"></span>
        <span class="petal p3"></span>
        <span class="petal p4"></span>
        <span class="petal p5"></span>
        <span class="petal p6"></span>
        <span class="core"></span>
      </span>
    </div>
  `;
}

function waterPercent() {
  return clamp(Math.round((today().drunkMl / state.dailyGoalMl) * 100), 0, 160);
}

function inQuietHours(date = new Date(), s = state) {
  const start = minutesFromClock(s.quietStart);
  const end = minutesFromClock(s.quietEnd);
  if (start === end) return false;
  const now = clockParts(date).minutes;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

function lastRecordTime() {
  const last = today().records
    .map((record) => new Date(record.at).getTime())
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0];
  return last || null;
}

function nextReminderAt(now = new Date()) {
  const interval = state.reminderMinutes * 60 * 1000;
  const dayStart = dateAtClock(todayKey(now), state.quietEnd).getTime();
  const base = Math.max(lastRecordTime() || 0, lastReminderAt || 0, dayStart);
  const next = new Date(base + interval);
  if (!inQuietHours(next)) return next;
  // Falls inside quiet hours: move it to the end of that quiet period.
  let wake = dateAtClock(todayKey(next), state.quietEnd);
  if (wake.getTime() < next.getTime()) wake = dateAtClock(shiftedDateKey(todayKey(next), 1), state.quietEnd);
  return wake;
}

function nextReminderText() {
  const day = today();
  const last = lastRecordTime();
  if (day.drunkMl >= state.dailyGoalMl) return '今日目標已達成，記得維持小口補水';
  if (state.reminderEnabled && inQuietHours()) return `勿擾時段中，${state.quietEnd} 後再提醒`;
  if (!last && !state.reminderEnabled) return `建議每 ${state.reminderMinutes} 分鐘補水`;
  const next = state.reminderEnabled ? nextReminderAt() : new Date(last + state.reminderMinutes * 60 * 1000);
  if (next.getTime() <= Date.now()) return '現在就是補水的好時機';
  return `下次補水 ${formatTime(next.toISOString())}`;
}

function recentDays(count = 7) {
  const end = todayKey();
  return Array.from({ length: count }, (_, index) => shiftedDateKey(end, index - count + 1));
}

function renderWeekBars() {
  const keys = recentDays(7);
  const totals = keys.map((key) => state.days?.[key]?.drunkMl || 0);
  const max = Math.max(state.dailyGoalMl, ...totals);
  const goalLine = (state.dailyGoalMl / max) * 100;
  return `
    <div class="week-bars" style="--goal-line:${goalLine}%">
      ${keys.map((key, index) => {
        const total = totals[index];
        const height = total ? Math.max(6, (total / max) * 100) : 0;
        const tone = dayMoodClass(state.days?.[key] || emptyDay(key));
        return `
          <button class="week-bar ${tone} ${key === todayKey() ? 'today' : ''}" type="button" data-action="open-calendar-date" data-date="${key}" aria-label="${dateLabel(key)} ${formatMl(total)}">
            <span class="week-bar-track"><i style="--bar:${height}%"></i></span>
            <b>${key === todayKey() ? '今' : weekdayLabel(key)}</b>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function hydrationSafetyIssue(date, amountMl) {
  const amount = Math.round(Number(amountMl || 0));
  const day = dayForDate(date);

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      title: '請輸入有效水量',
      body: '補記錄需要是大於 0 的 ml 數。'
    };
  }

  if (amount > MAX_SINGLE_RECORD_ML) {
    return {
      title: '單次水量太高',
      body: `這筆是 ${formatMl(amount)}。公開健康資料常提醒，短時間大量飲水可能超過腎臟排水能力；這個 POC 先把單筆上限設為 ${formatMl(MAX_SINGLE_RECORD_ML)}。`
    };
  }

  if ((day.drunkMl || 0) + amount > MAX_DAILY_TOTAL_ML) {
    return {
      title: '當日水量超過保護線',
      body: `${dateLabel(date)} 加上這筆會到 ${formatMl((day.drunkMl || 0) + amount)}。此 POC 先把單日紀錄上限設為 ${formatMl(MAX_DAILY_TOTAL_ML)}，如果真的需要更高水量，建議依運動、流汗與醫療狀況另外判斷。`
    };
  }

  return null;
}

function showSafetyModal(issue) {
  $('#safetyTitle').textContent = issue.title;
  $('#safetySub').textContent = 'Water Bloom 先幫你擋下這筆紀錄。';
  $('#safetyContent').innerHTML = `
    <div class="source-card">
      <span class="source-icon">${ICONS.shield}</span>
      <span>
        <strong>安全提醒</strong>
        <p>${escapeHtml(issue.body)}</p>
      </span>
    </div>
    <div class="source-list">
      <a class="source-card" href="https://www.nationalacademies.org/read/10925/chapter/6" target="_blank" rel="noreferrer">
        <span class="source-icon">${ICONS.book}</span>
        <span><strong>National Academies</strong><p>急性水中毒和短時間大量飲水、超過腎臟約 0.7-1.0 L/hour 排水能力有關。</p></span>
      </a>
      <a class="source-card" href="https://my.clevelandclinic.org/health/diseases/water-intoxication" target="_blank" rel="noreferrer">
        <span class="source-icon">${ICONS.book}</span>
        <span><strong>Cleveland Clinic</strong><p>一般建議避免短時間喝下大量水，約每小時 1 公升以上可能太多。</p></span>
      </a>
    </div>
    <button class="save-button" type="button" data-action="close-safety">${iconMarkup('check')}我知道了</button>
  `;
  $('#safetyModal').classList.add('open');
  $('#safetyModal').setAttribute('aria-hidden', 'false');
  hydrateIcons($('#safetyContent'));
}

function openSheet({ title, sub = '', content, className = '' }) {
  $('#sheetTitle').textContent = title;
  $('#sheetSub').textContent = sub;
  $('#sheetSub').hidden = !sub;
  $('#sheetCard').className = `entry-modal sheet-card ${className}`.trim();
  $('#sheetContent').innerHTML = content;
  $('#sheetModal').classList.add('open');
  $('#sheetModal').setAttribute('aria-hidden', 'false');
  hydrateIcons($('#sheetContent'));
}

function closeSheet() {
  if (conflictOpen) {
    conflictOpen = false;
    markPending(false);
    persistLocal();
  }
  $('#sheetModal').classList.remove('open');
  $('#sheetModal').setAttribute('aria-hidden', 'true');
  pendingConfirm = null;
  editingCupId = null;
}

function openConfirm({ title, body, confirmLabel = '確定', icon = 'check', danger = false, onConfirm }) {
  pendingConfirm = onConfirm;
  openSheet({
    title,
    content: `
      <p class="sheet-copy">${body}</p>
      <div class="sheet-actions">
        <button class="${danger ? 'danger-button' : 'save-button'}" type="button" data-action="sheet-confirm">${iconMarkup(icon)}${escapeHtml(confirmLabel)}</button>
        <button class="ghost-button" type="button" data-action="close-sheet">取消</button>
      </div>
    `
  });
}

function closeSafety() {
  $('#safetyModal').classList.remove('open');
  $('#safetyModal').setAttribute('aria-hidden', 'true');
}

function renderHome() {
  const day = today();
  const percent = waterPercent();
  const flower = activeFlower();
  const stage = plantStage();
  const plantPct = plantProgress();
  const quickCups = state.cups.slice(0, 6);
  const remainingMl = Math.max(0, state.dailyGoalMl - day.drunkMl);
  const weekKeys = recentDays(7);
  const weekTotal = weekKeys.reduce((sum, key) => sum + (state.days?.[key]?.drunkMl || 0), 0);
  const weekHits = weekKeys.filter((key) => dayHitGoal(state.days?.[key])).length;
  $('#screen-home').innerHTML = `
    <div class="hello">
      <div>
        <h1>多喝水，灌溉您的花朵</h1>
        <p>${nextReminderText()}</p>
      </div>
      <span class="date-chip">${todayKey()}</span>
    </div>

    <div class="card">
      <div class="hero-water">
        <div class="water-ring" style="--value:${Math.min(percent, 100) * 3.6}deg">
          <div class="water-ring-inner">
            <strong>${Math.min(percent, 999)}%</strong>
            <span>${formatMl(day.drunkMl)}</span>
          </div>
        </div>
        <div class="hero-metrics">
          <div class="metric-row">
            <span><b>每日目標</b><b>${formatMl(state.dailyGoalMl)}</b></span>
            <div class="progress aqua"><i style="--value:${Math.min(percent, 100)}%"></i></div>
            <small class="metric-note">${remainingMl > 0 ? `還差 ${formatMl(remainingMl)}` : '今天已達標'}${state.stats.currentStreak ? ` · 連續 ${state.stats.currentStreak} 天` : ''}</small>
          </div>
          <div class="metric-row">
            <span><b>可灌溉水量</b><b>${formatMl(state.waterBankMl)}</b></span>
            <div class="progress"><i style="--value:${Math.min(100, state.waterBankMl / 20)}%"></i></div>
          </div>
          <button class="primary-button" type="button" data-action="irrigate" ${state.waterBankMl <= 0 ? 'disabled' : ''}>
            ${iconMarkup('leaf')}灌溉植物
          </button>
        </div>
      </div>
    </div>

    <div class="card plant-stage-card">
      <div class="card-head">
        <div>
          <h2 class="card-title">正在種植</h2>
          <p class="card-sub">成熟前會保留一點驚喜感。</p>
        </div>
        <span class="stage-chip status-chip">${plantPct}%</span>
      </div>
      <div class="plant-area">
        <div class="plant-terrarium">
          ${renderPlantArt(flower, { stage, locked: stage !== 'bloom' })}
        </div>
        <div class="plant-copy">
          <strong>${stage === 'bloom' ? escapeHtml(flower.name) : stage === 'bud' ? '花苞快打開了' : stage === 'sprout' ? '看得出形狀了' : '小種子醒著'}</strong>
          <p>${stage === 'bloom' ? escapeHtml(flower.trait) : `還需要 ${formatMl(Math.max(0, state.activePlant.waterNeedMl - state.activePlant.wateredMl))} 灌溉水量。`}</p>
          <div class="progress gold"><i style="--value:${plantPct}%"></i></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">快速記錄</h2>
          <p class="card-sub">按下自己的水杯，今日達成度會立即增加。</p>
        </div>
        <button class="ghost-button" type="button" data-screen-jump="cups">${iconMarkup('plus')}水杯</button>
      </div>
      <div class="quick-cups">
        ${quickCups.map((cup) => `
          <button class="quick-cup" type="button" data-action="log-cup" data-cup-id="${escapeHtml(cup.id)}">
            ${cupIcon(cup.icon)}
            <strong>${escapeHtml(cup.name)}</strong>
            <span>${formatMl(cup.amountMl)}</span>
          </button>
        `).join('')}
      </div>
      <form class="custom-amount" id="customAmountForm">
        <label class="field-label">
          <span class="sr-only">自訂水量 ml</span>
          <input id="customAmountInput" type="number" min="1" step="1" inputmode="numeric" placeholder="自訂水量 ml，例如 180" />
        </label>
        <button class="soft-button" type="submit">${iconMarkup('drop')}記錄</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">今日紀錄</h2>
          <p class="card-sub">${day.records.length ? `${day.records.length} 筆紀錄 · 記錯了可以直接刪除` : '今天還沒有紀錄'}</p>
        </div>
        ${day.records.length > 5 ? `<button class="ghost-button" type="button" data-action="open-calendar-date" data-date="${todayKey()}">全部</button>` : ''}
      </div>
      <div class="record-list">
        ${day.records.length ? day.records.slice(0, 5).map((record) => renderRecord(record, { deletable: true })).join('') : '<div class="empty-state">第一口水會變成第一滴灌溉量。</div>'}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">近 7 天</h2>
          <p class="card-sub">共 ${formatMl(weekTotal)} · 日均 ${formatMl(weekTotal / 7)} · ${weekHits} 天達標</p>
        </div>
        <span class="status-chip">最佳 ${state.stats.bestStreak} 天</span>
      </div>
      ${renderWeekBars()}
    </div>
  `;
}

function recordSourceLabel(record) {
  if (record.source === 'calendar') return '補記錄';
  if (record.source === 'custom') return '自訂水量';
  return '';
}

function renderRecord(record, options = {}) {
  const sourceLabel = recordSourceLabel(record);
  return `
    <div class="record-row">
      <div class="record-main">
        ${cupIcon(record.icon)}
        <div>
          <strong>${escapeHtml(record.cupName || '喝水')}</strong>
          <div class="record-meta">${formatTime(record.at)}${sourceLabel ? ` · ${sourceLabel}` : ''}</div>
        </div>
      </div>
      <div class="record-side">
        <div class="record-amount">${formatMl(record.amountMl)}</div>
        ${options.deletable ? `<button class="mini-action small" type="button" data-action="delete-record" data-date="${escapeHtml(record.date)}" data-record-id="${escapeHtml(record.id)}" aria-label="刪除這筆紀錄">${iconMarkup('trash', '')}</button>` : ''}
      </div>
    </div>
  `;
}

function renderCups() {
  $('#screen-cups').innerHTML = `
    <div class="section-title">
      <h2>我的水杯</h2>
      <p>每個水杯都有自己的容量，記錄時不用重新輸入。</p>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">新增水杯</h2>
          <p class="card-sub">替水杯取名字、挑 icon、設定容量。</p>
        </div>
      </div>
      <form class="form-grid" id="cupForm">
        <label class="field-label">水杯名字
          <input id="cupName" name="cupName" maxlength="16" placeholder="例：辦公室玻璃杯" required />
        </label>
        <label class="field-label">容量 ml
          <input id="cupAmount" name="cupAmount" type="number" min="50" max="${MAX_CUP_ML}" step="10" value="300" required />
        </label>
        <div class="field-label">杯型 icon
          <div class="icon-choice-grid">
            ${Object.keys(CUP_ICONS).map((iconId) => `
              <button class="icon-choice ${selectedCupIcon === iconId ? 'active' : ''}" type="button" data-action="select-cup-icon" data-icon-id="${iconId}" aria-label="${iconId}">
                ${cupIcon(iconId)}
              </button>
            `).join('')}
          </div>
        </div>
        <button class="save-button" type="submit">${iconMarkup('plus')}加入水杯</button>
      </form>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">水杯清單</h2>
          <p class="card-sub">${state.cups.length} 個可用水杯 · 前 6 個會出現在首頁</p>
        </div>
      </div>
      <div class="cup-list">
        ${state.cups.map((cup, index) => `
          <div class="cup-card ${index < 6 ? 'is-quick' : ''}">
            <div class="cup-main">
              ${cupIcon(cup.icon)}
              <div>
                <strong>${escapeHtml(cup.name)}</strong>
                <div class="record-meta">${formatMl(cup.amountMl)}</div>
              </div>
            </div>
            <div class="cup-actions">
              <button class="mini-action" type="button" data-action="log-cup" data-cup-id="${escapeHtml(cup.id)}" aria-label="記錄喝水">${iconMarkup('drop', '')}</button>
              <button class="mini-action" type="button" data-action="edit-cup" data-cup-id="${escapeHtml(cup.id)}" aria-label="編輯水杯">${iconMarkup('edit', '')}</button>
              <button class="mini-action" type="button" data-action="move-cup-up" data-cup-id="${escapeHtml(cup.id)}" aria-label="往前移" ${index === 0 ? 'disabled' : ''}>${iconMarkup('arrowUp', '')}</button>
              <button class="mini-action" type="button" data-action="delete-cup" data-cup-id="${escapeHtml(cup.id)}" aria-label="刪除水杯" ${state.cups.length <= 1 ? 'disabled' : ''}>${iconMarkup('trash', '')}</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function monthCells(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const first = new Date(year, month - 1, 1);
  const startOffset = first.getDay();
  const totalDays = new Date(year, month, 0).getDate();
  const cells = [];
  for (let index = 0; index < startOffset; index += 1) cells.push(null);
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(todayKey(new Date(year, month - 1, day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function dayMoodClass(day) {
  const percent = state.dailyGoalMl ? (day.drunkMl || 0) / state.dailyGoalMl : 0;
  if (!day.drunkMl) return 'empty';
  if (percent >= 1) return 'full';
  if (percent >= .66) return 'high';
  if (percent >= .33) return 'mid';
  return 'low';
}

function calendarRecordFormMarkup(day, isFuture) {
  const selectedCup = state.cups[0] || { id: 'manual', amountMl: 250 };
  const isToday = selectedCalendarDate === todayKey();
  const defaultClock = isToday ? clockParts().text : '12:00';
  return `
    <form class="calendar-form" id="calendarRecordForm">
      <div class="form-grid two-cols">
        <label class="field-label">使用水杯
          <select id="calendarCupSelect" ${isFuture ? 'disabled' : ''}>
            ${state.cups.map((cup) => `<option value="${escapeHtml(cup.id)}">${escapeHtml(cup.name)} · ${formatMl(cup.amountMl)}</option>`).join('')}
            <option value="manual">手動輸入</option>
          </select>
        </label>
        <label class="field-label">補記錄 ml
          <input id="calendarAmountInput" type="number" min="1" step="1" value="${selectedCup.amountMl}" ${isFuture ? 'disabled' : ''} />
        </label>
        <label class="field-label">喝水時間
          <input id="calendarTimeInput" type="time" value="${defaultClock}" ${isToday ? `max="${clockParts().text}"` : ''} ${isFuture ? 'disabled' : ''} />
        </label>
      </div>
      <button class="save-button" type="submit" ${isFuture ? 'disabled' : ''}>${iconMarkup('plus')}補上這天喝水</button>
      <p class="tiny-copy">${isFuture ? '未來日期不能先記錄喝水。' : `單筆上限 ${formatMl(MAX_SINGLE_RECORD_ML)}，單日保護線 ${formatMl(MAX_DAILY_TOTAL_ML)}。補記錄的水量也會加入可灌溉水量。`}</p>
    </form>
  `;
}

function openCalendarEntry() {
  const selectedDay = dayForDate(selectedCalendarDate, state, false);
  const isFuture = isFutureDate(selectedCalendarDate);
  $('#calendarEntryTitle').textContent = `${dateLabel(selectedCalendarDate)}補填喝水`;
  $('#calendarEntrySub').textContent = isFuture ? '未來日期不能先記錄。' : '補上的水也可以拿去灌溉植物。';
  $('#calendarEntryContent').innerHTML = `
    <div class="calendar-entry-summary">
      <div class="calendar-drop compact" style="--value:${Math.min(Math.round(((selectedDay.drunkMl || 0) / state.dailyGoalMl) * 100), 100) * 3.6}deg">
        ${iconMarkup('drop', '')}
      </div>
      <div>
        <strong>${formatMl(selectedDay.drunkMl || 0)}</strong>
        <span>目前這天已記錄</span>
      </div>
    </div>
    ${calendarRecordFormMarkup(selectedDay, isFuture)}
    <button class="soft-button full-width" type="button" data-action="irrigate-from-calendar" ${dayWaterBalance(selectedCalendarDate) <= 0 ? 'disabled' : ''}>${iconMarkup('leaf')}用可灌溉水量澆花</button>
  `;
  $('#calendarEntryModal').classList.add('open');
  $('#calendarEntryModal').setAttribute('aria-hidden', 'false');
  hydrateIcons($('#calendarEntryContent'));
}

function closeCalendarEntry() {
  $('#calendarEntryModal').classList.remove('open');
  $('#calendarEntryModal').setAttribute('aria-hidden', 'true');
}

function renderCalendar() {
  const cells = monthCells(calendarMonthKey);
  const selectedDay = dayForDate(selectedCalendarDate, state, false);
  const selectedPercent = state.dailyGoalMl ? Math.round(((selectedDay.drunkMl || 0) / state.dailyGoalMl) * 100) : 0;
  const isFuture = isFutureDate(selectedCalendarDate);
  const selectedAvailable = dayWaterBalance(selectedCalendarDate);
  const monthTotal = cells
    .filter(Boolean)
    .reduce((sum, key) => sum + (state.days?.[key]?.drunkMl || 0), 0);
  const activeDays = cells.filter((key) => key && (state.days?.[key]?.drunkMl || 0) > 0).length;
  const goalDaysInMonth = cells.filter((key) => key && dayHitGoal(state.days?.[key])).length;
  const isCurrentMonth = calendarMonthKey === todayKey().slice(0, 7);

  $('#screen-calendar').innerHTML = `
    <div class="section-title">
      <h2>喝水月曆</h2>
      <p>每天的水量會變成日期上的小水色。</p>
    </div>

    <div class="card calendar-card">
      <div class="calendar-top">
        <button class="mini-action" type="button" data-action="calendar-prev" aria-label="上個月">${iconMarkup('arrowLeft', '')}</button>
        <div>
          <h2 class="card-title">${monthLabel(calendarMonthKey)}</h2>
          <p class="card-sub">${activeDays} 天有喝水 · ${goalDaysInMonth} 天達標 · 本月 ${formatMl(monthTotal)}</p>
        </div>
        <button class="mini-action" type="button" data-action="calendar-next" aria-label="下個月" ${isCurrentMonth ? 'disabled' : ''}>${iconMarkup('arrowRight', '')}</button>
      </div>
      <div class="calendar-week">
        <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
      </div>
      <div class="water-calendar">
        ${cells.map((key) => {
          if (key && isFutureDate(key)) return `<span class="water-day future"><span>${dateFromKey(key).getDate()}</span><i></i><b></b></span>`;
          if (!key) return '<span class="water-day blank"></span>';
          const day = dayForDate(key, state, false);
          const percent = state.dailyGoalMl ? clamp(Math.round(((day.drunkMl || 0) / state.dailyGoalMl) * 100), 0, 140) : 0;
          const fill = clamp(percent, 0, 100);
          return `
            <button class="water-day ${dayMoodClass(day)} ${key === selectedCalendarDate ? 'active' : ''} ${key === todayKey() ? 'today' : ''}" type="button" data-action="select-calendar-date" data-date="${key}" style="--fill:${fill}%">
              <span>${dateFromKey(key).getDate()}</span>
              <i></i>
              <b>${day.drunkMl ? `${Math.min(percent, 999)}%` : ''}</b>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card selected-day-card">
      <div class="card-head">
        <div>
          <h2 class="card-title">${dateLabel(selectedCalendarDate)}</h2>
          <p class="card-sub">${isFuture ? '這天還沒到。' : selectedDay.records.length ? `${selectedDay.records.length} 筆紀錄` : '還沒有喝水紀錄，可以補上。'}</p>
        </div>
        <div class="chip-stack">
          <span class="status-chip">${formatMl(selectedDay.drunkMl || 0)}</span>
          ${selectedCalendarDate !== todayKey() ? '<button class="text-button" type="button" data-action="calendar-today">回到今天</button>' : ''}
        </div>
      </div>
      <div class="calendar-day-visual">
        <div class="calendar-drop" style="--value:${Math.min(selectedPercent, 100) * 3.6}deg">
          ${iconMarkup('drop', '')}
        </div>
        <div class="metric-row">
          <span><b>當日達成</b><b>${Math.min(selectedPercent, 999)}%</b></span>
          <div class="progress aqua"><i style="--value:${Math.min(selectedPercent, 100)}%"></i></div>
          <span><b>已灌溉自這天</b><b>${formatMl(selectedDay.irrigatedMl || 0)}</b></span>
          <span><b>這天還能灌溉</b><b>${formatMl(selectedAvailable)}</b></span>
        </div>
      </div>
      <div class="button-row">
        <button class="primary-button" type="button" data-action="open-calendar-entry" ${isFuture ? 'disabled' : ''}>${iconMarkup('plus')}補填這一天</button>
        <button class="soft-button" type="button" data-action="irrigate-from-calendar" ${selectedAvailable <= 0 ? 'disabled' : ''}>${iconMarkup('leaf')}去灌溉</button>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">這天的紀錄</h2>
          <p class="card-sub">補記錄會同步到資料庫；還沒拿去灌溉的紀錄可以刪除。</p>
        </div>
      </div>
      <div class="record-list">
        ${selectedDay.records.length ? selectedDay.records.map((record) => renderRecord(record, { deletable: true })).join('') : '<div class="empty-state">選一個水杯或輸入 ml，就能替這天補水。</div>'}
      </div>
    </div>
  `;
}

function renderGarden() {
  const flower = activeFlower();
  const stage = plantStage();
  const collectedIds = new Set(state.collection.map((item) => item.flowerId));
  $('#screen-garden').innerHTML = `
    <div class="section-title">
      <h2>花園圖鑑</h2>
      <p>${collectedIds.size} / ${FLOWERS.length} 種已蒐集 · 共種出 ${state.collection.length} 株${collectedIds.size ? ' · 點收藏卡看詳細' : ''}</p>
    </div>

    <div class="card plant-stage-card">
      <div class="card-head">
        <div>
          <h2 class="card-title">目前這株</h2>
          <p class="card-sub">灌溉完成後會揭曉品種。</p>
        </div>
        <span class="rarity ${flower.rarity}">${plantProgress()}%</span>
      </div>
      <div class="plant-area">
        <div class="plant-terrarium">${renderPlantArt(flower, { stage, locked: stage !== 'bloom' })}</div>
        <div class="plant-copy">
          <strong>${stage === 'bloom' ? escapeHtml(flower.name) : stage === 'bud' ? '花苞中的植物' : '未知植物'}</strong>
          <p>${stage === 'bloom' ? escapeHtml(flower.trait) : `${rarityLabel(flower.rarity)}候選，還差 ${formatMl(Math.max(0, state.activePlant.waterNeedMl - state.activePlant.wateredMl))}。`}</p>
          <div class="progress"><i style="--value:${plantProgress()}%"></i></div>
        </div>
      </div>
    </div>

    <div class="collection-grid">
      ${FLOWERS.map((flowerItem) => {
        const collected = collectedIds.has(flowerItem.id);
        const specimens = state.collection.filter((item) => item.flowerId === flowerItem.id);
        const specimen = specimens[specimens.length - 1];
        return `
          <article class="flower-card ${collected ? 'collected' : 'locked'}" style="--soft-bg:${collected ? flowerItem.soft : '#f2eee5'}" ${collected ? `data-action="open-flower" data-flower-id="${flowerItem.id}" role="button" tabindex="0" aria-label="查看${escapeHtml(flowerItem.name)}"` : ''}>
            ${specimens.length > 1 ? `<span class="specimen-count">×${specimens.length}</span>` : ''}
            ${renderPlantArt(flowerItem, { size: 'small', stage: 'bloom', locked: !collected })}
            <div>
              <h3>${collected ? escapeHtml(flowerItem.name) : '尚未揭曉'}</h3>
              <p>${collected ? escapeHtml(flowerItem.trait) : `${rarityLabel(flowerItem.rarity)}植物`}</p>
              <div class="flower-meta">
                <span class="rarity ${flowerItem.rarity}">${rarityLabel(flowerItem.rarity)}</span>
                <span class="record-meta">${specimen ? formatShortDate(specimen.collectedAt) : flowerItem.kind}</span>
              </div>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

function openFlowerDetail(flowerId) {
  const flower = FLOWERS.find((item) => item.id === flowerId);
  if (!flower) return;
  const specimens = state.collection.filter((item) => item.flowerId === flowerId);
  if (!specimens.length) return;
  const first = specimens[specimens.length - 1];
  const latest = specimens[0];
  openSheet({
    title: flower.name,
    sub: `${flower.kind} · ${rarityLabel(flower.rarity)}`,
    content: `
      <div class="reveal-flower-stage" style="--soft-bg:${flower.soft}">
        ${renderPlantArt(flower, { stage: 'bloom' })}
      </div>
      <p class="sheet-copy center">${escapeHtml(flower.trait)}</p>
      <div class="stats-grid">
        <div class="stat-box"><strong>${specimens.length}</strong><span>已種出</span></div>
        <div class="stat-box"><strong>${formatShortDate(first.collectedAt)}</strong><span>第一次</span></div>
        <div class="stat-box"><strong>${formatLiters(flower.waterNeedMl)}</strong><span>成熟水量</span></div>
      </div>
      ${specimens.length > 1 ? `<p class="tiny-copy">最近一次在 ${formatShortDate(latest.collectedAt)} 種出。</p>` : ''}
    `
  });
}

function medalUnlocked(medalId) {
  return state.medals.some((medal) => medal.id === medalId);
}

function renderMedals() {
  $('#screen-medals').innerHTML = `
    <div class="section-title">
      <h2>獎牌牆</h2>
      <p>${state.medals.length} / ${MEDALS.length} 枚已解鎖</p>
    </div>
    <div class="stats-grid">
      <div class="stat-box"><strong>${state.stats.totalRecords}</strong><span>喝水紀錄</span></div>
      <div class="stat-box"><strong>${formatLiters(state.stats.totalDrunkMl)}</strong><span>累積喝水</span></div>
      <div class="stat-box"><strong>${state.stats.goalDays}</strong><span>達標天數</span></div>
      <div class="stat-box"><strong>${state.stats.currentStreak}</strong><span>目前連續達標</span></div>
      <div class="stat-box"><strong>${state.stats.bestStreak}</strong><span>最佳連續達標</span></div>
      <div class="stat-box"><strong>${new Set(state.collection.map((item) => item.flowerId)).size}</strong><span>植物收藏</span></div>
    </div>
      <div class="medal-grid">
        ${MEDALS.map(renderMedalCard).join('')}
      </div>
  `;
}

function renderMedalCard(medal) {
  const unlocked = medalUnlocked(medal.id);
  const unlockedAt = state.medals.find((item) => item.id === medal.id)?.unlockedAt;
  return `
    <article class="medal-card ${unlocked ? '' : 'locked'}">
      <div class="medal-head">
        <div class="medal-icon" style="--medal-color:${medal.color};--medal-soft:${medal.soft}">
          ${iconMarkup(medal.icon, '')}
        </div>
        <span class="rarity ${unlocked ? 'common' : ''}">${unlocked ? '已獲得' : '未解鎖'}</span>
      </div>
      <div>
        <h3>${escapeHtml(unlocked ? medal.name : '隱藏獎牌')}</h3>
        <p>${escapeHtml(unlocked ? medal.desc : '繼續喝水與灌溉，讓它出現。')}</p>
        ${unlocked && unlockedAt ? `<div class="record-meta">${formatShortDate(unlockedAt)} 獲得</div>` : ''}
      </div>
    </article>
  `;
}

function renderSettings() {
  const plan = state.hydrationPlan;
  $('#screen-settings').innerHTML = `
    <div class="section-title">
      <h2>目標與提醒</h2>
      <p>目前資料模式：${syncLabel()}</p>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">每日目標</h2>
          <p class="card-sub">${plan ? escapeHtml(plan.summary) : '尚未完成測量'}</p>
        </div>
        <span class="status-chip">${formatMl(state.dailyGoalMl)}</span>
      </div>
      <div class="form-grid">
        <label class="field-label">直接更新目標 ml
          <input id="goalInput" type="number" min="${MIN_DAILY_GOAL_ML}" max="${MAX_DAILY_TOTAL_ML}" step="50" value="${state.dailyGoalMl}" />
        </label>
        <div class="goal-steps" aria-label="快速調整目標">
          ${[-250, -100, 100, 250].map((delta) => `<button class="ghost-button" type="button" data-action="nudge-goal" data-delta="${delta}">${delta > 0 ? '+' : ''}${delta}</button>`).join('')}
        </div>
        <div class="button-row">
          <button class="primary-button" type="button" data-action="save-goal">${iconMarkup('check')}更新目標</button>
          <button class="ghost-button" type="button" data-action="open-quiz">${iconMarkup('book')}重新測量</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">提醒節奏</h2>
          <p class="card-sub">${nextReminderText()}</p>
        </div>
        <span class="status-chip">${state.reminderEnabled ? `${state.reminderMinutes} 分` : '已關閉'}</span>
      </div>
      <div class="form-grid">
        <button class="toggle-row ${state.reminderEnabled ? 'on' : ''}" type="button" data-action="toggle-reminder" aria-pressed="${state.reminderEnabled}">
          <span>${iconMarkup('bell', 'button-icon')}<b>補水提醒</b></span>
          <span class="switch" aria-hidden="true"><i></i></span>
        </button>
        <label class="field-label">提醒間隔
          <select id="reminderSelect">
            ${[30, 45, 60, 90, 120, 150].map((minute) => `<option value="${minute}" ${state.reminderMinutes === minute ? 'selected' : ''}>${minute} 分鐘</option>`).join('')}
          </select>
        </label>
        <div class="form-grid two-cols tight">
          <label class="field-label">勿擾開始
            <input id="quietStartInput" type="time" value="${state.quietStart}" />
          </label>
          <label class="field-label">勿擾結束
            <input id="quietEndInput" type="time" value="${state.quietEnd}" />
          </label>
        </div>
        <div class="button-row">
          <button class="soft-button" type="button" data-action="enable-reminder">${iconMarkup('clock')}${notificationPermission() === 'granted' ? '系統通知已允許' : '允許系統通知'}</button>
          <button class="ghost-button" type="button" data-action="test-reminder">${iconMarkup('bell')}測試提醒</button>
        </div>
        <p class="tiny-copy">${reminderHelpText()}</p>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">資料管理</h2>
          <p class="card-sub">使用者 ID：${escapeHtml(userId)} · ${syncLabel()}</p>
        </div>
      </div>
      <div class="form-grid">
        <div class="button-row">
          <button class="soft-button" type="button" data-action="export-data">${iconMarkup('download')}匯出備份</button>
          <button class="ghost-button" type="button" data-action="import-data">${iconMarkup('upload')}匯入備份</button>
          ${isPendingSync() ? `<button class="ghost-button" type="button" data-action="retry-sync">${iconMarkup('refresh')}立即同步</button>` : ''}
        </div>
        <input id="importFileInput" type="file" accept="application/json,.json" hidden />
        <button class="danger-ghost-button" type="button" data-action="reset-data">${iconMarkup('trash')}清除所有資料並重新開始</button>
        <p class="tiny-copy">${storageMode === 'static' ? '目前是純前端版，資料只存在這個瀏覽器；換裝置或清除瀏覽器資料前，記得先匯出備份。' : '備份檔是 JSON，包含水杯、每日紀錄、植物與獎牌。'}匯入會覆蓋目前資料。</p>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">快速測量依據</h2>
          <p class="card-sub">題目使用公開健康資料做 POC 估算。</p>
        </div>
      </div>
      <div class="source-list">
        ${SOURCES.map((source) => `
          <a class="source-card" href="${source.url}" target="_blank" rel="noreferrer">
            <span class="source-icon">${ICONS.book}</span>
            <span>
              <strong>${escapeHtml(source.title)}</strong>
              <p>${escapeHtml(source.note)}</p>
            </span>
          </a>
        `).join('')}
      </div>
      <p class="tiny-copy">此 POC 不是醫療建議；若有醫師限制水分、腎臟或心臟相關疾病，請以專業建議為準。</p>
    </div>
  `;
}

function render() {
  renderHome();
  renderCups();
  renderCalendar();
  renderGarden();
  renderMedals();
  renderSettings();
  $$('.screen').forEach((screen) => screen.classList.toggle('active', screen.id === `screen-${activeScreen}`));
  $$('.mobile-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.screen === activeScreen));
  $('#syncText').textContent = syncLabel();
  hydrateIcons(document);
}

function showToast(message, action = null) {
  const toast = $('#toast');
  toast.innerHTML = `<span>${escapeHtml(message)}</span>${action ? `<button class="toast-action" type="button">${iconMarkup(action.icon || 'undo', 'button-icon')}${escapeHtml(action.label)}</button>` : ''}`;
  toast.classList.toggle('has-action', Boolean(action));
  if (action) {
    $('.toast-action', toast).addEventListener('click', () => {
      toast.classList.remove('show', 'has-action');
      action.onClick();
    }, { once: true });
  }
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show', 'has-action'), action ? 5200 : 2200);
}

function setSync(message) {
  $('#syncText').textContent = message;
}

function syncLabel() {
  if (storageMode === 'static') return '瀏覽器儲存';
  if (isPendingSync()) return '待同步';
  if (storageMode === 'firestore') return 'Firestore 已連線';
  if (storageMode === 'local') return '本機模式';
  return 'Memory demo';
}

function isPendingSync() {
  return safeStorageGet(LOCAL_PENDING_KEY) === '1';
}

function markPending(pending) {
  if (pending) safeStorageSet(LOCAL_PENDING_KEY, '1');
  else safeStorageRemove(LOCAL_PENDING_KEY);
  scheduleRetry();
}

function persistLocal() {
  safeStorageSet(LOCAL_STATE_KEY, JSON.stringify(state));
}

function readLocalState() {
  const raw = safeStorageGet(LOCAL_STATE_KEY) || (userId === 'main' ? safeStorageGet('waterBloomState') : null);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function apiRequest(pathname, options = {}) {
  const separator = pathname.includes('?') ? '&' : '?';
  const response = await fetch(`${pathname}${separator}userId=${encodeURIComponent(userId)}`, {
    method: options.method || 'GET',
    headers: options.body ? { 'content-type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    const error = new Error(data.error || `Request failed ${response.status}`);
    error.status = response.status;
    throw error;
  }
  if (data.storageMode) storageMode = data.storageMode;
  if (data.state?.updatedAt) safeStorageSet(LOCAL_BASE_KEY, data.state.updatedAt);
  return data;
}

function hasAnyRecords(s) {
  return Object.values(s?.days || {}).some((day) => (day?.records?.length || 0) > 0 || (day?.drunkMl || 0) > 0);
}

// Decides what to do with changes made while offline. The server copy is only overwritten
// when nobody else changed it in the meantime; otherwise the person chooses.
function resolveOfflineChanges(serverState, local, baseAtStart) {
  const serverUnchanged = Boolean(serverState?.updatedAt && baseAtStart && serverState.updatedAt === baseAtStart);
  if (serverUnchanged || !hasAnyRecords(serverState)) {
    state = ensureState(local);
    render();
    showToast('已把離線期間的紀錄同步回去');
    queueSync();
    return;
  }
  state = ensureState(serverState);
  render();
  if (conflictOpen) return;
  conflictOpen = true;
  pendingConfirm = null;
  openSheet({
    title: '要保留哪一份資料？',
    sub: '離線期間這台裝置有新紀錄，但伺服器上的資料也被更新過。',
    content: `
      <div class="stats-grid two">
        <div class="stat-box"><strong>${formatMl(today(ensureState(local)).drunkMl)}</strong><span>這台裝置今天</span></div>
        <div class="stat-box"><strong>${formatMl(today(ensureState(serverState)).drunkMl)}</strong><span>伺服器今天</span></div>
      </div>
      <div class="sheet-actions">
        <button class="save-button" type="button" data-action="keep-server">${iconMarkup('refresh')}使用伺服器資料</button>
        <button class="ghost-button" type="button" data-action="keep-local">${iconMarkup('upload')}用這台裝置覆蓋伺服器</button>
      </div>
    `
  });
  resolveOfflineChanges.local = local;
}

// Static hosting (GitHub Pages) answers api/status with a 404 page instead of JSON:
// then the app runs entirely in the browser. A network error means the server is just offline.
async function detectBackend() {
  try {
    const response = await fetch('api/status', { cache: 'no-store' });
    const type = response.headers.get('content-type') || '';
    if (response.ok && type.includes('application/json')) {
      const data = await response.json();
      if (data.storageMode) {
        safeStorageRemove(STATIC_HOST_KEY);
        return data.storageMode;
      }
    }
    safeStorageSet(STATIC_HOST_KEY, '1');
    return 'static';
  } catch {
    return safeStorageGet(STATIC_HOST_KEY) === '1' ? 'static' : 'offline';
  }
}

function finishLoading() {
  evaluateMedals({ silent: true });
  render();
  if (!state.onboardingComplete && !conflictOpen) openOnboarding('start');
  startReminderLoop();
  startClock();
}

async function loadState() {
  setSync('同步中');
  const local = readLocalState();
  const baseAtStart = safeStorageGet(LOCAL_BASE_KEY);
  const backend = await detectBackend();
  if (backend === 'static') {
    storageMode = 'static';
    state = ensureState(local || structuredClone(DEFAULT_STATE));
    markPending(false);
    persistLocal();
    finishLoading();
    return;
  }
  try {
    if (backend === 'offline') throw new Error('offline');
    const data = await apiRequest('api/app/state');
    const serverState = data.state;
    if (isPendingSync() && local) {
      resolveOfflineChanges(serverState, local, baseAtStart);
    } else {
      state = ensureState(serverState);
      markPending(false);
      persistLocal();
    }
    evaluateMedals({ silent: true });
    render();
    if (!state.onboardingComplete && !conflictOpen) openOnboarding('start');
  } catch (error) {
    state = ensureState(local || DEFAULT_STATE);
    storageMode = 'local';
    evaluateMedals({ silent: true });
    render();
    showToast('伺服器暫時無法同步，已切到本機狀態');
    if (!state.onboardingComplete) openOnboarding('start');
  }
  startReminderLoop();
  startClock();
}

async function pushState(op = {}) {
  state.updatedAt = new Date().toISOString();
  persistLocal();
  if (storageMode === 'static') {
    setSync(syncLabel());
    return;
  }
  if (storageMode === 'local') {
    markPending(true);
    setSync(syncLabel());
    return;
  }
  setSync('儲存中');
  if (op.type === 'record') {
    await apiRequest('api/app/record', { method: 'POST', body: { record: op.record, state } });
  } else if (op.type === 'delete-record') {
    await apiRequest('api/app/record/delete', { method: 'POST', body: { recordId: op.recordId, state } });
  } else {
    await apiRequest('api/app/state', { method: 'POST', body: { state } });
  }
  markPending(false);
  setSync(syncLabel());
}

// Every write goes through one queue so rapid taps never reach the server out of order.
function queueSync(op = {}) {
  const run = () => pushState(op);
  syncChain = syncChain.then(run, run).catch((error) => {
    if (error?.status && error.status < 500) {
      // Retrying a rejected payload would fail the same way, so do not queue it again.
      markPending(false);
      setSync(syncLabel());
      showToast(`伺服器拒絕這次儲存：${error.message}`);
      return;
    }
    markPending(true);
    setSync(syncLabel());
    showToast('同步失敗，已保留在本機，稍後自動重試');
  });
  return syncChain;
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  if (storageMode === 'static' || !isPendingSync()) return;
  retryTimer = setTimeout(retryPendingSync, 45000);
}

async function retryPendingSync() {
  if (storageMode === 'static' || !isPendingSync() || conflictOpen) return;
  if (storageMode === 'local') {
    // Coming back from an offline start: compare with the server before writing anything.
    const baseAtStart = safeStorageGet(LOCAL_BASE_KEY);
    try {
      const data = await apiRequest('api/app/state');
      resolveOfflineChanges(data.state, structuredClone(state), baseAtStart);
    } catch {
      storageMode = 'local';
      scheduleRetry();
    }
    return;
  }
  await queueSync();
}

function dayHitGoal(day, s = state) {
  return Number(day?.drunkMl || 0) >= s.dailyGoalMl;
}

function computeStreaks(s = state) {
  const hitKeys = Object.keys(s.days || {})
    .filter((key) => dayHitGoal(s.days[key], s))
    .sort();
  let best = 0;
  let run = 0;
  let previous = null;
  for (const key of hitKeys) {
    run = previous && shiftedDateKey(previous, 1) === key ? run + 1 : 1;
    best = Math.max(best, run);
    previous = key;
  }

  // Current streak: counts today if the goal is already reached, otherwise keeps yesterday's run alive.
  let cursor = todayKey();
  if (!dayHitGoal(s.days?.[cursor], s)) cursor = shiftedDateKey(cursor, -1);
  let current = 0;
  while (dayHitGoal(s.days?.[cursor], s)) {
    current += 1;
    cursor = shiftedDateKey(cursor, -1);
  }

  s.stats.currentStreak = current;
  s.stats.bestStreak = Math.max(s.stats.bestStreak || 0, best);
  s.stats.goalDays = hitKeys.length;
}

function updateGoalStats() {
  Object.values(state.days).forEach((day) => {
    if (dayHitGoal(day) && !day.goalHitAt) {
      day.goalHitAt = new Date().toISOString();
    }
    if (!dayHitGoal(day) && day.goalHitAt) {
      day.goalHitAt = null;
    }
  });
  computeStreaks(state);
}

async function recordWater({ date = todayKey(), cupId = '', amountMl, cupName, icon = 'leafCup', source = 'cup', clock = null }) {
  if (isFutureDate(date)) {
    showToast('未來日期不能先記錄');
    return false;
  }

  const now = new Date();
  let at = now;
  if (clock) {
    at = dateAtClock(date, clock);
    if (Number.isNaN(at.getTime())) at = now;
    if (at.getTime() > now.getTime()) {
      showToast('這個時間還沒到，請選擇現在以前的時間');
      return false;
    }
  }

  const amount = Math.round(Number(amountMl || 0));
  const issue = hydrationSafetyIssue(date, amount);
  if (issue) {
    showSafetyModal(issue);
    return false;
  }

  const day = dayForDate(date);
  const hour = clockParts(at).hour;
  const record = {
    id: `${date}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date,
    cupId,
    cupName,
    icon,
    amountMl: amount,
    at: at.toISOString(),
    source
  };

  day.drunkMl += record.amountMl;
  day.records = [record, ...day.records]
    .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
    .slice(0, MAX_DAY_RECORDS);
  state.waterBankMl += record.amountMl;
  state.stats.totalDrunkMl += record.amountMl;
  state.stats.totalRecords += 1;
  if (date === todayKey() && hour < 10) state.stats.morningLogs += 1;
  if (date === todayKey() && hour >= 21) state.stats.nightLogs += 1;
  if (source === 'calendar') state.stats.calendarBackfills += 1;
  updateGoalStats();
  evaluateMedals();
  render();
  showToast(`${dateLabel(date)} +${record.amountMl} ml`, {
    label: '復原',
    icon: 'undo',
    onClick: () => deleteRecord(date, record.id, { undo: true })
  });

  queueSync({ type: 'record', record });

  return true;
}

async function logCup(cupId) {
  const cup = state.cups.find((item) => item.id === cupId);
  if (!cup) return;
  await recordWater({
    date: todayKey(),
    cupId: cup.id,
    cupName: cup.name,
    icon: cup.icon,
    amountMl: Number(cup.amountMl),
    source: 'cup'
  });
}

async function deleteRecord(date, recordId, { undo = false } = {}) {
  const day = dayForDate(date, state, false);
  const record = day.records.find((item) => item.id === recordId);
  if (!record) return false;
  const amount = Math.round(Number(record.amountMl || 0));
  if (amount > dayWaterBalance(date) || amount > state.waterBankMl) {
    showToast('這筆水已經拿去灌溉了，無法刪除');
    return false;
  }

  day.records = day.records.filter((item) => item.id !== recordId);
  day.drunkMl = Math.max(0, (day.drunkMl || 0) - amount);
  state.waterBankMl = Math.max(0, state.waterBankMl - amount);
  state.stats.totalDrunkMl = Math.max(0, state.stats.totalDrunkMl - amount);
  state.stats.totalRecords = Math.max(0, state.stats.totalRecords - 1);
  if (record.source === 'calendar') state.stats.calendarBackfills = Math.max(0, state.stats.calendarBackfills - 1);
  updateGoalStats();
  render();
  showToast(undo ? `已復原 ${formatMl(amount)}` : `已刪除 ${formatMl(amount)}`);
  queueSync({ type: 'delete-record', recordId });
  return true;
}

function confirmDeleteRecord(date, recordId) {
  const day = dayForDate(date, state, false);
  const record = day.records.find((item) => item.id === recordId);
  if (!record) return;
  openConfirm({
    title: '刪除這筆紀錄？',
    body: `${dateLabel(date)} ${formatTime(record.at)} 的 ${escapeHtml(record.cupName || '喝水')} ${formatMl(record.amountMl)} 會從紀錄與可灌溉水量中扣除。已獲得的獎牌不會收回。`,
    confirmLabel: '刪除紀錄',
    icon: 'trash',
    danger: true,
    onConfirm: () => deleteRecord(date, recordId)
  });
}

async function irrigatePlant(sourceDate = null) {
  if (state.waterBankMl <= 0) return false;
  if (sourceDate && dayWaterBalance(sourceDate) <= 0) {
    showToast('這一天沒有可灌溉水量');
    return false;
  }
  const plant = state.activePlant;
  const need = Math.max(0, plant.waterNeedMl - plant.wateredMl);
  if (need <= 0) return false;
  const wantedAmount = Math.min(state.waterBankMl, need);
  const amount = applyIrrigationSource(wantedAmount, sourceDate);
  if (amount <= 0) return false;
  plant.wateredMl += amount;
  plant.stage = plantStage(plant);
  state.waterBankMl -= amount;
  state.stats.totalIrrigatedMl += amount;

  let completedFlower = null;
  if (plant.wateredMl >= plant.waterNeedMl) {
    const flower = activeFlower();
    completedFlower = {
      specimenId: `${flower.id}-${Date.now()}`,
      flowerId: flower.id,
      name: flower.name,
      trait: flower.trait,
      kind: flower.kind,
      rarity: flower.rarity,
      collectedAt: new Date().toISOString()
    };
    state.collection = [completedFlower, ...state.collection];
    state.activePlant = createActivePlant(pickNextFlower(state));
  }

  evaluateMedals();
  render();
  showToast(`灌溉 ${formatMl(amount)}`);
  if (completedFlower) openReveal(completedFlower);
  queueSync();
  return true;
}

async function addCup(form) {
  const name = form.cupName.value.trim().slice(0, 16);
  const rawAmount = Math.round(Number(form.cupAmount.value));
  if (!name) {
    showToast('請先替水杯取個名字');
    return;
  }
  if (!Number.isFinite(rawAmount) || rawAmount < 50 || rawAmount > MAX_CUP_ML) {
    showToast(`容量請介於 50-${MAX_CUP_ML} ml`);
    return;
  }
  const amount = rawAmount;
  state.cups.push({
    id: `cup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    amountMl: amount,
    icon: selectedCupIcon,
    createdAt: todayKey()
  });
  state.stats.cupsCreated += 1;
  evaluateMedals();
  render();
  showToast('水杯已加入');
  queueSync();
}

async function deleteCup(cupId) {
  if (state.cups.length <= 1) {
    showToast('至少保留一個水杯');
    return;
  }
  state.cups = state.cups.filter((cup) => cup.id !== cupId);
  render();
  showToast('水杯已刪除，過去的紀錄會保留');
  queueSync();
}

function confirmDeleteCup(cupId) {
  const cup = state.cups.find((item) => item.id === cupId);
  if (!cup) return;
  if (state.cups.length <= 1) {
    showToast('至少保留一個水杯');
    return;
  }
  openConfirm({
    title: `刪除「${cup.name}」？`,
    body: '刪除後就不能再用這個水杯快速記錄，但用它記過的喝水紀錄都會保留。',
    confirmLabel: '刪除水杯',
    icon: 'trash',
    danger: true,
    onConfirm: () => deleteCup(cupId)
  });
}

function moveCupUp(cupId) {
  const index = state.cups.findIndex((cup) => cup.id === cupId);
  if (index <= 0) return;
  const cups = [...state.cups];
  [cups[index - 1], cups[index]] = [cups[index], cups[index - 1]];
  state.cups = cups;
  render();
  queueSync();
}

function cupEditMarkup(cup) {
  return `
    <form class="form-grid compact-top" id="editCupForm">
      <label class="field-label">水杯名字
        <input id="editCupName" maxlength="16" value="${escapeHtml(cup.name)}" required />
      </label>
      <label class="field-label">容量 ml
        <input id="editCupAmount" type="number" min="50" max="${MAX_CUP_ML}" step="10" value="${cup.amountMl}" required />
      </label>
      <div class="field-label">杯型 icon
        <div class="icon-choice-grid">
          ${Object.keys(CUP_ICONS).map((iconId) => `
            <button class="icon-choice ${editCupIcon === iconId ? 'active' : ''}" type="button" data-action="select-edit-cup-icon" data-icon-id="${iconId}" aria-label="${iconId}">
              ${cupIcon(iconId)}
            </button>
          `).join('')}
        </div>
      </div>
      <button class="save-button" type="submit">${iconMarkup('check')}儲存水杯</button>
      <p class="tiny-copy">修改只影響之後的紀錄，過去的紀錄會保留當時的名字與容量。</p>
    </form>
  `;
}

function openEditCup(cupId) {
  const cup = state.cups.find((item) => item.id === cupId);
  if (!cup) return;
  editingCupId = cupId;
  editCupIcon = cup.icon;
  openSheet({ title: '編輯水杯', sub: '調整名字、容量或杯型。', content: cupEditMarkup(cup) });
}

function refreshEditCupIcons() {
  $$('#editCupForm [data-action="select-edit-cup-icon"]').forEach((button) => {
    button.classList.toggle('active', button.dataset.iconId === editCupIcon);
  });
}

function saveEditedCup() {
  const cup = state.cups.find((item) => item.id === editingCupId);
  if (!cup) return;
  const name = $('#editCupName').value.trim().slice(0, 16);
  const amount = Math.round(Number($('#editCupAmount').value));
  if (!name) {
    showToast('水杯名字不能空白');
    return;
  }
  if (!Number.isFinite(amount) || amount < 50 || amount > MAX_CUP_ML) {
    showToast(`容量請介於 50-${MAX_CUP_ML} ml`);
    return;
  }
  cup.name = name;
  cup.amountMl = amount;
  cup.icon = editCupIcon;
  cup.updatedAt = todayKey();
  closeSheet();
  evaluateMedals();
  render();
  showToast('水杯已更新');
  queueSync();
}

function calculateQuizGoal() {
  const selected = QUIZ_STEPS.map((step) => step.options.find((option) => option.id === quizAnswers[step.id])).filter(Boolean);
  const base = selected[0]?.ml || 2400;
  const adjustments = selected.slice(1).reduce((sum, option) => sum + option.ml, 0);
  return clamp(Math.round((base + adjustments) / 50) * 50, 1200, 4600);
}

function quizSummary() {
  const chosen = QUIZ_STEPS.map((step) => step.options.find((option) => option.id === quizAnswers[step.id])).filter(Boolean);
  return chosen.map((option) => option.label).join('、');
}

function openOnboarding(mode = 'start') {
  onboardingMode = mode;
  if (mode === 'quiz') {
    quizStepIndex = 0;
    if (!Object.keys(quizAnswers).length && state.hydrationPlan?.answers) {
      quizAnswers = { ...state.hydrationPlan.answers };
    }
  }
  $('#closeOnboarding').hidden = !state.onboardingComplete;
  $('#onboardingModal').classList.add('open');
  $('#onboardingModal').setAttribute('aria-hidden', 'false');
  renderOnboarding();
}

function closeOnboarding() {
  if (!state.onboardingComplete) return;
  $('#onboardingModal').classList.remove('open');
  $('#onboardingModal').setAttribute('aria-hidden', 'true');
}

function renderOnboarding() {
  const content = $('#onboardingContent');
  if (onboardingMode === 'manual') {
    $('#onboardingSub').textContent = '自己輸入一個今天覺得合理的 ml 目標。';
    content.innerHTML = `
      <div class="goal-preview">
        <strong>${formatMl(state.dailyGoalMl)}</strong>
        <span>目前目標</span>
      </div>
      <div class="form-grid">
        <label class="field-label">每日飲水目標 ml
          <input id="manualGoalInput" type="number" min="${MIN_DAILY_GOAL_ML}" max="${MAX_DAILY_TOTAL_ML}" step="50" value="${state.dailyGoalMl || 2200}" />
        </label>
        <p class="tiny-copy">可設定 ${formatMl(MIN_DAILY_GOAL_ML)} 到 ${formatMl(MAX_DAILY_TOTAL_ML)}。不確定的話，可以先用「快速測量」估算。</p>
        <button class="save-button" type="button" data-action="apply-manual-goal">${iconMarkup('check')}完成設定</button>
        <button class="ghost-button" type="button" data-action="onboarding-start">${iconMarkup('arrowLeft')}返回</button>
      </div>
    `;
  } else if (onboardingMode === 'quiz') {
    const step = QUIZ_STEPS[quizStepIndex];
    const progress = ((quizStepIndex + 1) / QUIZ_STEPS.length) * 100;
    $('#onboardingSub').textContent = step.note;
    content.innerHTML = `
      <div class="quiz-progress"><i style="--value:${progress}%"></i></div>
      <div class="section-title">
        <h2>${escapeHtml(step.title)}</h2>
        <p>第 ${quizStepIndex + 1} 題，共 ${QUIZ_STEPS.length} 題</p>
      </div>
      <div class="choice-stack">
        ${step.options.map((option) => `
          <button class="choice-card ${quizAnswers[step.id] === option.id ? 'active' : ''}" type="button" data-action="quiz-choice" data-step-id="${step.id}" data-option-id="${option.id}">
            <span>${ICONS[option.icon] || ICONS.drop}</span>
            <span><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(option.detail)}${step.id === 'basis' ? ` · 基準 ${formatMl(option.ml)}` : option.ml > 0 ? ` · +${option.ml} ml` : ''}</small></span>
          </button>
        `).join('')}
      </div>
      <div class="goal-preview">
        <strong>${formatMl(calculateQuizGoal())}</strong>
        <span>目前估算目標</span>
      </div>
      <div class="button-row">
        <button class="ghost-button" type="button" data-action="${quizStepIndex === 0 ? 'onboarding-start' : 'quiz-prev'}">${iconMarkup('arrowLeft')}${quizStepIndex === 0 ? '返回' : '上一題'}</button>
        <button class="primary-button" type="button" data-action="${quizStepIndex === QUIZ_STEPS.length - 1 ? 'apply-quiz-goal' : 'quiz-next'}" ${quizAnswers[step.id] ? '' : 'disabled'}>${quizStepIndex === QUIZ_STEPS.length - 1 ? iconMarkup('check') + '套用目標' : '下一題' + iconMarkup('arrowRight')}</button>
      </div>
    `;
  } else {
    $('#onboardingSub').textContent = '選一種方式設定每日飲水目標。';
    content.innerHTML = `
      <div class="choice-stack">
        <button class="choice-card" type="button" data-action="open-manual">
          <span>${ICONS.edit}</span>
          <span><strong>自己設定</strong><small>已經知道自己想喝多少，就直接輸入 ml。</small></span>
        </button>
        <button class="choice-card" type="button" data-action="open-quiz">
          <span>${ICONS.book}</span>
          <span><strong>快速測量</strong><small>用四個題目估算今天的飲品目標。</small></span>
        </button>
      </div>
      <div class="source-list">
        ${SOURCES.slice(0, 2).map((source) => `
          <a class="source-card" href="${source.url}" target="_blank" rel="noreferrer">
            <span class="source-icon">${ICONS.book}</span>
            <span><strong>${escapeHtml(source.title)}</strong><p>${escapeHtml(source.note)}</p></span>
          </a>
        `).join('')}
      </div>
    `;
  }
  hydrateIcons(content);
}

async function applyGoal(goal, mode, plan) {
  const wasComplete = state.onboardingComplete;
  state.dailyGoalMl = clamp(Math.round(goal), MIN_DAILY_GOAL_ML, MAX_DAILY_TOTAL_ML);
  state.goalMode = mode;
  state.hydrationPlan = plan;
  state.onboardingComplete = true;
  if (mode === 'quiz') state.stats.usedQuiz = true;
  if (mode === 'manual') state.stats.usedManual = true;
  if (wasComplete) state.stats.goalEdits += 1;
  updateGoalStats();
  evaluateMedals();
  $('#onboardingModal').classList.remove('open');
  $('#onboardingModal').setAttribute('aria-hidden', 'true');
  render();
  showToast(`每日目標：${formatMl(state.dailyGoalMl)}`);
  queueSync();
}

function evaluateMedals({ silent = false } = {}) {
  const unlocked = new Set(state.medals.map((medal) => medal.id));
  const newly = [];
  for (const medal of MEDALS) {
    if (!unlocked.has(medal.id) && medal.test(state)) {
      state.medals.push({ id: medal.id, unlockedAt: new Date().toISOString() });
      newly.push(medal);
    }
  }
  if (!silent && newly.length) {
    medalQueue.push(...newly);
    showNextMedal();
  }
}

function showNextMedal() {
  if (!medalQueue.length || $('#medalModal').classList.contains('open')) return;
  const medal = medalQueue.shift();
  $('#medalContent').innerHTML = `
    <div class="medal-icon" style="--medal-color:${medal.color};--medal-soft:${medal.soft}">
      ${iconMarkup(medal.icon, '')}
    </div>
    <h3>恭喜你獲得「${escapeHtml(medal.name)}」</h3>
    <p>${escapeHtml(medal.desc)}</p>
    <button class="save-button" type="button" data-action="close-medal">${iconMarkup('check')}收下獎牌</button>
  `;
  $('#medalModal').classList.add('open');
  $('#medalModal').setAttribute('aria-hidden', 'false');
  hydrateIcons($('#medalContent'));
}

function closeMedal() {
  $('#medalModal').classList.remove('open');
  $('#medalModal').setAttribute('aria-hidden', 'true');
  renderMedals();
  hydrateIcons($('#screen-medals'));
  setTimeout(showNextMedal, 120);
}

function openReveal(specimen) {
  const flower = FLOWERS.find((item) => item.id === specimen.flowerId) || FLOWERS[0];
  $('#revealContent').innerHTML = `
    <div class="reveal-flower-stage" style="--soft-bg:${flower.soft}">
      ${renderPlantArt(flower, { stage: 'bloom' })}
    </div>
    <h3>恭喜你種出了「${escapeHtml(flower.name)}」</h3>
    <p>${escapeHtml(flower.trait)} 已加入花園圖鑑。</p>
    <div class="button-row" style="justify-content:center;margin-top:12px">
      <button class="save-button" type="button" data-action="view-garden">${iconMarkup('sprout')}查看花園</button>
      <button class="ghost-button" type="button" data-action="close-reveal">${iconMarkup('check')}繼續喝水</button>
    </div>
  `;
  $('#revealModal').classList.add('open');
  $('#revealModal').setAttribute('aria-hidden', 'false');
  hydrateIcons($('#revealContent'));
}

function closeReveal() {
  $('#revealModal').classList.remove('open');
  $('#revealModal').setAttribute('aria-hidden', 'true');
}

function switchScreen(screen) {
  const changedScreen = activeScreen !== screen;
  activeScreen = screen;
  if (!state.stats.visitedTabs.includes(screen)) {
    state.stats.visitedTabs.push(screen);
    evaluateMedals();
    queueSync();
  }
  render();
  if (changedScreen) $('.phone-body').scrollTop = 0;
}

async function saveGoalFromSettings() {
  const input = $('#goalInput');
  const raw = Math.round(Number(input.value));
  if (!Number.isFinite(raw) || raw < MIN_DAILY_GOAL_ML || raw > MAX_DAILY_TOTAL_ML) {
    showToast(`目標請介於 ${MIN_DAILY_GOAL_ML}-${MAX_DAILY_TOTAL_ML} ml`);
    input.value = state.dailyGoalMl;
    return;
  }
  const goal = raw;
  await applyGoal(goal, 'manual', {
    summary: `手動設定為 ${formatMl(goal)}`,
    method: 'manual',
    updatedAt: new Date().toISOString()
  });
}

function notificationPermission() {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

function reminderHelpText() {
  const permission = notificationPermission();
  if (!state.reminderEnabled) return '開啟後，距離上一杯超過設定時間就會提醒；今天達標或在勿擾時段時不會打擾你。';
  if (permission === 'granted') return '提醒會用系統通知送出；頁面需要保持開啟（可以在背景）。';
  if (permission === 'unsupported') return '這個瀏覽器不支援系統通知，提醒會改在 App 內顯示。';
  return '尚未允許系統通知，提醒會先在 App 畫面上顯示。';
}

async function saveReminderSettings(message = '提醒設定已更新') {
  render();
  startReminderLoop();
  showToast(message);
  queueSync();
}

async function updateReminder() {
  state.reminderMinutes = Number($('#reminderSelect').value) || 90;
  await saveReminderSettings();
}

async function updateQuietHours() {
  const start = $('#quietStartInput')?.value;
  const end = $('#quietEndInput')?.value;
  if (!/^\d{2}:\d{2}$/.test(start || '') || !/^\d{2}:\d{2}$/.test(end || '')) return;
  state.quietStart = start;
  state.quietEnd = end;
  await saveReminderSettings('勿擾時段已更新');
}

async function toggleReminder() {
  state.reminderEnabled = !state.reminderEnabled;
  if (state.reminderEnabled && notificationPermission() === 'default') {
    await requestNotificationPermission();
  }
  await saveReminderSettings(state.reminderEnabled ? '補水提醒已開啟' : '補水提醒已關閉');
}

async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

async function enableReminder() {
  if (!('Notification' in window)) {
    showToast('這個瀏覽器不支援通知，會改用 App 內提醒');
    return;
  }
  const permission = await requestNotificationPermission();
  if (permission === 'granted' && !state.reminderEnabled) {
    state.reminderEnabled = true;
    queueSync();
  }
  render();
  showToast(permission === 'granted' ? '瀏覽器提醒已啟用' : '尚未允許瀏覽器提醒，會改用 App 內提醒');
  startReminderLoop();
}

async function sendReminder(body, { test = false } = {}) {
  const title = 'Water Bloom';
  const remaining = Math.max(0, state.dailyGoalMl - today().drunkMl);
  const message = body || `到下一次補水時間了，今天還差 ${formatMl(remaining)}。`;
  if (notificationPermission() === 'granted') {
    try {
      if (swRegistration?.showNotification) {
        await swRegistration.showNotification(title, { body: message, tag: 'water-bloom-reminder', renotify: true, icon: 'icon.svg', badge: 'icon.svg' });
      } else {
        new window.Notification(title, { body: message, tag: 'water-bloom-reminder', icon: 'icon.svg' });
      }
      if (test) showToast('已送出測試通知');
      return;
    } catch {
      // Fall back to the in-app reminder below.
    }
  }
  showToast(message, {
    label: '喝一杯',
    icon: 'drop',
    onClick: () => state.cups[0] && logCup(state.cups[0].id)
  });
}

function checkReminder() {
  if (!state.reminderEnabled || !state.onboardingComplete) return;
  if (inQuietHours()) return;
  if (today().drunkMl >= state.dailyGoalMl) return;
  const now = Date.now();
  if (now < nextReminderAt().getTime()) return;
  lastReminderAt = now;
  safeStorageSet(LOCAL_REMINDER_KEY, String(now));
  sendReminder();
  renderHome();
  hydrateIcons($('#screen-home'));
}

function startReminderLoop() {
  clearInterval(reminderTimer);
  reminderTimer = setInterval(checkReminder, 30000);
}

// Keeps "today" correct if the app stays open past midnight.
function startClock() {
  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    const key = todayKey();
    if (key === lastSeenDay) return;
    if (selectedCalendarDate === lastSeenDay) selectedCalendarDate = key;
    if (calendarMonthKey === lastSeenDay.slice(0, 7)) calendarMonthKey = key.slice(0, 7);
    lastSeenDay = key;
    today();
    updateGoalStats();
    render();
  }, 30000);
}

async function nudgeGoal(delta) {
  const input = $('#goalInput');
  const value = clamp(Math.round((Number(input.value) || state.dailyGoalMl) + delta), MIN_DAILY_GOAL_ML, MAX_DAILY_TOTAL_ML);
  input.value = value;
}

function exportData() {
  const payload = {
    app: 'water-bloom',
    exportedAt: new Date().toISOString(),
    userId,
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `water-bloom-${userId}-${todayKey()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('備份檔已下載');
}

async function importData(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    showToast('這個檔案不是有效的 JSON');
    return;
  }
  const incoming = parsed?.state || parsed;
  if (!incoming || typeof incoming !== 'object' || !incoming.days || !Array.isArray(incoming.cups)) {
    showToast('看起來不是 Water Bloom 的備份檔');
    return;
  }
  const recordCount = Object.values(incoming.days).reduce((sum, day) => sum + (day?.records?.length || 0), 0);
  openConfirm({
    title: '匯入這份備份？',
    body: `備份內有 ${Object.keys(incoming.days).length} 天、${recordCount} 筆喝水紀錄與 ${(incoming.collection || []).length} 株植物。匯入後會覆蓋目前的資料。`,
    confirmLabel: '覆蓋並匯入',
    icon: 'upload',
    onConfirm: async () => {
      const previous = state;
      state = ensureState(incoming);
      evaluateMedals({ silent: true });
      try {
        await pushState();
        render();
        showToast('備份已匯入');
      } catch (error) {
        state = previous;
        persistLocal();
        render();
        showToast(`匯入失敗：${error.message}`);
      }
    }
  });
}

async function resetAllData() {
  try {
    if (storageMode === 'static') throw new Error('no server');
    const data = await apiRequest('api/app/reset', { method: 'POST' });
    state = ensureState(data.state);
  } catch {
    if (storageMode !== 'local' && storageMode !== 'static') {
      showToast('伺服器無法清除資料，請稍後再試');
      return;
    }
    state = ensureState(structuredClone(DEFAULT_STATE));
  }
  markPending(false);
  persistLocal();
  lastReminderAt = 0;
  safeStorageRemove(LOCAL_REMINDER_KEY);
  quizAnswers = {};
  activeScreen = 'home';
  selectedCalendarDate = todayKey();
  calendarMonthKey = selectedCalendarDate.slice(0, 7);
  render();
  showToast('資料已清除，重新開始吧');
  openOnboarding('start');
}

function confirmReset() {
  openConfirm({
    title: '清除所有資料？',
    body: '所有喝水紀錄、水杯、植物收藏與獎牌都會刪除，而且無法復原。建議先匯出備份。',
    confirmLabel: '永久清除',
    icon: 'trash',
    danger: true,
    onConfirm: resetAllData
  });
}

function topOpenModal() {
  return ['#safetyModal', '#sheetModal', '#medalModal', '#revealModal', '#onboardingModal', '#calendarEntryModal']
    .map((selector) => $(selector))
    .find((modal) => modal?.classList.contains('open'));
}

function closeModal(modal) {
  if (!modal) return;
  const closers = {
    safetyModal: closeSafety,
    sheetModal: closeSheet,
    medalModal: closeMedal,
    revealModal: closeReveal,
    onboardingModal: closeOnboarding,
    calendarEntryModal: closeCalendarEntry
  };
  closers[modal.id]?.();
}

document.addEventListener('click', async (event) => {
  const tab = event.target.closest('.mobile-tab');
  if (tab?.dataset.screen) {
    switchScreen(tab.dataset.screen);
    return;
  }

  const jump = event.target.closest('[data-screen-jump]');
  if (jump) {
    switchScreen(jump.dataset.screenJump);
    return;
  }

  const actionNode = event.target.closest('[data-action]');
  const action = actionNode?.dataset.action;
  if (!action) return;

  if (actionNode.disabled) return;
  if (action === 'log-cup') await logCup(actionNode.dataset.cupId);
  if (action === 'irrigate') await irrigatePlant();
  if (action === 'delete-cup') confirmDeleteCup(actionNode.dataset.cupId);
  if (action === 'edit-cup') openEditCup(actionNode.dataset.cupId);
  if (action === 'move-cup-up') moveCupUp(actionNode.dataset.cupId);
  if (action === 'select-edit-cup-icon') {
    editCupIcon = actionNode.dataset.iconId;
    refreshEditCupIcons();
  }
  if (action === 'delete-record') confirmDeleteRecord(actionNode.dataset.date, actionNode.dataset.recordId);
  if (action === 'open-flower') openFlowerDetail(actionNode.dataset.flowerId);
  if (action === 'open-calendar-date') {
    selectedCalendarDate = actionNode.dataset.date;
    calendarMonthKey = selectedCalendarDate.slice(0, 7);
    switchScreen('calendar');
  }
  if (action === 'calendar-today') {
    selectedCalendarDate = todayKey();
    calendarMonthKey = selectedCalendarDate.slice(0, 7);
    render();
  }
  if (action === 'sheet-confirm') {
    const confirmAction = pendingConfirm;
    closeSheet();
    if (confirmAction) await confirmAction();
  }
  if (action === 'close-sheet') closeSheet();
  if (action === 'keep-server') {
    conflictOpen = false;
    closeSheet();
    markPending(false);
    persistLocal();
    render();
    showToast('已改用伺服器上的資料');
    if (!state.onboardingComplete) openOnboarding('start');
  }
  if (action === 'keep-local') {
    conflictOpen = false;
    closeSheet();
    state = ensureState(resolveOfflineChanges.local || state);
    render();
    showToast('正在用這台裝置的資料覆蓋伺服器');
    queueSync();
  }
  if (action === 'toggle-reminder') await toggleReminder();
  if (action === 'test-reminder') await sendReminder('這是一則測試提醒：喝一小杯水吧。', { test: true });
  if (action === 'nudge-goal') nudgeGoal(Number(actionNode.dataset.delta));
  if (action === 'export-data') exportData();
  if (action === 'import-data') $('#importFileInput')?.click();
  if (action === 'retry-sync') {
    await retryPendingSync();
    render();
  }
  if (action === 'reset-data') confirmReset();
  if (action === 'calendar-prev') {
    calendarMonthKey = shiftMonth(calendarMonthKey, -1);
    render();
  }
  if (action === 'calendar-next') {
    const nextMonth = shiftMonth(calendarMonthKey, 1);
    if (nextMonth <= todayKey().slice(0, 7)) {
      calendarMonthKey = nextMonth;
      render();
    }
  }
  if (action === 'select-calendar-date') {
    selectedCalendarDate = actionNode.dataset.date;
    calendarMonthKey = selectedCalendarDate.slice(0, 7);
    render();
    if (isFutureDate(selectedCalendarDate)) {
      showToast('未來日期不能先記錄');
    } else {
      openCalendarEntry();
    }
  }
  if (action === 'open-calendar-entry') {
    openCalendarEntry();
  }
  if (action === 'irrigate-from-calendar') {
    const didIrrigate = await irrigatePlant(selectedCalendarDate);
    if (didIrrigate) closeCalendarEntry();
  }
  if (action === 'select-cup-icon') {
    selectedCupIcon = actionNode.dataset.iconId;
    renderCups();
    hydrateIcons($('#screen-cups'));
  }
  if (action === 'open-manual') {
    onboardingMode = 'manual';
    renderOnboarding();
  }
  if (action === 'open-quiz') openOnboarding('quiz');
  if (action === 'onboarding-start') {
    onboardingMode = 'start';
    renderOnboarding();
  }
  if (action === 'apply-manual-goal') {
    const value = Math.round(Number($('#manualGoalInput').value));
    if (!Number.isFinite(value) || value < MIN_DAILY_GOAL_ML || value > MAX_DAILY_TOTAL_ML) {
      showToast(`目標請介於 ${MIN_DAILY_GOAL_ML}-${MAX_DAILY_TOTAL_ML} ml`);
      return;
    }
    await applyGoal(value, 'manual', {
      summary: `手動設定為 ${formatMl(value)}`,
      method: 'manual',
      updatedAt: new Date().toISOString()
    });
  }
  if (action === 'quiz-choice') {
    quizAnswers[actionNode.dataset.stepId] = actionNode.dataset.optionId;
    renderOnboarding();
  }
  if (action === 'quiz-next') {
    quizStepIndex = Math.min(QUIZ_STEPS.length - 1, quizStepIndex + 1);
    renderOnboarding();
  }
  if (action === 'quiz-prev') {
    quizStepIndex = Math.max(0, quizStepIndex - 1);
    renderOnboarding();
  }
  if (action === 'apply-quiz-goal') {
    const goal = calculateQuizGoal();
    await applyGoal(goal, 'quiz', {
      summary: `快速測量：${quizSummary()}`,
      method: 'quiz',
      answers: { ...quizAnswers },
      sources: SOURCES.map((source) => source.url),
      updatedAt: new Date().toISOString()
    });
  }
  if (action === 'save-goal') await saveGoalFromSettings();
  if (action === 'enable-reminder') await enableReminder();
  if (action === 'close-medal') closeMedal();
  if (action === 'close-reveal') closeReveal();
  if (action === 'close-safety') closeSafety();
  if (action === 'close-calendar-entry') closeCalendarEntry();
  if (action === 'view-garden') {
    closeReveal();
    switchScreen('garden');
  }
});

document.addEventListener('submit', async (event) => {
  if (event.target.id === 'cupForm') {
    event.preventDefault();
    await addCup(event.target);
  }
  if (event.target.id === 'calendarRecordForm') {
    event.preventDefault();
    const cupId = $('#calendarCupSelect').value;
    const cup = state.cups.find((item) => item.id === cupId);
    const amount = Math.round(Number($('#calendarAmountInput').value));
    const saved = await recordWater({
      date: selectedCalendarDate,
      cupId: cup?.id || 'manual',
      cupName: cup?.name || '手動補記錄',
      icon: cup?.icon || 'leafCup',
      amountMl: amount,
      source: 'calendar',
      clock: $('#calendarTimeInput')?.value || null
    });
    if (saved) closeCalendarEntry();
  }
  if (event.target.id === 'customAmountForm') {
    event.preventDefault();
    const input = $('#customAmountInput');
    const amount = Math.round(Number(input.value));
    if (!input.value) {
      input.focus();
      showToast('先輸入這次喝了幾 ml');
      return;
    }
    await recordWater({
      date: todayKey(),
      cupId: 'custom',
      cupName: '自訂水量',
      icon: state.cups[0]?.icon || 'leafCup',
      amountMl: amount,
      source: 'custom'
    });
  }
  if (event.target.id === 'editCupForm') {
    event.preventDefault();
    saveEditedCup();
  }
});

document.addEventListener('change', async (event) => {
  if (event.target.id === 'reminderSelect') {
    await updateReminder();
  }
  if (event.target.id === 'quietStartInput' || event.target.id === 'quietEndInput') {
    await updateQuietHours();
  }
  if (event.target.id === 'importFileInput') {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) await importData(file);
  }
  if (event.target.id === 'calendarCupSelect') {
    const cup = state.cups.find((item) => item.id === event.target.value);
    const amountInput = $('#calendarAmountInput');
    if (cup && amountInput) amountInput.value = cup.amountMl;
  }
});

$('#openOnboarding').addEventListener('click', () => openOnboarding('start'));
$('#closeOnboarding').addEventListener('click', closeOnboarding);
$('#closeReveal').addEventListener('click', closeReveal);
$('#revealModal').addEventListener('click', (event) => {
  if (event.target === $('#revealModal')) closeReveal();
});
$('#medalModal').addEventListener('click', (event) => {
  if (event.target === $('#medalModal')) closeMedal();
});
$('#closeSafety').addEventListener('click', closeSafety);
$('#safetyModal').addEventListener('click', (event) => {
  if (event.target === $('#safetyModal')) closeSafety();
});
$('#closeCalendarEntry').addEventListener('click', closeCalendarEntry);
$('#calendarEntryModal').addEventListener('click', (event) => {
  if (event.target === $('#calendarEntryModal')) closeCalendarEntry();
});
$('#closeSheet').addEventListener('click', closeSheet);
$('#sheetModal').addEventListener('click', (event) => {
  if (event.target === $('#sheetModal')) closeSheet();
});
$('#onboardingModal').addEventListener('click', (event) => {
  if (event.target === $('#onboardingModal')) closeOnboarding();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeModal(topOpenModal());
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches?.('[role="button"][data-action]')) {
    event.preventDefault();
    event.target.click();
  }
});

window.addEventListener('online', () => retryPendingSync());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (todayKey() !== lastSeenDay) {
    lastSeenDay = todayKey();
    selectedCalendarDate = lastSeenDay;
    calendarMonthKey = lastSeenDay.slice(0, 7);
    render();
  }
  checkReminder();
  retryPendingSync();
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((registration) => {
      swRegistration = registration;
    })
    .catch(() => {});
}

hydrateIcons();
loadState();
