(function attachClairHorizonProjects(root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) Reflect.set(root, 'ClairHorizonProjects', api);
})(typeof globalThis !== 'undefined' ? globalThis : this, function createClairHorizonProjects() {
  'use strict';

  const APP_ID = 'clair-horizon';
  const DATA_KEY = 'projects';
  const SCHEMA_VERSION = 1;
  const SOURCE = 'clair-horizon';

  function isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  }

  function cleanString(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function isCalendarDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }

  function toCalendarDate(value) {
    const raw = cleanString(value);
    if (!raw) return null;
    if (isCalendarDate(raw)) return raw;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async function sha256Hex(text, cryptoProvider) {
    const provider = cryptoProvider || (typeof globalThis !== 'undefined' ? globalThis.crypto : null);
    if (!provider || !provider.subtle || typeof TextEncoder === 'undefined') throw new TypeError('secure-hash-unavailable');
    const digest = await provider.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function opaqueProjectId(localId, cryptoProvider) {
    const value = cleanString(localId);
    if (!value || value.length > 500 || /[\u0000-\u001f]/.test(value)) throw new TypeError('invalid-project-id');
    return `ch_${await sha256Hex(`${APP_ID}:project:v1:${value}`, cryptoProvider)}`;
  }

  function publicProject(idea) {
    if (!isRecord(idea)) return null;
    const title = cleanString(idea.title);
    if (!title) return null;

    const status = cleanString(idea.status);
    const lived = status === 'lived';
    const project = {
      title,
      date: lived
        ? (toCalendarDate(idea.livedDate) || toCalendarDate(idea.livedAt) || toCalendarDate(idea.plannedAt) || null)
        : (toCalendarDate(idea.plannedAt) || toCalendarDate(idea.livedDate) || toCalendarDate(idea.livedAt) || null),
    };
    const location = cleanString(idea.place);
    const note = lived
      ? (cleanString(idea.memory) || cleanString(idea.why))
      : (cleanString(idea.why) || cleanString(idea.memory));
    if (location) project.location = location;
    if (status) project.status = status;
    if (note) project.note = note;
    return project;
  }

  function changeStamp(idea) {
    for (const value of [idea.updatedAt, idea.createdAt]) {
      if (typeof value === 'number' && Number.isFinite(value)) return value;
      const raw = cleanString(value);
      if (raw) {
        const parsed = Date.parse(raw);
        if (!Number.isNaN(parsed)) return parsed;
      }
    }
    return null;
  }

  async function normalizeProjects(ideas, cryptoProvider) {
    if (!Array.isArray(ideas)) return [];
    const byId = new Map();
    for (const idea of ideas) {
      const project = publicProject(idea);
      if (!project) continue;
      const sourceId = cleanString(idea.id);
      if (!sourceId) continue;
      const id = await opaqueProjectId(sourceId, cryptoProvider);
      const contentKey = JSON.stringify(project);
      const candidate = { id, contentKey, stamp: changeStamp(idea), project: { id, ...project } };
      const existing = byId.get(id);
      if (!existing) {
        byId.set(id, candidate);
        continue;
      }
      if (existing.contentKey === contentKey) {
        if ((candidate.stamp ?? -Infinity) > (existing.stamp ?? -Infinity)) byId.set(id, candidate);
        continue;
      }
      if (candidate.stamp === null || existing.stamp === null || candidate.stamp === existing.stamp) {
        throw new TypeError('conflicting-project-id');
      }
      if (candidate.stamp > existing.stamp) byId.set(id, candidate);
    }

    const candidates = [...byId.values()].sort((left, right) => (
      left.id.localeCompare(right.id)
      || left.contentKey.localeCompare(right.contentKey, 'fr')
    ));
    return candidates.map((candidate) => candidate.project);
  }

  async function fingerprintProjects(projects, cryptoProvider) {
    if (!Array.isArray(projects)) throw new TypeError('invalid-projects-payload');
    const stableValue = (value) => {
      if (Array.isArray(value)) return value.map(stableValue);
      if (isRecord(value)) {
        const stable = {};
        for (const key of Object.keys(value).sort()) stable[key] = stableValue(value[key]);
        return stable;
      }
      return value;
    };
    return `sha256-${await sha256Hex(JSON.stringify(stableValue(projects)), cryptoProvider)}`;
  }

  async function buildPayload(state, updatedAt, cryptoProvider) {
    if (!isRecord(state) || !Array.isArray(state.ideas)) throw new TypeError('invalid-horizon-state');
    const timestamp = cleanString(updatedAt);
    if (!timestamp || Number.isNaN(Date.parse(timestamp))) throw new TypeError('invalid-updated-at');
    return {
      appId: APP_ID,
      dataKey: DATA_KEY,
      schemaVersion: SCHEMA_VERSION,
      source: SOURCE,
      updatedAt: timestamp,
      projects: await normalizeProjects(state.ideas, cryptoProvider),
    };
  }

  async function buildPublicationRow(userId, state, updatedAt, cryptoProvider) {
    const identity = cleanString(userId);
    if (!identity) throw new TypeError('invalid-user-id');
    return {
      user_id: identity,
      app_id: APP_ID,
      data_key: DATA_KEY,
      payload: await buildPayload(state, updatedAt, cryptoProvider),
      schema_version: SCHEMA_VERSION,
      deleted_at: null,
      updated_at: updatedAt,
    };
  }

  async function publishProjects(options) {
    const client = options && options.client;
    const expectedUserId = cleanString(options && options.expectedUserId);
    const state = options && options.state;
    const cryptoProvider = options && options.cryptoProvider;
    const updatedAt = cleanString(options && options.updatedAt) || new Date().toISOString();
    if (!client || !client.auth || typeof client.auth.getUser !== 'function' || typeof client.from !== 'function') {
      throw new TypeError('invalid-supabase-client');
    }

    const authResult = await client.auth.getUser();
    const authenticatedUserId = cleanString(authResult && authResult.data && authResult.data.user && authResult.data.user.id);
    if ((authResult && authResult.error) || !authenticatedUserId || (expectedUserId && expectedUserId !== authenticatedUserId)) {
      throw new TypeError('unauthenticated');
    }

    const row = await buildPublicationRow(authenticatedUserId, state, updatedAt, cryptoProvider);
    const existingResult = await client
      .from('clair_data')
      .select('payload,schema_version')
      .eq('user_id', authenticatedUserId)
      .eq('app_id', APP_ID)
      .eq('data_key', DATA_KEY)
      .is('deleted_at', null)
      .maybeSingle();
    if (existingResult.error) throw existingResult.error;

    const existingPayload = existingResult.data && existingResult.data.payload;
    const existingProjects = existingPayload && existingPayload.projects;
    const existingContractIsCurrent = Boolean(
      existingResult.data
      && existingResult.data.schema_version === SCHEMA_VERSION
      && existingPayload
      && existingPayload.appId === APP_ID
      && existingPayload.dataKey === DATA_KEY
      && existingPayload.schemaVersion === SCHEMA_VERSION
      && existingPayload.source === SOURCE
      && typeof existingPayload.updatedAt === 'string'
      && !Number.isNaN(Date.parse(existingPayload.updatedAt))
      && Array.isArray(existingProjects),
    );
    if (existingContractIsCurrent) {
      const [existingFingerprint, nextFingerprint] = await Promise.all([
        fingerprintProjects(existingProjects, cryptoProvider),
        fingerprintProjects(row.payload.projects, cryptoProvider),
      ]);
      if (existingFingerprint === nextFingerprint) {
        return { status: 'unchanged', count: row.payload.projects.length };
      }
    }

    const upsertResult = await client
      .from('clair_data')
      .upsert(row, { onConflict: 'user_id,app_id,data_key' });
    if (upsertResult.error) throw upsertResult.error;
    return { status: 'published', count: row.payload.projects.length };
  }

  return Object.freeze({
    APP_ID,
    DATA_KEY,
    SCHEMA_VERSION,
    SOURCE,
    toCalendarDate,
    opaqueProjectId,
    normalizeProjects,
    fingerprintProjects,
    buildPayload,
    buildPublicationRow,
    publishProjects,
  });
});
