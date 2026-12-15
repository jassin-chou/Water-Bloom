import fs from 'node:fs/promises';
import path from 'node:path';
import { getAccessToken, isServiceAccountConfigured } from './googleAuth.js';

const DB_ID = '(default)';
const DATASTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

function toFirestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (Number.isInteger(value)) return { integerValue: String(value) };
  if (typeof value === 'number') return { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFirestoreValue) } };
  return {
    mapValue: {
      fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toFirestoreValue(item)]))
    }
  };
}

function fromFirestoreValue(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in value) return fromFirestoreFields(value.mapValue.fields || {});
  return undefined;
}

function fromFirestoreFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, fromFirestoreValue(value)]));
}

function documentId(name) {
  return decodeURIComponent(name.split('/').pop());
}

function encodePath(documentPath) {
  return documentPath
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
}

async function fileExists(filePath) {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

export async function loadServiceAccount() {
  const configDir = path.join(process.cwd(), 'config');
  const localPath = path.join(configDir, 'firebase-service-account.local.json');
  const templatePath = path.join(configDir, 'firebase-service-account.json');
  const filePath = (await fileExists(localPath)) ? localPath : templatePath;
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export class FirestoreStore {
  constructor(serviceAccount) {
    this.serviceAccount = serviceAccount;
    this.projectId = serviceAccount.project_id;
    this.baseUrl = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/${DB_ID}/documents`;
  }

  async request(documentPath, options = {}) {
    const token = await getAccessToken(this.serviceAccount, DATASTORE_SCOPE);
    const response = await fetch(`${this.baseUrl}/${encodePath(documentPath)}${options.query || ''}`, {
      method: options.method || 'GET',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json'
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (response.status === 404) return null;
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Firestore request failed: ${response.status} ${body}`);
    }
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  }

  async getDoc(documentPath) {
    const doc = await this.request(documentPath);
    if (!doc) return null;
    return { id: documentId(doc.name), ...fromFirestoreFields(doc.fields || {}) };
  }

  async setDoc(documentPath, data) {
    const entries = Object.entries(data || {});
    if (!entries.length) return;
    const fields = Object.fromEntries(entries.map(([key, value]) => [key, toFirestoreValue(value)]));
    const mask = entries.map(([key]) => `updateMask.fieldPaths=${encodeURIComponent(key)}`).join('&');
    await this.request(documentPath, {
      method: 'PATCH',
      query: `?${mask}`,
      body: { fields }
    });
  }

  async listCollection(collectionPath) {
    const documents = [];
    let pageToken = '';
    do {
      const token = await getAccessToken(this.serviceAccount, DATASTORE_SCOPE);
      const query = new URLSearchParams({ pageSize: '300' });
      if (pageToken) query.set('pageToken', pageToken);
      const response = await fetch(`${this.baseUrl}/${encodePath(collectionPath)}?${query}`, {
        headers: { authorization: `Bearer ${token}` }
      });
      if (response.status === 404) return documents;
      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Firestore list failed: ${response.status} ${body}`);
      }
      const data = await response.json();
      for (const doc of data.documents || []) {
        documents.push({ id: documentId(doc.name), ...fromFirestoreFields(doc.fields || {}) });
      }
      pageToken = data.nextPageToken || '';
    } while (pageToken);
    return documents;
  }

  async deleteDoc(documentPath) {
    await this.request(documentPath, { method: 'DELETE' });
  }
}

export class MemoryStore {
  constructor() {
    this.docs = new Map();
  }

  async getDoc(documentPath) {
    return this.docs.get(documentPath) || null;
  }

  async setDoc(documentPath, data) {
    const existing = this.docs.get(documentPath) || {};
    const id = documentPath.split('/').pop();
    this.docs.set(documentPath, { id, ...existing, ...data });
  }

  async deleteDoc(documentPath) {
    this.docs.delete(documentPath);
  }

  async listCollection(collectionPath) {
    const prefix = `${collectionPath}/`;
    return [...this.docs.entries()]
      .filter(([key]) => key.startsWith(prefix) && !key.slice(prefix.length).includes('/'))
      .map(([, value]) => value);
  }
}

export async function createStore() {
  const serviceAccount = await loadServiceAccount();
  if (isServiceAccountConfigured(serviceAccount)) {
    return { store: new FirestoreStore(serviceAccount), serviceAccount, mode: 'firestore' };
  }
  return { store: new MemoryStore(), serviceAccount, mode: 'memory' };
}
