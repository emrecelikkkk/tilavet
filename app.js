{
'use strict';
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const ana = $('#ana');
const json = u => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
const kari = d => { d = [...d]; for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; } return d; };
const KURALLAR = TECVID.flatMap(g => g.k), kuralBul = id => KURALLAR.find(k => k[0] === id);
/* SURELER: 114 surenin hepsi, ayetleri yüklenene kadar null. KISA: açılışta hazır gelen 23 kısa sure. */
let SURELER = [], KISA = [], SESLER = [], DIZIN, SAYFA = [], PARCA = [];
const sure = n => SURELER[n - 1];
/* metin paketleri: metin/N.json birkaç sureyi birlikte taşır */
const metin = {};
const yukle = n => { const s = sure(n); if (s.a[0]) return Promise.resolve(s);
  return (metin[s.pk] ||= json(`metin/${s.pk}.json`).then(d => { for (const no in d) sure(+no).a = d[no].map(([m, o, t, r, z]) => ({m, o, t, z, r: Array.from({length: r.length / 3}, (_, i) => [r[i * 3], r[i * 3 + 1], DIZIN.kurallar[r[i * 3 + 2]]])})); })
    .catch(e => { delete metin[s.pk]; throw e; })).then(() => s); };
/* genel ayet sırası (1-6236) ve sayfalar: 0 Fâtiha, 1 Bakara'nın başı */
const genel = (s, a) => sure(s).bas + a;
const ayetBul = g => { let i = 113; while (SURELER[i].bas >= g) i--; return [i + 1, g - SURELER[i].bas]; };
const sayfaBul = g => { let i = 604; while (SAYFA[i] > g) i--; return i; };
const cuzBul = g => { let i = 29; while (DIZIN.cuz[i] > g) i--; return i + 1; };

/* ---------- Kayıt: her anahtar [değer, zaman]; cihazlar arasında en yeni kazanır ---------- */
/* h:1 harf öğrenildi, y:1 harf yazıldı, t:ihfa kural, a:112:3 ayet, x:h:5 yanlış sayısı, g:2026-01-31 günlük çalışma */
const YER = 'tilavet-1';
let kayit = {}, ayar = {renk: 1, okunus: 1, meal: 1, tekrar: 1, hiz: 1, sonSure: 0};
try { const o = JSON.parse(localStorage.getItem(YER)); if (o) { kayit = o.kayit || {}; Object.assign(ayar, o.ayar); } } catch {}
const yerel = () => { try { localStorage.setItem(YER, JSON.stringify({kayit, ayar})); } catch {} };
const al = k => kayit[k] ? kayit[k][0] : 0;
const gun = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function yaz(k, v) {
  kayit[k] = [v, Date.now()];
  if ('hyta'.includes(k[0]) && v) emek();
  yerel(); buluta();
}
function emek() { const k = 'g:' + gun(); kayit[k] = [al(k) + 1, Date.now()]; yerel(); buluta(); }
const say = on => Object.keys(kayit).filter(k => k.startsWith(on) && kayit[k][0]).length;
const birlestir = o => { let d = false; for (const k in o) { const y = o[k], b = kayit[k]; if (!Array.isArray(y)) continue;
  if (!b || (k[0] === 'g' ? y[0] > b[0] : y[1] > b[1])) { kayit[k] = y; d = true; } } return d; };

let belge = null, zaman, yaziliyor = false, bekleyen = false;
function buluta() { if (!belge) return; clearTimeout(zaman); zaman = setTimeout(gonder, 1200); }
async function gonder() {
  if (yaziliyor) { bekleyen = true; return; }
  yaziliyor = true;
  try { await belge.set({m: JSON.stringify(kayit)}); } catch {}
  yaziliyor = false; if (bekleyen) { bekleyen = false; buluta(); }
}
async function bulut() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id(); if (!id) return;
    const d = db.doc(`data/users/${id}/ilerleme`); let ilk = true;
    d.onSnapshot(s => {
      if (s.metadata?.fromCache) return;
      const degisti = s.exists && birlestir(JSON.parse(s.data().m || '{}'));
      if (degisti) { yerel(); if (['bugun', 'harfler', 'sureler', 'tecvid'].includes(rota()[0]) && !rota()[1]) ciz(true); }
      if (ilk) { ilk = false; belge = d; if (Object.keys(kayit).length) buluta(); }
    }, () => {});
  } catch {}
}

let bt; const bildir = m => { const e = $('#bildir'); e.textContent = m; e.hidden = false; clearTimeout(bt); bt = setTimeout(() => e.hidden = true, 3800); };

/* ---------- Ses: tek oynatıcı; yeni ses eskisini iptal eder ---------- */
const P = new Audio(); P.preservesPitch = true;
let sira = 0, bitir = null;
function sus() {
  sira++; P.pause(); if (bitir) { bitir(false); bitir = null; }
  $$('.caliyor,.aktif,.su').forEach(e => e.classList.remove('caliyor', 'aktif', 'su')); $('#calar').hidden = true;
}
/* src çalar; bas/son saniye, kare her karede çağrılır. Bitince true, iptalde false. */
function cal(src, {bas = 0, son = 0, hiz = 1, kare} = {}) {
  const j = sira;
  return new Promise(ok => {
    const bit = v => { if (bitir === ok) { bitir = null; ok(v); } };
    bitir = ok;
    P.onended = () => bit(true);
    P.onerror = () => { if (bitir === ok) { bildir('Ses açılamadı. Bağlantını kontrol edip yeniden dokun.'); bit(false); sus(); } };
    P.src = src; P.playbackRate = P.defaultPlaybackRate = hiz;
    if (bas) P.onloadedmetadata = () => { P.currentTime = bas; }; else P.onloadedmetadata = null;
    P.play().catch(e => { if (e.name === 'NotAllowedError') bit(false); });
    const f = () => { if (j !== sira || bitir !== ok) return;
      if (son && P.currentTime >= son) { P.pause(); return bit(true); }
      if (kare && P.currentTime >= bas) kare(P.currentTime); requestAnimationFrame(f); };
    if (son || kare) requestAnimationFrame(f);
  });
}
const mp3 = b => 'data:audio/mpeg;base64,' + b;
async function tekSes(b64, el) { const ayni = el?.classList.contains('caliyor'); sus(); if (ayni) return;
  const j = sira; el?.classList.add('caliyor'); await cal(mp3(b64)); if (j === sira) el?.classList.remove('caliyor'); }
/* bir surenin bütün ayet sesleri tek dosyada; sure açılınca önden yüklenir */
const paket = {};
const sureSes = n => paket[n] ||= fetch(`ses/sure-${n}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
  .then(d => d.map(b => URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], {type: 'audio/mpeg'})))).catch(e => { delete paket[n]; throw e; });
/* öteki sureler: ses/k-N.mp3 ardışık ayetleri arka arkaya taşır, PARCA her ayetin bayt boyunu bilir */
const parcalar = new Map();
const parcaNo = g => PARCA.findIndex(p => g >= p.bas && g < p.bas + p.boy.length);
const parcaSes = n => { if (!parcalar.has(n)) { parcalar.set(n, fetch(`ses/k-${n + 1}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { parcalar.delete(n); throw e; }));
    if (parcalar.size > 4) parcalar.delete(parcalar.keys().next().value); } return parcalar.get(n); };
let sonUrl = null;
async function ayetUrl(s, a) {
  if (sure(s).kisa) return (await sureSes(s))[a - 1];
  const g = genel(s, a), n = parcaNo(g), p = PARCA[n]; if (p.yok) throw Error('yok'); const d = await parcaSes(n), i = g - p.bas; let o = 0; for (let k = 0; k < i; k++) o += p.boy[k];
  if (i > p.boy.length - 3 && PARCA[n + 1] && !PARCA[n + 1].yok) parcaSes(n + 1).catch(() => {});
  if (sonUrl) URL.revokeObjectURL(sonUrl);
  return sonUrl = URL.createObjectURL(new Blob([d.slice(o, o + p.boy[i])], {type: 'audio/mpeg'}));
}
async function ayetOku(s, a, sec) { const j = sira; let u; const bek = setTimeout(() => { if (j === sira) bildir('Ses yükleniyor'); }, 700);
  try { u = await ayetUrl(s, a); } catch (e) { if (j === sira) { bildir(e.message === 'yok' ? 'Bu ayetin sesi bu sürümde yok. Metin ve meal açık.' : 'Ses yüklenemedi. Bağlantını kontrol edip yeniden dokun.'); sus(); } return false; } finally { clearTimeout(bek); }
  return j === sira && cal(u, sec); }
