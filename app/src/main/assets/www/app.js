// v1.3 – 2026-12-14: Final Kampı – sınav kutucuğuna dokununca “Sınav takvimim” ekranı
// v1.2 – 2026-12-14: Final Kampı – ana sayfa: sağa-sola kayma düzeltildi, en fazla 2 ders kartı + “Diğer derslerim” listesi
// v1.1 – 2026-12-14: Final Kampı – + kaldığım yer, yer imleri, çalışma ilerlemesi, tur (baştan al), bölüm/ders seçimi, PDF'ten kitap/vize ekleme
// v1.0 – 2026-11-28: Final Kampı uygulama mantığı (notlar, terimler, soru bankası, puanlama, istatistik)
(function(){
"use strict";
const SKI = 'Sağlık Kurumları İşletmeciliği';
const BUILTIN = window.DERS; BUILTIN.forEach(c => { c.bolum = SKI; c.hazir = true; });
let ALL = BUILTIN.slice();   // hazır dersler + PDF'ten eklenen dersler
let C = [];                  // seçili bölümün seçili dersleri
const $ = s => document.querySelector(s);
const app = $('#app'), tabs = $('#tabs');
const LET = 'ABCDE';

/* ---------- kalıcı veri ---------- */
const KEY = 'finalKampi.v1';
let S = {dark:false, instant:true, shuffle:true, ans:{}, hist:[], fdate:{}, known:{},
         bolum:null, dersler:null, bolumler:[], read:{}, marks:{u:{}, q:{}}, last:null, quiz:null, tur:1, turlar:[]};
try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(S, JSON.parse(r)); } catch(e){}
// Mevcut kullanıcı (çözülmüş sorusu olan): bölüm/ders seçimi otomatik — uygulama eskisi gibi açılır
if (!S.bolum && (Object.keys(S.ans).length || S.hist.length)){ S.bolum = SKI; S.dersler = BUILTIN.map(c => c.id); }
function refresh(){ C = S.bolum ? ALL.filter(c => (S.dersler||[]).includes(c.id)) : []; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
document.body.classList.toggle('dark', !!S.dark);

/* ---------- yardımcılar ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const course = id => ALL.find(c => c.id === id);
const short = c => c.id==='ikt' ? 'İktisat' : c.id==='paz' ? 'Pazarlama' : (c.title.length > 14 ? c.title.split(' ')[0] : c.title);
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const pct = (a,b) => b ? Math.round(a*100/b) : 0;
const NOSHUF = /hepsi|hiçbiri|yukarıdaki/i;
const ic = {
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  moon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/><path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5"/></svg>',
  tag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h6"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
  down:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  search:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>'
};

/* ---------- istatistik ---------- */
function stat(c, unit){
  let qs = c.questions; if (unit) qs = qs.filter(q => q.u === unit);
  let seen=0, ok=0, wrong=0;
  qs.forEach(q => { const a = S.ans[q.id]; if (a){ seen++; if (a.last) ok++; else wrong++; } });
  return {total:qs.length, seen, ok, wrong};
}
/* ---------- çalışma ilerlemesi (okundu + terimler + sorular) ---------- */
function uProg(c, u){
  const r = S.read[c.id+':'+u.n] ? 1 : 0;
  const s = stat(c, u.n), q = s.total ? s.seen / s.total : 1;
  const kn = u.k.length ? u.k.filter(k => S.known[c.id+':'+k[0]]).length : 0, k = u.k.length ? kn / u.k.length : 1;
  const p = Math.round((r + q + k) / 3 * 100);
  return {p, done: p === 100, read: !!r, seen: s.seen, total: s.total, kn, kt: u.k.length};
}
function cProg(c){ const L = c.units.map(u => uProg(c, u)); return {p: L.length ? Math.round(L.reduce((a,x)=>a+x.p,0)/L.length) : 0, done: L.filter(x=>x.done).length, n: L.length}; }
function allProg(){ return C.length ? Math.round(C.reduce((a,c)=>a+cProg(c).p,0)/C.length) : 0; }
function progBar(p, col){ return `<div class="tr" style="height:8px;border-radius:6px;background:var(--line);overflow:hidden;margin-top:6px"><i style="display:block;height:100%;width:${p}%;background:${col||'var(--ok)'}"></i></div>`; }
// Yeni tur: seçilen derslerin okundu/terim/soru işaretlerini sıfırla, geçmişi arşivle
function newTur(cids, label){
  const rec = {tur:S.tur, t:Date.now(), label: label || ('Tur ' + S.tur), d: cids.map(id => { const c = course(id); if (!c) return null; const s = stat(c), p = cProg(c); return {cid:id, title:c.title, p:p.p, ok:s.ok, seen:s.seen, total:s.total}; }).filter(Boolean)};
  S.turlar.push(rec);
  cids.forEach(id => {
    const c = course(id); if (!c) return;
    Object.keys(S.read).forEach(k => { if (k.startsWith(id+':')) delete S.read[k]; });
    Object.keys(S.known).forEach(k => { if (k.startsWith(id+':')) delete S.known[k]; });
    c.questions.forEach(q => { delete S.ans[q.id]; });
    if (S.quiz && S.quiz.cid === id) S.quiz = null;
  });
  if (!label) S.tur++;
  save();
}
function vizeCount(c, u){ return c.questions.filter(q => q.src==='vize' && q.u===u).length; }

/* ---------- yönlendirme ---------- */
let stack = [];
function go(v, replace){ if (replace) stack[stack.length-1] = v; else stack.push(v); render(); window.scrollTo(0,0); }
function back(){
  if (stack.length > 1){
    const cur = stack[stack.length-1];
    if (cur.name === 'quiz' && !cur.done) saveQuiz(cur);   // yarım test saklanır, ana sayfadan devam edilir
    stack.pop(); render(); return true;
  }
  return false;
}
window.appBack = back; // Android geri tuşu için
window.addEventListener('popstate', () => { if (back()) history.pushState({}, ''); });
history.pushState({}, '');

function topbar(title, sub, opts){
  opts = opts || {};
  const left = stack.length > 1 ? `<button class="ib" data-act="back" aria-label="Geri">${ic.back}</button>` : `<img class="logo" src="logo.svg" alt="">`;
  const right = opts.right || `<button class="ib" data-act="dark" aria-label="Tema">${ic.moon}</button>`;
  return `<header class="top"><div class="row">${left}<div style="flex:1;min-width:0"><h1>${esc(title)}</h1>${sub?`<div class="sub">${esc(sub)}</div>`:''}</div>${right}</div></header>`;
}

function render(){
  const v = stack[stack.length-1];
  const c = v.cid ? course(v.cid) : null;
  document.documentElement.style.setProperty('--c', c ? c.color : '#2563eb');
  tabs.style.display = (v.name === 'course') ? 'flex' : 'none';
  ({home:vHome, exams:vExams, course:vCourse, quiz:vQuiz, result:vResult, plan:vPlan, settings:vSettings, setup:vSetup, books:vBooks, marks:vMarks})[v.name](v, c);
  if (v.name === 'course' && c){ S.last = {cid:c.id, tab:v.tab, u: Object.keys(v.open||{}).filter(k=>v.open[k]).map(Number).pop() || null, y: S.last && S.last.cid===c.id && S.last.tab===v.tab ? S.last.y : 0, t:Date.now()}; save(); }
}

/* ---------- ana sayfa ---------- */
function daysLeft(d){ if(!d) return null; const t = new Date(d+'T09:00:00'); return Math.ceil((t - new Date())/86400000); }
function vHome(v){
  if (!S.bolum){ go({name:'setup', step:1}, true); return; }
  let tot=0, ok=0, seen=0;
  C.forEach(c => { const s = stat(c); tot+=s.total; ok+=s.ok; seen+=s.seen; });
  const dl = C.map(c => ({c, d:daysLeft(S.fdate[c.id])})).filter(x => x.d !== null && x.d >= 0).sort((a,b)=>a.d-b.d);
  const near = dl[0], nearN = dl.filter(x => near && x.d === near.d).length;
  // ders sırası: son çalışılan → sınavı en yakın → kalanlar; ilk 2 ders büyük kart, diğerleri kısa listede
  const lastId = (S.quiz && S.quiz.cid) || (S.last && S.last.cid);
  const dOf = c => { const d = daysLeft(S.fdate[c.id]); return d === null || d < 0 ? 9999 : d; };
  const ord = C.slice().sort((a,b) => (b.id===lastId) - (a.id===lastId) || dOf(a) - dOf(b) || C.indexOf(a) - C.indexOf(b));
  const top = ord.slice(0, 2), rest = ord.slice(2);
  const ap = allProg(), allDone = C.length && C.every(c => cProg(c).p === 100);
  const hasBuiltin = C.some(c => c.hazir);
  // kaldığın yer
  let resume = '';
  const lq = S.quiz && course(S.quiz.cid), lc = S.last && course(S.last.cid);
  if (lq){ const n = S.quiz.items.filter(x=>x.pick!==null).length; resume += `<div class="card mode" data-act="resumequiz" style="border-left:5px solid ${lq.color}"><div class="ic" style="background:#fef3c7">⏸️</div><div style="flex:1"><div class="tt">Yarım test: ${esc(S.quiz.label)}</div><div class="muted">${esc(lq.title)} · ${n}/${S.quiz.items.length} cevaplandı · soru ${S.quiz.idx+1}'den devam</div></div><span class="chip" style="background:${lq.color};color:#fff">Devam</span></div>`; }
  if (lc && C.includes(lc)){ const un = S.last.u && lc.units.find(u=>u.n===S.last.u); resume += `<div class="card mode" data-act="resume" style="border-left:5px solid ${lc.color}"><div class="ic" style="background:#dbeafe">📍</div><div style="flex:1"><div class="tt">Kaldığın yer</div><div class="muted">${esc(short(lc))} › ${({notes:'Notlar',terms:'Terimler',quiz:'Sorular',stats:'İstatistik'})[S.last.tab]||'Notlar'}${un?` › Ünite ${un.n}: ${esc(un.t)}`:''}</div></div><span class="chip" style="background:${lc.color};color:#fff">Devam</span></div>`; }
  const nm = Object.keys(S.marks.u).filter(k => C.some(c => k.startsWith(c.id+':'))).length + Object.keys(S.marks.q).filter(id => C.some(c => id.startsWith(c.id))).length;
  app.innerHTML = topbar('Final Kampı', `${S.bolum} · ${C.length} ders`, {right:`<button class="ib" data-act="settings" aria-label="Ayarlar">${ic.gear}</button>`}) + `
  <main class="fade">
    <div class="card hero">
      <p class="big">${allDone ? 'Tebrikler, hepsi bitti! 🏆' : 'Hadi bitirelim! 🎓'}</p>
      <div class="muted">${C.reduce((a,c)=>a+c.questions.length,0)} soru · ${C.reduce((a,c)=>a+c.units.length,0)} ünite özeti · ${C.reduce((a,c)=>a+c.units.reduce((x,u)=>x+u.k.length,0),0)} terim${S.tur>1?` · ${S.tur}. tur`:''}</div>
      <div class="count">
        <div><b>${ap}%</b>çalışıldı</div><div><b>${seen}</b>çözülen</div><div><b>${pct(ok,seen)}%</b>başarı</div>
        ${near ? `<div data-act="exams" style="cursor:pointer"><b>${near.d}</b>gün · ${nearN > 1 ? nearN + ' sınav' : esc(short(near.c))}</div>` : (C.length ? `<div data-act="settings" style="cursor:pointer"><b>📅</b>sınav tarihi</div>` : '')}
      </div>
    </div>
    ${allDone ? `<div class="card" style="text-align:center"><div style="font-weight:800;font-size:17px">🎉 Tüm derslerin tüm ünitelerini tamamladın!</div><div class="muted" style="margin:6px 0 12px">Notlar okundu, tüm terimler biliniyor, tüm sorular çözüldü. İstersen yeni bir turla baştan al — bu turun sonuçları İstatistik'te saklanır.</div><button class="btn" data-act="newtur">🔁 ${S.tur+1}. turu başlat (baştan al)</button></div>` : ''}
    ${resume}
    ${nm ? `<div class="card mode" data-act="marks"><div class="ic" style="background:#fce7f3">🔖</div><div style="flex:1"><div class="tt">İşaretlerim</div><div class="muted">${nm} işaretli ünite / soru</div></div></div>` : ''}
    <div class="h2">Derslerim</div>
    ${C.length ? '' : `<div class="card"><div class="empty" style="margin-bottom:10px">Bu bölüm için seçili ders yok.</div><button class="btn" data-act="books">📚 Ders kitabı PDF'i ekle</button><button class="btn ghost" style="margin-top:8px" data-act="setup">Bölüm / ders seç</button></div>`}
    ${top.map(c => { const s = stat(c); const p = pct(s.ok, s.total); const cp = cProg(c); return `
      <div class="card course" style="--cc:${c.color}" data-act="open" data-cid="${c.id}">
        <div class="band"></div>
        <div class="t">${esc(c.title)}</div><div class="muted">${esc(c.author.length > 60 ? c.author.slice(0,58)+'…' : c.author)} · ${c.units.length} ünite</div>
        <div class="stats">
          <div class="ring" style="--p:${p}"><b>${p}%</b></div>
          <div class="kv"><b>${s.seen}/${s.total}</b>çözülen</div>
          <div class="kv"><b style="color:var(--ok)">${s.ok}</b>doğru</div>
          <div class="kv"><b style="color:var(--bad)">${s.wrong}</b>yanlış</div>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:space-between;font-size:13px;font-weight:650"><span>📚 Çalışma: %${cp.p}</span><span>${cp.done}/${cp.n} ünite tamam${cp.p===100?' ✅':''}</span></div>
        ${progBar(cp.p, c.color)}
        <div class="grid2" style="margin-top:14px">
          <button class="btn sm" style="background:${c.color};width:100%" data-act="quickfinal" data-cid="${c.id}">⚡ Final denemesi</button>
          <button class="btn ghost sm" style="color:${c.color};width:100%" data-act="open" data-cid="${c.id}">📖 Notlara git</button>
        </div>
      </div>`; }).join('')}
    ${rest.length ? `<div class="card" style="padding:0;overflow:hidden">
      <div class="toggle" data-act="morecourses" style="cursor:pointer;padding:14px 16px;margin:0"><span style="font-weight:750">📚 Diğer derslerim (${rest.length})</span><span class="arr" style="transform:rotate(${v && v.more ? 180 : 0}deg);transition:.2s">${ic.down}</span></div>
      ${v && v.more ? rest.map(c => { const cp = cProg(c), s = stat(c), d = daysLeft(S.fdate[c.id]); return `<div class="term" data-act="open" data-cid="${c.id}" style="cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 16px;margin:0;border-top:1px solid var(--line)">
        <span style="width:10px;height:10px;border-radius:50%;background:${c.color};flex:none"></span>
        <span style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.title)}</b><span class="muted" style="font-size:12.5px">📚 %${cp.p} · ${s.seen}/${s.total} soru${d !== null && d >= 0 ? ` · ${d} gün` : ''}</span></span>
        <span style="flex:none;opacity:.5">${ic.down.replace('M6 9l6 6 6-6','M9 6l6 6-6 6')}</span></div>`; }).join('') : ''}
    </div>` : ''}
    ${C.length ? `<div class="card mode" data-act="plan"><div class="ic" style="background:#fef3c7">🗺️</div><div style="flex:1"><div class="tt">Final çalışma planı</div><div class="muted">Vizede ne çıktı, finalde neye odaklanmalı?</div></div>${ic.down.replace('M6 9l6 6 6-6','M9 6l6 6-6 6')}</div>` : ''}
    <div class="foot">${hasBuiltin ? 'İÜ AUZEF ders kitapları ve vize soruları temel alınarak hazırlanmıştır.' : 'Dersler yüklediğin kitap PDF\'lerinden cihazında hazırlanır.'}</div>
  </main>`;
}

/* ---------- sınav takvimim ---------- */
function vExams(){
  const L = C.map(c => ({c, t:S.fdate[c.id], d:daysLeft(S.fdate[c.id])}));
  const up = L.filter(x => x.d !== null && x.d >= 0).sort((a,b) => a.d - b.d);
  const past = L.filter(x => x.d !== null && x.d < 0), none = L.filter(x => x.d === null);
  const fmt = t => new Date(t+'T09:00:00').toLocaleDateString('tr-TR', {day:'numeric', month:'long', weekday:'long'});
  const row = x => { const cp = cProg(x.c); return `<div class="card mode" data-act="open" data-cid="${x.c.id}" style="border-left:5px solid ${x.c.color}">
    <div class="ic" style="background:${x.d!==null&&x.d<=3?'#fee2e2':'#dbeafe'};flex-direction:column;line-height:1.1">${x.d===null?'📅':`<b style="font-size:19px">${x.d}</b><span style="font-size:11px">gün</span>`}</div>
    <div style="flex:1;min-width:0"><div class="tt">${esc(x.c.title)}</div><div class="muted">${x.t ? fmt(x.t) : 'Tarih girilmedi'} · 📚 %${cp.p} çalışıldı</div></div></div>`; };
  app.innerHTML = topbar('Sınav takvimim', up.length ? `En yakın: ${up[0].d} gün sonra` : 'Yaklaşan sınav yok') + `<main class="fade">
    ${up.length ? `<div class="h2">Yaklaşan sınavlar</div>` + up.map(row).join('') : ''}
    ${none.length ? `<div class="h2">Tarihi girilmeyenler</div>` + none.map(row).join('') : ''}
    ${past.length ? `<div class="h2">Geçmiş sınavlar</div>` + past.map(row).join('') : ''}
    <button class="btn" style="margin-top:6px" data-act="settings">📅 Sınav tarihlerini düzenle</button>
  </main>`;
}

/* ---------- bölüm / ders seçimi ---------- */
const BOLUMLER = [SKI, 'Adalet', 'Bankacılık ve Sigortacılık', 'Bilgisayar Programcılığı', 'Büro Yönetimi ve Yönetici Asistanlığı', 'Coğrafya', 'Çalışma Ekonomisi ve Endüstri İlişkileri', 'Çocuk Gelişimi', 'Dış Ticaret', 'Felsefe', 'Halkla İlişkiler ve Tanıtım', 'İktisat', 'İlahiyat', 'İnsan Kaynakları Yönetimi', 'İşletme', 'Laborant ve Veteriner Sağlık', 'Lojistik', 'Medya ve İletişim', 'Muhasebe ve Vergi Uygulamaları', 'Radyo ve Televizyon Programcılığı', 'Siyaset Bilimi ve Kamu Yönetimi', 'Sosyal Hizmet', 'Sosyoloji', 'Tarih', 'Tıbbi Dokümantasyon ve Sekreterlik', 'Turizm ve Otel İşletmeciliği', 'Uluslararası İlişkiler', 'Yaşlı Bakımı'];
function vSetup(v){
  v.step = v.step || 1;
  if (v.step === 1){
    const list = [...new Set([].concat(S.bolum ? [S.bolum] : [], S.bolumler, ALL.map(c=>c.bolum).filter(Boolean), BOLUMLER))];
    const q = lc0(v.q||'');
    const shown = q ? list.filter(b => lc0(b).includes(q)) : list;
    app.innerHTML = topbar('Bölümünü seç', 'Uygulama her açılışta bu bölümle başlar') + `<main class="fade">
      <div class="tip">🎓<div>Okuduğun bölümü seç. Listede yoksa aşağıya yazıp ekleyebilirsin.</div></div>
      <div class="search">${ic.search}<input id="bq" placeholder="Bölüm ara veya yaz…" autocomplete="off"></div>
      <div class="card">${shown.map(b => `<div class="toggle" data-act="pickbolum" data-b="${esc(b)}" style="cursor:pointer"><span>${esc(b)}</span>${b===S.bolum?'<b style="color:var(--ok)">✓</b>':''}</div>`).join('')}
      ${q && !list.some(b => lc0(b) === q) ? `<button class="btn" style="margin-top:10px" data-act="pickbolum" data-b="${esc((v.q||'').trim())}">➕ “${esc((v.q||'').trim())}” bölümünü ekle</button>` : ''}</div>
    </main>`;
    const inp = $('#bq'); if (inp){ inp.value = v.q || ''; inp.oninput = e => { v.q = e.target.value; const pos = e.target.selectionStart; render(); const n=$('#bq'); n.focus(); n.setSelectionRange(pos,pos); }; }
    return;
  }
  const L = ALL.filter(c => c.bolum === v.bolum);
  v.sel = v.sel || Object.fromEntries(L.map(c => [c.id, !S.dersler || S.dersler.includes(c.id) || S.bolum !== v.bolum]));
  app.innerHTML = topbar('Derslerini seç', v.bolum) + `<main class="fade">
    <div class="tip">📚<div>Çalışacağın dersleri işaretle. Yeni ders eklemek için ders kitabının PDF'ini yükleyebilirsin — özet, terimler ve soru bankası otomatik hazırlanır.</div></div>
    <div class="card">${L.length ? L.map(c => `<div class="toggle"><span><b style="color:${c.color}">●</b> ${esc(c.title)}<br><span class="muted">${c.units.length} ünite · ${c.questions.length} soru${c.hazir?'':' · PDF\'ten'}</span></span><button class="sw ${v.sel[c.id]?'on':''}" data-act="pickders" data-cid="${c.id}"></button></div>`).join('') : '<div class="empty">Bu bölüm için henüz ders yok.</div>'}</div>
    <button class="btn ghost" style="margin-bottom:10px" data-act="books">📚 Ders kitabı PDF'i ekle</button>
    <button class="btn" data-act="setupsave">Kaydet ve başla</button>
  </main>`;
}
const lc0 = t => String(t).toLocaleLowerCase('tr').trim();

/* ---------- işaretlerim ---------- */
function vMarks(){
  const us = Object.keys(S.marks.u).map(k => { const i = k.lastIndexOf(':'); const c = course(k.slice(0,i)); const u = c && c.units.find(x=>x.n==k.slice(i+1)); return c && u && C.includes(c) ? {c,u,k} : null; }).filter(Boolean);
  const qs = []; C.forEach(c => c.questions.forEach(q => { if (S.marks.q[q.id]) qs.push({c,q}); }));
  app.innerHTML = topbar('İşaretlerim', `${us.length} ünite · ${qs.length} soru`) + `<main class="fade">
    ${us.length ? `<div class="h2">Üniteler</div>` + us.map(x => `<div class="card mode" data-act="gounit" data-cid="${x.c.id}" data-u="${x.u.n}" style="border-left:5px solid ${x.c.color}"><div class="ic" style="background:#fce7f3">🔖</div><div style="flex:1"><div class="tt">Ünite ${x.u.n}: ${esc(x.u.t)}</div><div class="muted">${esc(x.c.title)}</div></div></div>`).join('') : ''}
    ${qs.length ? `<div class="h2">Sorular</div>` + C.filter(c => qs.some(x=>x.c===c)).map(c => `<button class="btn" style="background:${c.color};margin-bottom:8px" data-act="markquiz" data-cid="${c.id}">🔖 ${esc(short(c))}: işaretli ${qs.filter(x=>x.c===c).length} soruyu çöz</button>`).join('') + qs.map(x => `<div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="chip">${esc(short(x.c))} · Ünite ${x.q.u}</span></div><div style="font-weight:650">${esc(x.q.q)}</div><div class="fb ok" style="margin-top:8px">Doğru: ${esc(x.q.o[x.q.a])}</div><button class="btn ghost sm" style="margin-top:8px" data-act="unmarkq" data-id="${esc(x.q.id)}">İşareti kaldır</button></div>`).join('') : ''}
    ${!us.length && !qs.length ? '<div class="empty">Henüz işaretin yok. Notlarda ünite içindeki 🔖 düğmesi, testte soru üstündeki 🔖 ile işaretleyebilirsin.</div>' : ''}
  </main>`;
}

/* ---------- kitap / vize PDF ekleme ---------- */
function vBooks(v){
  const mine = ALL.filter(c => !c.hazir);
  app.innerHTML = topbar('Kitap ve vize ekle', 'PDF\'ten otomatik hazırlama · internet gerekmez') + `<main class="fade">
    <div class="tip">📄<div><b>Ders kitabı PDF'i</b> (AUZEF e-Kitap vb.): ünite özetleri, önemli noktalar, terimler, kitabın ünite soruları ve çıkabilecek sorular hazırlanır.<br><b>Cevaplı vize kitapçığı PDF'i</b>: sorular ve doğru cevaplar ayıklanıp ilgili derse ve üniteye eklenir.</div></div>
    <input type="file" id="pdfin" accept="application/pdf,.pdf" multiple style="display:none">
    <button class="btn" data-act="pickpdf" ${v.busy?'disabled style="opacity:.6"':''}>➕ PDF seç (kitap veya vize)</button>
    ${v.busy ? `<div class="card" style="margin-top:12px"><div style="font-weight:700">⏳ ${esc(v.busy)}</div>${progBar(v.pp||0, 'var(--c)')}<div class="muted" style="margin-top:6px">Kitap büyükse 1–2 dakika sürebilir, uygulamayı kapatma.</div></div>` : ''}
    ${(v.log||[]).length ? `<div class="card" style="margin-top:12px">${v.log.map(l => `<div class="term">${l}</div>`).join('')}</div>` : ''}
    <div class="h2">Eklediğim dersler</div>
    ${mine.length ? mine.map(c => { const k = c.questions.filter(q=>q.src==='kitap').length, t = c.questions.filter(q=>q.src==='tahmin').length, vz = c.questions.filter(q=>q.src==='vize').length; return `<div class="card" style="border-left:5px solid ${c.color}"><div style="font-weight:750">${esc(c.title)}</div><div class="muted">${esc(c.bolum||'')} · ${c.units.length} ünite · ${k} kitap · ${t} çıkabilecek · ${vz} vize sorusu · ${c.units.reduce((a,u)=>a+u.k.length,0)} terim</div><button class="btn ghost sm" style="margin-top:10px;color:var(--bad)" data-act="delbook" data-cid="${c.id}">Dersi sil</button></div>`; }).join('') : '<div class="empty">Henüz PDF\'ten ders eklemedin.</div>'}
  </main>`;
  const inp = $('#pdfin'); if (inp) inp.onchange = e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) addPdfs(v, files); };
}
async function addPdfs(v, files){
  v.log = []; v.pp = 0;
  const upd = (msg, pp) => { v.busy = msg; if (pp !== undefined) v.pp = pp; if (stack[stack.length-1] === v) render(); };
  try {
    upd('PDF okuyucu hazırlanıyor…');
    const M = await Kitaplik.modul();
    for (const f of files){
      upd(`${f.name} okunuyor…`, 0);
      const data = new Uint8Array(await f.arrayBuffer());
      const r = await M.Kitap.analyze(M.pdfjs, data, f.name, (n, t) => { if (n % 3 === 0 || n === t) upd(`${f.name} · sayfa ${n}/${t}`, Math.round(n*100/t)); });
      if (r.type === 'kitap'){
        const c = r.course, idx = c._idx; delete c._idx;
        if (!c.units.length){ v.log.push(`❌ <b>${esc(f.name)}</b>: ünite yapısı bulunamadı.`); continue; }
        const b = BUILTIN.find(x => M.Kitap.norm(x.title) === M.Kitap.norm(c.title));
        if (b){ v.log.push(`ℹ️ <b>${esc(c.title)}</b> uygulamada zaten hazır ders olarak var; tekrar eklenmedi.`); continue; }
        const old = ALL.find(x => x.id === c.id);
        if (old) c.questions = c.questions.concat(old.questions.filter(q => q.src === 'vize'));   // eski vize soruları korunur
        const sv = stack.find(x => x.name === 'setup' && x.bolum);
        c.bolum = (old && old.bolum) || (sv && sv.bolum) || S.bolum || SKI;
        if (sv && sv.sel) sv.sel[c.id] = true;
        await Kitaplik.kaydet(c); await Kitaplik.idxKaydet(c.id, idx).catch(() => {});   // kaynak cümle dizini (yer yoksa atlanır)
        ALL = ALL.filter(x => x.id !== c.id).concat([c]);
        if (c.bolum === S.bolum && S.dersler && !S.dersler.includes(c.id)) S.dersler.push(c.id);
        const k = c.questions.filter(q=>q.src==='kitap').length, t = c.questions.filter(q=>q.src==='tahmin').length;
        v.log.push(`✅ <b>${esc(c.title)}</b> ${old?'güncellendi':'eklendi'}: ${c.units.length} ünite · ${k} kitap sorusu · ${t} çıkabilecek soru · ${c.units.reduce((a,u)=>a+u.k.length,0)} terim${c.generic?' <span class="muted">(standart şablon bulunamadı, genel yöntemle hazırlandı)</span>':''}`);
      } else {
        const vz = r.vize, nt = M.Kitap.norm(vz.title);
        const c = ALL.find(x => M.Kitap.norm(x.title) === nt) || ALL.find(x => nt && (M.Kitap.norm(x.title).includes(nt) || nt.includes(M.Kitap.norm(x.title))));
        if (!c){ v.log.push(`⚠️ <b>${esc(f.name)}</b>: “${esc(vz.title||'?')}” vize kitapçığı okundu (${vz.questions.length} soru) ama bu derse ait kitap yok. Önce ders kitabının PDF'ini ekle.`); continue; }
        if (!vz.questions.length || vz.cevapsiz === vz.questions.length){ v.log.push(`⚠️ <b>${esc(f.name)}</b>: doğru cevaplar bulunamadı (cevaplı kitapçık olmalı).`); continue; }
        const idx = c.hazir ? null : await Kitaplik.idx(c.id);
        const add = M.Kitap.attachVize(c, vz, idx);
        if (c.hazir){ const ek = (await Kitaplik.ek(c.id)) || []; await Kitaplik.ekKaydet(c.id, ek.concat(add)); }
        else { c.questions = c.questions.concat(add); await Kitaplik.kaydet(c); }
        if (c.hazir) c.questions.push(...add);
        v.log.push(`✅ <b>${esc(c.title)}</b> vize (${esc(vz.date||'')}): ${add.length} yeni soru eklendi${vz.questions.length - add.length ? `, ${vz.questions.length - add.length} soru zaten vardı/cevapsızdı` : ''}.`);
      }
      save();
    }
  } catch(e){ v.log.push('❌ Hata: ' + esc(e && e.message || e)); }
  v.busy = null; refresh(); save(); if (stack[stack.length-1] === v) render();
}

