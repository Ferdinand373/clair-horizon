'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
const normalizerSource = html.slice(html.indexOf('  function safePref('), html.indexOf('  function load('));
const context = vm.createContext({ crypto: require('node:crypto').webcrypto });
vm.runInContext(normalizerSource, context);
const normalize = input => JSON.parse(JSON.stringify(context.normalizeState(input)));

test('culture metadata survives normalizing and restoring a full backup', () => {
  const ideas = ['Livre', 'Film', 'Série', 'Documentaire', 'Spectacle', 'Concert', 'Exposition', 'Autre', ''].map((category, index) => ({
    id: `work-${index}`, title: 'Une œuvre', category, creator: 'Un créateur',
    why: 'Ma note', link: 'https://example.org/oeuvre', status: 'soon',
    createdAt: 0, updatedAt: 1730000000000, plannedAt: '2027-01-12T18:00',
    plannedEndAt: '2027-01-13T18:00', plannedDurationChoice: 'multi',
    plannedCalendarTarget: 'ics', sentToClairMatinAt: '2026-07-17',
    customMetadata: { keep: true },
  }));
  const state = normalize({ ideas, prefs: { clairMatinUrl: 'https://example.org/matin', customPreference: 'keep' } });
  const restored = normalize(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state);
  for (const [index, original] of ideas.entries()) {
    for (const [field, value] of Object.entries(original)) assert.deepEqual(restored.ideas[index][field], value, field);
  }
  assert.equal(restored.prefs.customPreference, 'keep');
  assert.equal(restored.prefs.clairMatinUrl, 'https://example.org/matin');
});

test('old cards need no new information and retain memories and their existing categories', () => {
  for (const category of ['Livre', 'Film', 'Cinéma', 'Restaurant', 'Photo']) {
    const old = {
      id: 'old', title: 'Une ancienne envie', category, status: 'lived', createdAt: 1720000000000,
      livedAt: '2026-07-01T12:00:00Z', livedDate: '2026-07-01',
      memory: 'Un beau souvenir', memoryWith: 'À deux', memoryImageData: 'data:image/png;base64,old',
      feeling: 'Émerveillé', link: 'https://example.org/old',
    };
    const restored = normalize({ ideas: [old], prefs: {} }).ideas[0];
    assert.equal(restored.creator, '');
    for (const [field, value] of Object.entries(old)) assert.deepEqual(restored[field], value, field);
  }
});