/* iOS: oynatıcı ilk dokunuşta açılmalı, sonra bekleyen sesler de çalabilir */
addEventListener('pointerup', () => { if (P.src) return; P.src = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=='; P.play().catch(() => {}); }, {capture: true, once: true});
const baslar = z => { let t = 0; return z.map(x => (t += x) / 100); };
/* bir ayeti, çalan kelimeyi işaretleyerek okur */
const ayetCal = (s, a, kap, hiz = 1) => {
  const b = baslar(sure(s).a[a - 1].z), kl = kap ? $$('.kl', kap) : []; let e = -1;
  return ayetOku(s, a, {hiz, kare: t => { let k = -1; while (k + 1 < b.length && b[k + 1] <= t) k++;
    if (k !== e) { kl[e]?.classList.remove('su'); kl[k]?.classList.add('su'); e = k; } }}).then(v => { kl[e]?.classList.remove('su'); return v; });
};
function calarGoster(m) { const c = $('#calar'); c.innerHTML = `<span></span><button aria-label="Durdur">${ikon('dur')}</button>`; $('span', c).textContent = m; c.hidden = false; $('button', c).onclick = sus; }

/* ---------- Arapça metin: kelimelere bölme ve renklendirme ---------- */
const IM = /[\u0615\u0617\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7\u06e8\u06ea-\u06ed\u08d1-\u08ff]/, AYRIK = /[اأإآٱدذرزوؤءةى ]/, ZWJ = '\u200d';
const kelimeler = t => [...t.matchAll(/[^ ]+(?: [\u06d6-\u06dc\u06de\u06e9])?/g)].map(m => [m.index, m.index + m[0].length]);
const boya = (t, ar) => { const c = Array(t.length).fill('');
  for (let [a, b, r] of ar) { while (a > 0 && IM.test(t[a])) a--; while (b < t.length && IM.test(t[b])) b++;
    if (/[اآأإ]/.test(t[a])) { let q = a - 1; while (q > 0 && IM.test(t[q])) q--; if (t[q] === 'ل' && q >= 0 && r !== 'sus') a = q; }
    for (let i = a; i < b; i++) if (t[i] !== ' ') c[i] = r; }
  return c; };
/* renk sınırında harf bağını koru */
const bagli = (t, k) => { let i = k - 1; while (i > 0 && IM.test(t[i])) i--; if (!t[k] || i < 0 || IM.test(t[k])) return false;
  return !(AYRIK.test(t[i]) && !(t[i] === 'ى' && /[ء-ي]/.test(t[k]))) && /[آأ-يٱـیى]/.test(t[k]); };
const dilim = (t, c, a, b) => { let h = '', i = a;
  while (i < b) { let j = i; while (j < b && c[j] === c[i]) j++;
    const x = (i > a && bagli(t, i) ? ZWJ : '') + t.slice(i, j) + (j < b && bagli(t, j) ? ZWJ : '');
    h += c[i] ? `<span style="color:var(--${c[i] === 'vur' ? 'mercan' : 'c-' + c[i]})">${x}</span>` : x; i = j; }
  return h; };
const KURAL_RENK = {}; for (const r in RENK) for (const x of RENK[r]) KURAL_RENK[x] = r;
const ayetHtml = (a, renkli, ar) => { const c = boya(a.m, ar || (renkli ? a.r.map(([x, y, r]) => [x, y, KURAL_RENK[r]]) : []));
  return kelimeler(a.m).map(([x, y], i) => `<span class="kl" data-k="${i}">${dilim(a.m, c, x, y)}</span>`).join(' '); };
/* kuralın ayetteki yerleri */
const yerler = (k, a) => { const d = k[6], r = k[4];
  if (d instanceof RegExp) return [...a.m.matchAll(d)].map(m => [m.index, m.index + m[0].length, r]);
  return a.r.filter(x => x[2] === d).map(([x, y]) => { if (d === 'lam_shamsiyyah') { y++; while (IM.test(a.m[y] || '')) y++; } return [x, y, r]; }); };
const gecenler = k => KISA.flatMap(s => s.a.map((a, i) => [s, i + 1, yerler(k, a)]).filter(x => x[2].length));
/* harfin kelimedeki yeri; dis verilirse o işareti taşıyanı bulur */
const DIS = ['\u0652', '\u0651', '\u064b', '\u064d', '\u064c'], DIS_AD = ['Cezm', 'Şedde', 'İki üstün', 'İki esre', 'İki ötre'];
const harfliKelime = (x, h, d) => { const L = h === 'ا' ? 'اءئؤ' : h === 'ي' ? 'یي' : h; let q = -1;
  for (let i = 0; i < x.length; i++) if (L.includes(x[i])) { let k = i + 1, m = ''; while (k < x.length && IM.test(x[k])) m += x[k++]; if (m.includes(d)) { q = i; break; } }
  return dilim(x, boya(x, q < 0 ? [] : [[q, q + 1, 'vur']]), 0, x.length); };

/* ---------- Ortak parçalar ---------- */
const noktalar = (n, dolu, cok) => `<span class="nk${cok ? ' cok' : ''}" aria-hidden="true">${Array.from({length: n}, (_, i) => `<i class="${(typeof dolu === 'function' ? dolu(i) : i < dolu) ? 'v' : ''}"></i>`).join('')}</span>`;
const siradakiHarf = () => HARFLER.findIndex((_, i) => !al('h:' + (i + 1))) + 1;
const ezberli = s => s.a.filter((_, i) => al(`a:${s.no}:${i + 1}`)).length;
/* aralıklı tekrar: ezberlenen ayet 1, 3, 7, 16, 35, 90 gün sonra yeniden sorulur. r:sure:ayet = [basamak, son tekrar] */
const ARALIK = [1, 3, 7, 16, 35, 90];
const ezberle = (s, a, v) => { yaz(`a:${s}:${a}`, v); if (v) yaz(`r:${s}:${a}`, 0); };
const gunNo = t => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const tekrarlar = () => SURELER.flatMap(s => s.a.map((_, i) => [s, i + 1])).filter(([s, a]) => { const k = `${s.no}:${a}`, r = kayit['r:' + k] || kayit['a:' + k]; if (!al('a:' + k)) return false; return gunNo(Date.now()) - gunNo(r[1]) >= ARALIK[kayit['r:' + k] ? r[0] : 0]; });
const EZBER_SIRA = () => [SURELER[0], ...SURELER.slice(1).reverse()];
const ilerNokta = s => s.a.length <= 11 ? noktalar(s.a.length, i => al(`a:${s.no}:${i + 1}`), true) : `<span class="soluk kucukyazi">${ezberli(s) ? `${ezberli(s)} / ${s.a.length} ayet ezberinde` : s.a.length + ' ayet'}</span>`;

/* ---------- Telefona yükleme ve internetsiz kullanım (yalnızca manifesti olan sitede) ---------- */
const UYG = !!$('link[rel=manifest]') && 'serviceWorker' in navigator && 'caches' in window;
const kurulu = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let kurOlay = null, sesIn = null;
const kurGoster = () => { const d = $('#kurDg'); if (d) d.hidden = !UYG || kurulu(); const b = $('#kurSatir'); if (b) b.hidden = kurulu(); };
async function kur() {
  if (kurOlay) { const o = kurOlay; kurOlay = null; o.prompt(); await o.userChoice; return; }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), k = $('#kurKutu');
  const adim = ios ? ['Bu sayfayı Safari’de aç.', 'Paylaş simgesine dokun.', '“Ana Ekrana Ekle” seçeneğine, sonra “Ekle”ye dokun.'] : /Android/.test(ua) ? ['Tarayıcının menüsünü aç (Chrome’da sağ üstteki üç nokta).', '“Ana ekrana ekle” veya “Uygulamayı yükle” seçeneğine dokun.', '“Yükle”ye dokunarak onayla.'] : ['Bu sayfayı Chrome veya Edge ile aç.', 'Adres çubuğunun sağındaki yükleme simgesine tıkla.', '“Yükle”ye tıklayarak onayla.'];
  k.innerHTML = `<h2 id="kurBas">Tilavet’i yükle</h2><ol>${adim.map(a => `<li>${a}</li>`).join('')}</ol><p class="soluk">Uygulama zaten yüklüyse ana ekranındaki Tilavet simgesinden aç.</p><form method="dialog"><button class="dg ana">Tamam</button></form>`; k.showModal();
}
const sesDosyalari = () => [...KISA.map(s => `ses/sure-${s.no}.json`), ...PARCA.map((_, i) => `ses/k-${i + 1}.mp3`)];
const sesEksik = async () => { const c = await caches.open('tilavet-ses-1'), var_ = new Set((await c.keys()).map(r => r.url)); return sesDosyalari().filter(u => !var_.has(new URL(u, location.href.split('#')[0]).href)); };
async function sesCiz() { const y = $('#sesDurum'), d = $('#sesDg'); if (!y) return; const top = sesDosyalari().length, ek = (await sesEksik()).length, o = Math.floor((top - ek) / top * 100); if (!y.isConnected) return;
  y.textContent = !ek ? 'Bütün sesler telefonunda. Tilavet’i internetsiz dinleyebilirsin.' : sesIn ? `İndiriliyor: %${o}. Bitene kadar uygulama açık kalsın.` : o ? `Seslerin %${o} kadarı telefonunda.` : 'Metin ve mealler internetsiz açılır. Dinlediğin sureler de kendiliğinden saklanır.';
  $('#sesOlc').hidden = !ek || (!sesIn && !o); $('#sesOlc i').style.width = o + '%'; d.hidden = !ek; d.textContent = sesIn ? 'Durdur' : o ? 'İndirmeye devam et' : 'Bütün sesleri indir (470 MB)'; }
async function sesIndir() {
  if (sesIn) { sesIn.abort(); sesIn = null; return sesCiz(); }
  const k = sesIn = new AbortController(), l = await sesEksik(), c = await caches.open('tilavet-ses-1'); sesCiz();
  try { await navigator.storage?.persist?.(); const {quota: q = 1e12, usage: u = 0} = await navigator.storage?.estimate?.() || {};
    if (q - u < l.length * 3.2e6) { k.abort(); sesIn = null; bildir('Telefonda yeterli boş yer yok. Yer açıp yeniden dene.'); return sesCiz(); }
    const isci = async () => { while (l.length && !k.signal.aborted) { const f = l.shift(), r = await fetch(f, {signal: k.signal}); if (!r.ok) throw Error(r.status); await c.put(f, r); sesCiz(); } };
    await Promise.all([isci(), isci(), isci()]); if (sesIn === k) { sesIn = null; bildir('Bütün sesler indirildi'); }
  } catch (e) { if (sesIn === k) { k.abort(); sesIn = null; bildir(e.name === 'QuotaExceededError' ? 'Telefonda yer kalmadı. İndirilenler saklandı.' : 'İndirme yarıda kaldı. Devam etmek için yeniden dokun.'); } }
  sesCiz();
}
if (UYG) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurOlay = e; kurGoster(); });
  addEventListener('appinstalled', () => { kurOlay = null; bildir('Tilavet yüklendi. Ana ekranından açabilirsin.'); const d = $('#kurDg'); if (d) d.hidden = true; });
  $('#kurDg').onclick = kur; kurGoster();
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------- Bugün ---------- */
function bugun() {
  const n = siradakiHarf(), h = HARFLER[(n || 1) - 1], ilk = n === 1 && !say('');
  const hafta = Array.from({length: 7}, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  let seri = 0; for (const d = new Date(); ; d.setDate(d.getDate() - 1)) { if (al('g:' + gun(d))) seri++; else if (gun(d) !== gun()) break; }
  const gn = Math.floor(new Date(new Date().toDateString()) / 864e5), tum = KISA.flatMap(s => s.a.map((a, i) => [s, i + 1, a])), [gs, ga, gm] = tum[(gn * 37) % tum.length];
  const son = sure(ayar.sonSure);
  const tk = tekrarlar(), es = (son && ezberli(son) < son.a.length ? son : EZBER_SIRA().find(s => ezberli(s) < s.a.length)), is = (im, u, b, a) => `<a href="${u}"><span class="im">${im}</span><span><b>${b}</b><span class="soluk">${a}</span></span>${ikon('ileri')}</a>`;
  ana.innerHTML = `
<section class="bant"><div class="kahraman"><div class="soz">
  <h1>${ilk ? 'Kur’an’ı öğren, kalbinde taşı' : tk.length ? 'Önce ezberini tazele' : 'Bugün nereden devam edelim?'}</h1>
  <p>${ilk ? 'Harfleri dinleyip yazarak başla, kısa sureleri ayet ayet ezberle.' : tk.length ? 'Unutmadan hemen önce yapılan tekrar, ezberi kalıcı kılar.' : 'Bir harf öğren veya ezberine yeni bir ayet ekle.'}</p>
  <div class="isler">${tk.length ? is(tk.length, '#ezber', 'Tekrar zamanı', `${tk.length} ayet seni bekliyor`) : ''}${n ? is(harfSvg(h[0], 110, 100, 90), '#harf-' + n, `${h[1]} harfini öğren`, 'Dinle, yaz, hecele, sına') : ''}${al('s:son') ? is(`<span class="kucukyazi">${al('s:son')}</span>`, '#sayfa-' + al('s:son'), 'Kur’an okumaya devam et', `${al('s:son')}. sayfa, ${sure(ayetBul(SAYFA[al('s:son')])[0]).ad} suresi`) : ''}${es ? is(es.no, '#ezber-' + es.no, `${es.ad} suresini ezberle`, ezberli(es) ? `${es.a.length} ayetin ${ezberli(es)} tanesi tamam` : `${es.a.length} ayet, adım adım`) : ''}</div>
</div>${pano(h[0], `id="hses" aria-label="${h[1]} harfini dinle"`)}</div></section>
<section class="bant"><div class="basl"><h2>İlerlemen</h2><p class="soluk">Her nokta bir harf, bir kural veya bir suredir.</p></div>
 <div class="yollar">
  <a class="yol" href="#harfler"><b>Harfler</b>${noktalar(28, i => al('h:' + (i + 1)))}<span class="say">${say('h:')} / 28</span></a>
  <a class="yol" href="#tecvid"><b>Tecvid</b>${noktalar(16, i => al('t:' + KURALLAR[i][0]))}<span class="say">${say('t:')} / 16</span></a>
  <a class="yol" href="#sureler"><b>Ezber</b><span class="nk cok" aria-hidden="true">${SURELER.map(s => { const e = ezberli(s); return `<i class="${e === s.a.length ? 'v' : e ? 'yr' : ''}"></i>`; }).join('')}</span><span class="say">${say('a:')} ayet</span></a>
 </div></section>
<section class="bant sir"><div class="gunayet"><h2>Günün ayeti</h2><p class="ar" id="gay">${ayetHtml(gm, true)}</p><p>${gm.t}</p>
 <div class="sira" style="justify-content:center"><button class="dg dolu" id="gcal">${ikon('cal')}Dinle</button><a class="dg" href="#sure-${gs.no}">${gs.ad} suresi, ${ga}. ayet</a></div></div></section>
<section class="bant"><div class="iki"><div><h2>${seri > 1 ? seri + ' gündür çalışıyorsun' : seri ? 'Bugün çalıştın' : 'Bugün henüz çalışmadın'}</h2><p class="soluk" style="margin-top:8px">${seri ? 'Az ama her gün çalışmak en kalıcı yoldur.' : 'Bir harf dersi yaklaşık beş dakika sürer.'}</p></div>
 <div class="hafta">${hafta.map((d, i) => `<div class="${al('g:' + gun(d)) ? 'v' : ''} ${i === 6 ? 'bu' : ''}"><i></i>${d.toLocaleDateString('tr', {weekday: 'short'})}</div>`).join('')}</div></div>
${UYG ? ` <div class="telefon"><h2>Telefonunda</h2><div id="kurSatir"><p><b>Ana ekranına ekle</b><span class="soluk">Tilavet tam ekran, uygulama gibi açılsın.</span></p><button class="dg" id="kurDg2">Uygulamayı yükle</button></div>
  <div><p><b>İnternetsiz dinle</b><span class="soluk" id="sesDurum" aria-live="off"></span><span class="olc" id="sesOlc" hidden><i></i></span></p><button class="dg" id="sesDg"></button></div></div>` : ''}
 <details style="margin-top:40px"><summary>Kaynaklar</summary><p>Latin harfli okunuş yalnızca yardımcıdır; doğru telaffuz için bir hocadan dinleyerek öğrenmek esastır. Metin: Diyanet mushafı, <a href="https://github.com/alperenugus/Kuran">alperenugus/Kuran</a> (CC BY 4.0). Tecvid işaretleri: <a href="https://github.com/cpfair/quran-tajweed">quran-tajweed</a> (CC BY 4.0, Tanzil metninden uyarlandı). Kelime zamanları: <a href="https://github.com/cpfair/quran-align">quran-align</a> (CC BY 4.0, uyarlandı). Meal: Diyanet Vakfı, <a href="https://github.com/fawazahmed0/quran-api">quran-api</a>. Tilavet: Mahmud Halil el-Husarî (uzun surelerde küçültülmüş ses), <a href="https://everyayah.com">EveryAyah</a>. Kelime sesleri: <a href="https://quran.com">Quran.com</a>. Harf adları: arabic-alphabet-audio (MIT). Hece sesleri: <a href="https://huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah">Pelafalan Huruf Hijaiyah</a> (AFL-3.0). Yazı tipleri: Scheherazade New, Reem Kufi, Albert Sans (OFL).</p></details></section>`;
  if (UYG) { $('#kurDg2').onclick = kur; $('#sesDg').onclick = sesIndir; kurGoster(); sesCiz(); }
  $('#hses').onclick = e => tekSes(SESLER[(n || 1) - 1].ad, e.currentTarget);
  $('#gcal').onclick = async () => { sus(); calarGoster(`${gs.ad} suresi, ${ga}. ayet`); const j = sira; await ayetCal(gs.no, ga, $('#gay')); if (j === sira) sus(); };
}

/* ---------- Harfler ---------- */
function harfler() {
  const n = siradakiHarf(), o = say('h:');
  ana.innerHTML = `<section class="bant"><div class="basl"><h1>Harf duvarı</h1><p class="soluk">${o ? `${o} çini yerine oturdu, ${28 - o} harf kaldı.` : 'Sağ üstteki Elif’ten başla. Öğrendiğin harf çiniye dönüşür.'}</p></div>
  <div class="duvar">${HARFLER.map((h, i) => `<a href="#harf-${i + 1}" aria-label="${h[1]}${al('h:' + (i + 1)) ? ', öğrenildi' : ''}" class="${al('h:' + (i + 1)) ? 'v' : i + 1 === n ? 'sirada' : ''}">${al('h:' + (i + 1)) ? KARO : ''}${harfSvg(h[0], 150, 130, 105)}<small>${h[1]}</small></a>`).join('')}</div></section>`;
}
const ADIM = ['Tanı', 'Yaz', 'Hecele', 'Sına'];
function harf(n) {
  const h = HARFLER[n - 1]; if (!h) return git('harfler');
  const [c, ad, bag, bolge, tarif, s, v] = h, u = v.split(' '), S = SESLER[n - 1];
  ana.innerHTML = `<div class="ders bant">${pano(c, `id="hb" aria-label="${ad} harfini dinle"`)}<div class="icerik">
  <div class="gez"><a href="#harfler">${ikon('geri')}Harfler</a><span class="sira" style="gap:16px">${n > 1 ? `<a href="#harf-${n - 1}" aria-label="Önceki harf: ${HARFLER[n - 2][1]}">${HARFLER[n - 2][1]}</a>` : ''}${n < 28 ? `<a href="#harf-${n + 1}" aria-label="Sonraki harf: ${HARFLER[n][1]}">${HARFLER[n][1]}${ikon('ileri')}</a>` : ''}</span></div>
  <h1>${ad}</h1><div class="adim" role="tablist">${ADIM.map((a, i) => `<button role="tab" data-i="${i}">${a}</button>`).join('')}</div><div id="ad" style="display:grid;gap:24px"></div></div></div>`;
  $('#hb').onclick = e => tekSes(S.ad, e.currentTarget);
  const kap = $('#ad');
  const ac = i => { sus(); $$('.adim button').forEach((b, k) => b.setAttribute('aria-selected', k === i)); [tani, yazma, hecele, sina][i]();
    if (i < 3) { kap.insertAdjacentHTML('beforeend', `<div><button class="dg dolu" id="dev">${['Yazmaya geç', 'Hecelemeye geç', 'Kendini sına'][i]}</button></div>`); $('#dev').onclick = () => { ac(i + 1); scrollTo(0, 0); }; } };
  $$('.adim button').forEach((b, i) => b.onclick = () => ac(i));

  const tani = () => { const T = ZWJ;
    kap.innerHTML = `<div class="cikis"><div><h3>${BOLGE[bolge][0]}</h3><p>${tarif}</p></div>${mahrec(bolge)}</div>
    <div><h3 style="margin-bottom:12px">Kelime içindeki şekli</h3><div class="sekiller">${[['Tek başına', c], ['Başta', bag ? c + T : c], ['Ortada', T + c + (bag ? T : '')], ['Sonda', T + c]].map(x => `<div>${harfSvg(x[1], 150, 150, 120)}<small>${x[0]}</small></div>`).join('')}</div>
    ${bag ? '' : `<p class="soluk" style="margin-top:10px">${ad} kendinden sonraki harfe bağlanmaz.</p>`}</div>`; };
  const hecele = () => {
    kap.innerHTML = `<div><h3 style="margin-bottom:12px">Harekelerle</h3><div class="sekiller uc">${[['Üstün', '\u064e'], ['Esre', '\u0650'], ['Ötre', '\u064f']].map((x, i) => `<button data-h="${i}">${harfSvg(c + x[1], 130, 150, 160)}<b>${s + u[i]}</b><small>${x[0]}</small></button>`).join('')}</div></div>
    <div><h3 style="margin-bottom:12px">Kur’an kelimelerinde</h3><div class="sekiller uc">${S.ek.map((w, i) => w ? `<button data-w="${i}"><span class="ar">${harfliKelime(w.y, c, DIS[i])}</span><b>${DIS_AD[i]}</b><small>${sureAdi(w.s)} ${w.a}</small></button>` : '').join('')}</div></div>`;
    $$('[data-h]', kap).forEach(b => b.onclick = () => tekSes(S.hece[b.dataset.h], b)); $$('[data-w]', kap).forEach(b => b.onclick = () => tekSes(S.ek[b.dataset.w].ses, b)); };
  const sina = () => { const o = benzerler(n, 27);
    const q = [soruSes(n, 0, o), soruSekil(n, o), soruSes(n, 1, o), soruSekil(o[0], [n, ...o.slice(1)]), soruSes(n, 2, o)];
    sinav(kap, q, (d, y) => { const ok = d >= 4; if (ok) yaz('h:' + n, 1); else emek();
      kap.innerHTML = `<div class="soru" style="justify-items:start;text-align:start"><h2>${ok ? `${ad} artık duvarında` : 'Biraz daha çalışalım'}</h2><p>${ok ? `5 sorunun ${d} tanesini bildin.` : `5 sorunun ${d} tanesini bildin. Çininin yerine oturması için 4 doğru gerekiyor.`}</p><div class="sira">${ok ? (n < 28 ? `<a class="dg ana" href="#harf-${n + 1}">Sonraki harf: ${HARFLER[n][1]}</a>` : '') + '<a class="dg" href="#harfler">Duvarı gör</a>' : '<button class="dg ana" id="yn">Yeniden dene</button>'}</div></div>`;
      if ($('#yn')) $('#yn').onclick = () => ac(3); }); };
  /* kamış kalem: sabit açılı uçla yazma */
  const yazma = () => {
    kap.innerHTML = `<p>Soluk harfin üzerinden sağdan sola geç. Nokta koymak için dokun.</p><div class="yaz"><canvas id="tu" aria-label="${ad} yazma alanı"></canvas></div>
    <div><div class="olc"><i style="width:0"></i></div><p id="yd" class="soluk" style="margin-top:8px" role="status">Kalemi harfin üzerine koy.</p></div>
    <div class="sira"><button class="dg" id="sil">Sil</button><button class="dg" id="gz" aria-pressed="false">Kılavuzu gizle</button></div>`;
    const tu = $('#tu'), x = tu.getContext('2d'), stil = getComputedStyle(document.body), izler = []; let W, H, uc, punto, ox, oy, R, giz = false, iz = null;
    const uzak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const glif = (k, renk, cevre = 0) => { k.font = `${punto}px Hat`; k.direction = 'rtl'; k.textAlign = 'left'; k.fillStyle = k.strokeStyle = renk; k.fillText(c, ox, oy); if (cevre) { k.lineWidth = cevre; k.lineJoin = 'round'; k.strokeText(c, ox, oy); } };
    const murekkep = (k, renk) => { k.fillStyle = k.strokeStyle = renk; k.lineJoin = 'round'; k.lineWidth = 1; const a = -Math.PI / 3.4, dx = Math.cos(a) * uc / 2, dy = Math.sin(a) * uc / 2;
      for (const z of izler) { if (z.length < 2 || z.every(p => uzak(p, z[0]) < 5)) { const [px, py] = z[0], e = uc * .62; k.beginPath(); k.moveTo(px, py - e); k.lineTo(px + e, py); k.lineTo(px, py + e); k.lineTo(px - e, py); k.fill(); continue; }
        for (let i = 1; i < z.length; i++) { const [ax, ay] = z[i - 1], [bx, by] = z[i]; k.beginPath(); k.moveTo(ax - dx, ay - dy); k.lineTo(ax + dx, ay + dy); k.lineTo(bx + dx, by + dy); k.lineTo(bx - dx, by - dy); k.closePath(); k.fill(); k.stroke(); }
        } };
    const ciz = () => { x.setTransform(R, 0, 0, R, 0, 0); x.clearRect(0, 0, W, H); if (!giz) glif(x, stil.getPropertyValue('--cizgi') && renkCoz('--cizgi')); murekkep(x, renkCoz('--bag')); };
    const kur = () => { const r = tu.getBoundingClientRect(); if (!r.width) return; R = devicePixelRatio || 1; if (W) { const o = r.width / W; izler.forEach(z => z.forEach(p => { p[0] *= o; p[1] *= r.height / H; })); }
      W = r.width; H = r.height; tu.width = W * R; tu.height = H * R; x.setTransform(R, 0, 0, R, 0, 0); punto = 200; x.font = '200px Hat'; x.direction = 'rtl'; x.textAlign = 'left';
      let m = x.measureText(c); const g = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, y = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; punto = 200 * Math.min(W * .62 / g, H * .7 / y, 3.2);
      const k = punto / 200; ox = W / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * k / 2; oy = H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * k / 2; uc = punto * .1; ciz(); };
    const alan = f => { const k = new OffscreenCanvas(W >> 1, H >> 1), q = k.getContext('2d', {willReadFrequently: true}); q.scale(.5, .5); f(q); return q.getImageData(0, 0, k.width, k.height).data; };
    const olc = () => { const g = alan(k => glif(k, '#000')), gg = alan(k => glif(k, '#000', uc * 1.1)), m = alan(k => murekkep(k, '#000')); let top = 0, dolu = 0, ic = 0, dis = 0;
      for (let i = 3; i < g.length; i += 4) { if (g[i] > 99) { top++; if (m[i] > 99) dolu++; } if (m[i] > 99) gg[i] > 99 ? ic++ : dis++; }
      const o = Math.min(100, Math.round(dolu / top * 100 / .92)), tas = dis / (ic + dis || 1), tam = o >= 80 && tas < .3; $('.olc i').style.width = o + '%'; $('.olc').classList.toggle('tam', tam);
      $('#yd').textContent = tam ? `Güzel yazdın, harfin %${o} kadarı doldu.` : tas >= .3 ? 'Kalem harfin dışına taşıyor. Silip daha yavaş dene.' : `Harfin %${o} kadarı doldu.`; if (tam && !al('y:' + n)) yaz('y:' + n, 1); };
    const yeri = e => { const r = tu.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    tu.onpointerdown = e => { tu.setPointerCapture(e.pointerId); iz = [yeri(e)]; izler.push(iz); ciz(); };
    tu.onpointermove = e => { if (!iz) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = yeri(q); if (uzak(p, iz.at(-1)) > 1.2) iz.push(p); } ciz(); };
    tu.onpointerup = tu.onpointercancel = () => { if (iz) { iz = null; olc(); } };
    $('#sil').onclick = () => { izler.length = 0; ciz(); $('.olc i').style.width = 0; $('.olc').classList.remove('tam'); $('#yd').textContent = 'Kalemi harfin üzerine koy.'; };
    $('#gz').onclick = e => { giz = !giz; e.currentTarget.setAttribute('aria-pressed', giz); ciz(); };
    document.fonts.load('200px Hat', c).then(() => { if (!tu.isConnected) return; kur(); const tuGoz = new ResizeObserver(kur); tuGoz.observe(tu); });
  };
  ac(0);
}
const renkCoz = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const r = getComputedStyle(e).color; e.remove(); return r; };
const sureAdi = n => sure(n).ad;

