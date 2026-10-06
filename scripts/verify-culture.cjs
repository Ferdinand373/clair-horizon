'use strict';

// Run with Playwright available via NODE_PATH; uses a temporary browser profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const { buildPayload } = require('../horizon-projects.js');
const root = path.resolve(__dirname, '..');
const key = 'clair_horizon_v1_8';
const legacy = {
  id: 'legacy-book', title: 'Un ancien livre', category: 'Livre', why: 'Une recommandation',
  place: 'Dinan', duration: '', withWhom: '', moment: '', link: 'https://example.org/book',
  imageData: '', status: 'soon', createdAt: 1720000000000, updatedAt: 1730000000000,
  plannedAt: '2027-01-12T18:00', plannedEndAt: '2027-01-13T18:00',
  plannedDurationChoice: 'multi', plannedCalendarTarget: 'ics', sentToClairMatinAt: '2026-08-01',
  livedAt: '', livedDate: '', memoryWith: '', memoryImageData: '', memory: '', feeling: '',
  customMetadata: { retained: true },
};
const oldFilm = { ...legacy, id: 'legacy-film', title: 'Un ancien film', category: 'Film', status: 'horizon' };
const lived = { ...legacy, id: 'legacy-lived', title: 'Un souvenir', status: 'lived', livedDate: '2026-07-01', memory: 'Très beau' };
const fixture = { ideas: [legacy, oldFilm, lived], prefs: {
  clairMatinUrl: 'https://example.org/matin', clairPhotoUrl: 'https://example.org/photo',
  clairMusiqueUrl: 'https://example.org/music', calendarTarget: 'ics', customPreference: 'retain',
} };

