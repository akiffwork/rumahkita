
/* ---------- Rumah Kita Plus: Diet ("Seriously, I need this!") ----------
   Plan > Diet: a 5-question setup, then Today / Progress / Challenge / Makan apa?. Home card, rings on the
   Plan calendar for your own winning days, + button menu, meal-time reminders (functions dietNudge).
   Private: households/<h>/people/<my email>/me/diet holds the plan, the day log and my diet menu.
   Shared: households/<h>/dietchal/<id> holds challenges between grown-ups; each person writes only
   their own score (sc.<member id>), so weights never leave their private doc. */
let DIET = {}, DCH = [], dietL = false;
const DW = {step: 1}; // setup answers before they are saved
const DV = {sub: 'today', menu: '', tip: Math.floor(Math.random() * 50)};
const DTARGETS = {raya: ['Raya', '2027-03-10'], cny: ['CNY', '2027-02-06'], merdeka: ['Merdeka', '2027-08-31'], deepavali: ['Deepavali', '2027-10-29']};
const DDIETS = {
 nosugar: ['No sugar', 'No sweet drinks, kuih or dessert. Easiest to start.'],
 if: ['Intermittent fasting', 'Eat only inside a time window, like 12 pm to 8 pm.'],
 atkins: ['Atkins', 'Low carb: skip nasi, roti and mee, more lauk and sayur.'],
 cal: ['Calorie deficit', 'Eat anything, but keep under a daily calorie number.']};
const DFOODS = [['Nasi lemak', 590], ['Roti canai', 420], ['Roti telur', 400], ['Chapati', 100], ['Thosai', 170], ['Teh tarik', 155], ['Teh O kosong', 5], ['Kopi O kosong', 5], ['Milo ais', 200], ['Nasi campur (1 lauk 2 sayur)', 650], ['Nasi putih 1 cup', 200], ['Mee goreng mamak', 800], ['Nasi goreng', 560], ['Char kuey teow', 620], ['Nasi ayam', 650], ['Tandoori quarter', 280], ['Sup ayam', 250], ['Soto ayam', 360], ['Ikan bakar', 380], ['Satay (1 cucuk)', 45], ['Kuih (1 piece)', 150], ['Buah potong', 80], ['Telur rebus', 75], ['Kacang rebus (cawan)', 150]];
const DCHAL = [
 {id: 'raya', t: 'Raya duel', len: 'raya', d: 'Most points by Raya. Eh, Easy! days plus % of body weight lost.', prize: 'Loser belanja baju raya', pts: 200},
 {id: 'kosong', t: 'Kosong week', len: 7, d: 'No sweet drinks for 7 days. Most Eh, Easy! days wins.', prize: 'Loser masak Saturday dinner', pts: 30},
 {id: 'mamak', t: 'Mamak detox', len: 14, d: 'No roti canai, mee goreng or nasi kandar banjir. Most clean days wins.', prize: 'Winner picks the next makan luar', pts: 50},
 {id: 'drop', t: 'Biggest % drop', len: 30, d: 'Points for Eh, Easy! days and % of body weight lost. Fair for big and small.', prize: 'Winner gets breakfast in bed', pts: 100}];
const D_TIPS = {
 any: [['Encouraging', 'You’re still here. Most people quit before the teh tarik even cools. Steady!'], ['Satire', 'Breaking news: local man discovers teh O kosong, survives. More at 8.'], ['Countdown', '{n} days to {e}. Baju dah tempah? Now let’s make sure it zips.'], ['Cheeky', '“Sikit je” is how every second plate of nasi lemak starts. We see you.'],
  ['Encouraging', 'A Terciduk day is one day, not a verdict. Esok kita sambung.'], ['Satire', 'Scientists still searching for the person who ate just one kuih at an open house.'], ['Cheeky', 'Air kosong: zero calories, zero regret, zero ringgit. Triple win.'], ['Encouraging', 'Every Eh, Easy! day is a ring on your calendar. Fill the month!'],
  ['Satire', 'Economists confirm “nasi tambah” is Malaysia’s fastest growing sector.'], ['Countdown', '{n} days to {e}. Future you in that photo says terima kasih.'], ['Cheeky', 'Pasar malam is a test. You are the main character. Walk past the apam balik.'], ['Encouraging', 'Down a bit, up a bit is normal. Watch the 7-day line, not one morning.'], ["Satire", "Breaking: kenduri guest who said “I’m on a diet” found at dessert table 4 minutes later. Investigation ongoing."], ["Satire", "Study finds 9 out of 10 Malaysians start a diet “after raya”. The 10th is still deciding which raya."], ["Satire", "Kementerian confirms: walking to the car after makan does not count as cardio."], ["Satire", "Local aunty offers seconds, thirds and a tapau. Witnesses say resistance was futile."], ["Satire", "Report: “Jom minum” has never once meant air kosong in recorded history."], ["Satire", "Man claims Milo ais is “basically breakfast”. Nutritionists unavailable for comment, still crying."], ["Satire", "Weighing scale moved to the kitchen “for accuracy”. Scale has requested a transfer."], ["Cheeky", "Durian season is not a food group. Two ulas, then walk away like a hero."], ["Cheeky", "Your WhatsApp group is sharing a cendol spot. Mute it like your ex."], ["Cheeky", "Grab food at 11 pm is a plot twist nobody asked for. Close the app, boss."], ["Cheeky", "Kuih raya jar opened “just to check it’s still fresh”. It is. Close it."], ["Cheeky", "“Makan sikit je, tak baik tolak rezeki.” Rezeki can also be a smaller plate."], ["Cheeky", "Teh tarik kurang manis, kurang susu, kurang tarik. Basically teh O. Order teh O."], ["Encouraging", "Tidur cukup matters. Tired you wants roti bakar kaya. Rested you can say no."], ["Encouraging", "Drink a glass of air kosong before you makan. Half the time it was thirst, not lapar."], ["Encouraging", "Walk to the surau, the kedai or around the taman after dinner. 15 minutes, no gym fees."], ["Encouraging", "You don’t need a perfect week. You need more Eh, Easy! days than last week."], ["Encouraging", "Tambah sayur first, then decide if you still want tambah nasi. Usually you don’t."], ["Countdown", "{n} days to {e}. Small wins every day, big photo at the end."], ["Countdown", "{n} days to {e}. Each Eh, Easy! day is one less “eh, gemuk sikit” from Mak Long."]],
 if: [['Cheeky', 'Window closed. The fridge light is not a lighthouse, bro. You don’t need to visit it.'], ['Encouraging', 'Break the fast with lauk and sayur first, not kuih. Your window, your rules.'], ['Satire', 'Local woman finishes 16 hours without food, immediately asked “dah makan?” by 4 relatives.'], ["Satire", "Officials confirm the 5 pm pasar Ramadan smell is legally a form of psychological warfare."], ["Cheeky", "Black coffee in the window? Yes. Kopi susu with 3 sudu gula? That’s breakfast in disguise."], ["Encouraging", "Hungry waves pass in 20 minutes. Drink water, fold baju, check again."], ["Cheeky", "Last meal is not a farewell party. No need to invite the whole menu."], ["Encouraging", "Keep the window the same each day. Your body likes a routine, like your boss."]],
 atkins: [['Cheeky', 'Roti canai is calling your name. Let it go to voicemail.'], ['Encouraging', 'Nasi campur without nasi is still nasi campur. Tambah sayur, boss.'], ["Satire", "Man orders nasi lemak without nasi. Mak cik serves sambal, ikan bilis and a long stare."], ["Cheeky", "Satay yes. Nasi impit no. Kuah kacang? Sikit je, it hides sugar."], ["Encouraging", "Telur is cheap, fast and fills you up. Rebus a few for the week."], ["Cheeky", "Roti john is roti wearing a costume. Still roti."], ["Encouraging", "Ayam bakar, ikan bakar, sayur campur. Every warung has an Atkins plate if you ask."]],
 nosugar: [['Encouraging', 'Kurang manis isn’t the sad version of the drink. You are the sweet one already.'], ['Cheeky', 'A teh tarik is 6 teaspoons of sugar wearing a nice froth.'], ["Satire", "Bubble tea shop reports 0% sugar option ordered once in 2019. Customer still a legend."], ["Cheeky", "Sos cili, kicap manis, sos tiram: the sneaky sugar gang. Check the label."], ["Encouraging", "Taste buds reset in about two weeks. Soon teh tarik will taste like syrup. Promise."], ["Cheeky", "Air sirap bandung at the kenduri is pink sugar water. Air kosong is free and sexy."], ["Encouraging", "Craving manis? Buah first: jambu, betik, epal. If still nak, then think about it."]],
 cal: [['Cheeky', 'Mee goreng mamak: 800 kcal. Chapati with dhal: about 200. Choose your fighter.'], ['Encouraging', 'Log it even when it’s nasi lemak. Honest numbers beat perfect days.'], ["Satire", "Nasi kandar banjir officially reclassified as a beverage. Calories unchanged."], ["Cheeky", "Roti canai: about 300. Roti canai with telur and extra kuah: you don’t want to know."], ["Encouraging", "Use a smaller plate. Same nasi campur, less space for “sikit lagi”."], ["Cheeky", "Teh tarik 2 times a day is about 300 kcal. That’s a whole lunch, mostly gula."], ["Encouraging", "Log before you eat, not after. It’s easier to change a plan than a regret."]]};