/* ---------- Sınav ---------- */
const benzerler = (n, k = 3) => { const h = HARFLER[n - 1][0], y = new Set(BENZER.filter(g => g.includes(h)).flatMap(g => [...g])), ix = HARFLER.map((x, i) => i + 1).filter(i => i !== n);
  return [...kari(ix.filter(i => y.has(HARFLER[i - 1][0]))), ...kari(ix.filter(i => !y.has(HARFLER[i - 1][0])))].slice(0, k); };
const soruSes = (n, k, o = benzerler(n)) => ({t: 'ses', id: 'h:' + n, ses: SESLER[n - 1].hece[k], sor: 'Hangi harfi duyuyorsun?', d: n, sec: kari([n, ...o.slice(0, 3)]), hz: i => `<span class="ar">${HARFLER[i - 1][0] + '\u064e\u0650\u064f'[k]}</span>`, ad: i => HARFLER[i - 1][1]});
const soruSekil = (n, o = benzerler(n)) => { const [c, , b] = HARFLER[n - 1], f = Math.random() < .5 ? ZWJ + c : b ? c + ZWJ : ZWJ + c;
  return {t: 'sekil', id: 'h:' + n, sor: 'Bu hangi harf?', ust: `<span class="ar buyuk">${f}</span>`, d: n, sec: kari([n, ...o.slice(0, 3)]), hz: i => HARFLER[i - 1][1], ad: i => HARFLER[i - 1][1], yazi: 1}; };
