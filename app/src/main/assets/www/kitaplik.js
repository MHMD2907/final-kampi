// v1.0 – 2026-12-14: Final Kampı – yüklenen kitapların cihazda saklanması (IndexedDB) ve PDF modülünün geç yüklenmesi
(function(){
"use strict";
const DB = 'finalKampiKitap', VER = 1;
let dbp = null;
function db(){
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; ['ders','idx','ek'].forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }).catch(e => { noIDB = true; throw e; });
  return dbp;
}
// IndexedDB açılamazsa (eski WebView) localStorage yedeği kullanılır
const LS = {
  key: (st, id) => 'fkk.' + st + '.' + id,
  get: (st, id) => { try { const r = localStorage.getItem(LS.key(st, id)); return r ? JSON.parse(r) : undefined; } catch(e){ return undefined; } },
  put: (st, id, v) => { localStorage.setItem(LS.key(st, id), JSON.stringify(v)); },
  del: (st, id) => { localStorage.removeItem(LS.key(st, id)); },
  all: st => { const o = {}, p = 'fkk.' + st + '.'; for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k.startsWith(p)) try { o[k.slice(p.length)] = JSON.parse(localStorage.getItem(k)); } catch(e){} } return o; }
};
let noIDB = typeof indexedDB === 'undefined';
function txLS(store, mode, fn){
  // fn'e IDB benzeri küçük bir nesne ver
  let out;
  const s = {put:(v, id) => { LS.put(store, id, v); }, delete: id => { LS.del(store, id); }, get: id => { out = LS.get(store, id); }};
  return new Promise(res => { fn(s); res(out); });
}
function tx(store, mode, fn){
  if (noIDB) return txLS(store, mode, fn);
  return db().catch(() => null).then(d => d ? d : Promise.reject('ls')).then(d => new Promise((res, rej) => {
    const t = d.transaction(store, mode), s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  })).catch(e => { if (e === 'ls') return txLS(store, mode, fn); throw e; });
}
function all(store){
  if (noIDB) return Promise.resolve(LS.all(store));
  return db().catch(() => null).then(d => !d ? LS.all(store) : new Promise((res, rej) => {
    const out = {}, t = d.transaction(store, 'readonly'), r = t.objectStore(store).openCursor();
    r.onsuccess = () => { const c = r.result; if (c){ out[c.key] = c.value; c.continue(); } };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  }));
}
let libp = null;
function loadScript(src){ return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src + ' yüklenemedi')); document.head.appendChild(s); }); }
window.Kitaplik = {
  dersler: () => all('ders').then(o => Object.values(o)),
  ekler: () => all('ek'),                                   // hazır derslere eklenen vize soruları {cid:[...]}
  kaydet: c => tx('ders', 'readwrite', s => s.put(c, c.id)),
  sil: id => Promise.all([tx('ders','readwrite', s => s.delete(id)), tx('idx','readwrite', s => s.delete(id)), tx('ek','readwrite', s => s.delete(id))]),
  idxKaydet: (id, v) => tx('idx', 'readwrite', s => s.put(v, id)),
  idx: id => tx('idx', 'readonly', s => s.get(id)),
  ekKaydet: (id, v) => tx('ek', 'readwrite', s => s.put(v, id)),
  ek: id => tx('ek', 'readonly', s => s.get(id)),
  // pdf.js ve çözümleyici yalnızca gerektiğinde yüklenir (açılış hızını etkilemez)
  modul: () => libp || (libp = loadScript('lib/pdf.min.js').then(() => loadScript('lib/pdf.worker.min.js')).then(() => loadScript('kitap.js')).then(() => {
    const p = window.pdfjsLib;
    if (!p) throw new Error('PDF okuyucu bulunamadı');
    p.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    return {pdfjs: p, Kitap: window.Kitap};
  }).catch(e => { libp = null; throw e; }))
};
})();
