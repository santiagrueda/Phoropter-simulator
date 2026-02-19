// i18n.js — Internationalization module (fetch-based for browser compatibility)

class I18n {
  constructor() {
    this.lang = localStorage.getItem('phoropter-lang') || 'es';
    this.listeners = [];
    this.translations = { es: null, en: null };
    this.ready = false;
  }

  async load() {
    const base = new URL('.', import.meta.url).href;
    const [es, en] = await Promise.all([
      fetch(base + 'es.json').then(r => r.json()),
      fetch(base + 'en.json').then(r => r.json())
    ]);
    this.translations.es = es;
    this.translations.en = en;
    this.ready = true;
  }

  t(key) {
    if (!this.translations[this.lang]) return key;
    const keys = key.split('.');
    let val = this.translations[this.lang];
    for (const k of keys) {
      if (val && typeof val === 'object' && k in val) {
        val = val[k];
      } else {
        return key;
      }
    }
    return val;
  }

  setLang(lang) {
    this.lang = lang;
    localStorage.setItem('phoropter-lang', lang);
    this.listeners.forEach(fn => fn(lang));
  }

  toggleLang() {
    this.setLang(this.lang === 'es' ? 'en' : 'es');
  }

  onLangChange(fn) {
    this.listeners.push(fn);
  }

  getLang() {
    return this.lang;
  }
}

export const i18n = new I18n();