const soruTecvid = k => { const [s, a, y] = kari(gecenler(k).filter(x => x[0].a[x[1] - 1].m.length < 75))[0], vur = y.slice(0, 1).map(z => [z[0], z[1], 'vur']);
  return {t: 'tecvid', id: 't:' + k[0], sor: 'Kırmızı yerde hangi kural var?', ust: `<p class="ar ayt">${ayetHtml(s.a[a - 1], false, vur)}</p>`, ay: [s.no, a], d: k[0], sec: kari([k[0], ...kari(KURALLAR.filter(z => z !== k)).slice(0, 3).map(z => z[0])]), hz: i => kuralBul(i)[1], ad: i => kuralBul(i)[1], yazi: 1}; };
const soruDiz = (s, a) => ({t: 'diz', id: `a:${s.no}:${a}`, sor: 'Dinle ve kelimeleri sıraya koy', ay: [s.no, a], ad: () => `${s.ad} suresi, ${a}. ayet`});
function sinav(kap, sorular, son) {
  let i = 0, dogru = 0; const iz = [], yanlis = [];
  const kayitla = (q, ok) => { iz.push(ok); const k = 'x:' + q.id; if (ok) { dogru++; if (al(k)) yaz(k, Math.max(0, al(k) - 1)); } else { yanlis.push(q); yaz(k, Math.min(3, al(k) + 2)); } ;
    $$('.soru>.nk i', kap).forEach((e, k) => e.className = k < iz.length ? (iz[k] ? 'v' : 'y') : ''); };
  const sonraki = () => { i++; i < sorular.length ? sor() : (sus(), son(dogru, yanlis)); };
  const ilerle = m => { const r = $('.sonuc', kap); r.innerHTML = `<p style="margin-bottom:12px"></p><button class="dg dolu">${i + 1 < sorular.length ? 'Sonraki soru' : 'Sonucu gör'}</button>`; $('p', r).textContent = m; const b = $('button', r); b.onclick = sonraki; b.focus({preventScroll: true}); b.scrollIntoView({block: 'nearest'}); };
  const sor = () => { sus(); const q = sorular[i], dinle = q.ses || q.ay && q.t === 'diz';
    kap.innerHTML = `<div class="soru">${noktalar(sorular.length, 0)}<h2>${q.sor}</h2>${dinle ? `<button class="cal-b" aria-label="Sesi dinle">${ikon('ses')}</button>` : ''}${q.ust || ''}<div class="alan" style="width:100%;display:grid;gap:18px"></div><div class="sonuc" role="status"></div></div>`;
    $$('.soru>.nk i', kap).forEach((e, k) => e.className = k < iz.length ? (iz[k] ? 'v' : 'y') : '');
    const oku = () => { if (q.ses) return tekSes(q.ses, $('.cal-b', kap)); sus(); $('.cal-b', kap)?.classList.add('caliyor'); const j = sira; ayetCal(q.ay[0], q.ay[1]).then(() => { if (j === sira) sus(); }); };
    if (dinle) { $('.cal-b', kap).onclick = oku; oku(); }
    const alan = $('.alan', kap);
    if (q.t === 'diz') {
      const a = sure(q.ay[0]).a[q.ay[1] - 1], kl = kelimeler(a.m).map(([x, y]) => a.m.slice(x, y)); let k = 0, hata = 0;
      alan.innerHTML = `<div class="diz yuva ar"></div><div class="diz ar">${kari(kl.map((_, i) => i)).map(i => `<button class="ar" data-i="${i}">${kl[i]}</button>`).join('')}</div>`;
      $$('button', alan).forEach(b => b.onclick = () => { if (kl[b.dataset.i] === kl[k]) { k++; b.disabled = true; $('.yuva', alan).append(b); if (k === kl.length) { kayitla(q, hata < 2); ilerle(hata ? `Tamamlandı, ${hata} kez şaşırdın.` : 'Hatasız dizdin.'); } } else { hata++; b.classList.remove('sars'); void b.offsetWidth; b.classList.add('sars'); } });
    } else {
      alan.innerHTML = `<div class="sec ${q.yazi ? 'ad' : ''}">${q.sec.map(x => `<button data-x="${x}" aria-label="${q.ad(x)}">${q.hz(x)}</button>`).join('')}</div>`;
      $$('button', alan).forEach(b => b.onclick = () => { const ok = b.dataset.x === String(q.d); $$('button', alan).forEach(z => { z.disabled = true; if (z.dataset.x === String(q.d)) z.classList.add('dogru'); }); if (!ok) b.classList.add('yanlis');
        kayitla(q, ok); if (q.t === 'sekil') tekSes(SESLER[q.d - 1].ad); if (q.t === 'tecvid') { const j = (sus(), sira); ayetCal(...q.ay, kap).then(() => { if (j === sira) sus(); }); }
        ilerle(ok ? 'Doğru.' : `Doğrusu ${q.ad(q.d)}.`); });
    } };
  sor();
}