const D_MENU = {
 atkins: ['Skip nasi, roti, mee. Extra sayur instead. Watch kicap manis.', [['Breakfast','Telur dadar bawang cili, teh O kosong','Telur separuh masak x2, kopi O kosong'],['Lunch','Ayam masak merah (no sugar), kangkung belacan','Economy rice tanpa nasi: 1 lauk, 2 sayur, kuah sikit'],['Dinner','Ikan bakar air asam, sambal terung','Ayam percik or tandoori, salad, no naan'],['Snack','Kacang tanah segenggam, timun with sambal','Satay 3 cucuk, kuah kacang asing']]],
 if: ['Break the fast with protein and sayur first, not kuih. The window is not a buffet licence.', [['Before window','Air kosong, kopi O or teh O kosong','Same, at any kedai'],['First meal','Half nasi, ikan goreng kunyit, sayur campur, telur','Nasi campur: half nasi, ikan, 2 sayur'],['Snack','Jambu batu, betik, tembikai, yogurt','Kacang rebus, jagung rebus'],['Last meal','Sup ayam with sayur and tauhu','Sup tulang or soto ayam, no extra nasi impit']]],
 nosugar: ['A teh tarik can hide 6 teaspoons of sugar. Kosong or air suam wins.', [['Breakfast','Oats with pisang (no sugar), telur rebus','Roti telur or chapati with dhal, teh O kosong'],['Lunch','Nasi, ikan asam pedas (no sugar), sayur','Nasi kerabu with ikan, no sambal manis'],['Dinner','Ayam bakar with kicap cair, salad','Ikan bakar air asam, nasi putih'],['Snack','Buah segar, kacang','Buah potong at pasar malam']]],
 cal: ['Mee goreng mamak alone can be 700 to 900 kcal.', [['Breakfast','2 wholemeal bread, 2 telur (about 300)','2 chapati with dhal, teh O kosong (about 250)'],['Lunch','1 cup nasi, ayam panggang, sayur (about 500)','Nasi campur: 1 scoop, 1 lauk, 2 sayur, no banjir'],['Dinner','Sup ayam tauhu sayur, half cup nasi (about 450)','Tandoori quarter with acar (about 300)'],['Snack','Buah, yogurt (about 150)','Jagung rebus']]]};
const DCHECK = {atkins: ['No nasi, roti or mee', 'No sweet drinks', 'Sayur with every meal'], nosugar: ['No sweet drinks (kosong only)', 'No kuih or dessert', 'No sos manis / kicap manis']};
const DSLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Any time'];
const DACT = [[1.2, 'Mostly sitting', 'Office work, little walking'], [1.375, 'Light', 'Walk or exercise 1 to 3 days a week'], [1.55, 'Moderate', 'Exercise 3 to 5 days a week'], [1.725, 'Very active', 'Hard exercise or physical job most days']];
const RM_WEEK = 7700; // kcal in about 1 kg of body fat

/* ---------- storage ---------- */
const dietDoc = () => FB.doc(fs, 'households', HH, 'people', myKey(), 'me', 'diet');
function dietSave(){ DIET = JSON.parse(JSON.stringify(DIET)); if (fs && mode === 'db') return guard(FB.setDoc(dietDoc(), DIET)); try { localStorage.setItem('rk-demo:diet', JSON.stringify(DIET)); } catch(e) {} render(); }
function chalPut(id, doc){ if (fs && mode === 'db') return guard(FB.setDoc(FB.doc(fs, 'households', HH, 'dietchal', id), doc)); const i = DCH.findIndex(c => c.id === id); if (i >= 0) DCH[i] = {id, ...doc}; else DCH.push({id, ...doc}); dchLocal(); }
function chalPatch(id, patch){ if (fs && mode === 'db') return guard(FB.updateDoc(FB.doc(fs, 'households', HH, 'dietchal', id), patch));
 const c = DCH.find(x => x.id === id); if (!c) return; Object.entries(patch).forEach(([k, v]) => { const p = k.split('.'); let o = c; while (p.length > 1) { const q = p.shift(); o = o[q] = o[q] || {}; } o[p[0]] = v; }); dchLocal(); }
function chalDel(id){ if (fs && mode === 'db') return guard(FB.deleteDoc(FB.doc(fs, 'households', HH, 'dietchal', id))); DCH = DCH.filter(c => c.id !== id); dchLocal(); }
function dchLocal(){ try { localStorage.setItem('rk-demo:dietchal', JSON.stringify(DCH)); } catch(e) {} render(); }
{ const _kl = kitaListen; kitaListen = unsubs => { _kl(unsubs); if (!KITA || !HH || !fs) return; DIET = {}; DCH = [];
  unsubs.push(FB.onSnapshot(dietDoc(), s => { DIET = s.data() || {}; render(); }, e => console.warn('diet', e.code)));
  unsubs.push(FB.onSnapshot(FB.collection(fs, 'households', HH, 'dietchal'), s => { DCH = s.docs.map(d => ({id: d.id, ...d.data()})); render(); }, e => console.warn('dietchal', e.code))); }; }
if (DEMO) try { DIET = JSON.parse(localStorage.getItem('rk-demo:diet') || '{}'); DCH = JSON.parse(localStorage.getItem('rk-demo:dietchal') || '[]'); } catch(e) {}