/* ---------- ders ekranı ---------- */
const TABS = [['notes','Notlar',ic.book],['terms','Terimler',ic.tag],['quiz','Sorular',ic.quiz],['stats','İstatistik',ic.chart]];
function vCourse(v, c){
  v.tab = v.tab || 'notes';
  tabs.innerHTML = `<div class="in">${TABS.map(t=>`<button class="${v.tab===t[0]?'on':''}" data-act="tab" data-tab="${t[0]}">${t[2]}${t[1]}</button>`).join('')}</div>`;
  const body = ({notes:tNotes, terms:tTerms, quiz:tQuiz, stats:tStats})[v.tab](v, c);
  app.innerHTML = topbar(c.title, ({notes:'Ünite özetleri',terms:'Terim sözlüğü',quiz:'Soru bankası',stats:'İlerleme'})[v.tab]) + `<main class="fade">${body}</main>`;
  if (v.tab==='terms'){ const inp = $('#tq'); if (inp){ inp.value = v.q || ''; inp.oninput = e => { v.q = e.target.value; const pos = e.target.selectionStart; render(); const n=$('#tq'); n.focus(); n.setSelectionRange(pos,pos);} } }
}

function tNotes(v, c){
  v.open = v.open || {};
  return `<div class="tip">💡<div><b>Nasıl çalışmalı?</b> Önce ünite özetini oku, sonra "Bu üniteden test çöz" ile pekiştir. Sarı rozetli üniteler vizede çıktı.</div></div>` +
  c.units.map(u => { const vc = vizeCount(c,u.n); const s = stat(c,u.n); const pr = uProg(c,u); return `
  <div class="card unit ${v.open[u.n]?'open':''}" id="u${u.n}">
    <div class="hd" data-act="unit" data-u="${u.n}">
      <div class="num">${u.n}</div>
      <div class="tt">${esc(u.t)}<div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap">${vc?`<span class="chip v">Vizede ${vc} soru</span>`:''}<span class="chip">${s.ok}/${s.total} doğru</span>${pr.done?'<span class="chip" style="background:var(--okbg);color:var(--ok)">✅ Tamamlandı</span>':`<span class="chip">📚 %${pr.p}</span>`}${pr.read?'<span class="chip" style="background:var(--okbg);color:var(--ok)">📖 Okundu</span>':''}${S.marks.u[c.id+':'+u.n]?'<span class="chip" style="background:#fce7f3;color:#be185d">🔖</span>':''}</div></div>
      <span class="arr">${ic.down}</span>
    </div>
    <div class="bd">
      <div class="oz">${esc(u.o)}</div>
      <div class="sec">Önemli noktalar</div>
      <ul class="pts">${u.p.map(p=>`<li>${hl(p)}</li>`).join('')}</ul>
      <div class="sec">Sınav terimleri</div>
      ${u.k.map(k=>`<div class="term"><b>${esc(k[0])}:</b> ${esc(k[1])}</div>`).join('')}
      <div class="tip">🎯<div><b>Sınav ipucu:</b> ${esc(u.i)}</div></div>
      <div class="grid2" style="margin-bottom:10px">
        <button class="btn ${pr.read?'':'ghost'} sm" style="width:100%;${pr.read?'background:var(--ok)':''}" data-act="read" data-u="${u.n}">${pr.read?'✅ Okudum':'📖 Okudum olarak işaretle'}</button>
        <button class="btn ghost sm" style="width:100%;${S.marks.u[c.id+':'+u.n]?'color:#be185d':''}" data-act="marku" data-u="${u.n}">🔖 ${S.marks.u[c.id+':'+u.n]?'İşareti kaldır':'Üniteyi işaretle'}</button>
      </div>
      <div class="muted" style="margin:-2px 2px 10px;font-size:12.5px">Ünite tamamlanması: 📖 okundu ${pr.read?'✓':'–'} · 🃏 terim ${pr.kn}/${pr.kt} · ❓ soru ${pr.seen}/${pr.total}</div>
      <button class="btn" data-act="unitquiz" data-u="${u.n}">Bu üniteden test çöz (${s.total} soru)</button>
    </div>
  </div>`; }).join('');
}
// BÜYÜK HARFLİ anahtar kelimeleri vurgula
function hl(t){ return esc(t).replace(/([A-ZÇĞİÖŞÜ]{3,}(?:[ -][A-ZÇĞİÖŞÜ]{2,})*)/g, '<b>$1</b>'); }

