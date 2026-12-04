/* ---------- Rumah Kita: place tag on selfie notes ----------
   When someone takes a selfie for a note, ask the phone where it is (the browser asks permission once),
   turn that into a short place name (OpenStreetMap), and save only the name on the note: geo = {place}.
   No coordinates are kept. Shown as "📍 Gambang, Kuantan" on the polaroid and in the open note. */
let kitaGeo = null, kitaGeoReq = 0;
function kitaPlaceName(a){ a = a || {}; const near = a.neighbourhood || a.suburb || a.village || a.hamlet || a.quarter || a.town || a.city_district || '';
 const big = a.city || a.town || a.municipality || a.county || a.state || ''; return [near, big].filter((x, i, l) => x && l.indexOf(x) === i).join(', '); }
function kitaGeoShow(){ const box = document.querySelector('#sheetForm .nsel'); if (!box) return; let el = document.querySelector('#nGeo');
 if (!el) { el = document.createElement('p'); el.id = 'nGeo'; el.className = 'note ngeo-f'; box.after(el); }
 el.innerHTML = kitaGeo === 'busy' ? '📍 Finding where you are…' : kitaGeo && kitaGeo.place ? '📍 ' + esc(kitaGeo.place) + ' <button type="button" class="link" data-geooff="1">Remove</button>' : ''; }
document.addEventListener('change', e => { const i = e.target; if (!i.matches || !i.matches('#sheetForm .nsel input[name=selfie]') || !i.files || !i.files[0]) return;
 if (!('geolocation' in navigator)) return; const req = ++kitaGeoReq; kitaGeo = 'busy'; kitaGeoShow();
 navigator.geolocation.getCurrentPosition(async pos => { try {
   const {latitude: la, longitude: lo} = pos.coords;
   const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=en&lat=' + la.toFixed(3) + '&lon=' + lo.toFixed(3));
   const j = await r.json(); const place = kitaPlaceName(j.address).slice(0, 60);
   if (req === kitaGeoReq) { kitaGeo = place ? {place} : null; kitaGeoShow(); } }
  catch(er) { if (req === kitaGeoReq) { kitaGeo = null; kitaGeoShow(); } } },
  () => { if (req === kitaGeoReq) { kitaGeo = null; kitaGeoShow(); } }, {enableHighAccuracy: false, timeout: 12000, maximumAge: 300000}); }, true);
document.addEventListener('click', e => { if (!e.target.closest('[data-geooff]')) return; e.preventDefault(); kitaGeoReq++; kitaGeo = null; kitaGeoShow(); });
const _noteFormG = noteForm; noteForm = (...a) => { kitaGeoReq++; kitaGeo = null; return _noteFormG(...a); };
const _apiAddG = api.add; api.add = (c, d, ...a) => { if (c === 'notes' && d && d.photo && kitaGeo && kitaGeo.place) { d = {...d, geo: {place: kitaGeo.place}}; kitaGeo = null; } return _apiAddG.call(api, c, d, ...a); };
const kitaGeoTag = n => n && n.geo && n.geo.place ? '<div class="ngeo">📍 ' + esc(String(n.geo.place).slice(0, 60)) + '</div>' : '';
const _noteTileG = noteTile; noteTile = (n, ...a) => { const h = _noteTileG(n, ...a), g = kitaGeoTag(n); return g ? h.replace('</div><div class="nm">', g + '</div><div class="nm">') : h; };
const _noteViewG = noteView; noteView = (n, ...a) => { const r = _noteViewG(n, ...a); const root = n && rootOf(n), g = kitaGeoTag(root), v = document.querySelector('#sheetForm .nview, #sheet .nview'); if (g && v) v.insertAdjacentHTML('beforeend', g); return r; };