/* ---------- helpers ---------- */
const dOn = () => !!DIET.diet;
const dLog = d => (DIET.log || {})[d] || {};
const dSetLog = (d, patch) => { DIET.log = DIET.log || {}; DIET.log[d] = {...dLog(d), ...patch}; Object.keys(DIET.log[d]).forEach(k => DIET.log[d][k] === null && delete DIET.log[d][k]); };
const dWeights = () => Object.keys(DIET.log || {}).sort().filter(d => DIET.log[d].kg).map(d => [d, DIET.log[d].kg]);
const dKg0 = () => Number(DIET.kg0) || 0, dGoal = () => Number(DIET.goal) || 0;
const dNow = () => { const w = dWeights(); return w.length ? w[w.length - 1][1] : dKg0(); };
const dEnd = () => DIET.target === 'own' ? (DIET.own || addDays(today(), 60)) : (DTARGETS[DIET.target] || DTARGETS.raya)[1];
const dEndName = () => DIET.target === 'own' ? 'your date' : (DTARGETS[DIET.target] || DTARGETS.raya)[0];
const dDays = () => Math.max(0, diff(dEnd()));
const dRes = d => dLog(d).r;
const dDaysIn = () => Object.keys(DIET.log || {}).filter(d => DIET.log[d].r && d >= (DIET.start || '')).length;
const dWon = () => Object.values(DIET.log || {}).filter(x => x.r === 'w').length;
const dStreak = () => { let n = 0, d = dRes(today()) ? today() : addDays(today(), -1); while (dRes(d) === 'w') { n++; d = addDays(d, -1); } return n; };
const dBest = () => { let best = 0, n = 0, d = DIET.start || today(); while (d <= today()) { n = dRes(d) === 'w' ? n + 1 : 0; best = Math.max(best, n); d = addDays(d, 1); } return best; };
const dFood = () => dLog(today()).food || [];
const dKcal = () => dFood().reduce((a, f) => a + (Number(f.k) || 0), 0);
const dTips = () => [...(D_TIPS[DIET.diet] || []), ...D_TIPS.any].filter(t => DIET.sat !== false || t[0] !== 'Satire');
const dTipTxt = t => t[1].replace('{n}', dDays()).replace('{e}', dEndName());
const dKL = () => new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date()).replace(/^24/, '00');
const dTime = s => { if (!s) return ''; const [h, m] = s.split(':').map(Number); return ((h + 11) % 12 + 1) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
const dWinEnd = (o = DIET) => { const [h, m] = (o.ifstart || '12:00').split(':').map(Number), eat = 24 - parseInt(o.ifwin || '16'); return String((h + eat) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const dSub = (o = DIET) => o.diet === 'if' ? (o.ifwin || '16:8') + ' · eat ' + dTime(o.ifstart || '12:00') + ' to ' + dTime(dWinEnd(o)) : o.diet === 'cal' ? Number(o.kcal || 0).toLocaleString('en-MY') + ' kcal a day' : o.diet === 'atkins' ? (o.mode === 'strict' ? 'Strict, about 20 g carbs' : 'Easy, about 50 g carbs') : (o.mode === 'strict' ? 'Strict, no added sugar' : 'Easy, kurang manis allowed');
const dAdults = () => S.members.filter(m => ADULT(m) && m.id !== meId());
const dWho = id => (member(id) || {}).name || 'them';
const dRow = (l, v) => '<div class="row" style="justify-content:space-between;gap:10px;padding:6px 0"><span>'+l+'</span><b style="white-space:nowrap">'+v+'</b></div>';
const dTile = (v, l, bg, fg) => '<div class="stat dtile" style="background:'+bg+'"><div class="v" style="color:'+(fg||'inherit')+'">'+v+'</div><div class="l">'+l+'</div></div>';
const dRing = r => r === 'w' ? 'dw' : r === 'h' ? 'dh' : '';
const dOpt = (k, v, title, sub) => '<button type="button" class="dopt'+(DW[k] === v ? ' on' : '')+'" data-dset="'+k+':'+v+'"><b>'+esc(title)+'</b>'+(sub ? '<span>'+esc(sub)+'</span>' : '')+'</button>';
const dChip = (k, v, l) => '<button type="button" class="chip'+(String(DW[k]) === String(v) ? ' on' : '')+'" data-dset="'+k+':'+v+'">'+esc(l)+'</button>';
const dCheckBtns = () => '<div class="dres"><button type="button" class="btn dw" data-dact="w">Eh, Easy!</button><button type="button" class="btn ghost" data-dact="h">Hampir</button><button type="button" class="btn ghost dk" data-dact="k">Terciduk</button></div>';
const dPicked = r => '<div class="banner" style="margin:0;display:flex;justify-content:space-between;gap:8px;background:'+({w:'var(--sageSoft)',h:'var(--mangoSoft)',k:'var(--chiliSoft)'})[r]+'"><span>'+({w:'Eh, Easy! '+dStreak()+'-day streak. Green ring on your calendar.',h:'Hampir. Dashed ring on your calendar.',k:'Terciduk today. One day is not a verdict. Your total stays.'})[r]+'</span><button type="button" class="link" data-dact="undo">Undo</button></div>';

/* ---------- calorie deficit: maintenance calculator (Mifflin-St Jeor) ---------- */
const dBMR = (o = DW) => { const kg = parseFloat(o.kg0), cm = parseFloat(o.cm), age = parseFloat(o.age); if (!(kg > 30 && cm > 120 && age >= 18 && age < 100)) return 0; return Math.round(10 * kg + 6.25 * cm - 5 * age + (o.sex === 'f' ? -161 : 5)); };
const dMaint = (o = DW) => Math.round(dBMR(o) * (Number(o.act) || 1.375) / 10) * 10;
const dFloor = (o = DIET) => o.sex === 'f' ? 1200 : 1500;
function dKcalWarn(o = DW){ const t = Number(o.kcal) || 0, m = dMaint(o), b = dBMR(o), w = [];
 if (t < dFloor(o)) w.push('Under '+dFloor(o).toLocaleString('en-MY')+' kcal a day is too low for most '+(o.sex === 'f' ? 'women' : 'men')+' without a doctor watching. You may miss nutrients, lose muscle and feel weak.');
 if (b && t < b) w.push('It is below what your body burns just resting ('+b.toLocaleString('en-MY')+' kcal).');
 if (m && m - t > 1000) w.push('It cuts over 1,000 kcal a day, more than 1 kg a week. Fast loss is hard to keep.');
 return w; }
const dKcalOpts = () => { const m = dMaint(); return [[250, 'Gentle'], [500, 'Steady'], [750, 'Faster']].map(([d, l]) => [Math.max(800, Math.round((m - d) / 10) * 10), l]); };
function dCalcOut(){ const m = dMaint();
 if (!m) return '<p class="note">Fill in your weight above, plus height and age, to get your number. You must be 18 or older.</p>';
 const opts = dKcalOpts(); if (!DW.kcalOwn && !opts.some(o => o[0] === Number(DW.kcal))) DW.kcal = opts[1][0];
 return '<div class="dburn"><div class="m">You burn about</div><div class="big">'+m.toLocaleString('en-MY')+' kcal <span>a day</span></div><div class="m" style="font-size:12px">Resting: '+dBMR().toLocaleString('en-MY')+' kcal · eat this much and your weight stays the same</div></div>'
  + '<span class="dlbl">Your daily target</span><div class="chips" style="flex-wrap:wrap">' + opts.map(([k, l]) => '<button type="button" class="chip'+(Number(DW.kcal) === k && !DW.kcalOwn ? ' on' : '')+'" data-dkcal="'+k+'">'+l+' · '+k.toLocaleString('en-MY')+'</button>').join('') + '</div>'
  + '<p class="note" style="margin:2px 0 0">Gentle about 0.25 kg a week, Steady about 0.5 kg, Faster about 0.75 kg.</p>'; }
function dCalcWarn(){ const m = dMaint(); if (!m) return ''; const w = dKcalWarn();
 return w.length ? '<div class="banner" style="margin:10px 0 0;background:var(--chiliSoft)"><b>Too low, please be careful.</b> '+w.map(esc).join(' ')+' Try at least '+Math.max(dFloor(DW), dBMR()).toLocaleString('en-MY')+' kcal.</div>'
  : '<div class="banner" style="margin:10px 0 0;background:var(--sageSoft)">'+Number(DW.kcal).toLocaleString('en-MY')+' kcal a day looks safe. About '+Math.max(0, (m - DW.kcal) * 7 / RM_WEEK).toFixed(2)+' kg a week.</div>'; }
function dCalc(){
 return '<span class="dlbl">Your maintenance calories</span><p class="note" style="margin:0 0 6px">A quick estimate of what you burn in a day, so we can set a safe target.</p>'
  + '<div class="chips">' + dChip('sex', 'm', 'Lelaki') + dChip('sex', 'f', 'Perempuan') + '</div>'
  + '<div class="dgrid2"><label><span class="dlbl" style="margin-top:0">Height (cm)</span><input id="dCm" data-dw="cm" inputmode="numeric" placeholder="170" value="'+esc(DW.cm || '')+'"></label><label><span class="dlbl" style="margin-top:0">Age</span><input id="dAge" data-dw="age" inputmode="numeric" placeholder="35" value="'+esc(DW.age || '')+'"></label></div>'
  + '<span class="dlbl">How active are you?</span><select id="dAct" data-dw="act">' + DACT.map(([v, l, d]) => opt(v, l + ' · ' + d, DW.act || 1.375)).join('') + '</select>'
  + '<div id="dCalcOut">' + dCalcOut() + '</div>'
  + '<label class="dlbl" for="dKcalIn">Or type your own (kcal)</label><input id="dKcalIn" data-dw="kcalIn" inputmode="numeric" value="'+(DW.kcalOwn ? esc(DW.kcal) : '')+'" placeholder="'+esc(DW.kcal || '')+'">'
  + '<div id="dCalcWarn">' + dCalcWarn() + '</div>'
  + '<p class="note" style="font-size:12px;margin-top:10px">Estimate only (Mifflin-St Jeor formula), not medical advice. Real needs differ by body and health. Not for under 18s, pregnancy or breastfeeding, or if you have diabetes, kidney or heart problems or an eating disorder: please see a doctor or dietitian first.</p>';
}
// Typing only updates the numbers around the box, never the box itself, so the cursor and keyboard stay put.
document.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-dw]'); if (!t) return; const k = t.dataset.dw, v = t.value;
 if (k === 'kcalIn') { const n = parseInt(v); DW.kcalOwn = n > 0; if (n > 0) DW.kcal = n; } else DW[k] = k === 'act' ? Number(v) : v;
 if (DW.diet === 'cal' && DW.step === 2) { const o = $('#dCalcOut'), w = $('#dCalcWarn'); if (o && k !== 'kcalIn') o.innerHTML = dCalcOut(); if (w) w.innerHTML = dCalcWarn();
  document.querySelectorAll('[data-dkcal]').forEach(b => b.classList.toggle('on', !DW.kcalOwn && +b.dataset.dkcal === Number(DW.kcal))); }
 const nb = document.querySelector('[data-dact=next]'); if (nb) { const ok = dStepOk(); nb.disabled = !ok; nb.style.opacity = ok ? '' : '.5'; }
 const l = $('#dLose'); if (l) l.textContent = dLoseTxt(); });
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('select[data-dw]')) e.target.dispatchEvent(new Event('input', {bubbles: true})); });

/* ---------- setup: one question per screen ---------- */
const dLoseTxt = () => { const l = (parseFloat(DW.kg0) || 0) - (parseFloat(DW.goal) || 0); return l > 0 ? 'That\'s ' + l.toFixed(1) + ' kg to lose.' : ''; };
function dStepOk(){ const s = DW.step;
 if (s === 1) return !!DW.diet;
 if (s === 2) return parseFloat(DW.kg0) > 30 && parseFloat(DW.goal) > 30 && (DW.diet !== 'cal' || (dMaint() > 0 && Number(DW.kcal) >= 800));
 if (s === 3) return DW.target !== 'own' || (DW.own && DW.own > today());
 if (s === 5) return !!DW.wantChal;
 return true; }
function dWizStart(edit){ Object.keys(DW).forEach(k => delete DW[k]);
 Object.assign(DW, {step: 1, ifwin: '16:8', ifstart: '12:00', mode: 'easy', target: 'raya', own: '', times: ['08:00', '13:00', '20:00'], sat: true, inches: false, sex: 'm', act: 1.375, kcal: 0, kcalOwn: false, wantChal: null},
  edit ? {diet: DIET.diet, ifwin: DIET.ifwin || '16:8', ifstart: DIET.ifstart || '12:00', mode: DIET.mode || 'easy', kg0: String(dNow() || ''), goal: String(DIET.goal || ''), inches: !!DIET.inches, target: DIET.target || 'raya', own: DIET.own || '', times: [...(DIET.times || ['08:00', '13:00', '20:00'])], sat: DIET.sat !== false, sex: DIET.sex || 'm', age: DIET.age || '', cm: DIET.cm || '', act: DIET.act || 1.375, kcal: DIET.kcal || 0, kcalOwn: !!DIET.kcalOwn, wantChal: 'none', edit: true} : {}); }
