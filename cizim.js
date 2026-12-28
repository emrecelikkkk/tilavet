/* Çini desenleri ve mahreç çizimi */
const LALE = '<g><path d="M0 0C-17-7-19-26-12-46-6-40-3-37 0-52 3-37 6-40 12-46 19-26 17-7 0 0z" fill="var(--k)"/><path d="M0-3C-6-14-6-30 0-44 6-30 6-14 0-3z" fill="var(--b)"/><circle cy="-15" r="2" fill="var(--k)"/><circle cy="-24" r="1.700" fill="var(--k)"/><circle cy="-32" r="1.300" fill="var(--k)"/></g>';
const YAPRAK = '<g><path d="M0 0C10-14 30-20 58-12 46-2 24 10 0 0z" fill="var(--t)"/><path d="M4-1C20-9 36-12 52-11" fill="none" stroke="var(--b)" stroke-width="1.800" stroke-linecap="round"/></g>';
const GUL = (r=44) => {
  const p = (n,len,w,f,o=0) => Array.from({length:n},(_,i)=>`<path transform="rotate(${i*360/n+o})" d="M0 0C${-w}${-len*.4} ${-w}${-len*.8} 0${-len} ${w}${-len*.8} ${w}${-len*.4} 0 0z" fill="${f}"/>`).join('');
  return p(8,r,r*.4,'var(--t)',22.500)+p(8,r*.86,r*.3,'var(--b)')+p(8,r*.6,r*.17,'var(--k)')+`<circle r="${r*.2}" fill="var(--t)"/><circle r="${r*.09}" fill="var(--b)"/>`;
};
/* 200x200 bir karo: köşe gülleri ve kenar laleleri komşu karolarda tamamlanır, ince dallar onları bağlar */
const DAL = '<path d="M30 30C52 24 62 44 82 34 92 28 98 20 100 10" fill="none" stroke="var(--t)" stroke-width="1.600"/><path d="M50 32c2-9 10-13 17-12-1 8-8 14-17 12zM68 37c0 9 6 14 14 15 1-9-5-15-14-15z" fill="var(--t)"/><circle cx="42" cy="42" r="3" fill="var(--k)"/><circle cx="42" cy="42" r="1.200" fill="var(--b)"/>';
const KARO_IC = [0,90,180,270].map(d => `<g transform="rotate(${d} 100 100)"><g>${GUL(33)}</g>${DAL}<g transform="matrix(-1 0 0 1 200 0)">${DAL}</g>
  <g transform="translate(100 0) rotate(180) scale(.5)">${LALE}</g><g transform="translate(100 1) rotate(26) scale(.44)">${YAPRAK}</g><g transform="translate(100 1) scale(-1 1) rotate(26) scale(.44)">${YAPRAK}</g></g>`).join('');
const KARO = `<svg class="karo" viewBox="0 0 200 200" aria-hidden="true">${KARO_IC}</svg>`;
/* harfi kendi mürekkep sınırına göre tam ortalar: kutu 200x200, merkez 0,0 */
const olcer = document.createElement('canvas').getContext('2d');
const harfYazi = (c, boy = 120, en = 150, yuk = 120) => { olcer.font = '200px Hat'; olcer.direction = 'rtl'; olcer.textAlign = 'left'; const m = olcer.measureText(c), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
  const f = Math.min(boy, en / (l + r) * 200, yuk / (a + d) * 200), k = f / 200;
  return `<text font-family="Hat" font-size="${f.toFixed(1)}" text-anchor="end" direction="rtl" x="${((l - r) * k / 2).toFixed(1)}" y="${((a - d) * k / 2).toFixed(1)}" fill="currentColor">${c}</text>`; };
