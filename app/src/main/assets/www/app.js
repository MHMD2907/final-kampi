// v1.0 – 2026-11-28: Final Kampı uygulama mantığı (notlar, terimler, soru bankası, puanlama, istatistik)
(function(){
"use strict";
const C = window.DERS;
const $ = s => document.querySelector(s);
const app = $('#app'), tabs = $('#tabs');
const LET = 'ABCDE';

/* ---------- kalıcı veri ---------- */
const KEY = 'finalKampi.v1';
let S = {dark:false, instant:true, shuffle:true, ans:{}, hist:[], fdate:{}, known:{}};
try { const r = localStorage.getItem(KEY); if (r) S = Object.assign(S, JSON.parse(r)); } catch(e){}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
document.body.classList.toggle('dark', !!S.dark);

/* ---------- yardımcılar ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const course = id => C.find(c => c.id === id);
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
function vizeCount(c, u){ return c.questions.filter(q => q.src==='vize' && q.u===u).length; }

/* ---------- yönlendirme ---------- */
let stack = [];
function go(v, replace){ if (replace) stack[stack.length-1] = v; else stack.push(v); render(); window.scrollTo(0,0); }
function back(){
  if (stack.length > 1){
    const cur = stack[stack.length-1];
    if (cur.name === 'quiz' && !cur.done && cur.idx > 0 && !confirm('Testten çıkılsın mı? İlerlemen bu test için kaydedilmeyecek.')) return true;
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
  ({home:vHome, course:vCourse, quiz:vQuiz, result:vResult, plan:vPlan, settings:vSettings})[v.name](v, c);
}

/* ---------- ana sayfa ---------- */
function daysLeft(d){ if(!d) return null; const t = new Date(d+'T09:00:00'); return Math.ceil((t - new Date())/86400000); }
function vHome(){
  let tot=0, ok=0, seen=0;
  C.forEach(c => { const s = stat(c); tot+=s.total; ok+=s.ok; seen+=s.seen; });
  const dl = C.map(c => ({c, d:daysLeft(S.fdate[c.id])})).filter(x => x.d !== null && x.d >= 0);
  app.innerHTML = topbar('Final Kampı', 'Sağlık Kurumları İşletmeciliği · Son 2 ders', {right:`<button class="ib" data-act="settings" aria-label="Ayarlar">${ic.gear}</button>`}) + `
  <main class="fade">
    <div class="card hero">
      <p class="big">Hadi bitirelim! 🎓</p>
      <div class="muted">${C.reduce((a,c)=>a+c.questions.length,0)} soru · ${C.reduce((a,c)=>a+c.units.length,0)} ünite özeti · ${C.reduce((a,c)=>a+c.units.reduce((x,u)=>x+u.k.length,0),0)} terim</div>
      <div class="count">
        <div><b>${seen}</b>çözülen</div><div><b>${pct(ok,seen)}%</b>başarı</div>
        ${dl.map(x=>`<div><b>${x.d}</b>gün · ${x.c.id==='ikt'?'İktisat':'Pazarlama'}</div>`).join('') || `<div data-act="settings" style="cursor:pointer"><b>📅</b>sınav tarihi</div>`}
      </div>
    </div>
    <div class="h2">Derslerim</div>
    ${C.map(c => { const s = stat(c); const p = pct(s.ok, s.total); return `
      <div class="card course" style="--cc:${c.color}" data-act="open" data-cid="${c.id}">
        <div class="band"></div>
        <div class="t">${esc(c.title)}</div><div class="muted">${esc(c.author)} · 14 ünite</div>
        <div class="stats">
          <div class="ring" style="--p:${p}"><b>${p}%</b></div>
          <div class="kv"><b>${s.seen}/${s.total}</b>çözülen</div>
          <div class="kv"><b style="color:var(--ok)">${s.ok}</b>doğru</div>
          <div class="kv"><b style="color:var(--bad)">${s.wrong}</b>yanlış</div>
        </div>
        <div class="grid2" style="margin-top:14px">
          <button class="btn sm" style="background:${c.color};width:100%" data-act="quickfinal" data-cid="${c.id}">⚡ Final denemesi</button>
          <button class="btn ghost sm" style="color:${c.color};width:100%" data-act="open" data-cid="${c.id}">📖 Notlara git</button>
        </div>
      </div>`; }).join('')}
    <div class="card mode" data-act="plan"><div class="ic" style="background:#fef3c7">🗺️</div><div style="flex:1"><div class="tt">Final çalışma planı</div><div class="muted">Vizede ne çıktı, finalde neye odaklanmalı?</div></div>${ic.down.replace('M6 9l6 6 6-6','M9 6l6 6-6 6')}</div>
    <div class="foot">İÜ AUZEF ders kitapları ve vize soruları temel alınarak hazırlanmıştır.</div>
  </main>`;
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
  c.units.map(u => { const vc = vizeCount(c,u.n); const s = stat(c,u.n); return `
  <div class="card unit ${v.open[u.n]?'open':''}">
    <div class="hd" data-act="unit" data-u="${u.n}">
      <div class="num">${u.n}</div>
      <div class="tt">${esc(u.t)}<div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap">${vc?`<span class="chip v">Vizede ${vc} soru</span>`:''}<span class="chip">${s.ok}/${s.total} doğru</span></div></div>
      <span class="arr">${ic.down}</span>
    </div>
    <div class="bd">
      <div class="oz">${esc(u.o)}</div>
      <div class="sec">Önemli noktalar</div>
      <ul class="pts">${u.p.map(p=>`<li>${hl(p)}</li>`).join('')}</ul>
      <div class="sec">Sınav terimleri</div>
      ${u.k.map(k=>`<div class="term"><b>${esc(k[0])}:</b> ${esc(k[1])}</div>`).join('')}
      <div class="tip">🎯<div><b>Sınav ipucu:</b> ${esc(u.i)}</div></div>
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
    ['tahmin','🔮','#ccfbf1','Çıkabilecek sorular',`${th} soru · açıklamalı tahmin soruları`],
    ['vize','📝','#fef3c7','Vize sorularım',`${vz} soru · gerçek vize, açıklamalı`],
    ['wrong','❌','#fee2e2','Yanlışlarım',`${wrongN} soru · yanlış yaptıklarını tekrar çöz`],
    ['all','📚','#e0f2fe','Tüm soru bankası',`${c.questions.length} soru · karışık`]
  ];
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
  return `<div class="card"><div class="grid2">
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
  else { pool = shuffle(pool); label='Tüm soru bankası'; }
  if (n) pool = pool.slice(0,n);
  const items = pool.map(q => {
    let order = [0,1,2,3,4];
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
      <div style="display:flex;gap:6px;flex-wrap:wrap">${src}<span class="chip">Ünite ${q.u}${unit?' · '+esc(unit.t):''}</span></div>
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
  save();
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
      <div class="sec">Vizede çıkan üniteler</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${hot.map(u=>`<span class="chip v">Ü${u}: ${vu[u]} soru</span>`).join('')}</div>
      <div class="sec">Vizede hiç sorulmayan (finalde kritik!)</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${cold.map(u=>`<span class="chip t">Ü${u.n} ${esc(u.t)}</span>`).join('')}</div>
      <button class="btn sm" style="margin-top:12px;background:${c.color}" data-act="planstart" data-cid="${c.id}">🎯 Bu ünitelerden deneme çöz</button></div>`; }).join('');
  app.innerHTML = topbar('Final çalışma planı', 'Vize analizine göre öncelikler') + `<main class="fade">
    <div class="card"><div style="font-weight:800;font-size:17px;margin-bottom:6px">7 günlük önerilen akış</div>
      <ol class="plan" style="padding-left:20px;margin:0">
        <li><b>1–2. gün:</b> İktisat Ü8–14 notlarını oku (vizede hiç sorulmadı), her üniteden test çöz.</li>
        <li><b>3–4. gün:</b> Pazarlama Ü8–14 notları + testler (insan ünitesi dışında vizede yoktu).</li>
        <li><b>5. gün:</b> Her iki dersin Ü1–7 notlarını hızlı tekrar et, vize sorularını yeniden çöz.</li>
        <li><b>6. gün:</b> Her dersten 2'şer final denemesi; sonra "Yanlışlarım".</li>
        <li><b>7. gün:</b> Terim kartları + Çıkabilecek sorular + son bir final denemesi.</li>
      </ol>
      <div class="muted" style="margin-top:8px">AUZEF finalleri genellikle tüm üniteleri kapsar; vizede sorulmayan üniteler ağırlık kazanabilir. Kesin kapsamı ders sayfandan kontrol et.</div></div>
    ${sec}
    <div class="card"><div style="font-weight:800;margin-bottom:6px">Sınavda dikkat!</div>
      <ul class="pts"><li>"Hangisi <b>değildir / yanlıştır</b>" sorularında olumsuz ifadeyi kaçırma.</li>
      <li>Kayma soruları: önce hangi eğri, sonra hangi yöne kaydı — fiyat ve miktarı ayrı ayrı yaz.</li>
      <li>Kitabın cevap anahtarında bulunan 8 hata bu uygulamada düzeltildi; düzeltilen soruların altında ℹ️ notu var.</li></ul></div>
  </main>`;
}
function vSettings(){
  app.innerHTML = topbar('Ayarlar') + `<main class="fade">
    <div class="card"><div style="font-weight:750;margin-bottom:6px">📅 Final sınav tarihlerim</div>
      ${C.map(c=>`<div class="toggle"><span>${esc(c.title)}</span><input type="date" data-fd="${c.id}" value="${S.fdate[c.id]||''}"></div>`).join('')}
      <div class="muted">Ana sayfada geri sayım olarak görünür.</div></div>
    <div class="card">
      <div class="toggle"><span>Karanlık tema</span><button class="sw ${S.dark?'on':''}" data-act="dark"></button></div>
      <div class="toggle"><span>Cevabı hemen göster</span><button class="sw ${S.instant?'on':''}" data-act="opt" data-k="instant"></button></div>
      <div class="toggle"><span>Şıkları karıştır</span><button class="sw ${S.shuffle?'on':''}" data-act="opt" data-k="shuffle"></button></div>
    </div>
    <div class="card"><button class="btn ghost" style="color:var(--bad)" data-act="reset">İlerlemeyi sıfırla</button></div>
    <div class="foot">Final Kampı v1.0 · İnternet gerektirmez</div>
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
    case 'pick': { const it = v.items[v.idx]; if (it.pick!==null && S.instant) return; it.pick = +el.dataset.k; render(); break; }
    case 'next': if (v.idx < v.items.length-1){ v.idx++; render(); window.scrollTo(0,0); } else finishQuiz(v); break;
    case 'prev': if (v.idx>0){ v.idx--; render(); } break;
    case 'finish': { const left = v.items.filter(x=>x.pick===null).length; if (!left || confirm(left+' soru boş. Testi bitirmek istiyor musun?')) finishQuiz(v); break; }
    case 'retry': { const wrong = v.items.filter(x=>x.pick!==null && x.order[x.pick]!==x.q.a).map(x=>x.q); stack.pop(); startQuiz(c,'retry',wrong); break; }
    case 'again': stack.pop(); render(); break;
    case 'reset': if (confirm('Tüm çözülen sorular ve istatistikler silinsin mi?')){ S.ans={}; S.hist=[]; S.known={}; save(); render(); } break;
  }
});

go({name:'home'});
})();