function dWizard(){
 if (!DW.diet && DW.step === 1 && DW.ifwin === undefined) dWizStart();
 const s = DW.step, N = DW.edit ? 4 : 5; let q = '', body = '';
 if (s === 1) { q = 'Which diet are you doing?'; body = Object.entries(DDIETS).map(([k, [n, d]]) => dOpt('diet', k, n, d)).join('')
   + (DW.diet === 'if' ? '<span class="dlbl">Window</span><div class="chips">' + ['16:8','14:10','18:6'].map(w => dChip('ifwin', w, w)).join('') + '</div><span class="dlbl">First meal from</span><div class="chips">' + ['10:00','12:00','13:00'].map(w => dChip('ifstart', w, dTime(w))).join('') + '</div><p class="note">You eat '+dTime(DW.ifstart)+' to '+dTime(dWinEnd(DW))+'.</p>' : '')
   + (DW.diet === 'atkins' || DW.diet === 'nosugar' ? '<span class="dlbl">How strict?</span><div class="chips">' + dChip('mode', 'easy', 'Easy') + dChip('mode', 'strict', 'Strict') + '</div><p class="note">'+esc(dSub(DW))+'</p>' : ''); }
 if (s === 2) { q = 'What\'s your goal?';
   body = '<div class="dgrid2"><label><span class="dlbl">Weight now (kg)</span><input id="dKg" data-dw="kg0" inputmode="decimal" placeholder="84.0" value="'+esc(DW.kg0 || '')+'"></label><label><span class="dlbl">Goal (kg)</span><input id="dGoal" data-dw="goal" inputmode="decimal" placeholder="76.0" value="'+esc(DW.goal || '')+'"></label></div><p class="note" id="dLose">'+dLoseTxt()+'</p>'
   + (DW.diet === 'cal' ? dCalc() : '')
   + '<span class="dlbl">Track inches too?</span><div class="chips">' + dChip('inches', true, 'Yes, every 2 weeks') + dChip('inches', false, 'Just weight') + '</div>'
   + (DW.inches && !DW.edit ? '<div class="dgrid2">' + ['Waist','Hip','Arm','Thigh'].map(n => '<label><span class="dlbl">'+n+' (inch)</span><input id="dIn'+n+'" data-dw="in'+n+'" inputmode="decimal" value="'+esc(DW['in' + n] || '')+'"></label>').join('') + '</div>' : ''); }
 if (s === 3) { q = 'Until when?'; const end = DW.target === 'own' ? DW.own : (DTARGETS[DW.target] || DTARGETS.raya)[1], days = end ? diff(end) : 0, per = days > 0 ? ((parseFloat(DW.kg0) || 0) - (parseFloat(DW.goal) || 0)) / (days / 7) : 0;
   body = '<p class="note" style="margin-top:0">Pick a date to count down to. Tips will talk about it.</p><div class="chips" style="flex-wrap:wrap">' + Object.entries(DTARGETS).filter(([, [, d]]) => d > addDays(today(), 7)).map(([k, [n, d]]) => dChip('target', k, n + ' · ' + pd(d).toLocaleDateString('en-MY', {day: 'numeric', month: 'short'}))).join('') + dChip('target', 'own', 'Pick a date') + '</div>'
   + (DW.target === 'own' ? '<input type="date" id="dOwn" data-dw="own" value="'+esc(DW.own || '')+'" min="'+addDays(today(), 7)+'">' : '')
   + (days > 0 ? '<div class="banner" style="margin:12px 0 0;background:'+(per > 1 ? 'var(--chiliSoft)' : 'var(--sageSoft)')+'"><b>'+days+' days.</b> That\'s about '+Math.max(0, per).toFixed(1)+' kg a week. '+(per > 1 ? 'A bit fast. Under 1 kg a week is safer, so pick a later date or a smaller goal.' : 'Realistic. Boleh!')+'</div>' : ''); }
 if (s === 4) { q = 'Reminders and tips';
   body = (DW.diet === 'if' ? '<p class="note" style="margin-top:0">We\'ll remind you when your window opens ('+dTime(DW.ifstart)+'), 1 hour before it closes, and when it closes ('+dTime(dWinEnd(DW))+').</p>'
     : '<span class="dlbl" style="margin-top:0">Your meal times</span><div class="dgrid3">' + ['Breakfast','Lunch','Dinner'].map((n, i) => '<label><span class="m" style="font-size:12px;color:var(--muted)">'+n+'</span><input type="time" id="dT'+i+'" data-dwt="'+i+'" value="'+esc(DW.times[i])+'"></label>').join('') + '</div><p class="note">A reminder comes 10 minutes before each, with your tip and target.</p>')
   + '<p class="note">Plus a 9:30 pm check-in if you haven\'t logged. Turn on notifications in Me if you haven\'t.</p><span class="dlbl">Tip style</span>' + dOpt('sat', true, 'Cheeky, with some satire', 'Like a kawan who roasts you but means well') + dOpt('sat', false, 'Gentle only', 'Encouraging, no roasting'); }
 if (s === 5) { q = 'Challenge someone?';
   body = '<p class="note" style="margin-top:0">More fun with a rival. Scores stay hidden until the reveal. You can also do this later.</p>' + (dAdults().length ? DCHAL.map(c => dOpt('wantChal', c.id, c.t + ' · ' + dLen(c.len), c.d)).join('') : '<p class="note">Add another grown-up to your home first.</p>') + dOpt('wantChal', 'none', 'Not now', 'Just me for now'); }
 const ok = dStepOk();
 return '<div class="card dwiz"><div class="dstep">' + Array.from({length: N}, (_, i) => '<i class="'+(i < s ? 'on' : '')+'"></i>').join('') + '</div><div class="m" style="color:var(--muted);font-size:12px">Step '+s+' of '+N+(s === 1 && !DW.edit ? ' · takes a minute' : '')+'</div><h2 class="dq">'+q+'</h2>' + body
  + '<div style="display:flex;gap:8px;margin-top:16px">' + (s > 1 ? '<button type="button" class="btn ghost" data-dact="back">Back</button>' : DW.edit ? '<button type="button" class="btn ghost" data-dact="cancelwiz">Cancel</button>' : '') + '<button type="button" class="btn" style="flex:1'+(ok ? '' : ';opacity:.5')+'" data-dact="next"'+(ok ? '' : ' disabled')+'>'+(s === N ? (DW.edit ? 'Save' : 'Jom start') : 'Next')+'</button></div></div>'
  + (s === 1 ? '<p class="note" style="padding:0 6px">Pregnant, breastfeeding, or on diabetes or blood pressure medicine? Check with your doctor first. Your weight stays private to you.</p>' : '');
}
document.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-dwt]'); if (t) DW.times[+t.dataset.dwt] = t.value; });
const dLen = l => l === 'raya' ? 'Until Raya' : l + ' days';
function dFinish(){ const t = today(), first = !DIET.diet;
 const keep = ['diet','ifwin','ifstart','mode','target','own','times','sat','inches','sex','age','cm','act','kcal','kcalOwn']; keep.forEach(k => DIET[k] = DW[k]);
 if (DW.diet !== 'if') { delete DIET.ifwin; delete DIET.ifstart; } if (DW.diet !== 'cal') { delete DIET.kcal; delete DIET.kcalOwn; }
 DIET.goal = Number(DW.goal); if (first || !DIET.kg0) { DIET.kg0 = Number(DW.kg0); DIET.start = t; } DIET.rem = DIET.rem !== false;
 if (Number(DW.kg0) && (first || Number(DW.kg0) !== dNow())) dSetLog(t, {kg: Number(DW.kg0)});
 if (first && DW.inches) { const inch = {}; ['Waist','Hip','Arm','Thigh'].forEach(n => { const v = parseFloat(DW['in' + n]); if (v) inch[n] = v; }); if (Object.keys(inch).length) dSetLog(t, {inch}); }
 DIET.dmenu = DIET.dmenu || []; DV.sub = 'today';
 const c = DCHAL.find(x => x.id === DW.wantChal); dWizStart(); dietSave(); render();
 if (c && first) setTimeout(() => dChalForm(c), 300);
 toast(first ? 'All set! '+dDays()+' days to '+dEndName()+'. Jom!' : 'Diet updated', {icon: 'ok'}); }

/* ---------- challenges ---------- */
const dMyChal = () => DCH.filter(c => (c.from === meId() || c.to === meId()) && c.st !== 'declined' && !(c.st === 'done' && c.end < addDays(today(), -14)));
const dRivalOf = c => c.from === meId() ? c.to : c.from;
const dChalEnd = c => c.end || addDays(c.start, 6);
const dRevealed = (d) => d < today() || (d === today() && dKL() >= '21:00');
function dScore(from, to){ // my points between two dates: Eh, Easy! 1, Hampir 0.5, 2 per 1% of body weight lost
 let m = 0, h = 0; for (let d = from; d <= to && d <= today(); d = addDays(d, 1)) { const r = dRes(d); if (r === 'w') m++; if (r === 'h') h++; }
 const w = dWeights(), before = [...w].reverse().find(([d]) => d < from) || w.find(([d]) => d >= from && d <= to), after = [...w].reverse().find(([d]) => d <= to);
 const pct = before && after && before[1] ? Math.max(0, (before[1] - after[1]) / before[1] * 100) : 0;
 return {m, h, pct: Math.round(pct * 10) / 10, p: Math.round((m + h * 0.5 + pct * 2) * 10) / 10}; }
const dWeeks = c => { const out = [], end = dChalEnd(c); for (let s = c.start; s <= end; s = addDays(s, 7)) out.push([s, addDays(s, 6) < end ? addDays(s, 6) : end]); return out; };
function dSyncScores(){ if (!dOn()) return; const me = meId(); if (!me) return;
 dMyChal().filter(c => c.st === 'on' && c.start <= today()).forEach(c => { const sc = {}; dWeeks(c).filter(([s]) => s <= today()).forEach(([s, e]) => sc[s] = dScore(s, e)); sc.all = dScore(c.start, dChalEnd(c)); sc.upd = today() > dChalEnd(c) ? addDays(dChalEnd(c), 1) : today();
  if (JSON.stringify(sc) !== JSON.stringify((c.sc || {})[me])) chalPatch(c.id, {['sc.' + me]: sc}); });
 // Final reveal: the winner's points go into Rewards once (a done chore, so it shows in Done too).
 // Wait until both phones have sent their final score (or 3 days, if one never opens the app).
 dMyChal().filter(c => c.st === 'on' && dRevealed(dChalEnd(c)) && (['from', 'to'].every(k => (((c.sc || {})[c[k]] || {}).upd || '') >= dChalEnd(c)) || today() > addDays(dChalEnd(c), 3))).forEach(c => { const a = ((c.sc || {})[c.from] || {}).all || {p: 0}, b = ((c.sc || {})[c.to] || {}).all || {p: 0}; const win = a.p > b.p ? c.from : b.p > a.p ? c.to : '';
  chalPatch(c.id, {st: 'done', win}); if (win && c.pts) api.set('chores', 'dietwin_' + c.id, {title: 'Won ' + (c.t || 'diet challenge'), freq: 'once', who: win, by: c.from, pts: Number(c.pts) || 0, due: today(), doneAt: today(), done: [{d: today(), by: win, p: Number(c.pts) || 0}], diet: true}); }); }