/* ---------- Tecvid ---------- */
function tecvid() {
  ana.innerHTML = `<section class="bant"><div class="basl"><h1>Tecvid</h1><p class="soluk">Bir kural seç, örneğini dinle, sonra kısa surelerde geçtiği yerleri bul.</p></div>
  ${TECVID.map(g => `<div class="grup"><h2>${g.g}</h2><div class="kurallar">${g.k.map(k => { const a = sure(k[5][0]).a[k[5][1] - 1], y = yerler(k, a)[0], c = boya(a.m, [y]), w = kelimeler(a.m).filter(([p, q]) => p < y[1] && q > y[0]).slice(0, 2);
    return `<a class="kural" href="#tecvid-${k[0]}"><div><b>${noktalar(1, al('t:' + k[0]) ? 1 : 0)}${k[1]}</b><span class="soluk">${k[3]}</span></div><span class="ar">${w.map(([p, q]) => dilim(a.m, c, p, q)).join(' ')}</span></a>`; }).join('')}</div></div>`).join('')}</section>`;
}
function kural(id) {
  const k = kuralBul(id); if (!k) return git('tecvid'); const [, ad, ne, nasil, , [s, a], , uz] = k, i = KURALLAR.indexOf(k), so = KURALLAR[i + 1], ay = sure(s).a[a - 1], g = gecenler(k);
  const ciz = () => { const v = !!al('t:' + id), b = $('#og'); b.setAttribute('aria-pressed', v); b.innerHTML = (v ? ikon('tamam') : '') + (v ? 'Öğrendim' : 'Öğrendim olarak işaretle'); };
  ana.innerHTML = `<section class="bant sir"><div class="gez" style="margin-bottom:12px"><a href="#tecvid">${ikon('geri')}Tecvid</a>${so ? `<a href="#tecvid-${so[0]}">${so[1]}${ikon('ileri')}</a>` : ''}</div><h1 style="text-align:center">${ad}</h1>
   <p class="ar ornek" id="or">${ayetHtml(ay, false, yerler(k, ay))}</p>
   <div class="sira" style="justify-content:center;margin-top:12px"><button class="dg dolu" id="di">${ikon('cal')}Dinle</button><a class="dg" href="#sure-${s}">${sure(s).ad} suresi, ${a}. ayet</a></div></section>
  <section class="bant"><div class="formul"><div><h3>Ne zaman?</h3>${ne}</div><div><h3>Nasıl okunur?</h3>${nasil}</div></div>
   ${uz ? `<div class="elif" style="margin-top:28px" aria-label="Uzatma süresi">${Array.from({length: uz[1]}, (_, i) => `<i class="${i >= uz[0] ? 'b' : ''}"></i>`).join('')}<span>${uz[0] === uz[1] ? uz[0] + ' elif' : `${uz[0]} ile ${uz[1]} elif arası`}. Bir elif, bir parmağı kaldırıp indirecek kadar süredir.</span></div>` : ''}
   <div class="sira" style="margin-top:28px"><button class="dg" id="og"></button></div></section>
  <section class="bant" style="padding-top:0"><h2 style="margin-bottom:14px">Kısa surelerden örnekler</h2><div class="kurallar">${g.slice(0, 12).map(([x, n, y], i) => { const m = x.a[n - 1].m, c = boya(m, y), w = kelimeler(m).filter(([p, q]) => y.some(z => p < z[1] && q > z[0])).slice(0, 2);
    return `<button class="kural" style="text-align:start" data-i="${i}"><span><b>${ikon('ses')}${x.ad}, ${n}. ayet</b></span><span class="ar">${w.map(([p, q]) => dilim(m, c, p, q)).join(' ')}</span></button>`; }).join('')}</div></section>`;
  ciz(); $('#og').onclick = () => { yaz('t:' + id, al('t:' + id) ? 0 : 1); ciz(); };
  const cl = async (x, n, el) => { sus(); calarGoster(`${sure(x).ad} suresi, ${n}. ayet`); const j = sira; await ayetCal(x, n, el); if (j === sira) sus(); };
  $('#di').onclick = () => cl(s, a, $('#or')); $$('[data-i]', ana).forEach(b => b.onclick = () => { const x = g[b.dataset.i]; cl(x[0].no, x[1]); });
}

