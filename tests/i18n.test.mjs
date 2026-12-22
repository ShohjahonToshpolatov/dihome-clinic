import test from 'node:test';
import assert from 'node:assert/strict';
const lang = await import('../public/i18n.mjs').catch(() => ({}));
test('all five requested languages have complete nonempty UI dictionaries', () => {
  assert.equal(typeof lang.translate, 'function', 'Five-language translation module must exist');
  assert.deepEqual(Object.keys(lang.catalogues).sort(), ['en', 'ru', 'uz-Cyrl', 'uz-Latn', 'uz-New'].sort());
  const keys = Object.keys(lang.catalogues.en).sort();
  for (const locale of Object.keys(lang.catalogues)) {
    assert.deepEqual(Object.keys(lang.catalogues[locale]).sort(), keys);
    assert.ok(Object.values(lang.catalogues[locale]).every(s => typeof s === 'string' && s.trim()));
  }
});
test('Uzbek variants correctly transform Sh Ch O‘ G‘ while keeping casing', () => {
  assert.equal(typeof lang.newAlphabet, 'function', 'Requested new alphabet must be available');
  assert.equal(lang.newAlphabet('Shifokor, Chiqish, O‘zbekiston, G‘alla'), 'Şifokor, Çiqiş, Ōzbekiston, Ğalla');
  assert.equal(lang.cyrillic('Shifokor, Chiqish, O‘zbekiston, G‘alla'), 'Шифокор, Чиқиш, Ўзбекистон, Ғалла');
});
test('language preferences persist and unsupported codes fall back safely', () => {
  assert.equal(typeof lang.saveLocale, 'function');
  const values = new Map(), storage = { getItem: k => values.get(k), setItem: (k,v) => values.set(k,v) };
  lang.saveLocale('ru', storage); assert.equal(lang.readLocale(storage), 'ru');
  lang.saveLocale('uz-New', storage); assert.equal(lang.readLocale(storage), 'uz-New');
  storage.setItem('shifo.locale', 'bad'); assert.equal(lang.readLocale(storage), 'uz-Latn');
  assert.equal(lang.readLocale({ getItem() { throw new Error('disabled'); } }), 'uz-Latn');
});
test('translations do not transliterate replacement values containing patient data', () => {
  assert.equal(typeof lang.translate, 'function');
  const value = lang.translate('greeting', 'uz-Cyrl', { name: 'Shahnoza O‘ktamova' });
  assert.ok(value.includes('Shahnoza O‘ktamova'));
  assert.equal(lang.translate('nav.doctor', 'uz-New'), 'Şifokor kabineti');
  assert.equal(lang.translate('nav.doctor', 'ru'), 'Кабинет врача');
});
test('Uzbek dates use readable month names and Tashkent calendar dates', () => {
  assert.equal(typeof lang.formatDate, 'function', 'Localized dates must have readable month names');
  assert.equal(lang.formatDate('2026-12-21T20:00:00Z', 'uz-Latn'), '22-dekabr, 2026');
  assert.equal(lang.formatDate('2026-12-21', 'uz-Cyrl'), '21-декабр, 2026');
  assert.equal(lang.formatDate('2026-12-21', 'uz-New'), '21-dekabr, 2026');
});
test('file format names stay readable in the Cyrillic interface', () => {
  assert.ok(lang.translate('export_csv','uz-Cyrl').includes('CSV'));
});