function dChalForm(c){
 const adults = dAdults(); if (!adults.length) return toast('Add another grown-up under Household first', {icon: 'info'});
 openSheet({title: c ? c.t : 'Make my own challenge', submit: 'Send invite', body:
  (c ? '<p class="note" style="margin-top:0">'+esc(c.d)+'</p>' : field('Name', inp('t', '', 'placeholder="Teh tarik ban" maxlength="40"')) + field('Rule', inp('d', '', 'placeholder="No teh tarik, most clean days wins" maxlength="120"')))
  + field('Challenge who?', '<select name="who">'+adults.map(m => opt(m.id, m.name)).join('')+'</select>')
  + '<div class="two"><div>' + field('How long', '<select name="len">'+[7, 14, 30, 60, 'raya'].filter(l => l !== 'raya' || DTARGETS.raya[1] > addDays(today(), 7)).map(l => opt(l, dLen(l), c ? c.len : 14)).join('')+'</select>') + '</div><div>' + field('Reveal', '<select name="rev">'+opt('weekly','Sundays 9 pm')+opt('end','At the end')+'</select>') + '</div></div>'
  + field('Prize', inp('prize', c ? c.prize : '', 'placeholder="Loser masak dinner" maxlength="60"')) + field('Reward points for the winner', inp('pts', c ? c.pts : 50, 'inputmode="numeric"'))
  + '<p class="note">Starts tomorrow. Both of you need a diet set up in Rumah Kita. Weights stay private: only Eh, Easy! days and % lost count.</p>',
  onSubmit: f => { const len = f.len.value, start = addDays(today(), 1), end = len === 'raya' ? DTARGETS.raya[1] : addDays(start, Number(len) - 1);
   chalPut(rid(), {t: c ? c.t : (f.t.value.trim() || 'Diet challenge'), d: c ? c.d : f.d.value.trim(), len: len === 'raya' ? 'raya' : Number(len), start, end, from: meId(), to: f.who.value, st: 'invited', rev: f.rev.value, prize: f.prize.value.trim(), pts: Math.max(0, parseInt(f.pts.value) || 0), at: new Date().toISOString(), sc: {}});
   DV.sub = 'chal'; toast('Invite sent to '+dWho(f.who.value)+'. It shows on their Home.', {icon: 'ok'}); }});
}
function dChalCard(c){
 const me = meId(), rv = dRivalOf(c), rvN = esc(dWho(rv)), mine = (c.sc || {})[me] || {}, theirs = (c.sc || {})[rv] || {};
 let h = '<div class="card"><div class="dkick">'+esc((c.t || '').toUpperCase())+' · '+esc(dLen(c.len).toUpperCase())+'</div><div style="font-size:22px;font-weight:800;margin-top:2px">You vs '+rvN+'</div><div class="m" style="color:var(--muted)">'+esc(pd(c.start).toLocaleDateString('en-MY', {day: 'numeric', month: 'short'}))+' to '+esc(pd(dChalEnd(c)).toLocaleDateString('en-MY', {day: 'numeric', month: 'short'}))+' · '+(c.rev === 'end' ? 'reveal at the end' : 'reveal Sundays 9 pm')+(c.prize ? ' · '+esc(c.prize) : '')+'</div>';
 if (c.st === 'invited') return h + (c.to === me ? '<p style="margin:12px 0 0">'+rvN+' challenged you'+(c.d ? ': '+esc(c.d) : '.')+'</p><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn ghost" style="flex:1" data-dchal-no="'+c.id+'">Not this time</button><button type="button" class="btn" style="flex:2" data-dchal-ok="'+c.id+'">Terima! Game on</button></div>'
   : '<div class="banner" style="margin:12px 0 0">Waiting for '+rvN+' to accept. They see it on their Home.</div><button type="button" class="link" style="display:block;margin:10px auto 0;color:var(--muted)" data-dchal-del="'+c.id+'">Cancel invite</button>') + '</div>';
 if (c.st === 'done') { const w = c.win; return h + '<div class="dwinbox"><div class="dkick" style="color:inherit">FINAL RESULT</div><div style="font-size:28px;font-weight:800">'+(w ? (w === me ? 'You win!' : esc(dWho(w))+' wins') : 'Seri! A draw')+'</div><div><b>'+((mine.all || {}).p || 0)+'</b> vs '+((theirs.all || {}).p || 0)+'</div>'+(w && c.pts ? '<div class="m">+'+c.pts+' reward points to '+esc(w === me ? 'you' : dWho(w))+'</div>' : '')+(c.prize ? '<div style="margin-top:6px">Prize: '+esc(c.prize)+'</div>' : '')+'</div></div>'; }
 if (c.start > today()) return h + '<div class="banner" style="margin:12px 0 0">Starts tomorrow. Jom, both of you!</div></div>';
 const wks = dWeeks(c), cur = wks.find(([s, e]) => s <= today() && e >= today()) || wks[wks.length - 1], last = c.rev === 'end' ? null : [...wks].reverse().find(([, e]) => dRevealed(e) && e < dChalEnd(c));
 h += '<div class="dgrid2" style="margin-top:12px"><div class="dme"><b>You</b><div class="big">'+(((mine[cur[0]] || {}).p) || 0)+'</div><div class="m">points this week</div></div><div class="drv"><b>'+rvN+'</b><div class="big" style="letter-spacing:.1em">? ?</div><div class="m">'+(theirs[cur[0]] ? 'logged this week' : 'no log yet')+'</div></div></div>';
 if (!DIET.log || !theirs.all) h += '<p class="note" style="text-align:center">'+(theirs.all ? '' : rvN+' hasn\'t logged yet. ')+'Rival is quiet. Too quiet.</p>';
 if (last) { const a = (mine[last[0]] || {}).p || 0, b = (theirs[last[0]] || {}).p || 0; h += '<div class="dwinbox"><div class="dkick" style="color:inherit">WEEK OF '+esc(pd(last[0]).toLocaleDateString('en-MY', {day: 'numeric', month: 'short'}).toUpperCase())+'</div><div style="font-size:22px;font-weight:800">'+(a > b ? 'You won the week!' : b > a ? rvN+' won the week' : 'Seri this week')+'</div><div><b>'+a+'</b> vs '+b+'</div></div>'; }
 return h + '</div>';
}
function dChallenge(){
 const mine = dMyChal(); let h = mine.map(dChalCard).join('');
 h += '<div class="card"><h3>How points work</h3>' + dRow('Eh, Easy! day', '1 pt') + dRow('Hampir day', '0.5 pt') + dRow('Every 1% of body weight lost', '2 pts') + '<p class="note">At the end, the winner\'s reward points go into Rewards, same as chores.</p></div>';
 h += '<div class="card"><h3>'+(mine.length ? 'Start another' : 'Challenge someone')+'</h3><p class="note" style="margin-top:0">Pick one and invite a grown-up in your home. Scores stay hidden until the reveal.</p>' + DCHAL.map(c => '<button type="button" class="dopt" data-dchal="'+c.id+'"><b>'+esc(c.t)+' · '+esc(dLen(c.len))+'</b><span>'+esc(c.d)+' Prize idea: '+esc(c.prize)+'.</span></button>').join('') + '<button type="button" class="btn ghost" style="width:100%" data-dchal="own">Make my own</button></div>';
 return h;
}

/* ---------- Home card ---------- */
function dietHomeCard(){
 if (!isPlus() || kidMode() || !meId()) return '';
 const inv = DCH.filter(c => c.to === meId() && c.st === 'invited');
 const invH = inv.map(c => '<div class="card"><h3>Diet challenge from '+esc(dWho(c.from))+'</h3><p class="note" style="margin-top:0">'+esc(c.t)+' · '+esc(dLen(c.len))+(c.prize ? ' · '+esc(c.prize) : '')+'</p>'+(dOn() ? '<div style="display:flex;gap:8px"><button type="button" class="btn ghost" style="flex:1" data-dchal-no="'+c.id+'">Not this time</button><button type="button" class="btn" style="flex:2" data-dchal-ok="'+c.id+'">Terima! Game on</button></div>' : '<a class="btn" href="#diet" style="display:block;text-align:center;text-decoration:none">Set up my diet to accept</a>')+'</div>').join('');
 if (!dOn()) return invH;
 const r = dRes(today()), tips = dTips(), tip = tips[DV.tip % tips.length], ch = dMyChal().find(c => c.st === 'on');
 return invH + '<div class="card"><h3><span>Diet <span class="m" style="font-weight:600">· '+esc(DDIETS[DIET.diet][0])+'</span></span><a href="#diet">Open</a></h3>'
  + '<div class="dgrid3">' + dTile(dDays(), 'days to '+esc(dEndName()), 'var(--layer)') + dTile(Math.max(0, dKg0() - dNow()).toFixed(1)+' kg', 'down so far', 'var(--sageSoft)', 'var(--sage)') + (DIET.diet === 'cal' ? dTile(dKcal(), 'of '+DIET.kcal+' kcal', 'var(--mangoSoft)') : dTile(dStreak(), 'day streak', 'var(--mangoSoft)')) + '</div>'
  + '<div style="font-weight:700;font-size:14px;margin:12px 0 8px">How did today go?</div>' + (r ? dPicked(r) : dCheckBtns())
  + '<div class="dtip">'+esc(dTipTxt(tip))+'</div>'
  + (ch ? '<a href="#diet" data-dgo="chal" class="dchalrow"><span><b>'+esc(ch.t)+'</b> vs '+esc(dWho(dRivalOf(ch)))+'</span><span>'+(ch.rev === 'end' ? 'Reveal at the end' : 'Reveal Sun 9 pm')+'</span></a>' : '') + '</div>';
}

