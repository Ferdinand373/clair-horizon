'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, webcrypto } = require('node:crypto');
const projectsApi = require('../horizon-projects.js');

const UPDATED_AT = '2026-09-03T20:00:00.000Z';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('creates the required opaque SHA-256 project id without exposing the local id', async () => {
  const localId = 'local-project-42';
  const expected = createHash('sha256')
    .update(`clair-horizon:project:v1:${localId}`)
    .digest('hex');
  const id = await projectsApi.opaqueProjectId(localId, webcrypto);
  assert.equal(id, `ch_${expected}`);
  assert.equal(id.includes(localId), false);
});

test('publishes only the Horizon project contract and preserves the input state', async () => {
  const state = {
    ideas: [
      {
        id: 'future-project',
        title: '  Vernissage  ',
        plannedAt: '2026-09-12T18:30:00+02:00',
        livedDate: '2026-08-01',
        place: '  Dinan ',
        status: 'soon',
        why: '  Retrouver cette exposition. ',
        memory: 'Ne doit pas remplacer why',
        category: 'Exposition',
        imageData: 'data:image/jpeg;base64,PRIVATE',
        link: 'https://private.example',
        withWhom: 'Privé',
      },
      {
        id: 'past-project',
        title: 'Un matin à Dinan',
        plannedAt: '2026-09-30T10:00:00+02:00',
        livedDate: '2026-08-20',
        livedAt: '2026-08-21T10:00:00+02:00',
        place: '',
        status: 'lived',
        why: 'Note de préparation qui ne doit pas remplacer le souvenir.',
        memory: 'Une lumière très douce.',
        memoryImageData: 'data:image/jpeg;base64,PRIVATE_MEMORY',
      },
      {
        id: 'undated-project',
        title: 'Idée sans date',
        plannedAt: 'date-invalide',
      },
    ],
    prefs: { clairMatinUrl: 'https://private.example/app', calendarTarget: 'google' },
  };
  const before = clone(state);
  const payload = await projectsApi.buildPayload(state, UPDATED_AT, webcrypto);

  assert.deepEqual(Object.keys(payload), ['appId', 'dataKey', 'schemaVersion', 'source', 'updatedAt', 'projects']);
  assert.deepEqual(
    { ...payload, projects: undefined },
    {
      appId: 'clair-horizon',
      dataKey: 'projects',
      schemaVersion: 1,
      source: 'clair-horizon',
      updatedAt: UPDATED_AT,
      projects: undefined,
    },
  );
  assert.equal(payload.projects.length, 3);
  const future = payload.projects.find((project) => project.title === 'Vernissage');
  const past = payload.projects.find((project) => project.title === 'Un matin à Dinan');
  const undated = payload.projects.find((project) => project.title === 'Idée sans date');
  assert.deepEqual(
    Object.keys(future),
    ['id', 'title', 'date', 'location', 'status', 'note'],
  );
  assert.equal(future.date, '2026-09-12');
  assert.equal(future.location, 'Dinan');
  assert.equal(future.status, 'soon');
  assert.equal(future.note, 'Retrouver cette exposition.');
  assert.equal(past.date, '2026-08-20');
  assert.equal(past.note, 'Une lumière très douce.');
  assert.equal(Object.hasOwn(past, 'location'), false);
  assert.equal(undated.date, null);

  const serialized = JSON.stringify(payload);
  for (const privateValue of ['PRIVATE', 'PRIVATE_MEMORY', 'private.example', 'Exposition', 'Privé', 'future-project']) {
    assert.equal(serialized.includes(privateValue), false, `${privateValue} doit rester local`);
  }
  assert.deepEqual(state, before);
});

test('deduplicates only by opaque id and resolves a contradiction with the newest source stamp', async () => {
  const ideas = [
    { id: 'same-id', title: 'Projet B', plannedAt: '2026-10-02', place: 'Rennes', status: 'soon', updatedAt: 100 },
    { id: 'same-id', title: 'Projet A', plannedAt: '2026-10-01', place: 'Dinan', status: 'soon', updatedAt: 200 },
    { id: 'other-id', title: 'Projet A', plannedAt: '2026-10-01', place: 'Dinan', status: 'soon' },
    { id: 'unique-id', title: 'Projet C', livedDate: '2026-08-03', status: 'lived' },
  ];
  const forward = await projectsApi.normalizeProjects(ideas, webcrypto);
  const reverse = await projectsApi.normalizeProjects([...ideas].reverse(), webcrypto);
  assert.deepEqual(forward, reverse);
  assert.equal(forward.length, 3);
  assert.equal(new Set(forward.map((project) => project.id)).size, 3);
  assert.equal(forward.filter((project) => project.title === 'Projet A').length, 2);
  assert.equal(forward.some((project) => project.title === 'Projet B'), false);
  assert.equal(forward.every((project) => /^ch_[a-f0-9]{64}$/.test(project.id)), true);
});

