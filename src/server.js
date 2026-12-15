import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createStore } from './firestoreRest.js';

const PORT = Number(process.env.PORT || 3030);
const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DEFAULT_USER_ID = 'main';
const STATE_PATH = (userId) => `users/${userId}/appData/waterBloomState`;
const RECORDS_PATH = (userId) => `users/${userId}/waterRecords`;
const MAX_SINGLE_RECORD_ML = 1000;
const MAX_DAILY_TOTAL_ML = 6000;
const MIN_DAILY_GOAL_ML = 800;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

let storeBundle = await createStore();

function dateKey(offset = 0) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(new Date(Date.now() + offset * 86400000));
}

function defaultState() {
  const today = dateKey();
  return {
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
      { id: 'cup-mint', name: '薄荷水杯', icon: 'leafCup', amountMl: 250, createdAt: today },
      { id: 'cup-commute', name: '通勤水瓶', icon: 'bottle', amountMl: 600, createdAt: today },
      { id: 'cup-white', name: '暖白杯', icon: 'mug', amountMl: 350, createdAt: today }
    ],
    days: {
      [today]: { date: today, drunkMl: 0, irrigatedMl: 0, records: [], goalHitAt: null }
    },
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
    },
    updatedAt: new Date().toISOString()
  };
}

function cleanId(value) {
  return String(value || '')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);
}

function isValidDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function assertHydrationRecord(record) {
  if (!record?.id || !isValidDateKey(record.date) || !Number.isFinite(Number(record.amountMl))) {
    throw requestError('Invalid water record payload.');
  }

  const amount = Math.round(Number(record.amountMl));
  if (record.date > dateKey()) {
    throw requestError('Future dates cannot be recorded.');
  }
  if (amount < 1) {
    throw requestError('Water amount must be greater than 0 ml.');
  }
  if (amount > MAX_SINGLE_RECORD_ML) {
    throw requestError(`Single water record cannot exceed ${MAX_SINGLE_RECORD_ML} ml.`);
  }

  return amount;
}

function assertHydrationState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw requestError('Invalid app state payload.');
  }
  if (state.dailyGoalMl !== undefined) {
    const goal = Number(state.dailyGoalMl);
    if (!Number.isFinite(goal) || goal < MIN_DAILY_GOAL_ML || goal > MAX_DAILY_TOTAL_ML) {
      throw requestError(`Daily goal must be between ${MIN_DAILY_GOAL_ML} and ${MAX_DAILY_TOTAL_ML} ml.`);
    }
  }
  if (state.cups !== undefined && !Array.isArray(state.cups)) {
    throw requestError('Cups must be an array.');
  }
  const days = state?.days || {};
  for (const [key, day] of Object.entries(days)) {
    if (!isValidDateKey(key)) {
      throw requestError('Invalid date key in app state.');
    }
    if (key > dateKey()) {
      throw requestError('Future dates cannot be recorded.');
    }
    const drunkMl = Math.round(Number(day?.drunkMl || 0));
    if (drunkMl > MAX_DAILY_TOTAL_ML) {
      throw requestError(`Daily water total cannot exceed ${MAX_DAILY_TOTAL_ML} ml.`);
    }
    for (const record of day?.records || []) {
      assertHydrationRecord(record);
    }
  }
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw requestError('Request body is too large.', 413);
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw requestError('Request body must be valid JSON.');
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'content-type': 'application/json; charset=utf-8'
  });
  res.end(JSON.stringify(data));
}

async function getAppState(userId) {
  const existing = await storeBundle.store.getDoc(STATE_PATH(userId));
  if (existing) {
    const { id, ...state } = existing;
    return state;
  }
  const state = defaultState();
  await storeBundle.store.setDoc(STATE_PATH(userId), state);
  return state;
}

async function saveAppState(userId, state) {
  assertHydrationState(state);
  const nextState = {
    ...state,
    updatedAt: new Date().toISOString()
  };
  await storeBundle.store.setDoc(STATE_PATH(userId), nextState);
  return nextState;
}