function allTerms(c){ const L=[]; c.units.forEach(u => u.k.forEach(k => L.push({t:k[0], d:k[1], u:u.n, ut:u.t}))); return L; }
function tTerms(v, c){
  v.mode = v.mode || 'list';
  const terms = allTerms(c);
  let html = `<div class="seg"><button class="${v.mode==='list'?'on':''}" data-act="tmode" data-m="list">📋 Liste</button><button class="${v.mode==='flash'?'on':''}" data-act="tmode" data-m="flash">🃏 Kartlar</button></div>`;
  if (!terms.length) return html + '<div class="empty">Bu derste terim bulunamadı.</div>';
  if (v.mode === 'flash'){
    v.fi = v.fi || 0; if (!v.order) v.order = shuffle(terms.map((_,i)=>i));
    const t = terms[v.order[v.fi % terms.length]];
    const known = Object.keys(S.known).filter(k => k.startsWith(c.id+':')).length;
    html += `<div class="muted" style="text-align:center">Kart ${v.fi % terms.length + 1}/${terms.length} · Bildiklerim: ${known}</div>
      <div class="flash ${v.flip?'flip':''}" data-act="flip"><div class="fi">
        <div class="fc front"><div style="font-size:13px;opacity:.8;font-weight:600;margin-bottom:10px">Ünite ${t.u} · ${esc(t.ut)}</div>${esc(t.t)}<div style="font-size:13px;opacity:.75;margin-top:14px;font-weight:500">Anlamı için dokun</div></div>
        <div class="fc back"><b style="color:var(--c);margin-bottom:8px">${esc(t.t)}</b>${esc(t.d)}</div>
      </div></div>
      <div class="grid2"><button class="btn ghost" data-act="fnext" data-k="0">🔁 Tekrar et</button><button class="btn" data-act="fnext" data-k="1" data-key="${esc(c.id+':'+t.t)}">✅ Biliyorum</button></div>`;
    return html;
  }
  const q = (v.q||'').trim().toLocaleLowerCase('tr');
  const list = q ? terms.filter(t => (t.t+' '+t.d).toLocaleLowerCase('tr').includes(q)) : terms;
  const mk = s => { if(!q) return esc(s); const i = s.toLocaleLowerCase('tr').indexOf(q); if(i<0) return esc(s); return esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length)); };
  html += `<div class="search">${ic.search}<input id="tq" placeholder="Terim ara (ör. esneklik, Andersen)…" autocomplete="off"></div>
  <div class="muted" style="margin:0 4px 8px">${list.length} terim</div>
  <div class="card">${list.map(t=>`<div class="term"><b>${mk(t.t)}</b> <span class="chip" style="margin-left:4px">Ü${t.u}</span><br>${mk(t.d)}</div>`).join('') || '<div class="empty">Sonuç yok</div>'}</div>`;
  return html;
}