/* ---------- Sureler ---------- */
/* mushaf ayet gülü */
const arRakam = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const gul = n => `<span class="an${n > 99 ? ' uc' : ''}" role="img" aria-label="${n}. ayet"><i>${arRakam(n)}</i></span>`;
const duz = x => x.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f’'\- ]/g, '').replace(/ı/g, 'i');
function sureler() {
  const son = al('s:son');
  ana.innerHTML = `<section class="bant sir"><div class="okuma"><div><h1>Kur’an-ı Kerim</h1><p class="soluk">Bir sureye dokunup mushaftan oku. Ayet ayet çalışmak için ezber sırasını seç.</p></div>
   <div class="sira"><a class="dg ana" href="#sayfa-${son || 0}">${son ? `${son}. sayfadan devam et` : 'Mushafı aç'}</a></div></div></section>
  <section class="bant"><div class="sira ustarac"><label class="ara"><span class="gizli">Sure ara</span><input id="ara" type="search" placeholder="Sure adı veya numarası" autocomplete="off"></label>
   ${[['mushaf', 'Mushaf sırası'], ['ezber', 'Ezber sırası'], ['cuz', 'Cüzler']].map(x => `<button class="dg kucuk" data-d="${x[0]}">${x[1]}</button>`).join('')}</div><div id="sl"></div></section>`;
  const ciz = () => { const q = duz($('#ara').value), d = ayar.duzen || 'mushaf'; $$('[data-d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === d));
    if (d === 'cuz' && !q) { $('#sl').innerHTML = `<div class="cuzler">${DIZIN.cuz.map((g, i) => { const [s, a] = ayetBul(g); return `<a href="#sayfa-${sayfaBul(g)}"><b>${i + 1}. cüz</b><span class="soluk">${sure(s).ad} ${a}</span></a>`; }).join('')}</div>`; return; }
    const l = (d === 'ezber' ? EZBER_SIRA() : SURELER).filter(s => !q || duz(s.ad).includes(q) || String(s.no) === q);
    $('#sl').innerHTML = l.length ? `<div class="sliste">${l.map(s => `<a href="${d === 'ezber' ? `#sure-${s.no}` : `#sayfa-${sayfaBul(s.bas + 1)}-${s.no}`}" class="${ezberli(s) === s.a.length ? 'v' : ''}"><span class="no">${s.no}</span><div><b>${s.ad}</b>${ilerNokta(s)}</div><span class="ar">${s.ar}</span></a>`).join('')}</div>` : '<p class="soluk">Bu ada uyan sure yok. Adın bir bölümünü veya sure numarasını yaz.</p>'; };
  $('#ara').oninput = ciz; $$('[data-d]').forEach(b => b.onclick = () => { ayar.duzen = b.dataset.d; $('#ara').value = ''; yerel(); ciz(); }); ciz();
}

/* ---------- Mushaf sayfaları ---------- */
async function sayfaAc(p, ilk) {
  if (!(p >= 0 && p <= 604)) return git('sureler');
  const genis = matchMedia('(min-width:1080px)'); let y = 0, secili = null, yazilan = 0;
  ana.innerHTML = `<section class="mus"><div class="mbar"><a class="dg kucuk" href="#sureler" aria-label="Sure listesine dön">${ikon('geri')}</a>
    <select class="dg kucuk" id="ms" aria-label="Sure">${SURELER.map(s => `<option value="${sayfaBul(s.bas + 1)}:${s.no}">${s.no}. ${s.ad}</option>`).join('')}</select>
    <select class="dg kucuk" id="mc" aria-label="Cüz">${DIZIN.cuz.map((g, i) => `<option value="${sayfaBul(g)}">${i + 1}. cüz</option>`).join('')}</select>
    <select class="dg kucuk" id="mp" aria-label="Sayfa">${SAYFA.map((_, i) => `<option value="${i}">${i ? i + '. sayfa' : 'Fâtiha'}</option>`).join('')}</select>
    <button class="dg kucuk" id="mr">Tecvid rengi</button></div>
   <div id="kitap" class="kitap"></div>
   <div class="mal"><button class="dg" id="ile">${ikon('geri')}Sonraki</button><button class="dg ana" id="mo">${ikon('cal')}Dinle</button><button class="dg" id="ger">Önceki${ikon('ileri')}</button></div>
   <div id="tab" class="tabaka" hidden></div></section>`;
  const basi = q => genis.matches ? q - q % 2 : q, adim = () => genis.matches ? 2 : 1, aralik = q => [SAYFA[q], (SAYFA[q + 1] || 6237) - 1];
  const yaprak = q => { const [g1, g2] = aralik(q); let h = '', acik = false;
    for (let g = g1; g <= g2; g++) { const [s, a] = ayetBul(g), x = sure(s);
      if (a === 1) { if (acik) h += '</p>'; h += `<div class="levha" data-s="${s}"><span class="ar">سُورَةُ ${x.ar}</span></div>${s !== 1 && s !== 9 ? `<p class="ar besm">${SURELER[0].a[0].m}</p>` : ''}`; acik = false; }
      if (!acik) { h += '<p class="ar metn">'; acik = true; }
      h += `<span class="ay ${al(`a:${s}:${a}`) ? 'v' : ''}" data-y="${s}:${a}">${ayetHtml(x.a[a - 1], ayar.mrenk)}${DIZIN.secde.includes(g) ? '<span class="secde" title="Secde ayeti">۩</span>' : ''}\u00a0${gul(a)}</span> `; }
    return `<article class="yaprak"><div class="tepe"><span class="ar">الجزء ${arRakam(cuzBul(g1))}</span><span class="ar">${q ? arRakam(q) : ''}</span><span class="ar">${sure(ayetBul(g1)[0]).ar}</span></div><div class="cerceve">${h}</p></div></article>`; };
  const ciz = async q => { q = Math.max(0, Math.min(604, q)); p = q; const b = basi(q), l = [b, ...(genis.matches && b < 604 ? [b + 1] : [])], j = ++y;
    const ss = new Set(); for (const w of l) { const [g1, g2] = aralik(w); for (let s = ayetBul(g1)[0]; s <= ayetBul(g2)[0]; s++) ss.add(s); }
    try { await Promise.all([...ss].map(yukle)); } catch { if (j === y) $('#kitap').innerHTML = '<p class="bekle">Sayfa yüklenemedi. Bağlantını kontrol edip yeniden dene.</p>'; return false; }
    if (j !== y || !$('#kitap')) return false;
    kapat(); $('#kitap').className = 'kitap' + (l.length > 1 ? ' cift' : ''); $('#kitap').innerHTML = l.map(yaprak).join('');
    /* ayet gülü son kelimeden kopup satır başına düşmesin */
    $$('#kitap .ay').forEach(e => { const k = $$('.kl', e).pop(), b = document.createElement('span'); if (!k) return; b.className = 'bag'; k.before(b); while (b.nextSibling) b.append(b.nextSibling); });
    $('#mp').value = q; $('#mc').value = sayfaBul(DIZIN.cuz[cuzBul(aralik(q)[0]) - 1]); const o = $('#ms option[value$=":' + ayetBul(aralik(q)[0])[0] + '"]'); if (o) o.selected = true;
    $('#mr').setAttribute('aria-pressed', !!ayar.mrenk); $('#ile').disabled = b + adim() > 604; $('#ger').disabled = b === 0;
    try { history.replaceState(null, '', '#sayfa-' + q); } catch {}
    clearTimeout(yazilan); yazilan = setTimeout(() => { if (q) yaz('s:son', q); }, 1500); return true; };
  const git2 = async (q, ust = true) => { sus(); await ciz(q); if (ust) scrollTo(0, 0); };
  const gosterSure = s => { const o = $(`#ms option[value$=":${s}"]`); if (o) o.selected = true; const l = $(`.levha[data-s="${s}"]`); if (l && l.getBoundingClientRect().top > innerHeight * .4) l.scrollIntoView({block: 'start'}); };
  const kapat = () => { secili = null; $('#tab').hidden = true; $$('.ay.secili').forEach(e => e.classList.remove('secili')); };
  const oku = async g => { kapat(); sus(); const j = sira;
    for (; g <= 6236; g++) { const [s, a] = ayetBul(g), q = sayfaBul(g); if (basi(q) !== basi(p)) { if (!await ciz(q) || j !== sira) return; scrollTo(0, 0); }
      const el = $(`[data-y="${s}:${a}"]`); $$('.ay.caliyor').forEach(e => e.classList.remove('caliyor')); el.classList.add('caliyor'); const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 160) el.scrollIntoView({block: r.height > innerHeight * .5 ? 'start' : 'center'});
      calarGoster(`${sure(s).ad} suresi, ${a}. ayet`); if (!await ayetCal(s, a, el, ayar.hiz) || j !== sira) return; }
    sus(); };
  $('#kitap').onclick = e => { const el = e.target.closest('.ay'); if (!el) return kapat(); const [s, a] = el.dataset.y.split(':').map(Number); if (secili === el) return kapat(); kapat(); secili = el; el.classList.add('secili'); const x = sure(s).a[a - 1], t = $('#tab');
    t.innerHTML = `<div class="gez"><b>${sure(s).ad} suresi, ${a}. ayet</b><button class="dg kucuk" id="tk" aria-label="Kapat">${ikon('kapat')}</button></div><p style="font-weight:600">${x.o}</p><p class="soluk">${x.t}</p><div class="sira"><button class="dg kucuk ana" id="td">${ikon('cal')}Buradan dinle</button><button class="dg kucuk" id="te" aria-pressed="${!!al(`a:${s}:${a}`)}">Ezberledim</button><a class="dg kucuk" href="#sure-${s}-${a}">Bu ayeti çalış</a></div>`;
    t.hidden = false; $('#tk').onclick = kapat; $('#td').onclick = () => oku(genel(s, a)); $('#te').onclick = b => { const v = al(`a:${s}:${a}`) ? 0 : 1; ezberle(s, a, v); b.currentTarget.setAttribute('aria-pressed', !!v); el.classList.toggle('v', !!v); }; };
  $('#ile').onclick = () => git2(basi(p) + adim()); $('#ger').onclick = () => git2(basi(p) - adim()); $('#mo').onclick = () => oku(secili ? genel(...secili.dataset.y.split(':').map(Number)) : aralik(basi(p))[0]);
  $('#ms').onchange = async e => { const [q, s] = e.target.value.split(':'); await git2(+q); gosterSure(s); };
  $('#mc').onchange = $('#mp').onchange = e => git2(+e.target.value); $('#mr').onclick = () => { ayar.mrenk = ayar.mrenk ? 0 : 1; yerel(); git2(p, false); };
  let bx = null; $('#kitap').ontouchstart = e => bx = [e.touches[0].clientX, e.touches[0].clientY]; $('#kitap').ontouchend = e => { if (!bx) return; const d = e.changedTouches[0], dx = d.clientX - bx[0], dy = d.clientY - bx[1]; bx = null; if (Math.abs(dx) > 70 && Math.abs(dy) < 50) dx > 0 ? $('#ile').click() : $('#ger').click(); };
  const tus = e => { if (/SELECT|INPUT/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft') $('#ile').click(); if (e.key === 'ArrowRight') $('#ger').click(); if (e.key === 'Escape') kapat(); }, boy = () => { sus(); ciz(p); };
  addEventListener('keydown', tus); genis.addEventListener('change', boy); cikis = () => { y++; clearTimeout(yazilan); if (p) yaz('s:son', p); removeEventListener('keydown', tus); genis.removeEventListener('change', boy); };
  if (await ciz(p) && ilk > 0) gosterSure(ilk);
}
let mikVar = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
function sureAc(n, ilk) {
  const s = sure(n); ayar.sonSure = n; yerel(); if (s.kisa) sureSes(n).catch(() => {});
  let ezber = false, giz = 1; const kayitlar = {}; let kaydeden = null;
  const S = EZBER_SIRA(), sn = S[S.indexOf(s) + 1];
  ana.innerHTML = `<section class="bant sir sbas"><div class="ic"><div><a href="#sureler" class="sira" style="gap:4px;min-height:44px;font-weight:600">${ikon('geri')}Kur’an</a><h1>${s.ad} suresi</h1><p class="soluk" id="du" style="margin:8px 0 18px"></p><div class="sira"><button class="dg ana" id="hep">${ikon('cal')}Sureyi dinle</button><a class="dg" href="#ezber-${n}">Adım adım ezberle</a><a class="dg" href="#sayfa-${sayfaBul(s.bas + 1)}">Mushafta aç</a></div></div><span class="ar">${s.ar}</span></div></section>
  <div class="ayar bant"><div>${s.a.length > 15 ? `<select class="dg kucuk" id="agit" aria-label="Ayete git">${s.a.map((_, i) => `<option value="${i + 1}">${i + 1}. ayet</option>`).join('')}</select>` : ''}<button class="dg kucuk" data-m="ezber">Kelimeleri gizle</button><button class="dg kucuk" data-m="gz" hidden></button><button class="dg kucuk" data-m="renk">Tecvid rengi</button><button class="dg kucuk" data-m="okunus">Okunuş</button><button class="dg kucuk" data-m="meal">Meal</button>
   <select class="dg kucuk" id="tek" aria-label="Her ayetin tekrarı">${[1, 2, 3, 5, 10].map(x => `<option value="${x}">${x === 1 ? 'Tekrarsız' : x + ' tekrar'}</option>`).join('')}</select><select class="dg kucuk" id="hiz" aria-label="Okuma hızı">${[[.7, 'Çok yavaş'], [.85, 'Yavaş'], [1, 'Normal hız'], [1.2, 'Hızlı']].map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select></div></div>
  <section class="bant" style="padding-top:12px"><div class="lej" id="lej"></div>${n > 1 && n !== 9 ? `<p class="ar besmele">${SURELER[0].a[0].m}</p>` : ''}<div id="ay"></div>
  <div class="sira" style="margin-top:28px">${sn ? `<a class="dg" href="#sure-${sn.no}">Sıradaki: ${sn.ad}</a>` : ''}</div></section>`;
  $('#tek').value = ayar.tekrar; $('#hiz').value = ayar.hiz; $('#tek').onchange = e => { ayar.tekrar = +e.target.value; yerel(); }; $('#hiz').onchange = e => { ayar.hiz = +e.target.value; P.playbackRate = ayar.hiz; yerel(); };
  const durum = () => { const e = ezberli(s), t = s.a.length; $('#du').textContent = e === t ? `${t} ayetin hepsi ezberinde.` : e ? `${t} ayetin ${e} tanesi ezberinde.` : `${t} ayet. Bir kelimeye dokununca yalnızca o kelime okunur.`; };
  const kapali = i => giz === 2 || i % 2 === 1;
  const ciz = () => { sus();
    $$('[data-m]').forEach(b => { const m = b.dataset.m; if (m === 'gz') { b.hidden = !ezber; b.textContent = giz === 2 ? 'Bütün kelimeler gizli' : 'Bir kelime açık, biri gizli'; } else b.setAttribute('aria-pressed', !!(m === 'ezber' ? ezber : ayar[m])); });
    $('#lej').innerHTML = ayar.renk && !ezber ? Object.keys(RENK_AD).filter(r => s.a.some(a => a.r.some(x => KURAL_RENK[x[2]] === r))).map(r => `<span style="color:var(--c-${r})">${RENK_AD[r]}</span>`).join('') : '';
    $('#ay').innerHTML = s.a.map((a, i) => { const v = al(`a:${n}:${i + 1}`); return `<article class="ayet ${v ? 'v' : ''}" data-a="${i + 1}"><span class="no">${i + 1}</span><div><p class="ar">${ayetHtml(a, ayar.renk)}${DIZIN.secde.includes(s.bas + i + 1) ? ' <span class="secde" title="Secde ayeti">۩</span>' : ''}</p>${ayar.okunus && !ezber ? `<p class="ok">${a.o}</p>` : ''}${ayar.meal ? `<p class="me">${a.t}</p>` : ''}
     <div class="sira"><button class="dg kucuk" data-e="cal">${ikon('cal')}Dinle</button>${mikVar ? `<button class="dg kucuk" data-e="mik">${ikon('mik')}Sesini kaydet</button>` : ''}<button class="dg kucuk" data-e="ez" aria-pressed="${!!v}">${v ? ikon('tamam') : ''}Ezberledim</button></div></div></article>`; }).join('');
    if (ezber) $$('.ayet').forEach(e => $$('.kl', e).forEach((k, i) => k.classList.toggle('giz', kapali(i)))); durum(); };
  $$('[data-m]').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'ezber') { ezber = !ezber; if (ezber) bildir('Gizli kelimeyi hatırla, sonra dokunup aç.'); } else if (m === 'gz') giz = 3 - giz; else { ayar[m] = ayar[m] ? 0 : 1; yerel(); } ciz(); });
  const oku = async (bas, bit) => { sus(); const j = sira;
    for (let a = bas; a <= bit; a++) for (let t = 0; t < ayar.tekrar; t++) { const el = $(`[data-a="${a}"]`); $$('.aktif').forEach(x => x.classList.remove('aktif')); el.classList.add('aktif');
      const r = el.getBoundingClientRect(); if (r.top < 130 || r.bottom > innerHeight - 130) el.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
      calarGoster(`${s.ad} suresi, ${a}. ayet${ayar.tekrar > 1 ? ` (${t + 1}/${ayar.tekrar})` : ''}`); if (!await ayetCal(n, a, el, ayar.hiz) || j !== sira) return; }
    sus(); };
  $('#hep').onclick = () => oku(1, s.a.length);
  $('#ay').onclick = async e => { const el = e.target.closest('.ayet'); if (!el) return; const a = +el.dataset.a, k = e.target.closest('.kl'), b = e.target.closest('[data-e]')?.dataset.e;
    if (k) { if (k.classList.contains('giz')) return k.classList.remove('giz'); const i = +k.dataset.k, z = baslar(s.a[a - 1].z); sus(); k.classList.add('su'); const j = sira; await ayetOku(n, a, {bas: Math.max(.01, z[i] - .03), son: z[i + 1] || 0, hiz: ayar.hiz}); if (j === sira) sus(); }
    if (b === 'cal') oku(a, a);
    if (b === 'ez') { const v = al(`a:${n}:${a}`) ? 0 : 1; ezberle(n, a, v); el.classList.toggle('v', !!v); const d = $('[data-e=ez]', el); d.setAttribute('aria-pressed', !!v); d.innerHTML = (v ? ikon('tamam') : '') + 'Ezberledim'; durum(); if (v && ezberli(s) === s.a.length) bildir(`${s.ad} suresini tamamladın.`); }
    if (b === 'mik') kaydet(a, el); };
  /* kendi sesini kaydet, sonra hocayla art arda dinle */
  async function kaydet(a, el) { const d = $('[data-e=mik]', el);
    if (kaydeden) { kaydeden.stop(); return; }
    if (kayitlar[a]) { sus(); const j = sira; calarGoster('Önce sen, sonra Husarî'); const ok = await cal(kayitlar[a]); if (!ok || j !== sira) return; URL.revokeObjectURL(kayitlar[a]); delete kayitlar[a]; d.innerHTML = ikon('mik') + 'Sesini kaydet'; await ayetCal(n, a, el); if (j === sira) sus(); return; }
    sus(); let ak; try { ak = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (x) { bildir(x.name === 'NotFoundError' ? 'Mikrofon bulunamadı.' : 'Mikrofon burada kullanılamıyor.'); mikVar = false; $$('[data-e=mik]').forEach(z => z.remove()); return; }
    const par = [], m = kaydeden = new MediaRecorder(ak); m.ondataavailable = e => par.push(e.data);
    m.onstop = () => { ak.getTracks().forEach(t => t.stop()); kaydeden = null; kayitlar[a] = URL.createObjectURL(new Blob(par, {type: m.mimeType})); if (d.isConnected) { d.classList.remove('ana'); d.innerHTML = ikon('cal') + 'Karşılaştır'; } };
    m.start(); d.classList.add('ana'); d.innerHTML = ikon('dur') + 'Kaydı bitir'; }
  cikis = () => { if (kaydeden) kaydeden.stop(); };
  ciz();
  const var_ = a => { const el = $(`[data-a="${a}"]`); if (!el) return; el.scrollIntoView({block: 'start'}); requestAnimationFrame(() => el.scrollIntoView({block: 'start'})); };
  if ($('#agit')) $('#agit').onchange = e => var_(e.target.value);
  if (ilk > 0) { setTimeout(() => { if ($('#agit')) $('#agit').value = ilk; var_(ilk); }, 0); }
}