/* ---------- Today: shape follows the diet ---------- */
function dTop(){ const L = dLog(today());
 if (DIET.diet === 'if') { const now = dKL(), s = DIET.ifstart || '12:00', e = dWinEnd(), open = s < e ? now >= s && now < e : now >= s || now < e;
  return '<div class="card dhero"><div class="m">Intermittent fasting · '+esc(dSub())+'</div><div class="big">'+(open ? 'Window open' : 'Window closed')+'</div><div>'+(open ? 'Closes at '+dTime(e) : 'Opens '+dTime(s)+(now >= e && s < e ? ' tomorrow' : ''))+'</div>'
   + '<div class="dgrid2" style="margin-top:12px"><div class="dpill"><div class="m">First meal</div><b>'+(L.first ? dTime(L.first) : '–')+'</b></div><div class="dpill"><div class="m">Last meal</div><b>'+(L.last ? dTime(L.last) : '–')+'</b></div></div>'
   + '<button type="button" class="btn" style="width:100%;margin-top:10px" data-dact="eat">'+(L.first ? 'I just ate (update last meal)' : 'I\'m eating now')+'</button></div>'; }
 if (DIET.diet === 'cal') { const k = dKcal(), left = (DIET.kcal || 0) - k;
  return '<div class="card dhero"><div class="m">Calorie deficit · '+Number(DIET.kcal || 0).toLocaleString('en-MY')+' kcal a day</div><div class="big">'+k.toLocaleString('en-MY')+' <span>kcal eaten</span></div><div class="dbar"><i style="width:'+Math.min(100, k / (DIET.kcal || 1) * 100)+'%;background:'+(left < 0 ? 'var(--chili)' : 'var(--sage)')+'"></i></div>'
   + (DIET.kcal < dFloor() ? '<div class="dwarn">Your target is below '+dFloor().toLocaleString('en-MY')+' kcal. Please check with a doctor. <button type="button" class="link" data-dact="edit">Change</button></div>' : '')
   + '<div style="margin-top:6px">'+(left >= 0 ? left.toLocaleString('en-MY')+' kcal left today' : (-left).toLocaleString('en-MY')+' kcal over. Esok kita sambung.')+'</div>'
   + '<div class="chips" style="margin:10px 0 0;flex-wrap:wrap">' + [...(DIET.dmenu || []).filter(x => x.kcal).slice(0, 3).map(x => [x.name, x.kcal]), ...DFOODS.filter(f => ['Nasi lemak','Roti canai','Chapati','Teh tarik','Nasi campur (1 lauk 2 sayur)','Teh O kosong'].includes(f[0]))].slice(0, 6).map(([n, c]) => '<button type="button" class="chip dq-chip" data-dquick="'+esc(n)+'|'+c+'">+ '+esc(n)+' '+c+'</button>').join('') + '</div></div>'; }
 const C = DCHECK[DIET.diet] || [], ck = L.chk || {};
 return '<div class="card dhero"><div class="m">'+esc(DDIETS[DIET.diet][0])+' · '+esc(dSub())+'</div><div class="big" style="font-size:24px;margin-bottom:6px">Today so far</div>'
  + C.map((t, i) => '<button type="button" class="dcheck" data-dcheck="'+i+'"><span class="'+(ck[i] ? 'on' : '')+'">'+(ck[i] ? '✓' : '')+'</span>'+esc(t)+'</button>').join('') + '</div>';
}
function dSuggest(){ const L = dLog(today()), nc = Object.values(L.chk || {}).filter(Boolean).length, k = dKcal();
 if (DIET.diet === 'cal') return k && k <= DIET.kcal ? 'w' : k > DIET.kcal ? 'k' : '';
 if (DIET.diet === 'if') { const s = DIET.ifstart || '12:00', e = dWinEnd(); return L.first ? (L.first >= s && (!L.last || L.last <= e) ? 'w' : 'k') : ''; }
 return nc === 3 ? 'w' : nc ? 'h' : ''; }
function dToday(){
 const tips = dTips(), tip = tips[DV.tip % tips.length], food = dFood(), r = dRes(today()), sug = dSuggest();
 let h = dTop();
 h += '<div class="card"><h3>Log</h3><div class="dgrid'+(DIET.inches ? 3 : 2)+'"><button type="button" class="btn ghost dlogb" data-dact="logmeal">+ Meal</button><button type="button" class="btn ghost dlogb" data-dact="logw">+ Weight</button>'+(DIET.inches ? '<button type="button" class="btn ghost dlogb" data-dact="login">+ Inches</button>' : '')+'</div>'
  + (food.length ? '<div style="margin-top:10px">' + food.map((f, i) => '<div class="dfood"><span><b>'+esc(f.n)+'</b><span class="m" style="color:var(--muted)"> · '+dTime(f.t)+(f.f ? ' · '+esc(f.f) : '')+'</span></span><span style="display:flex;gap:10px;align-items:center">'+(f.k ? '<b style="white-space:nowrap">'+f.k+' kcal</b>' : '')+'<button type="button" class="link" aria-label="Remove '+esc(f.n)+'" data-ddel="'+i+'">✕</button></span></div>').join('') + '</div>' : '<p class="note">Nothing logged today. Weigh-in is best on Mondays before breakfast.</p>') + '</div>';
 h += '<div class="card"><h3>How did today go?</h3>' + (sug && !r ? '<p class="note" style="margin-top:0">From your log, today looks like <b>'+({w:'Eh, Easy!',h:'Hampir',k:'Terciduk'})[sug]+'</b>.</p>' : '') + (r ? dPicked(r) : dCheckBtns()) + '</div>';
 h += '<div class="card"><h3><span class="dkick">TIP · '+esc(tip[0].toUpperCase())+'</span><button type="button" class="link" data-dact="tip">Another</button></h3><div style="font-size:15px">'+esc(dTipTxt(tip))+'</div></div>';
 const muted = DIET.mute && DIET.mute >= today();
 h += '<div class="card"><div class="row" style="justify-content:space-between;gap:10px"><div><b>Kenduri tomorrow?</b><div class="m" style="color:var(--muted)">'+(muted ? 'Reminders are off until '+(DIET.mute === today() ? 'tomorrow' : pd(DIET.mute).toLocaleDateString('en-MY', {weekday: 'long'}))+'.' : 'Mute reminders for a day. Streak won\'t break.')+'</div></div><button type="button" class="btn'+(muted ? '' : ' ghost')+'" style="white-space:nowrap;flex:none" data-dact="mute">'+(muted ? 'Unmute' : 'Mute 1 day')+'</button></div>'
  + '<div class="row" style="justify-content:space-between;margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)"><button type="button" class="link" data-dact="edit">Change my diet or goal</button><button type="button" class="link" style="color:var(--muted)" data-dact="remtoggle">Reminders '+(DIET.rem === false ? 'off' : 'on')+'</button></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button type="button" class="link" style="color:var(--muted);font-size:13px" data-dact="stop">Stop this diet</button></div></div>';
 return h;
}

/* ---------- log forms ---------- */
function dMealForm(){
 const list = [...(DIET.dmenu || []).map(x => [x.name, x.kcal, 1]), ...DFOODS];
 openSheet({title: 'Log a meal', submit: 'Add', body:
  field('What did you eat?', '<input name="name" list="dFoods" placeholder="Nasi campur, sup ayam…" autocomplete="off" maxlength="60"><datalist id="dFoods">'+list.map(([n, c, mine]) => '<option value="'+esc(n)+'">'+(mine ? 'My diet menu' + (c ? ' · ' : '') : '')+(c ? c+' kcal' : '')+'</option>').join('')+'</datalist>')
  + '<div class="two"><div>' + field('Time', '<input type="time" name="t" value="'+dKL()+'">') + '</div><div>' + (DIET.diet === 'cal' ? field('Calories (kcal)', inp('kcal', '', 'inputmode="numeric" placeholder="Auto from list"')) : field('Fits my diet?', '<select name="fit">'+opt('Yes','Yes')+opt('A bit off','A bit off')+opt('No','No, cheat')+'</select>')) + '</div></div>'
  + (DIET.diet === 'cal' ? '' : field('Calories (optional)', inp('kcal', '', 'inputmode="numeric" placeholder="Auto from list"')))
  + '<p class="note">Pick from your diet menu or Malaysian favourites and the calories fill in for you.</p>',
  onSubmit: f => { const n = f.name.value.trim(); if (!n) return false; const known = list.find(x => x[0].toLowerCase() === n.toLowerCase() && x[1]);
   const it = {n, t: f.t.value || dKL(), k: parseInt(f.kcal.value) || (known ? known[1] : 0)}; if (DIET.diet !== 'cal') it.f = f.fit.value;
   dAddFood(it); toast('Logged '+n, {icon: 'ok'}); }});
}
function dAddFood(it){ const L = dLog(today()), food = [...(L.food || []), it].sort((a, b) => a.t.localeCompare(b.t)), patch = {food};
 if (DIET.diet === 'if') { if (!L.first || it.t < L.first) patch.first = it.t; if (!L.last || it.t > L.last) patch.last = it.t; }
 dSetLog(today(), patch); dietSave(); }
function dWeightForm(){
 openSheet({title: 'Log weight', submit: 'Save', body: '<div class="two"><div>' + field('Date', '<input type="date" name="d" value="'+today()+'" max="'+today()+'" min="'+(DIET.start || '')+'">') + '</div><div>' + field('Weight (kg)', inp('kg', dNow() ? dNow().toFixed(1) : '', 'inputmode="decimal"')) + '</div></div><p class="note">Same day each week, before breakfast, is most honest. Daily swings are mostly water.</p>',
  onSubmit: f => { const kg = parseFloat(f.kg.value), d = f.d.value || today(); if (!(kg > 30 && kg < 300)) { toast('Type your weight in kg', {icon: 'info'}); return false; } const prev = dNow(); dSetLog(d, {kg}); dietSave();
   toast(kg < prev ? (prev - kg).toFixed(1)+' kg down. Mantap!' : 'Saved. Watch the 7-day line, not one day.', {icon: 'ok'}); }});
}
const dInchLog = () => Object.keys(DIET.log || {}).sort().filter(d => DIET.log[d].inch);
function dInchForm(){ const last = dInchLog().slice(-1)[0], v = last ? DIET.log[last].inch : {};
 openSheet({title: 'Log inches', submit: 'Save', body: '<div class="two">' + ['Waist','Hip','Arm','Thigh'].map(n => '<div>' + field(n+' (inch)', inp(n, v[n] || '', 'inputmode="decimal"')) + '</div>').join('') + '</div><p class="note">Every 2 weeks is enough. Same spot on the tape each time.</p>',
  onSubmit: f => { const inch = {}; ['Waist','Hip','Arm','Thigh'].forEach(n => { const x = parseFloat(f[n].value); if (x) inch[n] = x; }); if (!Object.keys(inch).length) return false; DIET.inches = true; dSetLog(today(), {inch}); dietSave(); toast('Inches saved', {icon: 'ok'}); }});
}