function tQuiz(v, c){
  v.sel = v.sel || {};
  const wrongN = c.questions.filter(q => S.ans[q.id] && !S.ans[q.id].last).length;
  const vz = c.questions.filter(q=>q.src==='vize').length, th = c.questions.filter(q=>q.src==='tahmin').length;
  const modes = [
    ['final','⚡','#dbeafe','Final denemesi','20 soru · tüm ünitelerden karışık · 100 puan'],
    ['second','🎯','#ede9fe','Finale özel: 2. yarı','20 soru · vizede az çıkan ünitelerden ağırlıklı'],
    ['tahmin','🔮','#ccfbf1','Çıkabilecek sorular',`${th} soru · ${c.hazir?'açıklamalı tahmin soruları':'kitaptan üretilen, kaynak cümleli'}`],
    ['vize','📝','#fef3c7','Vize sorularım',`${vz} soru · gerçek vize, açıklamalı`],
    ['wrong','❌','#fee2e2','Yanlışlarım',`${wrongN} soru · yanlış yaptıklarını tekrar çöz`],
    ['all','📚','#e0f2fe','Tüm soru bankası',`${c.questions.length} soru · karışık`]
  ];
  const mk = c.questions.filter(q => S.marks.q[q.id]).length;
  if (mk) modes.splice(5, 0, ['marked','🔖','#fce7f3','İşaretli sorularım',`${mk} soru · işaretlediklerin`]);
  const selU = Object.keys(v.sel).filter(k=>v.sel[k]).map(Number);
  return modes.map(m => `<div class="card mode" data-act="start" data-mode="${m[0]}"><div class="ic" style="background:${m[2]}">${m[1]}</div><div style="flex:1"><div class="tt">${m[3]}</div><div class="muted">${m[4]}</div></div></div>`).join('') + `
  <div class="card">
    <div class="tt" style="font-weight:750">🧩 Ünite seçerek çöz</div>
    <div class="uchk">${c.units.map(u=>`<button class="${v.sel[u.n]?'on':''}" data-act="usel" data-u="${u.n}">${u.n}. ${esc(u.t.length>22?u.t.slice(0,21)+'…':u.t)}</button>`).join('')}</div>
    <button class="btn" ${selU.length?'':'style="opacity:.5"'} data-act="start" data-mode="units">Seçili ünitelerden başla${selU.length?` (${c.questions.filter(q=>selU.includes(q.u)).length} soru)`:''}</button>
  </div>
  <div class="card">
    <div class="toggle"><span>Cevabı hemen göster</span><button class="sw ${S.instant?'on':''}" data-act="opt" data-k="instant"></button></div>
    <div class="toggle"><span>Şıkları karıştır</span><button class="sw ${S.shuffle?'on':''}" data-act="opt" data-k="shuffle"></button></div>
  </div>`;
}

