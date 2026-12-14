// v1.0 – 2026-12-14: Final Kampı – Kitap / vize PDF çözümleyici (yapay zekasız, tamamen cihaz üzerinde)
(function(root){
"use strict";

/* ================= Genel yardımcılar ================= */
const lc = s => String(s).toLocaleLowerCase('tr');
const uc = s => String(s).toLocaleUpperCase('tr');
const clean = s => String(s).replace(/ /g,' ').replace(/[ \t]+/g,' ').trim();
const norm = s => lc(s).replace(/[^a-zçğıöşü0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function hash(s){ let h=2166136261; for (let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36); }
const STOP = new Set(('ve veya ile bir bu şu o da de ki mi mı mu mü için gibi olan olarak daha en çok az her hem ise ama fakat ancak çünkü kadar sonra önce göre karşı arasında üzerinde içinde diğer bazı tüm bütün aynı ya yani böyle şöyle nasıl neden niçin hangi hangisi aşağıdakilerden aşağıdaki yukarıdaki olup olur olması olduğu olmak olan edilir edilen eden etmek etmektedir yapılır yapılan ifade belirli çeşitli ilgili ayrıca dolayı bunun bunlar bunların bu nedenle böylece şeklinde sadece özellikle genellikle ise de da dır dir dur dür tır tir tur tür değil değildir vardır yoktur'.split(' ')));
const stem = w => w.length > 5 ? w.slice(0,5) : w;           // Türkçe için kök yaklaşımı (ilk 5 harf)
function toks(s){ return norm(s).split(' ').filter(w => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)).map(stem); }
function splitSent(t){
  t = t.replace(/\b(vb|vs|Dr|Prof|Doç|örn|Örn|bkz|Bkz|yy|ör|Ör|s|St|No|Yrd|Öğr|Üyesi)\.\s/g, (m,a)=>a+'§ ');
  return t.split(/(?<=[.!?…])\s+(?=[A-ZÇĞİÖŞÜ0-9“"'(•·-])/).map(x => x.replace(/§/g,'.').trim()).filter(Boolean);
}
const noCite = s => s.replace(/\s*\((?:[^()]*?(?:19|20)\d{2}[a-z]?(?:[,;:][^()]*)?)\)/g,'').replace(/\s+([.,;:])/g,'$1').trim();
const cut = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n-1) > n*0.6 ? s.lastIndexOf(' ', n-1) : n-1) + '…';
const PALET = ['#2563eb','#7c3aed','#0d9488','#db2777','#ea580c','#16a34a','#0891b2','#9333ea','#c2410c','#4f46e5'];
const DEF_RE = /(denir|denilir|denmektedir|adı verilir|adı verilmektedir|olarak tanımlan|olarak ifade edil|olarak adlandırıl|olarak bilin|anlamına gel|ifade etmektedir|ifade eder|şeklinde tanımlan)/i;
const JUNK = /[þ]|(^|\s)F[A-ZÇĞİÖŞÜ][a-zçğıöşü]/;
const tidy = s => s.replace(/[ØþÞ§¨•▪●◦]\s*/g,'').replace(/^\s*(?:[-–]|\d{1,2}\s*[-–)])\s+/,'').replace(/([a-zçğıöşü)])([.:;])([A-ZÇĞİÖŞÜ])/g,'$1$2 $3').replace(/\s+/g,' ').trim();

/* ================= PDF okuma ================= */
// Sayfa sayfa metin parçaları: {s,x,y,size,b,i,w}
async function readPdf(pdfjs, data, onProg){
  const doc = await pdfjs.getDocument({data, disableFontFace:true, isEvalSupported:false, verbosity:0}).promise;
  let meta = {}; try { const m = await doc.getMetadata(); meta = (m && m.info) || {}; } catch(e){}
  const pages = [];
  for (let n=1; n<=doc.numPages; n++){
    const p = await doc.getPage(n);
    const vp = p.getViewport({scale:1});
    const tc = await p.getTextContent();
    await p.getOperatorList();                       // yazı tipi adlarını (kalın/italik) yükler
    const fname = {};
    const items = [];
    for (const it of tc.items){
      if (!it.str || !it.str.trim()) continue;
      if (!(it.fontName in fname)){ let f=null; try { f = p.commonObjs.get(it.fontName); } catch(e){} fname[it.fontName] = (f && f.name) || ''; }
      const fn = fname[it.fontName];
      const size = Math.round(Math.hypot(it.transform[0], it.transform[1])*10)/10;
      items.push({s:it.str, x:it.transform[4], y:it.transform[5], size, w:it.width,
        b: /bold|black|heavy|semibold|demi|kal(?:[ıi]|[^a-z ]{1,2})n|,b$/i.test(fn), i: /italic|oblique|italik/i.test(fn)});
    }
    pages.push({n, w:vp.width, h:vp.height, items});
    p.cleanup();
    if (onProg) onProg(n, doc.numPages);
  }
  try { doc.destroy(); } catch(e){}
  return {meta, pages};
}
// Parçaları satırlara topla. cols=true ise sayfa iki sütun olarak okunur.
function linesOf(page, cols){
  const mid = page.w/2;
  const groups = cols ? [page.items.filter(i=>i.x < mid-5), page.items.filter(i=>i.x >= mid-5)] : [page.items];
  const out = [];
  groups.forEach((items, col) => {
    const sorted = items.slice().sort((a,b) => (b.y-a.y) || (a.x-b.x));
    let cur = null;
    for (const it of sorted){
      if (cur && Math.abs(cur.y - it.y) < Math.max(2, it.size*0.45)) cur.sp.push(it);
      else { cur = {y:it.y, sp:[it]}; out.push(cur); cur.col = col; }
    }
  });
  return out.map(l => {
    l.sp.sort((a,b)=>a.x-b.x);
    let t = '', lastEnd = null;
    l.sp.forEach(s => { if (lastEnd !== null && s.x - lastEnd > s.size*0.18 && !/\s$/.test(t) && !/^\s/.test(s.s)) t += ' '; t += s.s; lastEnd = s.x + s.w; });
    let size=0, bc=0, n=0; l.sp.forEach(s => { const k = s.s.trim().length; n += k; bc += s.b ? k : 0; size = Math.max(size, s.size); });
    return {t:clean(t), y:l.y, x:l.sp[0].x, size, bold: n ? bc/n > 0.6 : false, sp:l.sp, col:l.col, page:page.n};
  }).filter(l => l.t);
}
function bodySize(lines){
  const c = {}; lines.forEach(l => { const k = l.size; c[k] = (c[k]||0) + l.t.length; });
  return +Object.keys(c).sort((a,b)=>c[b]-c[a])[0] || 11;
}

/* ================= Kitap (AUZEF şablonu + genel yöntem) ================= */
const SEC = [
  ['birlikte', /^birlikte düşünelim/i], ['baslamadan', /^başlamadan önce/i], ['kazanim', /^kazanımlar/i],
  ['ozlu', /^özlü söz/i], ['ozet', /^(bölüm|ünite) özeti|^özet$/i], ['kaynak', /^kaynakça|^kaynaklar/i],
  ['sorular', /^(ünite|bölüm) soruları|^değerlendirme soruları|^kendimizi sınayalım/i], ['giris', /^giriş$/i],
  ['anahtar', /^anahtar kavramlar/i]
];
function secKind(t){ for (const s of SEC) if (s[1].test(t)) return s[0]; return null; }

function parseBook(pdf, fileName){
  const pages = pdf.pages.map(p => linesOf(p, false));
  const all = [].concat(...pages);
  const body = bodySize(all);
  const big = s => s > body*1.12;

  /* --- kapak --- */
  const cover = pages[0] || [];
  const sizes = [...new Set(cover.filter(l=>big(l.size)).map(l=>l.size))].sort((a,b)=>b-a);
  const coverTxt = cover.map(l=>l.t).join(' ');
  let title = '', authors = [], kurum = '';
  if (/üniversite/i.test(coverTxt)) kurum = cover.filter(l => l.size === sizes[0]).map(l=>l.t).join(' · ');
  const s2 = kurum && sizes.length > 1 ? sizes[1] : sizes[0];
  const tl = cover.filter(l => l.size === s2);
  if (tl.length){ title = tl[0].t; authors = tl.slice(1).map(l=>l.t); }
  if (!kurum && sizes.length > 1) authors = authors.concat(cover.filter(l => l.size === sizes[1]).map(l=>l.t));
  const mt = clean((pdf.meta.Title||'').replace(/^ders\s*:\s*/i,'').replace(/\s*-\s*e-?kitap\s*$/i,''));
  if (!title || title.length < 3 || /üniversite|fakülte/i.test(title)) title = mt || clean(String(fileName||'Yeni ders').replace(/\.pdf$/i,'').replace(/^ders\s*_\s*/i,'').replace(/\s*-\s*e-?kitap$/i,''));
  const author = [...new Set(authors.join(' ').split(',').map(clean).filter(a => a.length > 3))].join(', ');
  const titleNice = /[a-zçğıöşü]/.test(title) ? title : title.split(' ').map(w => w.length > 2 && !/^(ve|ile|için)$/i.test(lc(w)) ? uc(w[0]) + lc(w.slice(1)) : lc(w)).join(' ');

  /* --- içindekiler --- */
  let tocPage = pages.findIndex(ls => ls.some(l => /^i̇?çindekiler$/i.test(lc(l.t)) || /^İÇİNDEKİLER$/.test(l.t)));
  const toc = [];
  if (tocPage >= 0){
    pages[tocPage].forEach(l => {
      const m = l.t.match(/^(\d{1,2})[.)]\s*(.+?)(?:\s*\.{2,}\s*\d+)?$/);
      if (m && +m[1] === toc.length+1) toc.push({n:+m[1], t:clean(m[2])});
      else if (toc.length && !/^i̇?çindekiler$/i.test(lc(l.t)) && !/^\d+$/.test(l.t) && l.size === pages[tocPage].find(x=>/^\d/.test(x.t))?.size) toc[toc.length-1].t += ' ' + l.t;
    });
  }

  /* --- başlık seviyeleri --- */
  const hs = [...new Set(all.filter(l => big(l.size) && l.page > 1).map(l => l.size))].sort((a,b)=>b-a);
  const unitLines = all.filter(l => l.page > (tocPage >= 0 ? tocPage+1 : 1) && big(l.size) && /^\d{1,2}\.\s+\S/.test(l.t) && !/^\d+\.\d/.test(l.t));
  let H1 = unitLines.length ? Math.max(...unitLines.map(l=>l.size)) : hs[0];

  /* --- içerik akışı --- */
  const units = []; let U = null, sec = null, para = null, lastLine = null, titleCont = false;
  const startPage = tocPage >= 0 ? tocPage+1 : 1;
  function newPara(l){ para = {t:'', page:l.page, bold:[], L:[]}; sec.paras.push(para); }
  for (const l of all){
    if (l.page <= startPage) continue;
    if (l.size < body*0.88) continue;                         // formül/dipnot küçük yazıları
    const k = big(l.size) ? secKind(l.t) : null;
    if (l.size >= H1-0.2 && big(l.size)){
      const m = l.t.match(/^(\d{1,2})\.\s+(.+)/);
      if (m && !/^\d+\.\d/.test(l.t) && +m[1] === units.length+1){
        U = {n:+m[1], t:clean(m[2]), secs:[], page:l.page}; units.push(U);
        sec = {kind:'giris', name:'', paras:[]}; U.secs.push(sec); para = null; titleCont = true; lastLine = l; continue;
      }
      if (U && titleCont && !k){ U.t += ' ' + l.t; lastLine = l; continue; }
    }
    if (!U) continue;
    if (big(l.size) && l.bold !== false && (k || /^\d+(\.\d+)+\.?\s+\S/.test(l.t) || l.size >= (hs[1]||H1)-0.2)){
      titleCont = false;
      sec = {kind: k || 'konu', name: l.t, paras:[], h: (l.size >= (hs[1]||H1)-0.2) ? 2 : 3, page:l.page}; U.secs.push(sec); para = null; lastLine = l; continue;
    }
    titleCont = false;
    // paragraf ayrımı
    const gap = lastLine && lastLine.page === l.page ? lastLine.y - l.y : 0;
    const bullet = /^[·•▪●◦\-–]\s|^\d{1,2}[).]\s|^[a-zçğıöşü]\)\s/i.test(l.t);
    const prevEnd = para && /[.!?:;]$/.test(para.t);
    if (!para || bullet || gap > l.size*1.6 || (lastLine && lastLine.page !== l.page && prevEnd && /^[A-ZÇĞİÖŞÜ]/.test(l.t))) newPara(l);
    para.t += (para.t && !para.t.endsWith('-') ? ' ' : '') + l.t; para.L.push(l.t);
    // kalın ifadeler (terim adayları)
    if (!l.bold || l.t.length < 70){
      let run = '';
      l.sp.forEach(s => { if (s.b && Math.abs(s.size - body) < 0.6) run += s.s; else { if (run.trim()) para.bold.push(run); run = ''; } });
      if (run.trim()) para.bold.push(run);
    }
    lastLine = l;
  }
  units.forEach((u,i) => { if (toc[i] && toc[i].t.length >= u.t.length - 2) u.t = toc[i].t; });
  if (!units.length) return parseGeneric(pdf, pages, body, title, author, kurum, fileName);
  return build({title:titleNice, author, kurum, units, fileName});
}