/* ---------- Ezber dersi: dinle, yarısını hatırla, tamamını hatırla ---------- */
const EVRE = ['Dinle', 'Yarısını hatırla', 'Tamamını hatırla'];
function ezberDers(n) {
  const s = sure(n); ayar.sonSure = n; yerel(); if (s.kisa) sureSes(n).catch(() => {});
  let a = s.a.findIndex((_, i) => !al(`a:${n}:${i + 1}`)) + 1, e = 0; if (!a) a = 1;
  const okuA = async kez => { sus(); const j = sira; for (let i = 0; i < kez; i++) { calarGoster(kez > 1 ? `Dinle ve tekrarla (${i + 1}/${kez})` : `${a}. ayet`); if (!await ayetCal(n, a, $('.metin'), ayar.hiz) || j !== sira) return; } sus(); };
  const ciz = () => { sus(); const x = s.a[a - 1], on = a > 1 && e === 2 ? s.a[a - 2] : null;
    ana.innerHTML = `<section class="bant"><div class="ezd"><div class="gez"><a href="#sure-${n}">${ikon('geri')}${s.ad} suresi</a><span class="soluk">${a}. ayet / ${s.a.length}</span></div>
     ${s.a.length <= 30 ? noktalar(s.a.length, i => al(`a:${n}:${i + 1}`)) : `<div class="olc" style="width:min(100%,460px)"><i style="width:${ezberli(s) / s.a.length * 100}%"></i></div>`}
     <div class="evre">${EVRE.map((v, i) => `<span class="${i <= e ? 'v' : ''}">${v}</span>`).join('')}</div>
     ${on ? `<p class="ar soluk" style="font-size:28px;line-height:1.9">${on.m}</p>` : ''}
     <p class="ar metin">${ayetHtml(x, e === 0)}</p>
     ${e === 0 ? `<div><p style="font-weight:600">${x.o}</p><p class="soluk">${x.t}</p></div>` : `<p class="soluk">${e === 1 ? 'Ayeti sesli oku. Takıldığın kelimeye dokununca açılır.' : on ? 'Önceki ayetin ardından bu ayeti ezberden oku, sonra açıp kontrol et.' : 'Ayeti ezberden oku, sonra açıp kontrol et.'}</p>`}
     <div class="sira">${e === 0 ? `<button class="dg" id="uc">${ikon('cal')}3 kez dinle</button>` : '<button class="dg" id="gos">Kelimeleri aç</button><button class="dg" id="uc">' + ikon('cal') + 'Dinle</button><button class="dg" id="don">Baştan çalış</button>'}
     <button class="dg ana" id="dvm">${['Yarısını gizle', 'Tamamını gizle', 'Ezberledim'][e]}</button></div></div></section>`;
    if (e) $$('.kl').forEach((k, i) => { k.classList.toggle('giz', e === 2 || i % 2 === 1); k.onclick = () => k.classList.remove('giz'); });
    $('#uc').onclick = () => okuA(e ? 1 : 3); if ($('#gos')) $('#gos').onclick = () => $$('.giz').forEach(k => k.classList.remove('giz')); if ($('#don')) $('#don').onclick = () => { e = 0; ciz(); };
    $('#dvm').onclick = () => { if (e < 2) { e++; return ciz(); } ezberle(n, a, 1); e = 0;
      if (a < s.a.length) { a++; return ciz(); } sus(); const sn = EZBER_SIRA().find(z => ezberli(z) < z.a.length);
      ana.innerHTML = `<section class="bant"><div class="ezd">${s.a.length <= 30 ? noktalar(s.a.length, i => al(`a:${n}:${i + 1}`)) : `<div class="olc" style="width:min(100%,460px)"><i style="width:${ezberli(s) / s.a.length * 100}%"></i></div>`}<h1>${s.ad} suresinin sonuna geldin</h1><p class="ar metin">${s.ar}</p><p class="soluk">Yarın ilk tekrarını burada bulacaksın. Bugün bir de baştan sona, bakmadan oku.</p><div class="sira"><a class="dg ana" href="#sure-${n}">Sureyi baştan sona oku</a>${sn && sn !== s ? `<a class="dg" href="#ezber-${sn.no}">Sıradaki: ${sn.ad}</a>` : ''}</div></div></section>`; }; };
  ciz();
}
/* zamanı gelen ayetleri tek tek sorar */
function tekrar() {
  const d = tekrarlar(), t = d.length; let i = 0;
  const ciz = async () => { sus(); if (i < t && !d[i][0].a[0]) { try { await yukle(d[i][0].no); } catch { return bildir('Ayet yüklenemedi. Bağlantını kontrol et.'); } if (rota()[0] !== 'ezber') return; } if (i >= t) { ana.innerHTML = `<section class="bant"><div class="ezd"><h1>${t ? 'Bugünün tekrarı tamam' : 'Bugün tekrar yok'}</h1><p class="soluk">${say('a:') ? 'Ayetler unutulmadan hemen önce burada yeniden karşına çıkar.' : 'Bir ayeti ezberlediğinde ertesi gün burada tekrarı gelir.'}</p><a class="dg ana" href="#sureler">Yeni ayet ezberle</a></div></section>`; return; }
    const [s, a] = d[i], x = s.a[a - 1], on = s.a[a - 2], k = `r:${s.no}:${a}`;
    ana.innerHTML = `<section class="bant"><div class="ezd"><div class="gez"><a href="#bugun">${ikon('geri')}Bugün</a><span class="soluk">${i + 1} / ${t}</span></div><h1>${s.ad}, ${a}. ayet</h1>${on ? `<p class="ar soluk" style="font-size:28px;line-height:1.9">${on.m}</p>` : ''}<p class="ar metin">${ayetHtml(x)}</p><p class="soluk">${x.t}</p><div class="sira" id="b"><button class="dg ana" id="ac">Okudum, göster</button></div></div></section>`;
    $$('.metin .kl').forEach(z => { z.classList.add('giz'); z.onclick = () => z.classList.remove('giz'); });
    $('#ac').onclick = () => { $$('.giz').forEach(z => z.classList.remove('giz')); $('#b').innerHTML = `<button class="dg" id="di">${ikon('cal')}Dinle</button><button class="dg" id="zor">Zorlandım</button><button class="dg ana" id="iyi">Hatırladım</button>`;
      $('#di').onclick = async () => { sus(); const j = sira; await ayetCal(s.no, a, $('.metin')); if (j === sira) sus(); };
      const bit = v => { yaz(k, v); emek(); i++; ciz(); }; $('#zor').onclick = () => bit(0); $('#iyi').onclick = () => bit(Math.min(ARALIK.length - 1, al(k) + 1)); }; };
  ciz();
}