test('rejects contradictory copies of the same id when no deterministic revision exists', async () => {
  await assert.rejects(
    () => projectsApi.normalizeProjects([
      { id: 'same-id', title: 'Projet A' },
      { id: 'same-id', title: 'Projet B' },
    ], webcrypto),
    /conflicting-project-id/,
  );
});

test('builds one unique projects row and supports an empty project list', async () => {
  const row = await projectsApi.buildPublicationRow('user-123', { ideas: [] }, UPDATED_AT, webcrypto);
  assert.deepEqual(row, {
    user_id: 'user-123',
    app_id: 'clair-horizon',
    data_key: 'projects',
    payload: {
      appId: 'clair-horizon',
      dataKey: 'projects',
      schemaVersion: 1,
      source: 'clair-horizon',
      updatedAt: UPDATED_AT,
      projects: [],
    },
    schema_version: 1,
    deleted_at: null,
    updated_at: UPDATED_AT,
  });
});

test('ignores malformed projects but rejects an invalid state or timestamp', async () => {
  assert.deepEqual(
    await projectsApi.normalizeProjects([null, {}, { id: 'missing-title' }, { title: 'missing-id' }], webcrypto),
    [],
  );
  await assert.rejects(() => projectsApi.buildPayload({}, UPDATED_AT, webcrypto), /invalid-horizon-state/);
  await assert.rejects(() => projectsApi.buildPayload({ ideas: [] }, 'invalid', webcrypto), /invalid-updated-at/);
});

function createSupabaseHarness(options = {}) {
  const rows = clone(options.rows || []);
  const calls = { selects: [], upserts: [] };
  const authUserId = options.authUserId === undefined ? 'user-123' : options.authUserId;

  function matches(row, filters) {
    return Object.entries(filters).every(([key, value]) => row[key] === value);
  }

  const client = {
    auth: {
      async getUser() {
        if (!authUserId) return { data: { user: null }, error: options.authError || null };
        return { data: { user: { id: authUserId } }, error: options.authError || null };
      },
    },
    from(table) {
      assert.equal(table, 'clair_data');
      return {
        select(columns) {
          const filters = {};
          const query = {
            eq(key, value) {
              filters[key] = value;
              return query;
            },
            is(key, value) {
              filters[key] = value;
              return query;
            },
            async maybeSingle() {
              calls.selects.push({ columns, filters: { ...filters } });
              if (options.selectError) return { data: null, error: options.selectError };
              const row = rows.find((candidate) => matches(candidate, filters));
              return {
                data: row
                  ? { payload: clone(row.payload), schema_version: row.schema_version }
                  : null,
                error: null,
              };
            },
          };
          return query;
        },
        async upsert(row, config) {
          calls.upserts.push({ row: clone(row), config: clone(config) });
          if (options.upsertError) return { data: null, error: options.upsertError };
          const index = rows.findIndex((candidate) => (
            candidate.user_id === row.user_id
            && candidate.app_id === row.app_id
            && candidate.data_key === row.data_key
          ));
          if (index >= 0) rows[index] = clone(row);
          else rows.push(clone(row));
          return { data: null, error: null };
        },
      };
    },
  };
  return { client, calls, rows };
}

test('refuses an unauthenticated publication without any upsert', async () => {
  const harness = createSupabaseHarness({ authUserId: null });
  await assert.rejects(
    () => projectsApi.publishProjects({
      client: harness.client,
      expectedUserId: 'user-123',
      state: { ideas: [] },
      updatedAt: UPDATED_AT,
      cryptoProvider: webcrypto,
    }),
    /unauthenticated/,
  );
  assert.equal(harness.calls.selects.length, 0);
  assert.equal(harness.calls.upserts.length, 0);
});