/* ---------- Progress ---------- */
function dChart(){ const w = dWeights(); if (w.length < 2) return '<p class="note">Log your weight once a week and your line shows up here.</p>';
 const kg = w.map(x => x[1]), W = 320, H = 120, lo = Math.min(...kg, dGoal() || Infinity) - .4, hi = Math.max(...kg) + .4, x = i => 10 + i * (W - 20) / (w.length - 1), y = v => 10 + (hi - v) / (hi - lo) * (H - 30);
 const avg = w.map(([d], i) => { const s = w.filter(([dd]) => dd <= d && dd > addDays(d, -7)).map(z => z[1]); return s.reduce((a, b) => a + b, 0) / s.length; });
 return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img" aria-label="Weight from '+kg[0]+' to '+kg[kg.length - 1]+' kg">'+(dGoal() ? '<line x1="0" x2="'+W+'" y1="'+y(dGoal()).toFixed(0)+'" y2="'+y(dGoal()).toFixed(0)+'" stroke="var(--sage)" stroke-dasharray="4 4"/><text x="'+(W-4)+'" y="'+(y(dGoal())-4).toFixed(0)+'" font-size="10" fill="var(--sage)" text-anchor="end">goal '+dGoal()+' kg</text>' : '')
  + '<polyline points="'+kg.map((v,i) => x(i).toFixed(0)+','+y(v).toFixed(0)).join(' ')+'" fill="none" stroke="var(--peach)" stroke-width="1.5"/>'+kg.map((v,i) => '<circle cx="'+x(i).toFixed(0)+'" cy="'+y(v).toFixed(0)+'" r="2.5" fill="var(--pandan)"/>').join('')
  + '<polyline points="'+avg.map((v,i) => x(i).toFixed(0)+','+y(v).toFixed(0)).join(' ')+'" fill="none" stroke="var(--pandanDeep)" stroke-width="3" stroke-linecap="round"/><text x="10" y="'+(H-4)+'" font-size="10" fill="var(--muted)">'+esc(pd(w[0][0]).toLocaleDateString('en-MY',{day:'numeric',month:'short'}))+'</text><text x="'+(W-10)+'" y="'+(H-4)+'" font-size="10" fill="var(--muted)" text-anchor="end">'+esc(pd(w[w.length-1][0]).toLocaleDateString('en-MY',{day:'numeric',month:'short'}))+'</text></svg>'; }
function dProgress(){
 const lost = Math.max(0, dKg0() - dNow()), days = Math.max(1, -diff(DIET.start || today()) + 1), rate = lost / days * 7, wks = rate > 0 ? (dNow() - dGoal()) / rate : 0, at = dNow() - rate * dDays() / 7, logged = dDaysIn();
 let h = '<div class="dgrid3" style="margin-bottom:14px">' + dTile(dWon()+' / '+logged, 'days won', 'var(--card)') + dTile('−'+lost.toFixed(1)+' kg', (dKg0() ? lost / dKg0() * 100 : 0).toFixed(1)+'% of body', 'var(--card)', 'var(--sage)') + dTile(dStreak(), 'day streak · best '+dBest(), 'var(--card)') + '</div>';
 h += '<div class="card"><h3>Your diet days <a href="#plan" data-plan="calendar">Calendar</a></h3><p class="note" style="margin-top:0">Green ring = Eh, Easy!, dashed = Hampir. Only you see them, on the family calendar too.</p>'
  + '<div class="cal">' + ['M','T','W','T','F','S','S'].map(x => '<div class="dow">'+x+'</div>').join('') + (() => { const st = addDays(today(), -14 - ((pd(today()).getDay() + 6) % 7)); let c = ''; for (let i = 0; i < 21; i++) { const d = addDays(st, i), r = dRes(d); c += '<div class="dcal'+(d === today() ? ' today' : '')+'"><span class="dring '+dRing(r)+'">'+pd(d).getDate()+'</span></div>'; } return c; })() + '</div></div>';
 h += '<div class="card"><h3>Weight <span class="m">bold = 7-day average</span></h3>'+dChart()+(rate > 0 ? '<p class="note">At this pace: about '+at.toFixed(1)+' kg by '+esc(dEndName())+(wks > 0 ? ', and your goal of '+dGoal()+' kg in about '+Math.ceil(wks)+' weeks' : '')+'.</p>' : '')+'<button type="button" class="link" data-dact="logw">+ Weight</button></div>';
 const il = dInchLog();
 if (DIET.inches || il.length) { const a = il.length ? DIET.log[il[0]].inch : {}, b = il.length > 1 ? DIET.log[il[il.length - 1]].inch : {};
  h += '<div class="card"><h3>Inches <button type="button" class="link" data-dact="login">+ Inches</button></h3>' + (il.length ? '<div class="row dinch m"><span></span><span>Start</span><span>Latest</span><span>Change</span></div>' + ['Waist','Hip','Arm','Thigh'].filter(n => a[n] || b[n]).map(n => { const s0 = a[n], s1 = b[n]; return '<div class="row dinch"><span>'+n+'</span><span class="m">'+(s0 || '–')+'</span><span>'+(s1 || '–')+'</span><b>'+(s0 && s1 ? (s0 - s1 >= 0 ? '−' : '+')+Math.abs(s0 - s1).toFixed(1)+'″' : '')+'</b></div>'; }).join('') : '<p class="note" style="margin:0">No measurements yet.</p>') + '</div>'; }
 else h += '<div class="card"><div class="row" style="justify-content:space-between;gap:10px"><span class="m">Not tracking inches.</span><button type="button" class="link" data-dact="login">Track inches too</button></div></div>';
 return h;
}

/* ---------- Makan apa?: my diet menu (private, with calories) + ideas ---------- */
function dDishForm(i, pre){
 const list = DIET.dmenu || [], x = i != null ? list[i] : (pre || {slot: 'Lunch', how: 'masak'}), known = DFOODS.find(f => f[0].toLowerCase() === (x.name || '').toLowerCase());
 openSheet({title: i != null ? 'Edit diet dish' : 'Add to my diet menu', submit: 'Save', onDelete: i != null ? () => { DIET.dmenu.splice(i, 1); dietSave(); toast('Removed from your diet menu', {icon: 'ok'}); } : null, body:
  field('Dish', inp('name', x.name || '', 'placeholder="Ayam bakar + salad" list="dFoods2" autocomplete="off" maxlength="60"') + '<datalist id="dFoods2">'+DFOODS.map(([n, c]) => '<option value="'+esc(n)+'">'+c+' kcal</option>').join('')+'</datalist>')
  + '<div class="two"><div>' + field('When', '<select name="slot">'+DSLOTS.map(v => opt(v, v, x.slot)).join('')+'</select>') + '</div><div>' + field('Masak or beli?', '<select name="how">'+opt('masak', 'Masak sendiri', x.how)+opt('beli', 'Beli', x.how)+'</select>') + '</div></div>'
  + field('Calories per serving (kcal)', inp('kcal', x.kcal || (known ? known[1] : ''), 'inputmode="numeric" placeholder="Optional, e.g. 450"'))
  + '<p class="note" style="margin-top:4px">Not sure? Leave it blank, or check the pack label. Rough is fine.</p>'
  + field('Note', inp('note', x.note || '', 'placeholder="Recipe tip, which kedai, portion" maxlength="80"'))
  + '<p class="note">Your diet menu is private to you and separate from the family dishes in Meals.</p>',
  onSubmit: f => { const n = f.name.value.trim(); if (!n) return false; const d = {name: n, slot: f.slot.value, how: f.how.value, kcal: parseInt(f.kcal.value) || 0, note: f.note.value.trim()};
   DIET.dmenu = [...list]; if (i != null) DIET.dmenu[i] = d; else DIET.dmenu.push(d); dietSave(); toast(i != null ? 'Saved' : 'Added to your diet menu', {icon: 'ok'}); }});
}
function dMeals(){
 const cur = DV.menu || DIET.diet, [note, rows] = D_MENU[cur], mine = (DIET.dmenu || []).map((x, i) => [x, i]).sort((a, b) => DSLOTS.indexOf(a[0].slot) - DSLOTS.indexOf(b[0].slot));
 let h = '<div class="card"><h3>My diet menu <button type="button" class="link" data-dact="adddish">+ Add dish</button></h3><p class="note" style="margin-top:0">Your own diet dishes, with calories. Private, and separate from the family dishes in Meals.</p>'
  + (mine.length ? mine.map(([x, i]) => '<div class="dfood"><button type="button" class="dfoodb" data-ddish="'+i+'"><b>'+esc(x.name)+'</b><div class="m">'+esc(x.slot)+' · '+(x.how === 'beli' ? 'Beli' : 'Masak')+(x.note ? ' · '+esc(x.note) : '')+'</div></button><span class="dfoodr">'+(x.kcal ? '<span class="tag">'+x.kcal+' kcal</span>' : '<span class="m">no kcal</span>')+'<button type="button" class="link" data-dlogdish="'+i+'">Log it</button></span></div>').join('')
   : '<div class="m" style="color:var(--muted)">Nothing yet. Add your own, or save one of the ideas below.</div>') + '</div>';
 h += '<div class="subhead" style="margin:6px 4px 8px">Ideas for your diet</div><div class="chips" style="margin-bottom:10px">' + Object.keys(D_MENU).map(k => '<button type="button" class="chip'+(cur === k ? ' on' : '')+'" data-dmenu="'+k+'">'+(k === DIET.diet ? 'Mine: ' : '')+DDIETS[k][0].replace('Intermittent fasting','IF').replace('Calorie deficit','Calorie')+'</button>').join('') + '</div><p class="note" style="margin:0 0 12px">'+esc(note)+' All halal, from the pasar or any kedai.</p>';
 h += rows.map(([sl, a, b], r) => '<div class="card"><h3>'+esc(sl)+'</h3><div class="didea"><span class="k1">MASAK</span><span>'+esc(a)+'</span><button type="button" class="link" data-dsave="'+r+':masak">+ Save</button><span class="k2">BELI</span><span>'+esc(b)+'</span><button type="button" class="link" data-dsave="'+r+':beli">+ Save</button></div></div>').join('');
 return h + '<div class="card dhero"><h3>Ordering cheat sheet</h3><div style="font-size:14px;line-height:1.55"><b>Mamak:</b> tandoori, chapati, sup ayam. Say "kuah asing".<br><b>Economy rice:</b> half nasi, 1 lauk not battered, 2 sayur.<br><b>Kenduri:</b> lauk first, nasi sikit, one kuih only.<br><b>Air:</b> kosong, O kosong, limau suam kosong.</div></div>';
}