/* ---------- Alıştırma ---------- */
const havuz = () => { const o = HARFLER.map((_, i) => i + 1).filter(i => al('h:' + i)); return o.length >= 4 ? o : HARFLER.map((_, i) => i + 1).slice(0, 10); };
/* önce daha önce yanlış yapılanlar */
const agirlik = (d, id) => kari(d).sort((a, b) => al('x:' + id(b)) - al('x:' + id(a)));
const karma = (d, id, n) => { const s = agirlik(d, id), z = s.filter(x => al('x:' + id(x))).slice(0, Math.ceil(n / 2)), r = kari(d.filter(x => !z.includes(x))), o = [...z, ...r]; while (o.length < n) o.push(...kari(d)); return kari(o.slice(0, n)); };
const MOD = {
  ses: ['Harfi duy', 'Heceyi dinle, harfini bul.', 'بَ', () => karma(havuz(), i => 'h:' + i, 10).map(n => soruSes(n, Math.random() * 3 | 0))],
  sekil: ['Harfi gör', 'Kelime içindeki şeklinden tanı.', 'ـعـ', () => karma(havuz(), i => 'h:' + i, 10).map(n => soruSekil(n))],
  diz: ['Ayeti diz', 'Kelimeleri doğru sıraya koy.', 'قُلْ هُوَ', () => { const t = KISA.flatMap(s => s.a.map((a, i) => [s, i + 1, kelimeler(a.m).length]).filter(x => x[2] > 2 && x[2] < 8)); const c = t.filter(x => x[0].no === 1 || x[0].no > 104); return karma(c, x => `a:${x[0].no}:${x[1]}`, 6).map(x => soruDiz(x[0], x[1])); }],
  tecvid: ['Kuralı bul', 'Kırmızı yerin tecvidini söyle.', 'مِنْ شَرِّ', () => karma(KURALLAR, k => 't:' + k[0], 8).map(soruTecvid)]};
function alistirma(m) {
  if (!MOD[m]) { const z = Object.keys(kayit).filter(k => k[0] === 'x' && al(k)).length;
    ana.innerHTML = `<section class="bant"><div class="basl"><h1>Alıştırma</h1><p class="soluk">${z ? `Zorlandığın ${z} konu öncelikli sorulacak.` : 'Yanlış yaptıkların sonraki turda daha sık sorulur.'}</p></div><div class="modlar">${Object.entries(MOD).map(([k, x]) => `<button data-git="alistirma-${k}"><h2>${x[0]}</h2><p>${x[1]}</p><span class="ar" aria-hidden="true">${x[2]}</span></button>`).join('')}</div></section>`;
    $$('[data-git]').forEach(b => b.onclick = () => git(b.dataset.git)); return; }
  ana.innerHTML = `<section class="bant"><div style="max-width:720px"><div class="gez" style="margin-bottom:20px"><a href="#alistirma">${ikon('geri')}Alıştırma</a></div><div id="sn"></div></div></section>`;
  const kap = $('#sn'), q = MOD[m][3]();
  sinav(kap, q, (d, y) => { emek(); const g = [...new Map(y.map(z => [z.id, z])).values()];
    kap.innerHTML = `<div class="soru"><h1>${q.length} soruda ${d} doğru</h1>${noktalar(q.length, d)}${g.length ? `<div style="width:100%;text-align:start"><h3 style="margin-bottom:8px">Tekrar bakabileceklerin</h3><div class="sira">${g.map(z => { const [t, a] = z.id.split(':'); return `<a class="dg kucuk" href="#${t === 'h' ? 'harf-' + a : t === 't' ? 'tecvid-' + a : 'sure-' + a}">${z.ad(z.d)}</a>`; }).join('')}</div></div>` : '<p>Hiç yanlışın yok.</p>'}<div class="sira" style="justify-content:center"><button class="dg ana" id="yn">Yeni tur</button><a class="dg" href="#alistirma">Başka alıştırma</a></div></div>`;
    $('#yn').onclick = () => alistirma(m); });
}

/* ---------- Gezinme ---------- */
const NAV = [['bugun', 'Bugün'], ['harfler', 'Harfler'], ['tecvid', 'Tecvid'], ['sureler', 'Kur’an'], ['alistirma', 'Alıştırma']];
let cikis = null, ziyaret = 0;
const git = h => { location.hash = h; };
const rota = () => { const [, a = 'bugun', b, c] = location.hash.match(/^#([a-z]+)(?:-(\w+)(?:-(\d+))?)?$/) || []; return [a, b, c]; };
function ciz(ayniYer) {
  if (cikis) { cikis(); cikis = null; } sus(); const [a, b, c] = rota(), no = ++ziyaret;
  /* suresi henüz inmemiş sayfalar önce metni bekler */
  const ile = f => { const s = sure(+b); if (!s) return git('sureler'); if (s.a[0]) return f(s.no, +c); ana.innerHTML = `<p class="bekle">${s.ad} suresi açılıyor</p>`;
    yukle(s.no).then(() => { if (no === ziyaret) { f(s.no, +c); scrollTo(0, c ? scrollY : 0); } }).catch(() => { if (no === ziyaret) ana.innerHTML = '<p class="bekle">Sure yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p>'; }); };
  const G = {bugun, ezber: () => b ? ile(ezberDers) : tekrar(), sayfa: () => sayfaAc(+b, +c), harfler, harf: () => harf(+b), tecvid: () => b ? kural(b) : tecvid(), sureler, sure: () => ile(sureAc), alistirma: () => alistirma(b)};
  (G[a] || bugun)(); const ust = {harf: 'harfler', sure: 'sureler', ezber: 'sureler', sayfa: 'sureler'}[a] || (G[a] ? a : 'bugun');
  $('#nav').innerHTML = NAV.map(([k, t]) => `<a href="#${k}" ${k === ust ? 'aria-current="page"' : ''}>${ikon(k)}${t}</a>`).join('');
  if (!ayniYer) scrollTo(0, 0);
}
addEventListener('hashchange', () => ciz());
Promise.all([json('sureler.json'), json('ses/harfler.json'), json('indeks.json'), json('ses/dizin.json'), document.fonts.load('200px Hat', 'ا')]).then(([a, b, d, p]) => {
  KISA = a; SESLER = b; DIZIN = d; let g = 0;
  SURELER = d.sureler.map(([ad, ar, n, pk], i) => { const k = a.find(s => s.no === i + 1), s = k ? Object.assign(k, {kisa: true}) : {no: i + 1, ad, ar, pk, a: Array(n).fill(null)}; s.bas = g; g += n; return s; });
  SAYFA = [1, 8, ...d.sayfa.slice(1)]; PARCA = p.map(([s, a, boy, yok]) => ({bas: genel(s, a), boy, yok}));
  ciz(); bulut();
}).catch(() => { ana.innerHTML = '<p class="bekle">İçerik yüklenemedi. Bağlantını kontrol edip sayfayı yenile.</p>'; });
}