async function saveWaterRecord(userId, body) {
  const record = body.record;
  const amountMl = assertHydrationRecord(record);
  if (body.state) {
    assertHydrationState(body.state);
  } else {
    const state = await getAppState(userId);
    const currentTotal = Number(state.days?.[record.date]?.drunkMl || 0);
    if (currentTotal + amountMl > MAX_DAILY_TOTAL_ML) {
      throw requestError(`Daily water total cannot exceed ${MAX_DAILY_TOTAL_ML} ml.`);
    }
  }

  const safeRecord = {
    ...record,
    id: cleanId(record.id),
    amountMl,
    savedAt: new Date().toISOString()
  };

  await storeBundle.store.setDoc(`${RECORDS_PATH(userId)}/${safeRecord.id}`, safeRecord);
  const state = body.state ? await saveAppState(userId, body.state) : await getAppState(userId);
  return { record: safeRecord, state };
}

async function deleteWaterRecord(userId, body) {
  const recordId = cleanId(body.recordId);
  if (!recordId) throw requestError('recordId is required.');
  await storeBundle.store.deleteDoc(`${RECORDS_PATH(userId)}/${recordId}`);
  const state = body.state ? await saveAppState(userId, body.state) : await getAppState(userId);
  return { deletedId: recordId, state };
}

async function resetUserData(userId) {
  const records = await storeBundle.store.listCollection(RECORDS_PATH(userId));
  for (const record of records) {
    await storeBundle.store.deleteDoc(`${RECORDS_PATH(userId)}/${cleanId(record.id)}`);
  }
  await storeBundle.store.deleteDoc(STATE_PATH(userId));
  const state = defaultState();
  await storeBundle.store.setDoc(STATE_PATH(userId), state);
  return { state, deletedRecords: records.length };
}

async function listWaterRecords(userId, date) {
  const records = await storeBundle.store.listCollection(RECORDS_PATH(userId));
  return records
    .filter((record) => !date || record.date === date)
    .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
}

async function handleApi(req, res, url) {
  const userId = cleanId(url.searchParams.get('userId') || DEFAULT_USER_ID) || DEFAULT_USER_ID;

  if (req.method === 'GET' && url.pathname === '/api/status') {
    sendJson(res, 200, {
      storageMode: storeBundle.mode,
      now: new Date().toISOString(),
      today: dateKey()
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/app/state') {
    sendJson(res, 200, {
      userId,
      storageMode: storeBundle.mode,
      state: await getAppState(userId)
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/app/state') {
    const body = await readJson(req);
    sendJson(res, 200, {
      userId,
      storageMode: storeBundle.mode,
      state: await saveAppState(userId, body.state || body)
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/app/record') {
    const body = await readJson(req);
    sendJson(res, 200, {
      userId,
      storageMode: storeBundle.mode,
      ...(await saveWaterRecord(userId, body))
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/app/record/delete') {
    const body = await readJson(req);
    sendJson(res, 200, {
      userId,
      storageMode: storeBundle.mode,
      ...(await deleteWaterRecord(userId, body))
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/app/reset') {
    sendJson(res, 200, {
      userId,
      storageMode: storeBundle.mode,
      ...(await resetUserData(userId))
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/app/records') {
    sendJson(res, 200, {
      userId,
      records: await listWaterRecords(userId, url.searchParams.get('date'))
    });
    return;
  }

  sendJson(res, 404, { error: 'API not found' });
}

async function fileExists(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

async function serveStatic(req, res, url) {
  const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(filePath);
  const type = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.svg': 'image/svg+xml; charset=utf-8',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
  }[ext] || 'application/octet-stream';

  if (!(await fileExists(filePath))) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const body = await fs.readFile(filePath);
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,POST,OPTIONS',
        'access-control-allow-headers': 'content-type'
      });
      res.end();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (error) {
    if (!error.status) console.error(error);
    sendJson(res, error.status || 500, { error: error.message });
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the other server or run with a different PORT.`);
    process.exit(1);
  }
  throw error;
});

server.listen(PORT, () => {
  console.log(`Water Bloom POC running at http://127.0.0.1:${PORT}`);
  console.log(`Storage mode: ${storeBundle.mode}`);
});