const harfSvg = (c, boy, en, yuk) => `<svg class="hrf" viewBox="-100 -100 200 200" aria-hidden="true">${harfYazi(c, boy, en, yuk)}</svg>`;
/* kemerli çini pano */
const KEMER = 'M58 366V176C58 118 118 104 150 46 182 104 242 118 242 176V366z';
const pano = (c, ek = '') => `<button class="pano" ${ek}><svg viewBox="0 0 300 400" aria-hidden="true"><defs><pattern id="desen" width="75" height="75" patternUnits="userSpaceOnUse" patternTransform="translate(0 25)"><rect width="75" height="75" fill="var(--kobalt)"/><g transform="scale(.375)">${KARO_IC}</g></pattern></defs>
  <rect width="300" height="400" fill="url(#desen)"/><rect x="5" y="5" width="290" height="390" fill="none" stroke="#fff" stroke-width="1.500"/>
  <path d="${KEMER}" fill="var(--kobalt2)" stroke="#fff" stroke-width="7"/><path d="${KEMER}" fill="none" stroke="var(--t)" stroke-width="2.500"/>
  <g class="can" transform="translate(150 222)">${harfYazi(c, 210, 146, 150)}</g></svg><span class="cal-i">${ikon('ses')}</span></button>`;

/* Mahreç bölgeleri: ad ve yandan görünüşteki yeri */
const BOLGE = [['Boğazın dibi',196,226],['Boğazın ortası',194,196],['Boğazın üstü',190,166],['Dil kökü',168,126],['Dil ortası',130,112],['Dilin yanı',112,124],['Dil ucu',89,122],['Diş uçları',80,132],['Dudaklar',60,138]];
const mahrec = i => { const [ad,x,y] = BOLGE[i]; return `<svg class="mahrec" viewBox="20 0 260 260" role="img" aria-label="Çıkış yeri: ${ad}">
  <path class="yuz" d="M84 0C64 22 66 44 62 60 58 74 38 88 36 98 36 106 52 106 56 110 58 116 46 120 46 128 46 134 54 136 60 137 52 140 48 145 50 152 52 158 60 160 58 168 56 176 52 184 60 194 76 210 120 200 138 216 146 226 146 244 146 260L262 260C254 226 262 190 270 160 284 100 268 40 226 0z"/>
  <path class="agiz" d="M58 137C70 134 76 128 80 120 88 104 112 94 138 94 164 94 184 104 200 122 214 142 212 200 210 260L176 260C178 230 176 204 168 190 140 178 96 172 78 152 72 145 66 141 58 137z"/>
  <path class="burun" d="M52 96C80 80 130 72 176 84 200 92 208 108 210 126 204 116 192 104 172 96 140 80 90 88 64 102z"/>
  <path class="dil" d="M88 127C104 114 128 112 148 118 168 126 178 146 178 170 178 184 174 190 168 190 140 180 104 174 90 154 84 146 82 134 88 127z"/>
  <path class="dis" d="M70 119L80 117 79 132 73 132zM73 143L80 143 82 157 74 153z"/>
  <circle class="hale" cx="${x}" cy="${y}" r="20"/><path class="yer" d="M${x} ${y-10}l10 10-10 10-10-10z"/></svg>`; };

const IKON = {
  bugun:'<path d="M12 3c2.500 3 6 3.500 6 3.500S17.500 10 21 12c-3.500 2-3 5.500-3 5.500S14.500 18 12 21c-2.500-3-6-3.500-6-3.500S6.500 14 3 12c3.500-2 3-5.500 3-5.500S9.500 6 12 3z"/>',
  harfler:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  tecvid:'<path d="M3 15c3-8 6-8 9 0s6 8 9 0M12 4v2M8 5v1M16 5v1"/>',
  sureler:'<path d="M12 6.500C9.500 5 6.500 4.500 3 4.500v13.500c3.500 0 6.500.5 9 2 2.500-1.500 5.500-2 9-2V4.500c-3.500 0-6.500.5-9 2zM12 6.500V20"/>',
  alistirma:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  cal:'<path class="d" d="M8 5v14l11-7z"/>', dur:'<path class="d" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>',
  ses:'<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11"/>',
  geri:'<path d="M15 5l-7 7 7 7"/>', ileri:'<path d="M9 5l7 7-7 7"/>', tamam:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  mik:'<path d="M9 5.500a3 3 0 016 0V11a3 3 0 01-6 0zM5.500 11a6.500 6.500 0 0013 0M12 17.500V21"/>', kapat:'<path d="M6 6l12 12M18 6L6 18"/>'};
const ikon = n => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">${IKON[n]}</svg>`;