function tStats(v, c){
  const s = stat(c);
  const hist = S.hist.filter(h => h.cid === c.id).slice(-8).reverse();
  const rows = c.units.map(u => { const x = stat(c,u.n); return {u, x, p: x.seen ? pct(x.ok, x.seen) : null}; });
  const weak = rows.filter(r => r.p !== null && r.p < 70).sort((a,b)=>a.p-b.p).slice(0,4);
  const unseen = rows.filter(r => r.x.seen === 0);
  const cp = cProg(c);
  const turs = S.turlar.map(t => ({t, d:t.d.find(x=>x.cid===c.id)})).filter(x=>x.d).reverse();
  const study = `<div class="card"><div style="display:flex;justify-content:space-between;font-weight:750"><span>📚 Çalışma durumu</span><span>%${cp.p} · ${cp.done}/${cp.n} ünite</span></div>${progBar(cp.p, c.color)}
    <div class="muted" style="margin:8px 0 4px;font-size:12.5px">Bir ünite; notu “okudum” işaretlenince, tüm terimleri kartlarda “biliyorum” deyince ve tüm soruları en az bir kez çözünce tamamlanır.</div>
    ${c.units.map(u => { const p = uProg(c,u); return `<div class="term" style="display:flex;justify-content:space-between;gap:8px;align-items:center;cursor:pointer" data-act="gounit" data-cid="${c.id}" data-u="${u.n}"><span style="min-width:0">${p.done?'✅':'⬜'} ${u.n}. ${esc(u.t.length>34?u.t.slice(0,33)+'…':u.t)}<br><span class="muted" style="font-size:12px">📖 ${p.read?'✓':'–'} · 🃏 ${p.kn}/${p.kt} · ❓ ${p.seen}/${p.total}</span></span><b style="color:${p.done?'var(--ok)':'var(--ink)'}">%${p.p}</b></div>`; }).join('')}
    <button class="btn ghost" style="margin-top:12px" data-act="restartcourse">🔁 Bu dersi baştan al</button></div>
    ${turs.length ? `<div class="card"><div class="tt" style="font-weight:750;margin-bottom:6px">Önceki turlar</div>${turs.map(x=>`<div class="term" style="display:flex;justify-content:space-between"><span>${esc(x.t.label)}<br><span class="muted">${new Date(x.t.t).toLocaleDateString('tr-TR',{day:'2-digit',month:'short',year:'numeric'})}</span></span><span style="text-align:right"><b>%${x.d.p}</b> çalışma<br><span class="muted">${x.d.ok}/${x.d.total} doğru</span></span></div>`).join('')}</div>` : ''}`;
  return study + `<div class="card"><div class="grid2">
      <div class="kv"><b>${s.seen}/${s.total}</b>çözülen soru</div>
      <div class="kv"><b>${pct(s.ok,s.seen)}%</b>son cevap başarısı</div>
      <div class="kv"><b style="color:var(--ok)">${s.ok}</b>doğru</div>
      <div class="kv"><b style="color:var(--bad)">${s.wrong}</b>yanlış</div></div></div>
  ${weak.length||unseen.length?`<div class="tip">📌<div><b>Öncelik ver:</b> ${weak.map(r=>`Ü${r.u.n} ${esc(r.u.t)} (%${r.p})`).join(', ')}${weak.length&&unseen.length?' · ':''}${unseen.length?`Hiç çözülmemiş: ${unseen.map(r=>'Ü'+r.u.n).join(', ')}`:''}</div></div>`:''}
  <div class="card bars"><div class="tt" style="font-weight:750;margin-bottom:4px">Ünite başarısı</div>
  ${rows.map(r=>{ const col = r.p===null?'var(--line)':r.p>=70?'var(--ok)':r.p>=50?'var(--warn)':'var(--bad)'; return `<div class="b"><div class="l"><span>${r.u.n}. ${esc(r.u.t)}</span><b>${r.p===null?'—':'%'+r.p}</b></div><div class="tr"><i style="width:${r.p||0}%;background:${col}"></i></div></div>`;}).join('')}</div>
  <div class="card"><div class="tt" style="font-weight:750;margin-bottom:6px">Son testler</div>
  ${hist.length?hist.map(h=>`<div class="term" style="display:flex;justify-content:space-between"><span>${esc(h.label)}<br><span class="muted">${new Date(h.t).toLocaleString('tr-TR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</span></span><b style="color:${h.score>=50?'var(--ok)':'var(--bad)'};font-size:20px">${h.score}</b></div>`).join(''):'<div class="empty">Henüz test çözmedin.</div>'}</div>`;
}

/* ---------- test oturumu ---------- */
function buildQuiz(c, mode, sel){
  let pool = c.questions, n = null, label = '';
  const vizeU = {}; c.questions.forEach(q => { if (q.src==='vize') vizeU[q.u]=(vizeU[q.u]||0)+1; });
  if (mode==='final'){ n=20; label='Final denemesi';
    // her üniteden dengeli seç
    const byU = {}; shuffle(pool).forEach(q => (byU[q.u]=byU[q.u]||[]).push(q));
    const units = shuffle(Object.keys(byU)); const out=[]; let r=0;
    while (out.length < n && r < 10){ units.forEach(u => { if (out.length<n && byU[u][r]) out.push(byU[u][r]); }); r++; }
    pool = out; n = null;
  }
  else if (mode==='second'){ label='Finale özel deneme';
    const w = q => 1/(1+(vizeU[q.u]||0)); // vizede az çıkan ünite → yüksek ağırlık
    pool = shuffle(pool).sort((a,b)=>w(b)-w(a)+ (Math.random()-.5)*0.25).slice(0,20); }
  else if (mode==='vize'){ pool = pool.filter(q=>q.src==='vize'); label='Vize soruları'; }
  else if (mode==='tahmin'){ pool = shuffle(pool.filter(q=>q.src==='tahmin')); label='Çıkabilecek sorular'; }
  else if (mode==='wrong'){ pool = shuffle(pool.filter(q=>S.ans[q.id] && !S.ans[q.id].last)); label='Yanlışlarım'; }
  else if (mode==='units'){ pool = shuffle(pool.filter(q=>sel.includes(q.u))); label = sel.length===1 ? `Ünite ${sel[0]} testi` : `Ünite ${sel.join(', ')} testi`; }
  else if (mode==='retry'){ pool = sel; label='Yanlışları tekrar'; }
  else if (mode==='marked'){ pool = shuffle(pool.filter(q=>S.marks.q[q.id])); label='İşaretli sorular'; }
  else { pool = shuffle(pool); label='Tüm soru bankası'; }
  if (n) pool = pool.slice(0,n);
  const items = pool.map(q => {
    let order = q.o.map((_,i) => i);
    if (S.shuffle && !q.o.some(o => NOSHUF.test(o)) && !/^[IVX]+[\s.,]/.test(q.o[0])) order = shuffle(order);
    return {q, order, pick:null};
  });
  return {name:'quiz', cid:c.id, mode, label, items, idx:0, done:false, t0:Date.now()};
}
function startQuiz(c, mode, sel){
  const s = buildQuiz(c, mode, sel);
  if (!s.items.length){ alert(mode==='wrong' ? 'Harika! Şu an yanlış yaptığın soru yok.' : 'Bu seçimde soru bulunamadı.'); return; }
  go(s);
}
function saveQuiz(v){
  if (!v || v.done) return;
  S.quiz = {cid:v.cid, mode:v.mode, label:v.label, idx:v.idx, t0:v.t0, items: v.items.map(x => ({id:x.q.id, order:x.order, pick:x.pick}))};
  save();
}
function resumeQuiz(){
  const z = S.quiz, c = z && course(z.cid); if (!c) { S.quiz = null; save(); return; }
  const byId = {}; c.questions.forEach(q => byId[q.id] = q);
  const items = z.items.filter(x => byId[x.id]).map(x => ({q:byId[x.id], order:x.order, pick:x.pick}));
  if (!items.length){ S.quiz = null; save(); return; }
  go({name:'quiz', cid:c.id, mode:z.mode, label:z.label, items, idx:Math.min(z.idx, items.length-1), done:false, t0:z.t0});
}
function vQuiz(v, c){
  const it = v.items[v.idx], q = it.q;
  const answered = it.pick !== null;
  const okN = v.items.filter(x=>x.pick!==null && x.order[x.pick]===x.q.a).length;
  const badN = v.items.filter(x=>x.pick!==null && x.order[x.pick]!==x.q.a).length;
  const show = answered && S.instant;
  const src = q.src==='vize'?'<span class="chip v">Vize sorusu</span>':q.src==='tahmin'?'<span class="chip t">Tahmin sorusu</span>':'<span class="chip">Kitap sorusu</span>';
  const unit = c.units.find(u=>u.n===q.u);
  const lastIdx = v.lastIdx; v.lastIdx = v.idx; v.lastIdx2 = lastIdx;
  app.innerHTML = topbar(v.label, c.title, {right:`<button class="ib" data-act="finish" aria-label="Bitir" style="width:auto;padding:0 12px;font-weight:700;font-size:14px">Bitir</button>`}) + `
  <main class="${v.lastIdx2===v.idx?'':'fade'}">
    <div class="score"><span>Soru ${v.idx+1}/${v.items.length}</span><span class="s"><span class="pill ok">✓ ${okN}</span><span class="pill bad">✗ ${badN}</span><span class="pill n">${pct(okN, v.items.length)} puan</span></span></div>
    <div class="qbar"><i style="width:${pct(v.idx+(answered?1:0), v.items.length)}%"></i></div>
    <div class="card">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${src}<span class="chip">Ünite ${q.u}${unit?' · '+esc(unit.t):''}</span><button class="chip" data-act="markq" data-id="${esc(q.id)}" style="margin-left:auto;border:0;cursor:pointer;${S.marks.q[q.id]?'background:#fce7f3;color:#be185d':''}">🔖 ${S.marks.q[q.id]?'İşaretli':'İşaretle'}</button></div>
      <div class="qtext">${esc(q.q)}</div>
      ${it.order.map((oi, k) => {
        let cls = '';
        if (show){ if (oi===q.a) cls='ok'; else if (k===it.pick) cls='bad'; else cls='dim'; }
        else if (answered && k===it.pick) cls='sel';
        return `<button class="opt ${cls}" data-act="pick" data-k="${k}" ${answered&&S.instant?'disabled':''}><span class="L">${LET[k]}</span><span>${esc(q.o[oi])}</span></button>`;
      }).join('')}
      ${show ? `<div class="fb ${it.order[it.pick]===q.a?'ok':'bad'}"><b>${it.order[it.pick]===q.a?'✅ Doğru!':'❌ Yanlış. Doğru cevap: '+LET[it.order.indexOf(q.a)]+') '+esc(q.o[q.a])}</b>
        ${q.ex?`<div class="ex">${esc(q.ex)}</div>`:''}${q.note?`<div class="note">ℹ️ ${esc(q.note)}</div>`:''}</div>` : ''}
    </div>
    <div class="grid2">
      <button class="btn ghost" data-act="prev" ${v.idx===0?'style="opacity:.4"':''}>‹ Önceki</button>
      <button class="btn" data-act="next">${v.idx===v.items.length-1?'Sonucu gör ✓':'Sonraki ›'}</button>
    </div>
  </main>`;
}
function finishQuiz(v){
  const c = course(v.cid);
  const done = v.items.filter(x=>x.pick!==null);
  const ok = done.filter(x=>x.order[x.pick]===x.q.a).length;
  const score = pct(ok, v.items.length);
  done.forEach(x => { const r = x.order[x.pick]===x.q.a; const a = S.ans[x.q.id] || {c:0,w:0}; if (r) a.c++; else a.w++; a.last = r; S.ans[x.q.id] = a; });
  if (done.length) S.hist.push({cid:c.id, label:v.label, score, n:v.items.length, ok, t:Date.now()});
  if (S.hist.length > 200) S.hist = S.hist.slice(-200);
  S.quiz = null; save();
  v.done = true;
  go({name:'result', cid:c.id, items:v.items, score, ok, label:v.label, mode:v.mode}, true);
}
function vResult(v, c){
  const done = v.items.filter(x=>x.pick!==null);
  const wrong = v.items.filter(x=>x.pick!==null && x.order[x.pick]!==x.q.a);
  const blank = v.items.length - done.length;
  const byU = {}; v.items.forEach(x => { const b = byU[x.q.u] = byU[x.q.u] || {n:0, ok:0}; b.n++; if (x.pick!==null && x.order[x.pick]===x.q.a) b.ok++; });
  const msg = v.score>=85?'Mükemmel! Finale hazırsın 🏆':v.score>=70?'Çok iyi! Biraz daha tekrar 💪':v.score>=50?'Geçer not — eksik ünitelere dön 📖':'Notları tekrar okuyup yeniden dene 🔁';
  app.innerHTML = topbar('Test sonucu', v.label) + `
  <main class="fade">
    <div class="card" style="text-align:center">
      <div class="muted">Puanın</div><div class="res-big">${v.score}</div><div style="font-weight:700">${msg}</div>
      <div class="count" style="justify-content:center;color:var(--ink)">
        <div style="background:var(--okbg);color:var(--ok)"><b>${v.ok}</b>doğru</div>
        <div style="background:var(--badbg);color:var(--bad)"><b>${wrong.length}</b>yanlış</div>
        <div style="background:var(--chip);color:var(--c)"><b>${blank}</b>boş</div>
      </div>
    </div>
    <div class="card bars"><div style="font-weight:750">Ünitelere göre</div>
      ${Object.keys(byU).sort((a,b)=>a-b).map(u=>{ const b=byU[u]; const p=pct(b.ok,b.n); const un=c.units.find(x=>x.n==u); return `<div class="b"><div class="l"><span>${u}. ${esc(un?un.t:'')}</span><b>${b.ok}/${b.n}</b></div><div class="tr"><i style="width:${p}%;background:${p>=70?'var(--ok)':p>=50?'var(--warn)':'var(--bad)'}"></i></div></div>`; }).join('')}
    </div>
    ${wrong.length?`<button class="btn" data-act="retry" style="margin-bottom:10px">❌ Yanlışlarımı tekrar çöz (${wrong.length})</button>`:''}
    <button class="btn ghost" data-act="again" style="margin-bottom:14px">🔁 Yeni test</button>
    ${wrong.length?`<div class="h2">Yanlış yaptıkların</div>${wrong.map(x=>`<div class="card"><div class="chip" style="margin-bottom:6px">Ünite ${x.q.u}</div><div style="font-weight:650">${esc(x.q.q)}</div>
      <div class="fb bad" style="margin-top:8px">Senin cevabın: ${esc(x.q.o[x.order[x.pick]])}</div>
      <div class="fb ok">Doğru: ${esc(x.q.o[x.q.a])}${x.q.ex?`<div class="ex">${esc(x.q.ex)}</div>`:''}</div></div>`).join('')}`:''}
  </main>`;
}

/* ---------- plan & ayarlar ---------- */
function vPlan(){
  const sec = C.map(c => {
    const vu = {}; c.questions.filter(q=>q.src==='vize').forEach(q=>vu[q.u]=(vu[q.u]||0)+1);
    const hot = Object.keys(vu).sort((a,b)=>vu[b]-vu[a]);
    const cold = c.units.filter(u=>!vu[u.n]);
    return `<div class="card" style="border-left:6px solid ${c.color}"><div style="font-weight:800;font-size:17px">${esc(c.title)}</div>
      <div class="sec">Vizede çıkan üniteler</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${hot.map(u=>`<span class="chip v">Ü${u}: ${vu[u]} soru</span>`).join('') || '<span class="muted">Vize sorusu eklenmedi</span>'}</div>
      <div class="sec">Vizede hiç sorulmayan (finalde kritik!)</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${cold.map(u=>`<span class="chip t">Ü${u.n} ${esc(u.t)}</span>`).join('')}</div>
      <button class="btn sm" style="margin-top:12px;background:${c.color}" data-act="planstart" data-cid="${c.id}">🎯 Bu ünitelerden deneme çöz</button></div>`; }).join('');
  const ski = C.some(c => c.hazir);
  app.innerHTML = topbar('Final çalışma planı', 'Vize analizine göre öncelikler') + `<main class="fade">
    ${ski ? `<div class="card"><div style="font-weight:800;font-size:17px;margin-bottom:6px">7 günlük önerilen akış</div>
      <ol class="plan" style="padding-left:20px;margin:0">
        <li><b>1–2. gün:</b> İktisat Ü8–14 notlarını oku (vizede hiç sorulmadı), her üniteden test çöz.</li>
        <li><b>3–4. gün:</b> Pazarlama Ü8–14 notları + testler (insan ünitesi dışında vizede yoktu).</li>
        <li><b>5. gün:</b> Her iki dersin Ü1–7 notlarını hızlı tekrar et, vize sorularını yeniden çöz.</li>
        <li><b>6. gün:</b> Her dersten 2'şer final denemesi; sonra "Yanlışlarım".</li>
        <li><b>7. gün:</b> Terim kartları + Çıkabilecek sorular + son bir final denemesi.</li>
      </ol>
      <div class="muted" style="margin-top:8px">AUZEF finalleri genellikle tüm üniteleri kapsar; vizede sorulmayan üniteler ağırlık kazanabilir. Kesin kapsamı ders sayfandan kontrol et.</div></div>` : `<div class="tip">🗺️<div>Önce çalışma durumu %100 olmayan ünitelere odaklan; vize PDF'ini eklediysen vizede hiç sorulmayan üniteler finalde öne çıkabilir.</div></div>`}
    ${sec}
    <div class="card"><div style="font-weight:800;margin-bottom:6px">Sınavda dikkat!</div>
      <ul class="pts"><li>"Hangisi <b>değildir / yanlıştır</b>" sorularında olumsuz ifadeyi kaçırma.</li>
      <li>Kayma soruları: önce hangi eğri, sonra hangi yöne kaydı — fiyat ve miktarı ayrı ayrı yaz.</li>
      ${ski?'<li>Kitabın cevap anahtarında bulunan 8 hata bu uygulamada düzeltildi; düzeltilen soruların altında ℹ️ notu var.</li>':'<li>PDF\'ten eklenen derslerde cevaplar kitabın cevap anahtarından alınır; anahtarda hata olabilir, şüphelendiğin soruyu kaynak cümlesiyle karşılaştır.</li>'}</ul></div>
  </main>`;
}
function vSettings(){
  app.innerHTML = topbar('Ayarlar') + `<main class="fade">
    <div class="card"><div style="font-weight:750;margin-bottom:6px">📅 Final sınav tarihlerim</div>
      ${C.map(c=>`<div class="toggle"><span>${esc(c.title)}</span><input type="date" data-fd="${c.id}" value="${S.fdate[c.id]||''}"></div>`).join('') || '<div class="muted">Seçili ders yok.</div>'}
      <div class="muted">Ana sayfada geri sayım olarak görünür.</div></div>
    <div class="card">
      <div class="toggle"><span>Karanlık tema</span><button class="sw ${S.dark?'on':''}" data-act="dark"></button></div>
      <div class="toggle"><span>Cevabı hemen göster</span><button class="sw ${S.instant?'on':''}" data-act="opt" data-k="instant"></button></div>
      <div class="toggle"><span>Şıkları karıştır</span><button class="sw ${S.shuffle?'on':''}" data-act="opt" data-k="shuffle"></button></div>
    </div>
    <div class="card"><div style="font-weight:750;margin-bottom:8px">🎓 ${esc(S.bolum||'')}</div>
      <button class="btn ghost" style="margin-bottom:8px" data-act="setup">Bölüm / ders seçimini değiştir</button>
      <button class="btn ghost" data-act="books">📚 Kitap ve vize PDF'i ekle</button></div>
    <div class="card"><div style="font-weight:750;margin-bottom:4px">🔁 Baştan al (${S.tur}. tur)</div><div class="muted" style="margin-bottom:10px">Seçili derslerin okundu, terim ve soru işaretleri sıfırlanır; bu turun sonuçları İstatistik'te saklanır.</div>
      <button class="btn ghost" data-act="newtur">Yeni tur başlat</button></div>
    <div class="card"><button class="btn ghost" style="color:var(--bad)" data-act="reset">İlerlemeyi sıfırla</button></div>
    <div class="foot">Final Kampı v1.3 · İnternet gerektirmez</div>
  </main>`;
  document.querySelectorAll('[data-fd]').forEach(el => el.onchange = e => { S.fdate[e.target.dataset.fd] = e.target.value; save(); });
}

/* ---------- olaylar ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, v = stack[stack.length-1], c = v.cid ? course(v.cid) : null;
  switch (a){
    case 'back': back(); break;
    case 'dark': S.dark = !S.dark; document.body.classList.toggle('dark', S.dark); save(); render(); break;
    case 'settings': go({name:'settings'}); break;
    case 'plan': go({name:'plan'}); break;
    case 'open': e.stopPropagation(); go({name:'course', cid:el.dataset.cid, tab:'notes'}); break;
    case 'quickfinal': e.stopPropagation(); startQuiz(course(el.dataset.cid), 'final'); break;
    case 'planstart': { const cc = course(el.dataset.cid); const vu = new Set(cc.questions.filter(q=>q.src==='vize').map(q=>q.u)); startQuiz(cc, 'units', cc.units.filter(u=>!vu.has(u.n)).map(u=>u.n)); break; }
    case 'tab': v.tab = el.dataset.tab; render(); window.scrollTo(0,0); break;
    case 'unit': { const n = +el.dataset.u; v.open = v.open||{}; v.open[n] = !v.open[n]; render(); break; }
    case 'unitquiz': startQuiz(c, 'units', [+el.dataset.u]); break;
    case 'tmode': v.mode = el.dataset.m; v.flip = false; render(); break;
    case 'flip': v.flip = !v.flip; render(); break;
    case 'fnext': if (el.dataset.k==='1' && el.dataset.key){ S.known[el.dataset.key] = 1; save(); } v.fi = (v.fi||0)+1; v.flip = false; render(); break;
    case 'usel': { const n = +el.dataset.u; v.sel[n] = !v.sel[n]; render(); break; }
    case 'opt': S[el.dataset.k] = !S[el.dataset.k]; save(); render(); break;
    case 'start': { const m = el.dataset.mode; if (m==='units'){ const sel = Object.keys(v.sel||{}).filter(k=>v.sel[k]).map(Number); if (!sel.length) return; startQuiz(c,'units',sel); } else startQuiz(c, m); break; }
    case 'pick': { const it = v.items[v.idx]; if (it.pick!==null && S.instant) return; it.pick = +el.dataset.k; saveQuiz(v); render(); break; }
    case 'next': if (v.idx < v.items.length-1){ v.idx++; saveQuiz(v); render(); window.scrollTo(0,0); } else finishQuiz(v); break;
    case 'prev': if (v.idx>0){ v.idx--; saveQuiz(v); render(); } break;
    case 'finish': { const left = v.items.filter(x=>x.pick===null).length; if (!left || confirm(left+' soru boş. Testi bitirmek istiyor musun?')) finishQuiz(v); break; }
    case 'retry': { const wrong = v.items.filter(x=>x.pick!==null && x.order[x.pick]!==x.q.a).map(x=>x.q); stack.pop(); startQuiz(c,'retry',wrong); break; }
    case 'again': stack.pop(); render(); break;
    case 'resume': { const L = S.last, cc = L && course(L.cid); if (!cc) break; const open = {}; if (L.u) open[L.u] = true; const y = L.y||0; go({name:'course', cid:cc.id, tab:L.tab||'notes', open}); setTimeout(() => { if (L.u && L.tab==='notes' && !y){ const e2 = document.getElementById('u'+L.u); if (e2) e2.scrollIntoView(); } else window.scrollTo(0, y); }, 30); break; }
    case 'resumequiz': resumeQuiz(); break;
    case 'gounit': { const n = +el.dataset.u; go({name:'course', cid:el.dataset.cid, tab:'notes', open:{[n]:true}}); setTimeout(() => { const u = document.getElementById('u'+n); if (u) u.scrollIntoView(); }, 30); break; }
    case 'marks': go({name:'marks'}); break;
    case 'exams': go({name:'exams'}); break;
    case 'morecourses': v.more = !v.more; render(); break;
    case 'read': { const k = c.id+':'+el.dataset.u; if (S.read[k]) delete S.read[k]; else S.read[k] = 1; save(); render(); break; }
    case 'marku': { const k = c.id+':'+el.dataset.u; if (S.marks.u[k]) delete S.marks.u[k]; else S.marks.u[k] = Date.now(); save(); render(); break; }
    case 'markq': { const id = el.dataset.id; if (S.marks.q[id]) delete S.marks.q[id]; else S.marks.q[id] = Date.now(); save(); render(); break; }
    case 'unmarkq': delete S.marks.q[el.dataset.id]; save(); render(); break;
    case 'markquiz': startQuiz(course(el.dataset.cid), 'marked'); break;
    case 'newtur': if (confirm(`${S.tur+1}. tur başlatılsın mı? Seçili derslerin okundu, terim ve çözülen soru işaretleri sıfırlanır (sonuçlar İstatistik'te saklanır, işaretlerin kalır).`)){ newTur(C.map(x=>x.id)); stack = [{name:'home'}]; render(); } break;
    case 'restartcourse': if (confirm(`“${c.title}” baştan alınsın mı? Bu dersin okundu, terim ve çözülen soru işaretleri sıfırlanır.`)){ newTur([c.id], 'Ders tekrarı (' + short(c) + ')'); render(); } break;
    case 'setup': go({name:'setup', step:1}); break;
    case 'books': go({name:'books'}); break;
    case 'pickpdf': { const i = $('#pdfin'); if (i && !v.busy) i.click(); break; }
    case 'delbook': { const cc = course(el.dataset.cid); if (cc && confirm(`“${cc.title}” ve bu derse ait tüm sorular cihazdan silinsin mi?`)){ Kitaplik.sil(cc.id).then(() => { ALL = ALL.filter(x => x.id !== cc.id); S.dersler = (S.dersler||[]).filter(x => x !== cc.id); refresh(); save(); render(); }); } break; }
    case 'pickbolum': { const b = el.dataset.b; if (!b) break; if (!BOLUMLER.includes(b) && !S.bolumler.includes(b)) { S.bolumler.push(b); save(); } go({name:'setup', step:2, bolum:b}); break; }
    case 'pickders': v.sel[el.dataset.cid] = !v.sel[el.dataset.cid]; render(); break;
    case 'setupsave': { S.bolum = v.bolum; S.dersler = Object.keys(v.sel).filter(k => v.sel[k]); save(); refresh(); stack = [{name:'home'}]; render(); window.scrollTo(0,0); break; }
    case 'reset': if (confirm('Tüm çözülen sorular ve istatistikler silinsin mi?')){ S.ans={}; S.hist=[]; S.known={}; S.read={}; S.quiz=null; S.last=null; S.turlar=[]; S.tur=1; save(); render(); } break;
  }
});

let scrT = 0;
window.addEventListener('scroll', () => { clearTimeout(scrT); scrT = setTimeout(() => { const v = stack[stack.length-1]; if (v && v.name === 'course' && S.last && S.last.cid === v.cid){ S.last.y = Math.round(window.scrollY); save(); } }, 400); }, {passive:true});
document.addEventListener('visibilitychange', () => { const v = stack[stack.length-1]; if (document.hidden && v && v.name === 'quiz' && !v.done) saveQuiz(v); });

/* ---------- açılış: PDF'ten eklenen dersleri yükle ---------- */
function start(){ refresh(); go({name: S.bolum ? 'home' : 'setup', step:1}); }
if (window.Kitaplik){
  Promise.all([Kitaplik.dersler(), Kitaplik.ekler()]).then(([L, ek]) => {
    ALL = BUILTIN.concat(L.filter(c => c && c.units && c.units.length));
    Object.keys(ek||{}).forEach(id => { const c = BUILTIN.find(x => x.id === id); if (c) c.questions.push(...ek[id].filter(q => !c.questions.some(x => x.id === q.id))); });
  }).catch(() => {}).then(start);
} else start();
})();