test('publishes once with the unique conflict key and never changes the legacy state row', async () => {
  const legacyState = {
    user_id: 'user-123',
    app_id: 'clair-horizon',
    data_key: 'clair-horizon.state',
    payload: { value: { ideas: [{ id: 'private', imageData: 'PRIVATE' }] } },
    schema_version: 1,
    deleted_at: null,
  };
  const harness = createSupabaseHarness({ rows: [legacyState] });
  const result = await projectsApi.publishProjects({
    client: harness.client,
    expectedUserId: 'user-123',
    state: { ideas: [{ id: 'future', title: 'Vernissage', plannedAt: '2026-09-12', status: 'soon' }] },
    updatedAt: UPDATED_AT,
    cryptoProvider: webcrypto,
  });
  assert.deepEqual(result, { status: 'published', count: 1 });
  assert.equal(harness.calls.upserts.length, 1);
  assert.deepEqual(harness.calls.upserts[0].config, { onConflict: 'user_id,app_id,data_key' });
  assert.equal(harness.calls.selects[0].filters.data_key, 'projects');
  const unchangedLegacy = harness.rows.find((row) => row.data_key === 'clair-horizon.state');
  assert.deepEqual(unchangedLegacy, legacyState);
  assert.equal(harness.rows.filter((row) => row.data_key === 'projects').length, 1);
});

test('does not upsert an unchanged projection even when updatedAt and JSON key order differ', async () => {
  const state = { ideas: [{ id: 'future', title: 'Vernissage', plannedAt: '2026-09-12', place: 'Dinan', status: 'soon' }] };
  const priorPayload = await projectsApi.buildPayload(state, '2026-09-01T10:00:00.000Z', webcrypto);
  const reordered = priorPayload.projects.map((project) => ({
    status: project.status,
    date: project.date,
    title: project.title,
    id: project.id,
    location: project.location,
  }));
  const harness = createSupabaseHarness({
    rows: [{
      user_id: 'user-123',
      app_id: 'clair-horizon',
      data_key: 'projects',
      payload: { ...priorPayload, updatedAt: '2026-09-01T10:00:00.000Z', projects: reordered },
      schema_version: 1,
      deleted_at: null,
    }],
  });
  const result = await projectsApi.publishProjects({
    client: harness.client,
    expectedUserId: 'user-123',
    state,
    updatedAt: UPDATED_AT,
    cryptoProvider: webcrypto,
  });
  assert.deepEqual(result, { status: 'unchanged', count: 1 });
  assert.equal(harness.calls.upserts.length, 0);
});

test('republishes when the remote row metadata is incompatible even if projects match', async () => {
  const state = { ideas: [{ id: 'future', title: 'Vernissage', plannedAt: '2026-09-12' }] };
  const priorPayload = await projectsApi.buildPayload(state, '2026-09-01T10:00:00.000Z', webcrypto);
  const harness = createSupabaseHarness({
    rows: [{
      user_id: 'user-123',
      app_id: 'clair-horizon',
      data_key: 'projects',
      payload: { ...priorPayload, source: 'incompatible' },
      schema_version: 1,
      deleted_at: null,
    }],
  });
  const result = await projectsApi.publishProjects({
    client: harness.client,
    expectedUserId: 'user-123',
    state,
    updatedAt: UPDATED_AT,
    cryptoProvider: webcrypto,
  });
  assert.deepEqual(result, { status: 'published', count: 1 });
  assert.equal(harness.calls.upserts.length, 1);
  assert.equal(harness.calls.upserts[0].row.payload.source, 'clair-horizon');
});

test('propagates a Supabase upsert error without mutating local Horizon state', async () => {
  const expectedError = new Error('supabase-down');
  const state = { ideas: [{ id: 'future', title: 'Vernissage', plannedAt: '2026-09-12' }] };
  const before = clone(state);
  const harness = createSupabaseHarness({ upsertError: expectedError });
  await assert.rejects(
    () => projectsApi.publishProjects({
      client: harness.client,
      expectedUserId: 'user-123',
      state,
      updatedAt: UPDATED_AT,
      cryptoProvider: webcrypto,
    }),
    (error) => error === expectedError,
  );
  assert.deepEqual(state, before);
  assert.equal(harness.calls.upserts.length, 1);
});