/* --- Ünite soruları (Soru-N / şıklar / Cevap-N) --- */
function parseUnitQuestions(sec){
  const L = []; sec.paras.forEach(p => (p.L || [p.t]).forEach(t => splitQLines(t).forEach(x => L.push(x))));
  const qs = []; let q = null, mode = null;
  for (let line of L){
    let m;
    if ((m = line.match(/^Soru\s*-?\s*(\d+)\s*:?\s*(.*)$/i))){ q = {n:+m[1], q:m[2]||'', o:[], ans:'', loose:[]}; qs.push(q); mode = 'q'; continue; }
    if (!q) continue;
    if ((m = line.match(/^Cevap\s*-?\s*(\d+)\s*:?\s*(.*)$/i))){ mode = 'a'; q.ans = m[2]||''; continue; }
    if (/^\((çoktan seçmeli|doğru\s*\/?\s*yanlış|boşluk doldurma|klasik)\)$/i.test(line)){ mode = 'o'; continue; }
    if ((m = line.match(/^\(([A-E])\)\s*(.*)$/))){ mode = 'o'; q.o.push(m[2]); q.lastLab = true; continue; }
    if (mode === 'q') q.q += ' ' + line;
    else if (mode === 'o') q.loose.push({t:line, after:q.o.length});
    else if (mode === 'a') q.ans += ' ' + line;
  }
  const out = [];
  qs.forEach(q => {
    q.q = clean(q.q); q.ans = clean(q.ans);
    // etiketsiz satırlar: son etiketli şıktan sonra gelenler E şıkkıdır; diğerleri devam satırıdır
    if (!q.o.length){
      // hiç etiket yok (A/B/C yazılmamış): her satır bir şık; küçük harfle başlayan satır öncekinin devamı
      const L = []; q.loose.forEach(x => { if (L.length && (L.length >= 5 || /^[a-zçğıöşü(]/.test(x.t)) && q.loose.length > 5) L[L.length-1] += ' ' + x.t; else L.push(x.t); });
      q.o = L; q.loose = [];
    }
    const tail = q.loose.filter(x => x.after === q.o.length);
    q.loose.filter(x => x.after < q.o.length && x.after > 0).forEach(x => q.o[x.after-1] += ' ' + x.t);
    if (tail.length){
      if (q.o.length < 5){
        // tail tek satırsa E; birden fazlaysa cevapla eşleşmeye göre karar ver
        let e = tail.map(x=>x.t).join(' ');
        if (tail.length > 1){
          const joinD = q.o[q.o.length-1] + ' ' + tail[0].t;
          if (norm(joinD) === norm(q.ans) || norm(tail.slice(1).map(x=>x.t).join(' ')) === norm(q.ans) || tail[0].t.length < 40 && /^[a-zçğıöşü]/.test(tail[0].t)){
            q.o[q.o.length-1] = joinD; e = tail.slice(1).map(x=>x.t).join(' ');
          }
        }
        q.o.push(e);
      } else q.o[4] += ' ' + tail.map(x=>x.t).join(' ');
    }
    q.o = q.o.map(clean).filter(Boolean);
    let a = q.o.findIndex(o => norm(o) === norm(q.ans));
    if (a < 0){ const na = norm(q.ans); a = q.o.findIndex(o => norm(o).startsWith(na) || na.startsWith(norm(o)) && norm(o).length > 3); }
    if (a < 0 && /^[A-E]$/.test(q.ans)) a = 'ABCDE'.indexOf(q.ans);
    if (q.q && q.o.length >= 2 && a >= 0) out.push({q:q.q, o:q.o, a, n:q.n});
  });
  return out;
}
function splitQLines(t){
  // Paragraf metnini işaretçilere göre satırlara böl
  return t.replace(/\s*(Soru\s*-\s*\d+\s*:)/g,'\n$1\n').replace(/\s*(Cevap\s*-\s*\d+\s*:)/g,'\n$1\n')
    .replace(/\s*(\((?:Çoktan Seçmeli|Doğru\s*\/?\s*Yanlış)\))/gi,'\n$1\n').replace(/\s*(\([A-E]\))\s/g,'\n$1 ')
    .split('\n').map(clean).filter(Boolean);
}

/* --- Genel yöntem: şablon bulunamazsa başlıklara / sayfalara göre böl --- */
function parseGeneric(pdf, pages, body, title, author, kurum, fileName){
  const all = [].concat(...pages);
  const hsz = [...new Set(all.filter(l => l.size > body*1.15).map(l=>l.size))].sort((a,b)=>b-a);
  const cand = all.filter(l => l.page > 1 && /^(ünite|bölüm|unit|chapter)\s*\d+|^\d{1,2}\.\s+[A-ZÇĞİÖŞÜ]/i.test(l.t) && l.size > body*1.1);
  let H = cand.length >= 2 ? Math.max(...cand.map(l=>l.size)) : hsz[0];
  const units = []; let U = null, sec = null, para = null, last = null;
  for (const l of all){
    if (l.page <= 1 && (pages.length > 2 || !(l.size >= H-0.2))) continue;
    if (H && l.size >= H-0.2 && l.t.length < 120){
      if (!U || U.secs.some(s => s.paras.length)){ U = {n:units.length+1, t:l.t.replace(/^(ünite|bölüm)\s*\d+\s*[:.-]?\s*/i,'').replace(/^\d{1,2}\.\s*/,'') || ('Bölüm '+(units.length+1)), secs:[]}; units.push(U); }
      else U.t += ' ' + l.t;
      sec = {kind:'konu', name:'', paras:[]}; U.secs.push(sec); para = null; last = l; continue;
    }
    if (!U){ U = {n:1, t:'Bölüm 1', secs:[]}; units.push(U); sec = {kind:'konu', name:'', paras:[]}; U.secs.push(sec); }
    if (l.size > body*1.1 && l.t.length < 100){ const k = secKind(l.t); sec = {kind:k||'konu', name:l.t, paras:[], h:3}; U.secs.push(sec); para = null; last = l; continue; }
    const gap = last && last.page === l.page ? last.y - l.y : 0;
    if (!para || gap > l.size*1.6 || /^[·•▪●\-–]\s/.test(l.t)){ para = {t:'', page:l.page, bold:[]}; sec.paras.push(para); }
    para.t += (para.t ? ' ' : '') + l.t;
    let run=''; l.sp.forEach(s => { if (s.b && Math.abs(s.size-body) < 0.6) run += s.s; else { if (run.trim()) para.bold.push(run); run=''; } }); if (run.trim()) para.bold.push(run);
    last = l;
  }
  // tek dev bölüm çıktıysa ~15 sayfalık parçalara böl
  if (units.length <= 1 && pages.length > 30){
    const per = Math.ceil(pages.length / Math.min(14, Math.ceil(pages.length/15)));
    const src = units[0] ? [].concat(...units[0].secs.map(s=>s.paras)) : [];
    units.length = 0;
    src.forEach(p => { const n = Math.floor((p.page-1)/per); if (!units[n]) units[n] = {n:n+1, t:'Bölüm '+(n+1), secs:[{kind:'konu', name:'', paras:[]}]}; units[n].secs[0].paras.push(p); });
    for (let i=units.length-1;i>=0;i--) if (!units[i]) units.splice(i,1);
    units.forEach((u,i)=>u.n=i+1);
  }
  return build({title, author, kurum, units: units.filter(u => u.secs.some(s=>s.paras.length)), fileName, generic:true});
}

/* ================= Üretim: özet, önemli noktalar, terimler, sorular ================= */
function build(B){
  const cid = 'pdf_' + hash(norm(B.title)).slice(0,7);
  const course = {id:cid, title:B.title, author:B.author || '', kurum:B.kurum || '', color: PALET[parseInt(hash(B.title),36) % PALET.length],
    units:[], questions:[], src:'pdf', file:B.fileName || '', generic:!!B.generic, added:Date.now(), rapor:{}};
  // ünite cümleleri ve belge frekansları
  const U = B.units.map(u => {
    const konu = u.secs.filter(s => ['konu','giris','baslamadan'].includes(s.kind));
    const sents = [];
    konu.forEach(s => s.paras.forEach(p => { if (JUNK.test(p.t)) return; splitSent(tidy(p.t)).forEach(t => { t = noCite(tidy(t)); if (t.length > 25) sents.push({t, page:p.page, sec:s.name, bold:p.bold, tk:toks(t)}); }); }));
    const ozet = u.secs.filter(s => s.kind === 'ozet').map(s => s.paras.map(p => p.t).join(' ')).join(' ');
    return {u, sents, ozet:noCite(tidy(ozet)), get:k => u.secs.filter(s=>s.kind===k)};
  });
  const df = {}; U.forEach(x => { const seen = new Set(); x.sents.forEach(s => s.tk.forEach(w => seen.add(w))); seen.forEach(w => df[w] = (df[w]||0)+1); });
  const N = U.length || 1;
  const idf = w => Math.log(1 + N/(df[w]||1));

  // terimler (önce tüm üniteler için — çeldiriciler için havuz gerekiyor)
  const T = U.map(x => terms(x, idf));
  const pool = [].concat(...T.map((ts,i) => ts.map(t => ({...t, u:i+1}))));

  U.forEach((x, i) => {
    const u = x.u, ts = T[i];
    // özet
    let o = '';
    const oz = splitSent(x.ozet.replace(/[·•▪●]/g,' ').replace(/\s+/g,' '));
    if (oz.length) o = oz.slice(0, 3).join(' ');
    if (!o){ const b = x.get('baslamadan').map(s=>s.paras.map(p=>p.t).join(' ')).join(' '); o = noCite(b); }
    if (!o) o = rank(x.sents, idf, 3).map(s=>s.t).join(' ');
    o = cut(clean(o), 520);
    // önemli noktalar
    const tnames = ts.map(t => t.t);
    const cands = x.sents.map((s, j) => {
      let sc = s.tk.reduce((a,w)=>a+idf(w),0) / Math.sqrt(s.tk.length+1);
      if (DEF_RE.test(s.t)) sc += 2.2;
      if (s.bold && s.bold.length) sc += 1.2;
      if (tnames.some(n => lc(s.t).includes(lc(n)))) sc += 1;
      if (s.t.length < 50 || s.t.length > 300) sc -= 2;
      if (/^(örnek|örneğin|şekil|tablo|kaynak|buraya kadar|bu bölümde|bu ünitede|bu kısımda|aşağıda|yukarıda|şimdi|ancak|fakat)/i.test(s.t)) sc -= 2;
      if (/(şekil|tablo)\s*-?\s*\d/i.test(s.t)) sc -= 1;
      if ((s.t.match(/\d/g)||[]).length > 6) sc -= 2;
      const w = s.t.split(' '); if (w.filter(x => /^[A-ZÇĞİÖŞÜ]/.test(x)).length / w.length > 0.3) sc -= 3;
      if (!/[.!?…]$/.test(s.t)) sc -= 2;
      return {s, sc, j};
    });
    oz.slice(0, 12).forEach((t, j) => { if (t.length > 40 && t.length < 320) cands.push({s:{t, tk:toks(t)}, sc:6 - j*0.3, j:-100+j}); });
    const pts = [];
    cands.sort((a,b)=>b.sc-a.sc).forEach(c => {
      if (pts.length >= 9) return;
      if (pts.some(p => jac(p.s.tk, c.s.tk) > 0.45)) return;
      pts.push(c);
    });
    pts.sort((a,b)=>a.j-b.j);
    const p = pts.map(c => emph(cut(c.s.t, 300), tnames));
    // sınav ipucu
    const bd = x.get('birlikte').map(s => s.paras.map(p=>p.t).join(' ')).join(' ');
    const bq = bd.split(/\s*\d+[).]\s+/).map(clean).filter(t => t.length > 10 && /\?$/.test(t)).slice(0, 2);
    let iP = [];
    if (bq.length) iP.push('Kendini sına: ' + bq.join(' · '));
    if (ts.length) iP.push('Öne çıkan kavramlar: ' + ts.slice(0, 6).map(t=>t.t).join(', ') + ' — tanımlarını ve aralarındaki farkı iyi öğren.');
    course.units.push({n:u.n, t:u.t, o, p, k: ts.map(t => [t.t, t.d]), i: iP.join(' ') || 'Ünite özetini okuyup "Bu üniteden test çöz" ile pekiştir.'});

    // kitap soruları
    let kq = [];
    x.get('sorular').forEach(s => kq = kq.concat(parseUnitQuestions(s)));
    kq.forEach(q => {
      const src = bestSent(x.sents, q.q + ' ' + q.o[q.a], q.o[q.a], idf);
      course.questions.push({id:`${cid}.k${u.n}.${q.n}`, u:u.n, src:'kitap', q:q.q, o:q.o, a:q.a, ex: src ? `📖 Kitaptan (s.${src.page}): ${cut(src.t, 320)}` : ''});
    });
    course.rapor['u'+u.n] = {kitap:kq.length, terim:ts.length};
  });

  // çıkabilecek sorular (terimlerden üretilir)
  U.forEach((x, i) => {
    const ts = T[i]; let made = 0;
    ts.forEach((t, j) => {
      if (made >= 8) return;
      const others = distractors(t, pool, i+1, 4);
      if (others.length < 4) return;
      const blankDef = (d, term) => d.replace(new RegExp(escRe(term), 'gi'), '……');
      if (j % 2 === 0 && t.d.length > 30){
        // tanımdaki boşluğa hangi kavram gelir?
        const q = '“' + cut(blankDef(t.d, t.t), 260) + '” ifadesinde boş bırakılan yere aşağıdakilerden hangisi gelmelidir?';
        if (!/……/.test(q)) return;
        const o = shuffleSeed([t.t].concat(others.map(d=>d.t)), t.t);
        course.questions.push({id:`${cid}.t${x.u.n}.${j}`, u:x.u.n, src:'tahmin', q, o, a:o.indexOf(t.t), ex:`📖 Kitaptan${t.page?` (s.${t.page})`:''}: ${t.d}`});
      } else {
        const defs = [t].concat(others).map(d => cut(blankDef(d.d, d.t), 170));
        if (defs.some(d => d.length < 25) || new Set(defs).size < 5) return;
        const q = `“${t.t}” kavramı aşağıdakilerden hangisi ile açıklanır?`;
        const o = shuffleSeed(defs, t.t);
        course.questions.push({id:`${cid}.t${x.u.n}.${j}`, u:x.u.n, src:'tahmin', q, o, a:o.indexOf(defs[0]), ex:`📖 Kitaptan${t.page?` (s.${t.page})`:''}: ${t.d}`});
      }
      made++;
    });
    course.rapor['u'+x.u.n].tahmin = made;
  });
  course._idx = U.map(x => x.sents.map(s => s.t + '|' + s.page));   // vize eşleştirmesi için (kayıtta sıkıştırılır)
  return course;
}