async function main() {
  const server = http.createServer((req, res) => {
    const relative = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
    res.setHeader('Content-Type', types[path.extname(file)] || 'text/plain');
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'msedge' });
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
      await context.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
      await context.addInitScript(({ key, fixture }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture));
      }, { key, fixture });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      const readState = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
      const add = async (title, category, creator, note = '', link = '') => {
        await page.locator('.add-fab').click();
        await page.locator('#ideaTitle').fill(title);
        await page.locator('#ideaCategory').selectOption(category);
        await page.locator('#ideaCreator').fill(creator);
        await page.locator('#ideaWhy').fill(note);
        await page.locator('#ideaLink').fill(link);
        await page.locator('#ideaSubmitBtn').click();
        await page.locator('#addModal').waitFor({ state: 'hidden' });
      };
      await page.locator('#cultureBtn').click();
      assert.equal(await page.locator('#ideasHeading').textContent(), 'Livres, cinéma & culture');
      await add('Les années', 'Livre', 'Annie Ernaux', 'Une voix qui me tente', 'https://example.org/annees');
      await page.locator('#searchInput').fill('ERNaux');
      assert.equal(await page.locator('#ideasList .idea-card').count(), 1);
      assert.match(await page.locator('#ideasList').textContent(), /Auteur · Annie Ernaux/);
      await page.locator('#ideasList .idea-card').click();
      assert.match(await page.locator('#detailSheet').textContent(), /Auteur · Annie Ernaux/);
      await page.locator('#detailSheet [data-action="edit"]').click();
      assert.equal(await page.locator('#ideaCreator').inputValue(), 'Annie Ernaux');
      assert.equal(await page.locator('#ideaCreatorLabel').textContent(), 'Auteur (facultatif)');
      await page.locator('#ideaCreator').fill('Annie Ernaux — édition personnelle');
      await page.locator('#ideaSubmitBtn').click();
      await add('Le fabuleux destin', 'Film', 'Jean-Pierre Jeunet');
      await page.locator('#searchInput').fill('jeunet');
      assert.equal(await page.locator('#ideasList .idea-card').count(), 1);
      await page.locator('#ideasList .idea-card').click();
      assert.match(await page.locator('#detailSheet').textContent(), /Réalisateur · Jean-Pierre Jeunet/);
      await page.locator('#detailSheet [data-action="edit"]').click();
      assert.equal(await page.locator('#ideaCreatorLabel').textContent(), 'Réalisateur (facultatif)');
      await page.locator('#ideaTitle').fill('Le fabuleux destin — à revoir');
      await page.locator('#ideaCreator').fill('Jean-Pierre Jeunet — cinéma');
      await page.locator('#ideaSubmitBtn').click();
      await add('Titre seul', '', '');
      await page.locator('#searchInput').fill('Titre seul');
      assert.equal(await page.locator('#ideasList .idea-card').count(), 1);
      await page.locator('.add-fab').click();
      await page.locator('#ideaCategory').selectOption('Livre');
      await page.locator('#ideaSubmitBtn').click();
      assert.equal((await readState()).ideas.length, 6, 'empty title must not save');
      for (const type of ['Documentaire', 'Série', 'Spectacle', 'Concert', 'Exposition', 'Autre']) {
        await page.locator('#ideaCategory').selectOption(type);
        assert.equal(await page.locator('#ideaCreatorLabel').textContent(), `${type === 'Documentaire' ? 'Réalisateur' : 'Artiste / créateur'} (facultatif)`);
      }
      await page.locator('#addModal [data-close]').click();
      await page.reload();
      await page.locator('#cultureBtn').click();
      await page.locator('#searchInput').fill('cinema');
      assert.equal(await page.locator('#ideasList .idea-card').count(), 1, 'accent-insensitive director search after reload');
      await page.locator('#categoryFilter').selectOption('Livre');
      await page.locator('#searchInput').fill('annees');
      assert.equal(await page.locator('#ideasList .idea-card').count(), 1, 'title search and existing filter');
      await page.locator('#searchInput').fill('ancien livre');
      await page.locator('#ideasList .idea-card').click();
      await page.locator('#detailSheet [data-action="edit"]').click();
      assert.equal(await page.locator('#ideaCreator').inputValue(), '');
      await page.locator('#ideaSubmitBtn').click();
      await page.reload();
      let saved = await readState();
      const savedLegacy = saved.ideas.find(i => i.id === legacy.id);
      for (const [field, value] of Object.entries(legacy)) {
        if (field !== 'updatedAt') assert.deepEqual(savedLegacy[field], value, `legacy ${field}`);
      }
      assert.deepEqual(saved.prefs.customPreference, fixture.prefs.customPreference);
      for (const field of ['clairMatinUrl', 'clairPhotoUrl', 'clairMusiqueUrl', 'calendarTarget']) assert.equal(saved.prefs[field], fixture.prefs[field]);
      await page.locator('#cultureBtn').click();
      await page.locator('#searchInput').fill('ancien film');
      await page.locator('#ideasList .idea-card').click();
      await page.locator('#detailSheet [data-action="edit"]').click();
      await page.locator('#ideaSubmitBtn').click();
      assert.equal((await readState()).ideas.find(i => i.id === oldFilm.id).creator, '');
      await page.locator('.nav-btn[data-nav="livedPage"]').click();
      await page.locator('.memory-card').click();
      await page.locator('#detailSheet [data-action="edit"]').click();
      await page.locator('#ideaCreator').fill('Artiste du souvenir');
      await page.locator('#ideaSubmitBtn').click();
      await page.reload();
      saved = await readState();
      const savedLived = saved.ideas.find(i => i.id === lived.id);
      assert.equal(savedLived.status, 'lived');
      assert.equal(savedLived.memory, lived.memory);
      assert.equal(savedLived.livedDate, lived.livedDate);
      assert.equal(savedLived.creator, 'Artiste du souvenir');
      // The existing public projection remains identical when only the creator changes.
      const originalProjection = await buildPayload(fixture, '2026-10-06T08:00:00Z');
      const enrichedProjection = await buildPayload({ ...fixture, ideas: fixture.ideas.map(i => ({ ...i, creator: 'Créateur' })) }, '2026-10-06T08:00:00Z');
      assert.deepEqual(enrichedProjection, originalProjection);
      await page.locator('#cultureBtn').click();
      const longName = 'CréateurAvecUnNomTrèsLong'.repeat(12);
      const longTitle = 'TitreSansEspaces'.repeat(16);
      await add(longTitle, 'Livre', longName);
      await page.locator('#searchInput').fill(longTitle);
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(await overflow(), false, 'cards must fit the viewport');
      await page.locator('#ideasList .idea-card').click();
      assert.equal(await overflow(), false, 'detail must fit the viewport');
      const screenshotDir = process.env.CULTURE_SCREENSHOTS;
      const screenshot = async name => {
        await page.waitForTimeout(250);
        await page.locator('.modal.open .sheet').evaluate(el => { el.scrollTop = 0; });
        await page.screenshot({ path: path.join(screenshotDir, `${name}-${viewport.width}.png`), animations: 'disabled' });
      };
      if (screenshotDir) {
        fs.mkdirSync(screenshotDir, { recursive: true });
        await screenshot('detail');
      }
      await page.locator('#detailSheet [data-action="edit"]').click();
      assert.equal(await overflow(), false, 'form must fit the viewport');
      if (screenshotDir) await screenshot('form');
      assert.deepEqual(errors, [], 'no runtime errors');
      console.log(`Culture UI: ${viewport.width}px — ajout, modification, recherche, rechargement, anciennes fiches et projection OK`);
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