/* ---------- the Diet sub-tab ---------- */
PLUS.diet = ['Diet tracker', 'Pick a diet, log meals and weight, get cheeky Malaysian tips and meal-time reminders, see winning days on your calendar, and challenge your spouse.'];
TITLES.diet = ['Diet', 'Seriously, I need this!'];
SUBS.diet = ['plan', 'plan'];
Object.assign(SEGI, {
 diet: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M8 12h2l1-2 2 4 1-2h2"/>',
 dtoday: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
 dprog: '<path d="M4 19h16M6 16l4-5 3 3 5-7"/>',
 dchal: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
 dmeal: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 0-3 3-3 6s1 4 3 4v8"/>'});
function vDiet(){
 if (!isPlus()) return plusWall('diet');
 if (!meId()) return '<div class="card"><p class="note" style="margin:0">Tap your name on Home first so your diet is saved as yours.</p></div>';
 if (!dOn() || DW.edit) return dWizard();
 try { dSyncScores(); } catch(e) { console.warn('diet scores', e); }
 return segBar([['dtoday','Today'],['dprog','Progress'],['dchal','Challenge'],['dmeal','Makan apa?']], 'd' + DV.sub, 'data-dsub')
  + (DV.sub === 'prog' ? dProgress() : DV.sub === 'chal' ? dChallenge() : DV.sub === 'meal' ? dMeals() : dToday());
}
function dPick(r){ dSetLog(today(), {r}); dietSave(); toast(r === 'w' ? 'Eh, Easy! Green ring added to your calendar' : r === 'h' ? 'Hampir. Dashed ring on your calendar' : 'Logged. Tomorrow is a fresh day', {icon: 'ok'}); }

document.addEventListener('click', e => { const t = e.target.closest('[data-dsub],[data-dact],[data-dmenu],[data-dgo],[data-dset],[data-dcheck],[data-dquick],[data-ddel],[data-dchal],[data-dkcal],[data-ddish],[data-dlogdish],[data-dsave],[data-dchal-ok],[data-dchal-no],[data-dchal-del]'); if (!t) return; const d = t.dataset;
 if (d.dgo) { DV.sub = d.dgo; ui.plan = 'diet'; return; }
 e.preventDefault(); e.stopPropagation(); if ($('#sheet') && !$('#sheet').hidden && t.closest('#sheet')) closeSheet();
 if (d.dsub) DV.sub = d.dsub.slice(1);
 else if (d.dmenu) DV.menu = d.dmenu;
 else if (d.dset) { const i = d.dset.indexOf(':'), k = d.dset.slice(0, i), v = d.dset.slice(i + 1); DW[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'sex' && !DW.kcalOwn) DW.kcal = 0; }
 else if (d.dkcal) { DW.kcal = +d.dkcal; DW.kcalOwn = false; }
 else if (d.dcheck) { const L = dLog(today()), chk = {...(L.chk || {})}; chk[d.dcheck] = !chk[d.dcheck]; dSetLog(today(), {chk}); return dietSave(); }
 else if (d.dquick) { const [n, c] = d.dquick.split('|'); dAddFood({n, k: Number(c), t: dKL()}); return toast('Added '+n+' · '+c+' kcal', {icon: 'ok'}); }
 else if (d.ddel) { const food = [...dFood()]; food.splice(+d.ddel, 1); dSetLog(today(), {food}); return dietSave(); }
 else if (d.dchal) return dChalForm(d.dchal === 'own' ? null : DCHAL.find(c => c.id === d.dchal));
 else if (d.dchalOk) { chalPatch(d.dchalOk, {st: 'on'}); DV.sub = 'chal'; ui.plan = 'diet'; location.hash = 'diet'; toast('Game on! Scores stay hidden until the reveal.', {icon: 'ok'}); return; }
 else if (d.dchalNo) { chalPatch(d.dchalNo, {st: 'declined'}); return toast('Declined. Maybe next time!', {icon: 'ok'}); }
 else if (d.dchalDel) { chalDel(d.dchalDel); return toast('Invite cancelled', {icon: 'ok'}); }
 else if (d.ddish) return dDishForm(+d.ddish);
 else if (d.dlogdish) { const x = DIET.dmenu[+d.dlogdish]; dAddFood({n: x.name, k: x.kcal || 0, t: dKL(), ...(DIET.diet === 'cal' ? {} : {f: 'Yes'})}); return toast('Logged '+x.name+(x.kcal ? ' · '+x.kcal+' kcal' : ''), {icon: 'ok'}); }
 else if (d.dsave) { const [r, how] = d.dsave.split(':'), row = D_MENU[DV.menu || DIET.diet][1][+r]; return dDishForm(null, {name: (how === 'beli' ? row[2] : row[1]).replace(/\s*\(about \d+\)$/, ''), slot: DSLOTS.find(v => row[0].startsWith(v)) || 'Any time', how}); }
 else if (d.dact === 'next') { if (!dStepOk()) return; if (DW.step === (DW.edit ? 4 : 5)) return dFinish(); DW.step++; window.scrollTo(0, 0); }
 else if (d.dact === 'back') DW.step--;
 else if (d.dact === 'cancelwiz') dWizStart();
 else if (['w','h','k'].includes(d.dact)) return dPick(d.dact);
 else if (d.dact === 'undo') { dSetLog(today(), {r: null}); return dietSave(); }
 else if (d.dact === 'tip') DV.tip++;
 else if (d.dact === 'mute') { DIET.mute = DIET.mute && DIET.mute >= today() ? null : addDays(today(), 1); if (!DIET.mute) delete DIET.mute; else toast('Diet reminders off until the day after tomorrow', {icon: 'ok'}); return dietSave(); }
 else if (d.dact === 'remtoggle') { DIET.rem = DIET.rem === false; toast(DIET.rem ? 'Diet reminders on' : 'Diet reminders off', {icon: 'ok'}); return dietSave(); }
 else if (d.dact === 'eat') { const n = dKL(), L = dLog(today()); dSetLog(today(), {first: L.first || n, last: n}); dietSave(); return toast('Meal time saved: '+dTime(n), {icon: 'ok'}); }
 else if (d.dact === 'logmeal') return dMealForm();
 else if (d.dact === 'logw') return dWeightForm();
 else if (d.dact === 'login') return dInchForm();
 else if (d.dact === 'adddish') return dDishForm();
 else if (d.dact === 'edit') { dWizStart(true); ui.plan = 'diet'; if (location.hash !== '#diet') location.hash = 'diet'; }
 else if (d.dact === 'stop') { if (!t.dataset.arm) { t.dataset.arm = 1; t.textContent = 'Tap again to stop (your log is kept)'; return; } const keep = {log: DIET.log || {}, dmenu: DIET.dmenu || []}; DIET = keep; dietSave(); dWizStart(); return toast('Diet stopped. Your log and diet menu are kept.', {icon: 'ok'}); }
 render(); }, true);

{ const _vPlan = vPlan, ITEMS = [['calendar','Calendar'],['meals','Meals'],['lists','Lists'],['groceries','Groceries|Shop'],['house','House'],['diet','Diet']];
  vPlan = (...a) => kidMode() ? _vPlan(...a) : ui.plan === 'diet' ? segBar(ITEMS, 'diet', 'data-plan') + vDiet() : _vPlan(...a).replace(/<div class="seg"[^]*?<\/div>/, segBar(ITEMS, ui.plan, 'data-plan'));
  const _vHome = vHome; vHome = (...a) => { const h = _vHome(...a), c = dietHomeCard(), m = '<div class="card"><h3>Shopping list'; return !c ? h : h.includes(m) ? h.replace(m, c + m) : h + c; };
  const _vCal = vCal; vCal = (...a) => { const h = _vCal(...a); if (!dOn() || !isPlus() || kidMode()) return h; return h.replace(/(data-day="(\d{4}-\d\d-\d\d)"[^>]*>)(\d+)<span class="dots">/g, (s, a1, d, n) => { const r = dRes(d); return r === 'w' || r === 'h' ? a1+'<span class="dring '+dRing(r)+'">'+n+'</span><span class="dots">' : s; }).replace('<span><b class="ndot"', '<span><b class="dkey"></b>My diet win</span><span><b class="ndot"'); };
  // Plus star on the Diet tab for Lite homes, like the other Plus tabs.
  const _renderD = render; render = (...a) => { const r = _renderD(...a); try { document.body.classList.toggle('ondwiz', !!document.querySelector('#main .dwiz')); if (KITA && !isPlus() && !kidMode()) document.querySelectorAll('#main [data-plan=diet]').forEach(b => { b.classList.add('haspstar'); if (!b.querySelector('.pstar')) b.insertAdjacentHTML('beforeend', '<span class="pstar" aria-label="Plus">' + PLUS_I + '</span>'); }); } catch(e) {} return r; };
  // + on the Diet tab: diet things to add, not the family dishes.
  const _fab = $('#fab').onclick; $('#fab').onclick = (...a) => { if (ui.tab !== 'plan' || ui.plan !== 'diet' || kidMode()) return _fab(...a);
   if (!isPlus()) return plusSheet('diet');
   if (!dOn()) return toast('Answer the quick questions first, then + adds meals, weight and more', {icon: 'info'});
   openSheet({title: 'Add to my diet', body: '<div class="menu"><button type="button" data-dact="logmeal">Log a meal</button><button type="button" data-dact="logw">Log my weight</button><button type="button" data-dact="login">Log my inches</button><button type="button" data-dact="adddish">Add a dish to my diet menu</button><button type="button" data-dchal="own">Start a challenge</button></div>'}); }; }