function terms(x, idf){
  const out = [], seen = new Set();
  const add = (name, page, fromBold) => {
    name = clean(tidy(name).replace(/^[\s:;,.()\-–“"']+|[\s:;,.()\-–”"']+$/g,''));
    if (name.length < 3 || name.length > 55 || name.split(' ').length > 6) return;
    if (/^\d|^(örnek|örneğin|tablo|şekil|kaynak|not|sonuç|soru|cevap|dikkat|bilgi notu|uyarı)\b/i.test(name)) return;
    if (/[.?!]$/.test(name) || !/[a-zçğıöşü]/i.test(name)) return;
    if (/(d[ıiuü]r|t[ıiuü]r|değil\w*|m[ae]z|yor|m[ıi]ş|mal[ıi]|meli|mal[ıi]d[ıi]r|melidir)$/i.test(name) || /\b(değil|olarak|ise|olan)\b/i.test(name)) return;
    const key = norm(name).replace(/ (kavramı|kavramları|tanımı)$/,''); if (seen.has(key) || STOP.has(key)) return;
    // tanım cümlesi
    const st = toks(name), oneWord = name.split(' ').length === 1;
    let best = null, bs = -1;
    x.sents.forEach(s => {
      const L = lc(s.t), exact = L.includes(lc(name)), has = exact || st.length && st.every(w => s.tk.includes(w));
      if (!has) return;
      let sc = exact ? 1 : 0;
      if (DEF_RE.test(s.t)) sc += 3;
      const pos = L.indexOf(lc(name)); if (pos >= 0 && pos < 25) sc += 1.5;
      if (oneWord && !(pos >= 0 && (pos < 3 || DEF_RE.test(s.t) && pos < 40))) return;
      if (/(dır|dir|dur|dür|tır|tir|tur|tür)\.$/.test(s.t)) sc += 0.5;
      if (s.t.length > 260) sc -= 1; if (s.t.length < 45) sc -= 1;
      if (sc > bs){ bs = sc; best = s; }
    });
    if (!best || bs < (fromBold ? 2 : 3)) return;
    if (out.some(o => o.d === cut(best.t, 280))) return;          // aynı tanımı iki terime verme
    seen.add(key);
    out.push({t: /^[a-zçğıöşü]/.test(name) ? uc(name[0]) + name.slice(1) : name, d: cut(best.t, 280), page: best.page, sc: bs + (fromBold ? 1 : 0)});
  };
  x.u.secs.forEach(s => s.paras.forEach(p => (p.bold||[]).forEach(b => b.split(/\s*[;,]\s*(?=[A-ZÇĞİÖŞÜ])/).forEach(n => add(n, p.page, true)))));
  x.u.secs.filter(s => s.kind === 'konu' && s.name).forEach(s => add(s.name.replace(/^\d+(\.\d+)*\.?\s*/,''), s.page, false));
  x.get && x.get('anahtar').forEach(s => s.paras.forEach(p => p.t.split(/[,;•·]/).forEach(n => add(n, p.page, true))));
  if (out.length < 5){
    // kalın yazı yoksa: tanım kalıbının başındaki kelime öbeklerinden
    x.sents.filter(s => DEF_RE.test(s.t)).forEach(s => { const m = s.t.match(/^([A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ'’ -]{2,40}?)(?:,|;| ise| olarak| kavramı)/); if (m) add(m[1], s.page, false); });
  }
  return out.sort((a,b)=>b.sc-a.sc).slice(0, 15);
}
function rank(sents, idf, n){
  return sents.map((s,j) => ({...s, sc: s.tk.reduce((a,w)=>a+idf(w),0)/Math.sqrt(s.tk.length+1) + (DEF_RE.test(s.t)?1:0), j}))
    .sort((a,b)=>b.sc-a.sc).slice(0,n).sort((a,b)=>a.j-b.j);
}
function bestSent(sents, text, answer, idf){
  const tk = new Set(toks(text)), at = toks(answer);
  let best = null, bs = 0;
  sents.forEach(s => { const hasA = at.length && at.every(w => s.tk.includes(w)); if (at.length && at.length <= 4 && !hasA) return;
    let sc = 0; s.tk.forEach(w => { if (tk.has(w)) sc += idf ? idf(w) : 1; }); if (hasA) sc *= 1.6; if (s.t.length > 350) sc *= 0.7; if (sc > bs){ bs = sc; best = s; } });
  return bs >= 2 ? best : null;
}
function jac(a, b){ const A = new Set(a), B = new Set(b); let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return i / (A.size + B.size - i || 1); }
function emph(s, names){ names.forEach(n => { if (n.length > 3) s = s.replace(new RegExp('(^|[^\\wçğıöşüÇĞİÖŞÜ])(' + escRe(n) + ')(?=[^\\wçğıöşüÇĞİÖŞÜ]|$)', 'i'), (m,a,b) => a + uc(b)); }); return s; }
function escRe(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function distractors(t, pool, u, n){
  const L = t.t.split(' ').length, key = norm(t.t);
  const ok = pool.filter(p => norm(p.t) !== key && !lc(p.t).includes(lc(t.t)) && !lc(t.t).includes(lc(p.t)) && !lc(t.d).includes(lc(p.t)));
  const sc = p => (p.u === u ? 3 : Math.max(0, 2 - Math.abs(p.u - u)/3)) - Math.abs(p.t.split(' ').length - L)*0.6 + (parseInt(hash(t.t+p.t),36)%100)/100;
  const res = []; ok.sort((a,b)=>sc(b)-sc(a)).forEach(p => { if (res.length < n && !res.some(r => norm(r.t) === norm(p.t))) res.push(p); });
  return res;
}
function shuffleSeed(arr, seed){ const a = arr.slice(); let h = parseInt(hash(seed),36); for (let i=a.length-1;i>0;i--){ h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = h % (i+1); [a[i],a[j]] = [a[j],a[i]]; } return a; }

/* ================= Vize soru kitapçığı ================= */
function parseVize(pdf, fileName){
  const lines = [].concat(...pdf.pages.map(p => linesOf(p, true)));
  let title = clean(String(pdf.meta.Title||'').split(/\s+-\s+/)[0]);
  if (!title){ const top = (pdf.pages[0] ? linesOf(pdf.pages[0], false) : []).filter(l => l.t.length > 3 && !/^\d/.test(l.t)); top.sort((a,b)=>b.size-a.size); title = top[0] ? top[0].t : ''; }
  const dm = lines.map(l => l.t.match(/(\d{2})[-.](\d{2})[-.](\d{4})/)).find(Boolean);
  const qs = []; let q = null, inOpt = false;
  for (const l of lines){
    let m;
    if ((m = l.t.match(/^(\d{1,3})\.\s*(.*)$/)) && (l.sp[0].b || !q || inOpt) && !/^\d+\.\d/.test(l.t)){
      q = {n:+m[1], q:m[2]||'', o:[], a:-1}; qs.push(q); inOpt = false; continue;
    }
    if (!q) continue;
    if ((m = l.t.match(/^([A-E])\s*\)\s*(.*)$/))){
      inOpt = true; q.o.push(m[2]||'');
      const first = l.sp.find(s => s.s.trim());
      if (first && first.b && /^[A-E]/.test(first.s.trim())) q.a = q.o.length-1;
      continue;
    }
    if (inOpt) q.o[q.o.length-1] += ' ' + l.t; else q.q += ' ' + l.t;
  }
  const out = qs.filter(q => q.o.length >= 4 && q.q.trim()).map(q => ({n:q.n, q:clean(q.q), o:q.o.map(clean), a:q.a}));
  return {title, date: dm ? `${dm[1]}.${dm[2]}.${dm[3]}` : '', file:fileName||'', questions: out, cevapsiz: out.filter(q=>q.a<0).length};
}
// Vize sorularını derse ve ünitelere bağla
function attachVize(course, vz, idx){
  const unitTxt = course.units.map((u, i) => {
    let t = u.t + ' ' + u.o + ' ' + u.p.join(' ') + ' ' + u.k.map(k=>k.join(' ')).join(' ');
    course.questions.filter(q => q.u === u.n).forEach(q => t += ' ' + q.q + ' ' + q.o[q.a]);
    return toks(t);
  });
  const df = {}; unitTxt.forEach(tk => new Set(tk).forEach(w => df[w] = (df[w]||0)+1));
  const N = unitTxt.length;
  const have = new Set(course.questions.map(q => norm(q.q)));
  const haveT = course.questions.map(q => ({t:new Set(toks(q.q)), a:norm(q.o[q.a])}));
  const ovl = (A, B) => { let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return i / (Math.min(A.size, B.size) || 1); };
  const added = [];
  vz.questions.forEach(q => {
    if (q.a < 0 || have.has(norm(q.q))) return;
    const qt = new Set(toks(q.q)), qa = norm(q.o[q.a]); if (haveT.some(h => { const o = ovl(h.t, qt); return o >= 0.75 || o >= 0.5 && h.a === qa; })) return;   // aynı soru (küçük yazım farklarıyla) zaten var
    const tk = toks(q.q + ' ' + q.o[q.a]);
    let bu = 1, bs = -1;
    unitTxt.forEach((ut, i) => { const set = new Set(ut); let sc = 0; tk.forEach(w => { if (set.has(w)) sc += Math.log(1 + N/(df[w]||1)); }); if (sc > bs){ bs = sc; bu = course.units[i].n; } });
    let ex = '';
    const sents = idx && idx[course.units.findIndex(u=>u.n===bu)];
    if (sents){ const S = sents.map(s => { const k = s.lastIndexOf('|'); const t = s.slice(0,k); return {t, page:s.slice(k+1), tk:toks(t)}; }); const b = bestSent(S, q.q + ' ' + q.o[q.a], q.o[q.a]); if (b) ex = `📖 Kitaptan (Ünite ${bu}, s.${b.page}): ${cut(b.t, 320)}`; }
    if (!ex){ const u = course.units.find(u=>u.n===bu); const pts = (u.p||[]).concat(u.k.map(k=>k[0]+': '+k[1])).map(t => ({t, tk:toks(t)})); const b = bestSent(pts, q.q + ' ' + q.o[q.a], q.o[q.a]); if (b) ex = `📖 Ünite ${bu} notlarından: ${b.t}`; }
    const nq = {id:`${course.id}.v${hash(norm(q.q))}`, u:bu, src:'vize', q:q.q, o:q.o, a:q.a, ex};
    if (vz.date) nq.note = `Vize ${vz.date}`;
    added.push(nq); have.add(norm(q.q));
  });
  return added;
}

/* ================= Dışa açılan arayüz ================= */
async function analyze(pdfjs, data, fileName, onProg){
  const pdf = await readPdf(pdfjs, data, onProg);
  const firstTxt = pdf.pages.slice(0,2).map(p => p.items.map(i=>i.s).join(' ')).join(' ');
  const isVize = /cevapl[ıi]|kitapçı[ğg]ı|kitapçık/i.test(String(pdf.meta.Title||'') + ' ' + firstTxt) && pdf.pages.length <= 12
              || pdf.pages.length <= 6 && /aşağıdakilerden hangisi/i.test(firstTxt) && /\bA\s*\)/.test(firstTxt);
  if (isVize) return {type:'vize', vize: parseVize(pdf, fileName)};
  return {type:'kitap', course: parseBook(pdf, fileName)};
}
root.Kitap = {analyze, attachVize, norm, version:'1.0'};
if (typeof module !== 'undefined') module.exports = root.Kitap;
})(typeof window !== 'undefined' ? window : globalThis);
