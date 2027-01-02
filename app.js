/* My Gym Home — nhật ký tập luyện, chạy bộ, cân nặng, dinh dưỡng. Dữ liệu lưu trên máy (localStorage). */
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const round = (n, d = 0) => { const m = 10 ** d; return Math.round(n * m) / m; };
const uid = () => Math.random().toString(36).slice(2, 10);
const DAY = 864e5;
const dk = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const weekStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const fmtD = t => { const d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1); };
const dayLabel = k => k === dk() ? 'Hôm nay' : k === dk(Date.now() - DAY) ? 'Hôm qua' : k.split('-').reverse().join('/');
const nowT = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const dtl = t => dk(t) + 'T' + (n => String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'))(new Date(t));
const hm = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const hband = h => h >= 5 && h < 11 ? 'Sáng' : h >= 11 && h < 14 ? 'Trưa' : h >= 14 && h < 18 ? 'Chiều' : h >= 18 && h < 22 ? 'Tối' : 'Khuya';
const fmtDur = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m >= 60 ? Math.floor(m / 60) + 'g' + String(m % 60).padStart(2, '0') + 'p' : m + ':' + String(s % 60).padStart(2, '0'); };

/* ---------- Trạng thái ---------- */
/* Chuyển khoá lưu trữ sang tên mới (My Gym Home). Chép sang khoá mới, đọc lại để kiểm tra rồi mới xoá khoá cũ. */
const KEY_MAP = { 'fittrack-vn-v1': 'mgh-v1', 'fittrack-lock-v1': 'mgh-lock-v1', 'fittrack-ai-v1': 'mgh-ai-v1', 'fittrack-club-v1': 'mgh-club-v1', 'fittrack-track-v1': 'mgh-track-v1', 'fittrack-dim': 'mgh-dim', 'fittrack-sync-v1': 'mgh-sync-v1' };
(function () { try { for (const o in KEY_MAP) { const v = localStorage.getItem(o); if (v === null) continue; const n = KEY_MAP[o]; if (localStorage.getItem(n) === null) { localStorage.setItem(n, v); if (localStorage.getItem(n) === v) localStorage.removeItem(o); } else localStorage.removeItem(o); } } catch (e) { } })();
const KEY = 'mgh-v1';
const defaults = () => ({
  profile: { name: '', sex: 'm', age: 30, height: 170, weight: 70, goalWeight: 0, goal: 'recomp', activity: 1.375, weeklyGoal: 3, rest: 90, accent: '#B7E21E', mode: 'auto', sleepGoal: 7.5, bedTarget: '23:00', noSugar: true },
  remind: { on: false, days: [1, 3, 5], time: '18:00' }, deload: { on: false, start: 0, last: 0, every: 6 }, customFoods: [],
  routines: JSON.parse(JSON.stringify(DEFAULT_ROUTINES)), customEx: [],
  sessions: [], cardio: [], body: [], food: {}, water: {}, active: null, updated: 0, health: { records: [], imaging: [], notes: [], recheck: '' }, reportSeen: '', adapt: [], doctorNotes: '', lastQty: {}, favs: [], meals: [], bands: {}, onboarded: false, syncName: '', sleep: [], sleepNow: null, c25k: { idx: 0, log: [] }, program: null, waterLog: {}, seeded: ['home', 'arms'], equip: { dbOpts: [5, 10, 15], dbBar: 0 },
});
/* Bài trùng đã gộp: mã cũ → mã giữ lại. Chuyển buổi mẫu, lịch sử, buổi đang tập và video riêng; giữ mọi set, mã cũ ghi ở "was". */
const EX_MERGE = { 'db-kickback': 'db-kick', 'mr-cable-lateral': 'lateral-raise', 'mr-cable-curl-bar': 'biceps-curl' };
let S = load(); migrate();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { const b = defaults(); return { ...b, ...d, profile: { ...b.profile, ...d.profile }, remind: { ...b.remind, ...d.remind }, deload: { ...b.deload, ...d.deload }, health: { ...b.health, ...d.health }, seeded: d.seeded || [], equip: { ...b.equip, ...d.equip }, onboarded: d.onboarded !== false }; } } catch (e) {}
  return defaults();
}
function mergeEx() {
  let ch = false;
  const fix = (list, hist) => { if (!Array.isArray(list) || !list.some(e => EX_MERGE[e.id])) return list; ch = true; const out = [];
    list.forEach(e => { const to = EX_MERGE[e.id], n = to ? { ...e, id: to, ...(hist ? { was: e.id } : {}) } : e, old = Object.values(EX_MERGE).includes(n.id) && out.find(x => x.id === n.id); if (!old) return out.push(n); if (hist) { old.sets = [...old.sets, ...n.sets]; delete old.col; } else old.sets = Math.max(old.sets, n.sets); }); return out; };
  S.routines.forEach(r => { r.ex = fix(r.ex, false); }); S.sessions.forEach(x => { x.exs = fix(x.exs, true); }); if (S.active) S.active.exs = fix(S.active.exs, true);
  const v = S.exVid; if (v) for (const o in EX_MERGE) if (v[o]) { if (!v[EX_MERGE[o]]) v[EX_MERGE[o]] = v[o]; delete v[o]; ch = true; }
  return ch;
}
function migrate() {
  S.seeded = S.seeded || []; let ch = mergeEx();
  DEFAULT_ROUTINES.filter(r => r.seed).forEach(r => { if (S.seeded.includes(r.id)) return; if (!S.routines.some(x => x.id === r.id)) S.routines.push(JSON.parse(JSON.stringify(r))); S.seeded.push(r.id); ch = true; });
  if (ch) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
}
function save() { S.updated = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} schedPush(); }

const allEx = () => [...EXERCISES, ...S.customEx];
const exOf = id => allEx().find(e => e.id === id) || { id, name: id, g: '', type: 'machine', min: 8, max: 12 };

/* ---------- Tính toán ---------- */
function targets() {
  const p = S.profile, w = p.weight || 70;
  const mif = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161), sb = p.useScaleBmr ? latestBc('bmr') : null, bmr = sb && sb.v > 800 ? sb.v : mif;
  const tdee = bmr * p.activity;
  const adj = { 'giam-mo': -400, 'tang-co': 250, recomp: -150 }[p.goal] ?? 0;
  const kcal = p.adaptOn && p.kcalTarget > 0 ? p.kcalTarget : Math.round(Math.max(bmr, tdee + adj) / 10) * 10;
  const protein = Math.round(w * (p.goal === 'giam-mo' ? 2.2 : 2));
  const fatT = Math.round(kcal * (fattyLiver() ? 0.25 : 0.27) / 9), carbT = Math.max(0, Math.round((kcal - 4 * protein - 9 * fatT) / 4));
  return { bmr: Math.round(bmr), mif: Math.round(mif), scaleBmr: sb ? Math.round(sb.v) : 0, tdee: Math.round(tdee), kcal, protein, fat: fatT, carb: carbT, sugar: p.sugarLimit || 50, water: Math.round(w * 35 / 250) * 250 };
}
const e1rm = (w, r) => w > 0 ? w * (1 + r / 30) : r;
const lastWeight = () => { const b = [...S.body].filter(x => x.weight).sort((a, b) => a.date - b.date); return b.length ? b[b.length - 1].weight : S.profile.weight; };
function lastSessionOf(exId, before = Infinity) {
  for (let i = S.sessions.length - 1; i >= 0; i--) { const s = S.sessions[i]; if (s.date >= before) continue; const e = s.exs.find(x => x.id === exId); if (e && e.sets.length) return e; }
  return null;
}
function cardioKcal(c) {
  const t = CARDIO_TYPES.find(x => x.id === c.type) || CARDIO_TYPES[5], w = lastWeight();
  if (t.id === 'run') return Math.round(w * (c.km || 0) * 1.0);
  return Math.round((t.met || 6) * w * (c.min || 0) / 60);
}
function weekStats(ts = Date.now()) {
  const a = weekStart(ts), b = a + 7 * DAY;
  const ss = S.sessions.filter(s => s.date >= a && s.date < b), cs = S.cardio.filter(c => c.date >= a && c.date < b);
  return { sessions: ss.length, vol: ss.reduce((t, s) => t + s.vol, 0), km: cs.reduce((t, c) => t + (c.km || 0), 0), cardioMin: cs.reduce((t, c) => t + (c.min || 0), 0) };
}
function weekStreak() {
  let n = 0, t = weekStart(Date.now()); const g = S.profile.weeklyGoal;
  if (weekStats(t).sessions >= g) n++;
  for (t -= 7 * DAY; ; t -= 7 * DAY) { if (weekStats(t).sessions >= g) n++; else break; if (n > 520) break; }
  return n;
}
function nextRoutine() {
  const main = S.routines.filter(r => r.main); const pool = main.length ? main : S.routines;
  let best = null, bt = Infinity;
  for (const r of pool) { let last = 0; for (const s of S.sessions) if (s.routineId === r.id) last = Math.max(last, s.date); if (last < bt) { bt = last; best = r; } }
  return best;
}
const ACCENTS = [['#B7E21E', '#101400', 'Xanh chanh'], ['#3B82F6', '#fff', 'Xanh dương'], ['#14B8A6', '#001a17', 'Xanh ngọc'], ['#FF7A1A', '#1a0d00', 'Cam'], ['#EC4899', '#fff', 'Hồng'], ['#8B5CF6', '#fff', 'Tím'], ['#EF4444', '#fff', 'Đỏ']];
function applyTheme() {
  const r = document.documentElement, a = ACCENTS.find(x => x[0] === S.profile.accent) || ACCENTS[0];
  r.style.setProperty('--acc', a[0]); r.style.setProperty('--acc-ink', a[1]);
  if (S.profile.mode === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = S.profile.mode;
}
function deloadActive() {
  const d = S.deload;
  if (d.on && Date.now() - d.start >= 7 * DAY) { d.on = false; d.last = d.start + 7 * DAY; save(); }
  return d.on;
}
const trainingWeeks = () => new Set(S.sessions.filter(s => s.date > S.deload.last).map(s => weekStart(s.date))).size;
const deloadDue = () => !deloadActive() && trainingWeeks() >= S.deload.every;
const daysSince = ts => ts ? Math.floor((Date.now() - ts) / DAY) : null;
const lastDoneOf = id => S.sessions.reduce((m, s) => s.routineId === id ? Math.max(m, s.date) : m, 0);
const foodOf = k => S.food[k] || [];
const foodTotal = k => foodOf(k).reduce((t, f) => ({ k: t.k + f.k * f.q, p: t.p + f.p * f.q }), { k: 0, p: 0 });

/* ---------- Biểu đồ SVG ---------- */
function lineChart(pts) {
  if (pts.length < 2) return '<div class="empty">Cần ít nhất 2 lần ghi để vẽ biểu đồ.</div>';
  const W = 320, H = 150, L = 30; const ys = pts.map(q => q.y); let mn = Math.min(...ys), mx = Math.max(...ys); if (mn === mx) { mn -= 1; mx += 1; }
  const pad = (mx - mn) * .15; mn -= pad; mx += pad;
  const X = i => L + i * (W - L - 8) / (pts.length - 1), Y = v => H - 22 - (v - mn) / (mx - mn) * (H - 38);
  const d = pts.map((q, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q.y).toFixed(1)).join(' ');
  const dots = pts.length <= 30 ? pts.map((q, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="2.5" fill="var(--acc)"/>`).join('') : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><text x="2" y="14">${round(mx, 1)}</text><text x="2" y="${H - 24}">${round(mn, 1)}</text>
  <path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}
  <text x="${L}" y="${H - 6}">${esc(pts[0].x)}</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">${esc(pts[pts.length - 1].x)}</text></svg>`;
}
function barChart(items, unit = '') {
  const W = 320, H = 140, mx = Math.max(1, ...items.map(i => i.v)), bw = (W - 10) / items.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${items.map((it, i) => {
    const h = it.v / mx * (H - 40), x = 5 + i * bw;
    return `<rect x="${(x + 4).toFixed(1)}" y="${(H - 22 - h).toFixed(1)}" width="${(bw - 8).toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="4" fill="${it.cur ? 'var(--acc)' : 'var(--line)'}"/>
    <text x="${(x + bw / 2).toFixed(1)}" y="${(H - 24 - h).toFixed(1)}" text-anchor="middle">${it.v ? round(it.v, it.v < 10 ? 1 : 0) + unit : ''}</text>
    <text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>`;
  }).join('')}</svg>`;
}
const weeksBack = n => { const base = weekStart(Date.now()); return Array.from({ length: n }, (_, i) => base - (n - 1 - i) * 7 * DAY); };

/* ---------- Giao diện chung ---------- */
let foodCat = '', foodDay = dk(), cardioTab = 'all', progEx = '', foodQ = '', pickCb = null, pickQ = '';
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); };
const modal = html => { const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.hidden = false; };
const closeModal = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; };
const head = (t, back) => `<div class="head">${back ? `<a class="back" href="${back}">‹</a>` : ''}<h1>${t}</h1></div>`;
const NAV = [['#/', 'Home', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>', 'Trang chủ'], ['#/train', 'train', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>', 'Tập'], ['#/food', 'food', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18a9 9 0 0 1-18 0zM8 8c0-1.5 1-2 1-3.5M12 8c0-1.5 1-2 1-3.5M16 8c0-1.5 1-2 1-3.5"/></svg>', 'Ăn uống'], ['#/progress', 'progress', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>', 'Tiến độ'], ['#/profile', 'profile', '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>', 'Hồ sơ']];
function drawNav(route) {
  $('#nav').hidden = route.startsWith('/welcome');
  const key = route.split('/')[1] || 'Home';
  const map = { workout: 'train', routine: 'train', cardio: 'train', exercises: 'train', body: 'progress', health: 'profile', report: 'progress', sleep: 'Home', subs: 'food', track: 'profile', about: 'profile', tools: 'train', form: 'progress', belly: 'progress', gout: 'profile', club: 'profile', weather: 'Home', radar: 'Home', scan: 'food', next: 'food', adapt: 'food', interval: 'train', c25k: 'train', program: 'train', window: 'food', doctor: 'profile' };
  const cur = map[key] || key;
  $('#nav').innerHTML = NAV.map(([h, k, ic, lb]) => `<a href="${h}" class="${cur === k ? 'on' : ''}"><span class="ic">${ic}</span>${lb}</a>`).join('');
}

/* ---------- Trang chủ ---------- */
function vHome() {
  const p = S.profile, w = weekStats(), nx = nextRoutine(), t = targets(), ft = foodTotal(dk());
  const hr = new Date().getHours(), hi = hr < 11 ? 'Chào buổi sáng' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const dots = Array.from({ length: Math.max(p.weeklyGoal, w.sessions) }, (_, i) => `<i class="${i < w.sessions ? 'on' : ''}"></i>`).join('');
  const lw = [...S.body].filter(b => b.weight).sort((a, b) => a.date - b.date), cur = lw.length ? lw[lw.length - 1].weight : null;
  const old = lw.filter(b => b.date <= Date.now() - 28 * DAY).pop(), diff = cur && old ? round(cur - old.weight, 1) : null;
  const tips = TIPS[p.goal] || TIPS.recomp, tip = tips[Math.floor(Date.now() / DAY) % tips.length];
  let top = ''; const gF = flareState(), gA = !!(gF && gF.acute); if (gF) top += goutTrain();
  if (deloadActive()) top += `<div class="banner"><b>🌿 Đang trong tuần nhẹ</b><div class="sub">Còn ${Math.max(1, Math.ceil((S.deload.start + 7 * DAY - Date.now()) / DAY))} ngày. Tạ nhẹ hơn, tập vừa sức để cơ và khớp phục hồi.</div></div>`;
  else if (deloadDue()) top += `<div class="warn"><b>Đã tập liên tục ${trainingWeeks()} tuần</b><div class="sub">Nên có một tuần nhẹ (giảm ~10% tạ, bớt 1 set) để phục hồi và tiếp tục tiến bộ.</div><a class="btn sm mt" href="#/profile">Xem tuần nhẹ</a></div>`;
  const R = S.remind, td = new Date(), sinceLast = daysSince(S.sessions.length ? S.sessions[S.sessions.length - 1].date : 0);
  const trainedToday = S.sessions.some(s => dk(s.date) === dk());
  if (gA) { /* đang có cơn gút: không giục tập */ }
  else if (R.on && R.days.includes(td.getDay()) && !trainedToday && !S.active) top += `<div class="warn">⏰ Hôm nay là ngày tập dự kiến (${esc(R.time)}).</div>`;
  else if (S.sessions.length && sinceLast >= 4 && !S.active) top += `<div class="warn">Đã ${sinceLast} ngày chưa tập tạ. Một buổi ngắn 'Toàn thân nhanh' cũng đủ giữ nhịp.</div>`;
  if (S.active) top += `<div class="banner"><b>Đang tập: ${esc(S.active.name)}</b><div class="sub">Bạn có buổi tập chưa hoàn thành.</div><a class="btn pri sm mt" href="#/workout">Tiếp tục</a></div>`;
  else if (nx && !gA) {
    const ds = daysSince(lastDoneOf(nx.id));
    top += `<div class="card hero"><span class="hero-tag">Gợi ý cho hôm nay</span><h3>${esc(nx.name)}</h3><div class="sub">${esc(nx.sub || '')} · ${nx.ex.length} bài · ${ds === null ? 'chưa tập lần nào' : ds === 0 ? 'đã tập hôm nay' : 'lần cuối ' + ds + ' ngày trước'}</div>
    <div class="row mt"><button class="btn" data-a="start" data-id="${nx.id}">Bắt đầu</button><a class="btn" href="#/train" style="background:transparent;color:var(--acc-ink);border:1px solid var(--acc-ink)">Chọn buổi khác</a></div></div>`;
  }
  return `<div class="sub">${hi}${p.name ? ', ' + esc(p.name) : ''}</div><h1>Hôm nay</h1>${hubCard()}${top}
  ${backupCard()}${readyCard()}${programBanner()}${reportBanner()}${adaptBanner()}${sleepCard()}${nextCard()}${healthCard()}${todayCard()}${trkQuick()}${goutHome()}${clHome()}
  <h2>Tuần này</h2><div class="card"><div class="row"><div class="dots">${dots}</div><span class="sp"></span><b>${w.sessions}/${p.weeklyGoal} buổi tạ</b></div>
  <div class="sub mt">Chạy/cardio: ${round(w.km, 1)} km · ${Math.round(w.cardioMin)} phút · Chuỗi tuần đạt mục tiêu: ${weekStreak()} 🔥</div></div>
  <h2>Dinh dưỡng hôm nay</h2><a class="card" href="#/food" style="display:block"><div class="row"><b>${Math.round(ft.k)}</b><span class="sub">/ ${t.kcal} kcal</span><span class="sp"></span><b>${Math.round(ft.p)}</b><span class="sub">/ ${t.protein}g đạm</span></div>
  <div class="bar"><i class="${ft.k > t.kcal * 1.1 ? 'over' : ''}" style="width:${Math.min(100, ft.k / t.kcal * 100)}%"></i></div><div class="bar"><i style="width:${Math.min(100, ft.p / t.protein * 100)}%"></i></div></a>
  <div class="grid2"><a class="stat" href="#/body"><b>${cur ? cur + ' kg' : '—'}</b><span>Cân nặng${diff !== null ? ' · ' + (diff > 0 ? '+' : '') + diff + ' kg/4 tuần' : ''}</span></a>
  <a class="stat" href="#/cardio"><b>+ Cardio</b><span>Ghi buổi chạy</span></a></div>
  <h2>Thời tiết Việt Nam</h2>${wxMapCard()}<div class="card mt"><div class="sub">💡 Gợi ý</div>${esc(tip)}</div>`;
}

// Dữ liệu chỉ nằm trong trình duyệt: nhắc sao lưu nếu chưa bật đồng bộ và đã quá 30 ngày.
function backupCard() {
  if (SY.token || Object.keys(S.food).length + S.sessions.filter(x => !x.demo).length < 7) return '';
  if (S.bkAt && Date.now() - S.bkAt < 30 * DAY || S.bkSnooze && Date.now() - S.bkSnooze < 7 * DAY) return '';
  return `<div class="warn"><b>💾 ${S.bkAt ? 'Đã ' + Math.floor((Date.now() - S.bkAt) / DAY) + ' ngày chưa sao lưu' : 'Chưa có bản sao lưu nào được ghi nhận'}</b><div class="sub">Dữ liệu chỉ nằm trong trình duyệt này. Xoá dữ liệu duyệt web hoặc đổi máy là mất hết.</div><div class="row mt"><button class="btn sm pri" data-a="export">Xuất sao lưu</button><button class="btn sm" data-a="bkLater">Nhắc sau 7 ngày</button></div></div>`;
}

function todayCard() {
  const k = dk(), ss = S.sessions.filter(x => dk(x.date) === k), cs = S.cardio.filter(x => dk(x.date) === k), fs = foodOf(k), wt = S.water[k] || 0, bd = S.body.filter(x => dk(x.date) === k);
  const ft = foodTotal(k), tm = t => { const n = new Date(t); return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); };
  const row = (ok, label, detail) => `<div class="item" style="padding:9px 0"><span style="font-size:18px">${ok ? '✅' : '⬜'}</span><div class="sp"><b>${label}</b>${detail ? `<div class="sub">${detail}</div>` : ''}</div></div>`;
  const sorted = [...fs].sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
  const meals = sorted.slice(0, 4).map(f => `${f.t ? f.t + ' ' : ''}${esc(f.n.replace(/ \(.*/, ''))}`).join(' · ') + (sorted.length > 4 ? ` · +${sorted.length - 4} món` : '');
  return `<h2>Hôm nay đã ghi nhận</h2><div class="card" style="padding:6px 16px">
  ${row(ss.length, 'Tập tạ', ss.map(x => `${esc(x.name)} lúc ${tm(x.date)} · ${Math.round(x.dur / 60)} phút · ${Math.round(x.vol)} kg tổng tạ`).join('<br>') || 'Chưa có buổi nào hôm nay')}
  ${row(fs.length, 'Ăn uống', fs.length ? `${fs.length} món · ${Math.round(ft.k)} kcal · ${Math.round(ft.p)}g đạm<br>${meals}` : 'Chưa ghi món nào')}
  ${row(wt > 0, 'Nước uống', wt ? wt + ' ml' : 'Chưa ghi')}
  ${row(cs.length, 'Cardio · đi bộ · chạy', cs.length ? cs.map(x => ({ run: '🏃 Chạy', walk: '🚶 Đi bộ', cycle: '🚴 Đạp xe' }[x.type] || '🏅 Cardio') + ' ' + (x.km ? round(x.km, 2) + ' km · ' : '') + x.min + ' phút' + (x.steps ? ' · ' + x.steps.toLocaleString('vi-VN') + ' bước' : '')).join('<br>') : (() => { const l = S.cardio.filter(x => !x.demo).sort((a, b) => b.date - a.date)[0]; return l ? 'Hôm nay chưa ghi. Gần nhất: ' + fmtD(new Date(l.date)) + ' · ' + (l.km ? round(l.km, 2) + ' km · ' : '') + l.min + ' phút' : 'Chưa ghi'; })())}
  ${row(bd.length, 'Cân nặng', bd.length ? bd.map(x => x.weight ? x.weight + ' kg' : 'đã đo').join(', ') : 'Chưa cân hôm nay')}
  ${SY.token ? `<div class="sub" style="padding:8px 0">☁️ Đồng bộ GitHub: ${esc(SY.last ? 'lần cuối ' + new Date(SY.last).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'chưa đồng bộ')}</div>` : ''}</div>`;
}

/* ---------- Chào mừng người dùng mới ---------- */
let WL = null;
const wlDefaultPacks = sex => sex === 'f' ? ['home', 'yoga', 'cardio'] : ['weights'];
function vWelcome() {
  if (!WL) WL = { name: '', sex: 'f', age: 35, height: 160, weight: 55, goalWeight: 0, goal: 'recomp', activity: 1.375, weeklyGoal: 3, noSugar: false, packs: wlDefaultPacks('f'), touched: false };
  const w = WL, f = (lb, k) => `<div><label>${lb}</label><input data-in="wl" data-f="${k}" inputmode="decimal" value="${esc(w[k] || '')}"></div>`;
  return `<h1>Chào mừng đến My Gym Home 👋</h1><div class="sub">Thiết lập nhanh một lần, mọi thứ đều chỉnh lại được sau. Dữ liệu của bạn nằm riêng trên thiết bị này, không lẫn với người khác.</div>
  <h2>Về bạn</h2><div class="card"><label>Tên</label><input data-in="wl" data-f="name" data-s="1" value="${esc(w.name)}" placeholder="Tên của bạn">
  <div class="grid2"><div><label>Giới tính</label><select data-in="wl" data-f="sex" data-s="1"><option value="f" ${w.sex === 'f' ? 'selected' : ''}>Nữ</option><option value="m" ${w.sex === 'm' ? 'selected' : ''}>Nam</option></select></div>${f('Tuổi', 'age')}</div>
  <div class="grid3">${f('Cao (cm)', 'height')}${f('Nặng (kg)', 'weight')}${f('Mục tiêu (kg)', 'goalWeight')}</div>
  <label>Mục tiêu chính</label><select data-in="wl" data-f="goal" data-s="1"><option value="recomp" ${w.goal === 'recomp' ? 'selected' : ''}>Săn chắc, tạo dáng (giảm mỡ và tăng cơ)</option><option value="giam-mo" ${w.goal === 'giam-mo' ? 'selected' : ''}>Giảm mỡ, giảm cân</option><option value="tang-co" ${w.goal === 'tang-co' ? 'selected' : ''}>Tăng cơ</option></select>
  <label>Mức vận động hằng ngày</label><select data-in="wl" data-f="activity"><option value="1.2" ${w.activity == 1.2 ? 'selected' : ''}>Ít (ngồi nhiều)</option><option value="1.375" ${w.activity == 1.375 ? 'selected' : ''}>Nhẹ (tập 1–3 buổi/tuần)</option><option value="1.55" ${w.activity == 1.55 ? 'selected' : ''}>Vừa (3–5 buổi/tuần)</option><option value="1.725" ${w.activity == 1.725 ? 'selected' : ''}>Cao (tập mỗi ngày)</option></select>
  <div class="grid2">${f('Số buổi tập mỗi tuần', 'weeklyGoal')}</div>
  <label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-size:15px;color:var(--ink)"><input type="checkbox" style="width:auto" data-in="wl" data-f="noSugar" ${w.noSugar ? 'checked' : ''}> Tôi hầu như không uống đường</label></div>
  <h2>Chương trình tập</h2><div class="sub">Chọn một hoặc nhiều. Bạn thêm hoặc bỏ sau trong tab Tập.</div>
  ${PACKS.map(p => `<label class="card" style="display:flex;gap:12px;align-items:flex-start;margin:8px 0;cursor:pointer;font-size:15px;color:var(--ink)"><input type="checkbox" style="width:auto;margin-top:4px" data-in="wlpack" data-id="${p.id}" ${w.packs.includes(p.id) ? 'checked' : ''}><div><b>${p.icon} ${esc(p.name)}</b><div class="sub">${esc(p.desc)}</div><div class="sub">${p.routines.length} buổi tập</div></div></label>`).join('')}
  <button class="btn pri block mt" data-a="wlDone">Bắt đầu</button>
  <div class="sub mt">Sau đó bạn có thể nhập hồ sơ sức khoẻ riêng và bật đồng bộ giữa các máy trong mục Hồ sơ.</div>`;
}
function addPack(id) {
  const p = PACKS.find(x => x.id === id); if (!p) return 0; let n = 0;
  p.routines.forEach(r => { if (!S.routines.some(x => x.id === r.id)) { S.routines.push(JSON.parse(JSON.stringify(r))); n++; } }); return n;
}

/* ---------- Tập luyện ---------- */
function vTrain() {
  const rs = S.routines.map(r => {
    const ds = daysSince(lastDoneOf(r.id));
    return `<div class="card"><div class="row"><div class="sp"><h3>${esc(r.name)}</h3><div class="sub">${esc(r.sub || '')} · ${r.ex.length} bài${ds === null ? '' : ' · ' + (ds === 0 ? 'hôm nay' : ds + ' ngày trước')}</div></div>
    <a class="btn sm" href="#/routine/${r.id}">Sửa</a><button class="btn pri sm" data-a="start" data-id="${r.id}">Tập</button></div></div>`;
  }).join('');
  const hist = histView();
  return `${head('Tập luyện')}${S.active ? `<div class="banner row"><span class="sp"><b>Đang tập: ${esc(S.active.name)}</b></span><a class="btn pri sm" href="#/workout">Tiếp tục</a></div>` : ''}
  <div class="row mt"><input id="tq" type="search" placeholder="🔍 Tìm bài tập (vd: vai sau, Smith, plank...)" value="${esc(trainQ)}" data-in="tq" autocomplete="off" style="flex:1"><button class="btn" data-a="micFill" data-t="tq" id="mic-tq" aria-label="Tìm bằng giọng nói" style="flex:none;width:52px">🎤</button></div><div id="tlist">${trainSearch()}</div>
  ${goutTrain()}<div class="sub mt">Tập lúc nào rảnh cũng được: app gợi ý buổi kế tiếp theo vòng Đẩy → Kéo → Chân.</div><div class="grid2 mt"><a class="btn" href="#/program">📅 Chương trình 4–8 tuần</a><a class="btn" href="#/c25k">🏃 Chạy bộ C25K</a></div><a class="btn block mt" href="#/interval">⏱ Đồng hồ interval (plank dance, cardio)</a><details class="mt" data-keep="rt" ${uiOpen('rt')}><summary class="sub" style="cursor:pointer;padding:8px 0"><b>Buổi tập của tôi (${S.routines.length})</b> · bấm để thu gọn hoặc mở</summary>${rs}</details>
  <a class="btn block mt" href="#/routine/new">+ Tạo buổi tập mới</a><button class="btn block mt" data-a="packOpen">📚 Thêm chương trình mẫu</button><button class="btn block mt" data-a="bfOpen">🕘 Thêm buổi đã tập (ngày trước)</button>
  <div class="grid2 mt"><a class="btn" href="#/cardio">🏃 Cardio / chạy bộ</a><a class="btn" href="#/exercises">📚 Thư viện bài</a></div>
  <details class="mt" data-keep="hist" ${uiOpen('hist')}><summary style="cursor:pointer;padding:8px 0"><h2 style="display:inline">Lịch sử gần đây</h2></summary><div class="card">${hist || '<div class="empty">Chưa có buổi tập nào.</div>'}</div></details>`;
}

const uiOpen = k => (S.ui && S.ui[k] === 0) ? '' : 'open';
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.keep) { S.ui = S.ui || {}; S.ui[d.dataset.keep] = d.open ? 1 : 0; save(); } }, true);
let trainQ = '', histDay = '', micRec = null;
const DOW = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
function histView() {
  const all = [...S.sessions].sort((x, y) => y.date - x.date), days = [...new Set(all.map(x => dk(x.date)))];
  if (!days.length) return '';
  const show = histDay ? [histDay] : days.slice(0, 4), tdy = dk();
  const chips = days.slice(0, 14).map(d => { const t = new Date(d + 'T12:00:00'); return `<button class="btn sm ${histDay === d ? 'pri' : ''}" data-a="histPick" data-d="${d}" style="margin:3px 3px 0 0">${t.getDate()}/${t.getMonth() + 1}</button>`; }).join('');
  const bar = `<div class="sub">Chọn ngày đã tập để xem hoặc chép làm giáo án hôm nay:</div><div>${chips}</div><div class="row mt"><input type="date" class="tin" data-in="hday" value="${histDay}" max="${tdy}" aria-label="Chọn ngày" style="flex:1"><button class="btn sm" data-a="histPick" data-d="">Gần đây</button></div>`;
  const body = show.map(d => {
    const ss = all.filter(x => dk(x.date) === d), t = new Date(d + 'T12:00:00'), vol = ss.reduce((a, x) => a + (x.vol || 0), 0), min = ss.reduce((a, x) => a + (x.dur || 0), 0) / 60, nEx = ss.reduce((a, x) => a + x.exs.length, 0);
    return `<div class="mt"><div class="row"><b class="sp">${DOW[t.getDay()]} ${t.getDate()}/${t.getMonth() + 1}${d === tdy ? ' (hôm nay)' : ''}</b><span class="sub">${ss.length} buổi · ${nEx} bài · ${Math.round(min)} phút · ${Math.round(vol)} kg</span></div>
    <button class="btn pri sm block mt" data-a="copyDay" data-d="${d}">📋 Chép cả ngày này làm giáo án hôm nay</button>
    ${ss.map(x => `<div class="item"><div class="sp"><b>${esc(x.name)}</b><div class="sub">${new Date(x.date).toTimeString().slice(0, 5)} · ${Math.round(x.dur / 60)} phút · ${Math.round(x.vol)} kg${x.feel ? ' · ' + ['😫', '😐', '🙂', '💪'][x.feel - 1] : ''}</div><div class="sub">${x.exs.map(e => esc(exOf(e.id).name.replace(/ \(.*/, '')) + ' ' + e.sets.length + '×').join(' · ')}</div>${x.note ? `<div class="sub">📝 ${esc(x.note)}</div>` : ''}<details class="sub"><summary>Sửa giờ</summary><input type="datetime-local" class="tin" data-in="stime" data-id="${x.id}" value="${dtl(x.date)}" max="${dtl(Date.now())}" aria-label="Giờ bắt đầu"></details></div><button class="btn sm" data-a="copySession" data-id="${x.id}">📋 Buổi này</button><button class="x" data-a="delSession" data-id="${x.id}" aria-label="Xoá">✕</button></div>`).join('')}</div>`;
  }).join('');
  return bar + (histDay && !all.some(x => dk(x.date) === histDay) ? '<div class="empty mt">Ngày này chưa có buổi tập nào.</div>' : body);
}
const EXSYN = { banh: 'bench|day nguc', benh: 'bench|day nguc', bench: 'bench|day nguc', tren: 'doc|incline|tren', duoi: 'decline|duoi', ta: 'ta don|dumbbell|db|ta ', don: 'ta don|dumbbell', doi: 'ta don|dumbbell', may: 'may|machine', cap: 'cap|cable', xa: 'xa|pull', keo: 'keo|row|pull', gap: 'gap|curl' }, EXSTOP = new Set(['bang', 'voi', 'cho', 'bai', 'tap', 'cua', 'la', 'va', 'hai', '2', '1', '3', 'mot', 'ba', 'o', 'tren,']);
function exSearch(q, list = allEx()) {
  const tk = fold(q).split(/\s+/).filter(w => w && !EXSTOP.has(w) || w === 'tren'); if (!tk.length) return list;
  const need = tk.length <= 2 ? tk.length : Math.ceil(tk.length * 0.6), res = [];
  for (const e of list) {
    const h = fold(e.name + ' ' + e.g + (e.type === 'db' ? ' ta don dumbbell' : e.type === 'machine' ? ' may machine' : '')); let n = 0;
    for (const w of tk) { if (h.includes(w) || (EXSYN[w] && EXSYN[w].split('|').some(a => h.includes(a)))) n++; }
    if (n >= need) res.push([n, e]);
  }
  const wantDb = tk.some(w => w === 'doi' || w === 'don' || w === 'ta'); if (wantDb) res.forEach(r => { if (r[1].type === 'db' || /ta don|dumbbell/i.test(fold(r[1].name))) r[0] += 2; });
  return res.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
function trainSearch() {
  const q = fold(trainQ.trim()); if (!q) return '';
  const l = exSearch(q).slice(0, 30);
  return `<div class="card">${l.map(e => `<div class="item"><div class="sp"><b>${esc(e.name)}</b><div class="sub">${esc(e.g)}${e.min ? ` · ${e.min}–${e.max} ${e.type === 'time' ? 'giây' : 'reps'}` : ''}</div></div><button class="btn sm" data-a="ytEx" data-id="${e.id}" aria-label="Xem video">▶️</button><button class="btn pri sm" data-a="quickEx" data-id="${e.id}">${S.active ? '+ Vào buổi' : 'Tập'}</button></div>`).join('') || '<div class="empty">Không tìm thấy bài nào.</div>'}</div>`;
}
function startRoutine(id) {
  if (S.active && !confirm('Bạn đang có một buổi tập chưa xong. Bỏ buổi đó và bắt đầu buổi mới?')) { location.hash = '#/workout'; return; }
  const r = S.routines.find(x => x.id === id); if (!r) return;
  const F = flareState(), rk = riskCount(r.ex.map(e => e.id), F); if (F && rk && !confirm(`${F.acute ? 'Đang có' : 'Vừa dứt'} cơn gút ở ${F.joints.join(', ').toLowerCase()}. Buổi này có ${rk}/${r.ex.length} bài dồn lực lên khớp đó.\n\nVẫn bắt đầu? Trong buổi tập bạn có thể bấm Đổi bài.`)) return;
  S.active = { routineId: r.id, name: r.name, start: Date.now(), exs: r.ex.map(e => buildEx(e.id, e.sets)) };
  save(); location.hash = '#/workout';
}
const dbTotals = () => [...new Set((S.equip.dbOpts || [5]).map(Number).filter(x => x > 0))].sort((a, b) => a - b).map(o => round(o + (S.equip.dbBar || 0), 2));
const snapDb = plates => { const t = dbTotals(), target = plates + (S.equip.dbBar || 0); return t.reduce((b, x) => Math.abs(x - target) < Math.abs(b - target) ? x : b, t[0]); };
function buildEx(id, n = 3) {
  const ex = exOf(id), last = lastSessionOf(id); let sets;
  if (last) sets = last.sets.map(s => ({ w: s.w, r: s.r, done: false }));
  else sets = Array.from({ length: n }, () => ({ w: ex.type === 'db' ? snapDb(ex.w0 || 5) : ex.w0 || 0, r: ex.min, done: false }));
  while (sets.length < n) sets.push({ ...sets[sets.length - 1], done: false });
  sets = sets.slice(0, Math.max(n, 1));
  // Gợi ý tăng tạ nếu lần trước đạt hết mức reps cao nhất, hoặc theo RPE đã ghi
  let hint = '';
  const rpv = last && ex.type !== 'time' ? last.sets.map(s => num(s.rpe)).filter(x => x > 0) : [], rp = rpv.length ? { avg: round(rpv.reduce((a, b) => a + b, 0) / rpv.length, 1), allMin: last.sets.every(s => s.r >= ex.min) } : null;
  const hasW = sets.some(s => s.w > 0);
  const dbStep = dir => { const cur = Math.max(...sets.map(s => s.w)), t = dbTotals(); return dir > 0 ? t.find(x => x > cur + 0.01) : [...t].reverse().find(x => x < cur - 0.01); };
  if (deloadActive()) {
    if (ex.type === 'machine') sets.forEach(s => s.w = Math.round(s.w * 0.9 * 2) / 2);
    else if (ex.type === 'db') sets.forEach(s => { const lo = dbTotals().filter(x => x < s.w - 0.01); if (lo.length) s.w = lo[lo.length - 1]; });
    sets = sets.slice(0, Math.max(2, n - 1)); sets.forEach(s => s.r = Math.min(s.r, ex.max));
    hint = 'Tuần nhẹ: tạ giảm ~10%, bớt 1 set, dừng cách giới hạn 3–4 reps.';
  } else if (rp && rp.avg >= 9.5 && !ex.fixed && ex.type !== 'bw' && hasW) {
    if (ex.type === 'db') { const lo = dbStep(-1); if (lo) { sets.forEach(s => s.w = lo); hint = `Lần trước RPE trung bình ${rp.avg} (rất nặng): giảm xuống ${lo} kg để còn 1–2 reps dự trữ.`; } else hint = `Lần trước RPE trung bình ${rp.avg} (rất nặng): giữ tạ, giảm 1–2 reps mỗi set.`; }
    else { sets.forEach(s => { const n = Math.round(s.w * 0.95 / 2.5) * 2.5; s.w = n < s.w ? n : Math.max(0, s.w - 2.5); }); hint = `Lần trước RPE trung bình ${rp.avg} (rất nặng): giảm còn ${sets[0].w} kg để còn 1–2 reps dự trữ.`; }
  } else if (last && ex.type !== 'time' && !(rp && rp.avg >= 9) && last.sets.every(s => s.r >= ex.max)) {
    if (ex.fixed) hint = `Lần trước đạt ${ex.max} reps: tăng độ khó bằng nhịp chậm hơn, giữ 1–2 giây ở điểm ép tối đa, hoặc thêm một set.`;
    else if (ex.type === 'db') { const cur = Math.max(...sets.map(s => s.w)), nxt = dbTotals().find(t => t > cur + 0.01); if (nxt) { sets.forEach(s => { s.w = nxt; s.r = ex.min; }); hint = `Lần trước đạt ${ex.max} reps ở mọi set: thử tạ ${nxt} kg (mức tạ kế tiếp của bạn).`; } else hint = 'Đã ở mức tạ lớn nhất của bạn: tăng nhịp chậm, giữ 1–2 giây ở điểm siết hoặc thêm set.'; }
    else if (ex.type === 'machine') { const inc = 2.5; sets.forEach(s => { s.w = round(s.w + inc, 1); s.r = ex.min; }); hint = `Lần trước đạt ${ex.max} reps ở mọi set: thử tăng lên ${sets[0].w} kg.`; }
    else hint = `Lần trước đạt ${ex.max} reps: thử thêm tạ hoặc chọn biến thể khó hơn.`;
  } else if (rp && rp.avg <= 7 && rp.allMin && !ex.fixed && ex.type !== 'bw' && hasW) {
    if (ex.type === 'db') { const nx = dbStep(1); if (nx) { sets.forEach(s => { s.w = nx; s.r = ex.min; }); hint = `Lần trước RPE trung bình ${rp.avg} (còn dư sức): thử tạ ${nx} kg.`; } else hint = `Lần trước RPE trung bình ${rp.avg} (còn dư sức): thêm 1–2 reps mỗi set.`; }
    else { const inc = rp.avg <= 6 ? 5 : 2.5; sets.forEach(s => { s.w = round(s.w + inc, 1); s.r = ex.min; }); hint = `Lần trước RPE trung bình ${rp.avg} (còn dư sức): tăng lên ${sets[0].w} kg.`; }
  } else if (rp) hint = `Lần trước RPE trung bình ${rp.avg}: giữ tạ, cố thêm 1 rep mỗi set, dừng khi còn 1–2 reps dự trữ.`;
  return { id, sets, hint };
}
let TMR = null;
const fmtMS = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function tmrBar() {
  if (!TMR || !S.active || !S.active.exs[TMR.i]) return '';
  const ex = exOf(S.active.exs[TMR.i].id), el = Math.floor((Date.now() - TMR.t0) / 1000);
  return `<div class="banner" id="tmbar" style="position:sticky;top:0;z-index:5"><div class="row"><div class="sp"><b>⏱ ${esc(ex.name.replace(/ \(.*/, ''))} · set ${TMR.j + 1}</b><div class="sub">Mục tiêu ${TMR.target || '–'} giây</div></div><b id="tmr-t" style="font-size:30px">${fmtMS(el)}</b></div><div class="grid2 mt"><button class="btn pri" data-a="tmStop">Dừng và lưu</button><button class="btn" data-a="tmCancel">Huỷ</button></div></div>`;
}
function vWorkout() {
  const a = S.active; if (!a) { location.hash = '#/'; return ''; }
  const pn = [...S.sessions].reverse().find(x => x.routineId === a.routineId && x.note), prevNote = pn ? `<div class="hint">📝 Ghi chú lần trước (${fmtD(pn.date)}): ${esc(pn.note)}</div>` : '';
  const gF = a.backfill ? null : flareState(), nE = a.exs.length;
  if (a.col) { a.exs.forEach((e, i) => { if (a.col[i]) e.col = 1; }); delete a.col; }
  const cards = a.exs.map((e, i) => {
    const ex = exOf(e.id), last = lastSessionOf(e.id), tm = ex.type === 'time';
    const lastTxt = last ? last.sets.map(s => tm ? s.r + 's' : (s.w ? s.w + '×' : '') + s.r + (s.rpe ? ' @' + s.rpe : '')).join(' · ') : 'chưa có dữ liệu';
    const rk = riskEx(ex, gF), col = !!e.col, dn = e.sets.filter(z => z.done).length;
    if (col) return `<div class="card wx" id="wx-${i}"><div class="row"><button class="x" data-a="exCol" data-i="${i}" aria-label="Mở bài">▸</button><div class="sp"><b>${esc(ex.name.replace(/ \(.*/, ''))}</b><div class="sub">${dn && dn === e.sets.length ? '✅ ' : ''}${dn}/${e.sets.length} set xong${rk ? ' · ⚠️ ' + esc(rk) : ''}</div></div><button class="x" data-a="rmEx" data-i="${i}" aria-label="Bỏ bài">🗑</button></div></div>`;
    return `<div class="card wx" id="wx-${i}"><div class="row"><button class="x" data-a="exCol" data-i="${i}" aria-label="Thu gọn bài">▾</button><div class="sp"><h3>${esc(ex.name)}</h3><div class="sub">${esc(ex.g)} · mục tiêu ${ex.min}–${ex.max}${tm ? ' giây' : ' reps'}</div></div><button class="x" data-a="rmEx" data-i="${i}" aria-label="Bỏ bài">🗑</button></div>
    <div class="row mt" style="gap:6px"><button class="btn sm" data-a="swapEx" data-i="${i}">🔄 Đổi bài</button><span class="sp"></span><button class="btn sm" data-a="mvEx" data-i="${i}" data-v="-1" aria-label="Đưa bài lên trước" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-a="mvEx" data-i="${i}" data-v="1" aria-label="Đưa bài xuống sau" ${i < nE - 1 ? '' : 'disabled'}>↓</button></div>${rk ? `<div class="ins warn"><b>⚠️ Bài này dồn lực lên ${esc(rk)}</b><div class="sub">Khớp này ${gF.acute ? 'đang có' : 'vừa dứt'} cơn gút. Nên đổi bài hoặc bỏ qua.</div></div>` : ''}
    <div class="sub mt">Lần trước: ${esc(lastTxt)}</div>${(i === 0 || ex.big) && !tm && !ex.fixed && last ? warmupTxt(ex, Math.max(...last.sets.map(z => z.w))) : ''}${e.hint ? `<div class="hint">⬆ ${esc(e.hint)}</div>` : ''}
    <details><summary class="sub" style="cursor:pointer">Cách tập</summary>${ex.img ? `<img src="${ex.img}" alt="${esc(ex.name)}" style="width:100%;max-width:240px;border-radius:12px;margin:8px 0;display:block" loading="lazy">` : ''}<div class="sub">${esc(ex.cue || '')}</div>${vidBtns(ex)}</details>
    <div class="setrow ${tm ? 'time' : 'rpe'} sub"><span></span>${tm ? '' : '<span>kg</span>'}<span>${tm ? 'giây' : 'reps'}</span>${tm ? '' : '<span>RPE</span>'}<span></span><span></span></div>
    ${e.sets.map((s, j) => `<div class="setrow ${tm ? 'time' : 'rpe'}"><span class="n">${j + 1}</span>
      ${tm ? '' : `<input inputmode="decimal" data-in="ws" data-i="${i}" data-j="${j}" data-f="w" value="${s.w || ''}" placeholder="0">`}
      <input inputmode="numeric" data-in="ws" data-i="${i}" data-j="${j}" data-f="r" value="${s.r || ''}" placeholder="0">
      ${tm ? '' : `<select data-in="ws" data-i="${i}" data-j="${j}" data-f="rpe" aria-label="RPE"><option value="">–</option>${[6, 7, 8, 9, 10].map(v => `<option value="${v}" ${+s.rpe === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`}
      ${tm ? `<button class="btn sm" data-a="tmGo" data-i="${i}" data-j="${j}" aria-label="Bấm giờ set này" style="padding:6px 8px">⏱</button>` : ''}<button class="chk ${s.done ? 'on' : ''}" data-a="chk" data-i="${i}" data-j="${j}" aria-label="Xong set">✓</button><button class="x" data-a="rmSet" data-i="${i}" data-j="${j}" aria-label="Xoá set">−</button></div>`).join('')}
    <button class="btn sm ghost" data-a="addSet" data-i="${i}">+ Thêm set</button>${ex.type === 'db' ? `<div class="sub" style="margin-top:6px">Chọn nhanh tạ mỗi quả: ${dbTotals().map(t => `<button class="btn sm" style="margin:2px 2px 0 0" data-a="dbw" data-i="${i}" data-v="${t}">${t} kg</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  return `<div class="row">${head(esc(a.name))}<span class="sp"></span><b id="elapsed" class="sub">${a.backfill ? 'Nhập bù · ' + Math.round((a.dur || 3600) / 60) + ' phút' : fmtDur((Date.now() - a.start) / 1000)}</b></div>
  ${tmrBar()}
  <div class="row"><span class="sub">Giờ bắt đầu</span><input type="datetime-local" data-in="wstart" value="${dtl(a.start)}" max="${dtl(Date.now())}" style="width:auto;flex:1"></div>
  ${a.backfill ? '' : goutTrain(true)}${prevNote}${healthHint()}<div class="sub">Khởi động 5 phút (xoay khớp, set nhẹ đầu tiên) trước khi vào tạ nặng.</div>${programNote(a.routineId)}<details class="sub" style="margin:6px 0"><summary style="cursor:pointer">RPE là gì? (ghi sau mỗi set để app tự gợi ý tạ)</summary>RPE là độ nặng cảm nhận: <b>10</b> = không thể thêm rep nào, <b>9</b> = còn 1 rep dự trữ, <b>8</b> = còn 2, <b>7</b> = còn 3, <b>6</b> = nhẹ. Phần lớn set nên ở mức 7–8. Lần sau app tăng, giữ hoặc giảm tạ theo RPE bạn ghi.</details>${cards}
  <button class="btn block" data-a="addEx">+ Thêm bài</button>
  <div class="card"><label>Cảm giác buổi tập</label><div class="days">${[['😫', 'Mệt'], ['😐', 'Bình thường'], ['🙂', 'Tốt'], ['💪', 'Rất tốt']].map((m, i) => `<button class="btn ${a.feel === i + 1 ? 'on' : ''}" data-a="feel" data-v="${i + 1}" aria-label="${m[1]}">${m[0]}</button>`).join('')}</div>
  <label>Ghi chú (đau mỏi, tạ cảm thấy nặng/nhẹ, bài cần đổi...)</label><textarea data-in="note" rows="3" placeholder="Ghi chú cho buổi này">${esc(a.note || '')}</textarea></div>
  <button class="btn pri block mt" data-a="finish">Hoàn thành buổi tập</button>
  <button class="btn ghost block danger" data-a="cancel">Huỷ buổi tập</button>`;
}
// Gập bài đã đủ set. Nếu set cuối chưa ghi RPE thì chờ: gập khi ghi RPE hoặc khi bắt đầu bài khác.
function wxFold(i, now) {
  let c = false; S.active.exs.forEach((e, k) => { const full = e.sets.length && e.sets.every(x => x.done); if (!full || e.col) return; if (k !== i) { if (e.col === undefined) { e.col = 1; c = c || k < i; } } else if (now) { e.col = 1; c = true; } }); return c;
}
const wxShow = i => { const c = document.getElementById('wx-' + i); if (c) { const t = c.getBoundingClientRect().top; if (t < 70 || t > innerHeight - 160) c.scrollIntoView({ block: 'start' }); } };
function swapTo(i, id) {
  const l = S.active.exs, e = l[i]; if (!e) return closeModal(); const dup = l.some((x, k) => k !== i && x.id === id); if (dup || id === e.id) return toast('Bài này đã có trong buổi tập');
  const done = e.sets.filter(x => x.done), left = Math.max(1, e.sets.length - done.length), nw = buildEx(id, left); let at = i;
  if (done.length) { l.splice(i, 1, { ...e, sets: done, col: 1 }, nw); at = i + 1; } else l[i] = nw;
  if (TMR) { if (TMR.i === i) TMR = null; else if (TMR.i > i && done.length) TMR.i++; }
  save(); closeModal(); toast('Đã đổi sang ' + exOf(id).name.replace(/ \(.*/, '')); rerender(); wxShow(at);
}
function finishWorkout() {
  const a = S.active, exs = a.exs.map(e => ({ id: e.id, sets: e.sets.filter(s => s.done).map(s => ({ w: num(s.w), r: num(s.r), ...(num(s.rpe) > 0 ? { rpe: num(s.rpe) } : {}) })) })).filter(e => e.sets.length);
  if (!exs.length) { if (confirm('Chưa có set nào được đánh dấu xong. Huỷ buổi tập này?')) { S.active = null; save(); stopRest(); location.hash = '#/'; } return; }
  let dur = a.backfill ? (a.dur || 3600) : (Date.now() - a.start) / 1000;
  if (!a.backfill && dur > 4 * 3600) { const m = prompt('Buổi tập kéo dài bao nhiêu phút? (bạn đã đặt giờ bắt đầu từ sớm)', '60'); dur = (num(m) || 60) * 60; }
  const date = a.start, prs = [];
  exs.forEach(e => {
    const ex = exOf(e.id); const prev = S.sessions.flatMap(s => s.exs.filter(x => x.id === e.id).flatMap(x => x.sets));
    if (!prev.length) return;
    const best = Math.max(...prev.map(s => ex.type === 'time' ? s.r : e1rm(s.w, s.r))), now = Math.max(...e.sets.map(s => ex.type === 'time' ? s.r : e1rm(s.w, s.r)));
    if (now > best + 0.01) prs.push(ex.name);
  });
  const vol = exs.reduce((t, e) => t + e.sets.reduce((u, s) => u + s.w * s.r, 0), 0);
  const s = { id: uid(), date, routineId: a.routineId, name: a.name, dur, exs, vol, note: (a.note || '').trim(), feel: a.feel || 0 };
  S.sessions.push(s); S.sessions.sort((x, y) => x.date - y.date); S.active = null; save(); stopRest();
  const sets = exs.reduce((t, e) => t + e.sets.length, 0), kcal = Math.round(s.dur / 60 * 5.5);
  modal(`<h1>Hoàn thành! 🎉</h1><div class="grid2 mt"><div class="stat"><b>${Math.round(s.dur / 60)}′</b><span>Thời gian</span></div><div class="stat"><b>${sets}</b><span>Số set</span></div><div class="stat"><b>${Math.round(vol)}</b><span>Tổng tạ (kg)</span></div><div class="stat"><b>~${kcal}</b><span>kcal ước tính</span></div></div>
  ${prs.length ? `<div class="banner mt">🏆 Kỷ lục mới: ${prs.map(esc).join(', ')}</div>` : ''}
  <div class="sub mt">Nhớ ăn đủ đạm trong 1–2 giờ tới và uống nước.</div><button class="btn pri block mt" data-a="closeDone">Xong</button>`);
}

/* ---------- Huấn luyện: phục hồi, chững lại, khởi động, interval ---------- */
const MUS = ['Ngực', 'Lưng', 'Vai', 'Chân', 'Mông', 'Tay trước', 'Tay sau', 'Core'];
const gOf = g => g === 'Bắp chân' ? 'Chân' : g;
function recovery() {
  const now = Date.now(), out = {}; MUS.forEach(g => out[g] = Infinity);
  S.sessions.forEach(s => { if (s.date > now) return; const gs = new Set(); s.exs.forEach(e => { if (e.sets && e.sets.length) gs.add(gOf((exOf(e.id) || {}).g)); }); gs.forEach(g => { if (g in out) out[g] = Math.min(out[g], (now - s.date) / 36e5); }); });
  return out;
}
function readiness() {
  const now = Date.now(), why = []; let pts = 0, known = false;
  const sl = [...S.sleep].sort((a, b) => b.wake - a.wake)[0];
  if (sl && now - sl.wake < 36 * 36e5) { known = true; const h = slDur(sl);
    if (h < 6) { pts -= 2; why.push(`Đêm qua ngủ ${durStr(h)}, dưới 6 giờ: cơ thể phục hồi kém.`); } else if (h < 7) { pts -= 1; why.push(`Đêm qua ngủ ${durStr(h)}, hơi ít.`); } else why.push(`Đêm qua ngủ ${durStr(h)}: tốt cho phục hồi.`);
    if (sl.q && sl.q <= 2) { pts -= 1; why.push('Chất lượng giấc ngủ thấp.'); } }
  const ss = [...S.sessions].sort((a, b) => a.date - b.date);
  if (ss.length) { known = true;
    const d7 = ss.filter(s => s.date > now - 7 * DAY).length, prev = ss.filter(s => s.date <= now - 7 * DAY && s.date > now - 28 * DAY).length / 3;
    if (prev >= 1 && d7 >= 4 && d7 > prev * 1.5) { pts -= 1; why.push(`7 ngày qua tập ${d7} buổi, nhiều hơn mức quen thuộc (${round(prev, 1)} buổi/tuần).`); }
    if ([0, 1, 2].every(i => ss.some(s => dk(s.date) === dk(now - i * DAY)))) { pts -= 1; why.push('Đã tập 3 ngày liên tiếp.'); }
    const last = ss[ss.length - 1]; if (now - last.date < 2 * DAY && last.feel === 1) { pts -= 1; why.push('Buổi gần nhất bạn thấy mệt.'); } }
  const F = flareState(), dr = drankWhen(); let cap = 0;
  if (F) { known = true; pts -= F.acute ? 3 : 1; cap = F.acute ? -2 : -1; why.unshift(F.acute ? `Đang có cơn gút ở ${F.joints.join(', ').toLowerCase()}: để khớp đau nghỉ.` : `Vừa dứt cơn gút ở ${F.joints.join(', ').toLowerCase()}: tập lại từ từ.`); }
  if (dr) { known = true; pts -= 1; why.push(`${dr} có uống rượu bia: tập nhẹ, uống thêm nước.`); }
  pts = Math.min(pts, cap);
  if (deloadActive()) why.push('Đang trong tuần nhẹ: tập vừa sức.');
  if (!known) return null;
  const lvl = pts >= 0 ? 'good' : pts === -1 ? 'ok' : 'low';
  return { lvl, pts, why, label: { good: 'Sẵn sàng tập tốt', ok: 'Nên tập vừa phải', low: 'Nên tập nhẹ hoặc nghỉ' }[lvl] };
}
function recommendRoutine() {
  const rec = recovery(), F = flareState(); let best = null;
  S.routines.forEach(r => {
    const w = {}; r.ex.forEach(e => { const g = gOf((exOf(e.id) || {}).g); if (g in rec) w[g] = (w[g] || 0) + (e.sets || 1); });
    const gs = Object.keys(w); if (!gs.length) return; const tot = gs.reduce((t, g) => t + w[g], 0);
    const fresh = gs.reduce((t, g) => t + w[g] * Math.min(1, rec[g] / 48), 0) / tot, min = Math.min(...gs.map(g => rec[g]));
    const sc = fresh + (min >= 24 ? 0.05 : -0.1) + Math.min(0.1, (Date.now() - lastDoneOf(r.id)) / DAY / 100) - (F ? 2 * riskCount(r.ex.map(e => e.id), F) / r.ex.length : 0);
    if (!best || sc > best.sc) best = { r, sc, tired: gs.filter(g => rec[g] < 48), ready: gs.filter(g => rec[g] >= 48) };
  });
  return best;
}
function readyCard() {
  if (S.active || S.sessions.length < 2) return '';
  const R = readiness(), rec = recovery(), best = recommendRoutine(), nx = nextRoutine();
  const chip = g => { const h = rec[g]; if (!isFinite(h)) return ''; const c = h < 24 ? '#EF4444' : h < 48 ? '#F59E0B' : '#84CC16'; return `<span class="chip" style="background:color-mix(in srgb,${c} 24%,var(--card));margin:0 4px 4px 0">${g} · ${h < 48 ? Math.round(h) + ' giờ' : Math.floor(h / 24) + ' ngày'}</span>`; };
  const chips = MUS.map(chip).join('');
  const rc = best && R && R.lvl === 'low' ? `<div class="sub mt">${(flareState() || {}).acute ? 'Hôm nay ưu tiên nghỉ và để khớp đau hồi phục, không cố tập.' : 'Hôm nay hợp với đi bộ nhẹ, yoga hoặc giãn cơ hơn là tạ nặng.'}</div>` : best ? `<div class="row mt"><div class="sp"><b>Theo độ phục hồi: ${esc(best.r.name)}</b><div class="sub">${best.tired.length ? 'Còn đang hồi phục: ' + best.tired.join(', ') + '.' : 'Các nhóm cơ chính đều đã nghỉ đủ 48 giờ.'}${nx && nx.id !== best.r.id ? ' (khác gợi ý theo vòng ở trên)' : ''}</div></div><button class="btn sm" data-a="start" data-id="${best.r.id}">Tập</button></div>` : '';
  if (!R && !chips) return '';
  return `<div class="card"><div class="row"><b class="sp">💪 Độ sẵn sàng hôm nay</b>${R ? `<span class="chip ${R.lvl === 'good' ? 'good' : R.lvl === 'ok' ? 'info' : 'warn'}">${R.label}</span>` : ''}</div>
  ${R ? `<ul class="sub" style="margin:8px 0 0;padding-left:18px">${R.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <div class="mt">${chips}</div><div class="sub">Màu: đỏ dưới 24 giờ, vàng 24–48 giờ, xanh từ 48 giờ kể từ lần tập gần nhất của nhóm cơ đó.</div>${rc}
  <div class="sub mt">Gợi ý tham khảo từ giấc ngủ và lịch tập, không phải chẩn đoán. Đau khớp hoặc chóng mặt thì nghỉ.</div></div>`;
}
function plateaus() {
  const out = [], from = Date.now() - 56 * DAY, by = {};
  [...S.sessions].sort((a, b) => a.date - b.date).filter(s => s.date >= from).forEach(s => s.exs.forEach(e => { const ex = exOf(e.id); if (!ex || ex.type === 'time' || ex.fixed || !e.sets || !e.sets.length) return; (by[e.id] = by[e.id] || []).push(Math.max(...e.sets.map(z => e1rm(z.w, z.r)))); }));
  for (const id in by) { const a = by[id]; if (a.length < 5) continue; const prior = Math.max(...a.slice(0, -4)); if (Math.max(...a.slice(-4)) <= prior * 1.005) out.push({ id, n: a.length, best: round(prior, 1) }); }
  return out;
}
function warmupTxt(ex, mw) {
  if (!(mw >= 15)) return ''; const t = ex.type === 'db' ? dbTotals() : null;
  const rd = x => t && t.length ? t.reduce((b, v) => Math.abs(v - x) < Math.abs(b - x) ? v : b, t[0]) : Math.round(x / 2.5) * 2.5;
  const st = [[0.5, 8], [0.7, 5], [0.85, 3]].map(([p, r]) => `${rd(mw * p)} kg × ${r}`);
  return `<div class="sub">🔥 Khởi động gợi ý: ${st.join(' → ')} rồi vào set chính ${mw} kg. Nghỉ 30–60 giây giữa các set khởi động.</div>`;
}
/* Đồng hồ interval */
let IV = { work: 30, rest: 20, rounds: 10, type: 'dance', on: false };
const IVP = [['Tabata 20/10 × 8', 20, 10, 8], ['Plank dance 30/20 × 10', 30, 20, 10], ['Cardio nhẹ 40/20 × 6', 40, 20, 6], ['Sức bền 45/15 × 8', 45, 15, 8]];
function ivTotal() { return (IV.work + IV.rest) * IV.rounds - IV.rest; }
function ivStart() { IV.on = true; IV.phase = 'ready'; IV.round = 1; IV.start = Date.now(); IV.end = Date.now() + 5000; IV.beeped = 0; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => IV.lock = l).catch(() => {}); } catch (e) {} ivDraw(); }
function ivStop() { IV.on = false; IV.done = false; try { IV.lock && IV.lock.release(); } catch (e) {} IV.lock = null; }
function ivTick() {
  if (!IV.on || IV.done) return; const left = Math.ceil((IV.end - Date.now()) / 1000);
  if (left <= 3 && left > 0 && IV.beeped !== left + IV.phase + IV.round) { IV.beeped = left + IV.phase + IV.round; beep(); }
  if (left <= 0) {
    if (IV.phase === 'ready') { IV.phase = 'work'; IV.end = Date.now() + IV.work * 1000; }
    else if (IV.phase === 'work') { if (IV.round >= IV.rounds) { IV.done = true; IV.on = false; beep(); try { IV.lock && IV.lock.release(); } catch (e) {} } else if (IV.rest > 0) { IV.phase = 'rest'; IV.end = Date.now() + IV.rest * 1000; } else { IV.round++; IV.end = Date.now() + IV.work * 1000; } }
    else { IV.round++; IV.phase = 'work'; IV.end = Date.now() + IV.work * 1000; }
    if (!IV.done) beep(); rerender(); return;
  }
  ivDraw();
}
function ivDraw() { const b = $('#iv-box'); if (!b || !IV.on) return; const left = Math.max(0, Math.ceil((IV.end - Date.now()) / 1000)); b.innerHTML = ivBox(left); }
function ivBox(left) {
  const ph = { ready: ['Chuẩn bị', '#F59E0B'], work: ['TẬP', 'var(--acc)'], rest: ['NGHỈ', '#3B82F6'] }[IV.phase];
  return `<div style="text-align:center;padding:18px 0"><div class="sub">Vòng ${IV.round}/${IV.rounds}</div><div style="font-size:30px;font-weight:800;color:${ph[1]}">${ph[0]}</div><div style="font-size:84px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1">${left}</div></div>`;
}
function vInterval() {
  const done = IV.done, mins = Math.max(1, Math.round(ivTotal() / 60));
  const body = IV.on ? `<div class="card"><div id="iv-box">${ivBox(Math.max(0, Math.ceil((IV.end - Date.now()) / 1000)))}</div><button class="btn block danger" data-a="ivStop">Dừng</button></div>`
    : done ? `<div class="card"><h3>Hoàn thành! 🎉</h3><div class="sub">${IV.rounds} vòng, khoảng ${mins} phút.</div><label>Lưu vào cardio với loại</label><select data-in="ivtype">${CARDIO_TYPES.map(t => `<option value="${t.id}" ${IV.type === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select><div class="grid2 mt"><button class="btn pri" data-a="ivSave">Lưu buổi này</button><button class="btn" data-a="ivStop">Bỏ qua</button></div></div>`
    : `<div class="card"><div class="sub">Chọn nhanh</div><div class="tabs">${IVP.map((p, i) => `<button class="btn sm" data-a="ivPre" data-i="${i}">${p[0]}</button>`).join('')}</div>
      <div class="grid3 mt"><div><label>Tập (giây)</label><input inputmode="numeric" data-in="ivw" value="${IV.work}"></div><div><label>Nghỉ (giây)</label><input inputmode="numeric" data-in="ivr" value="${IV.rest}"></div><div><label>Số vòng</label><input inputmode="numeric" data-in="ivn" value="${IV.rounds}"></div></div>
      <div class="sub mt">Tổng khoảng ${mins} phút. Có tiếng bíp 3 giây cuối mỗi đoạn, màn hình giữ sáng nếu máy cho phép.</div><button class="btn pri block mt" data-a="ivStart">▶ Bắt đầu</button></div>`;
  return `${head('Đồng hồ interval', '#/train')}<div class="sub">Dùng cho plank dance, cardio tại nhà, bài giữ thời gian. Mỗi bài tập 20–45 giây, nghỉ 10–20 giây.</div>${body}<div class="sub mt">Nếu bạn có acid uric cao, nhớ uống nước giữa các vòng và dừng nếu chóng mặt hoặc đau khớp.</div>`;
}
setInterval(ivTick, 500);

/* ---------- Set cứng mỗi tuần, C25K, chương trình ---------- */
const SET_RANGE = { 'Ngực': [10, 20], 'Lưng': [10, 20], 'Chân': [10, 20], 'Vai': [8, 16], 'Mông': [8, 16], 'Tay trước': [6, 14], 'Tay sau': [6, 14], 'Core': [6, 12] };
let SETW = 0;
function hardSets(ws) {
  const out = {}; MUS.forEach(g => out[g] = 0);
  S.sessions.filter(x => x.date >= ws && x.date < ws + 7 * DAY).forEach(x => x.exs.forEach(e => { const ex = exOf(e.id); if (!ex) return; const g = gOf(ex.g); if (!(g in out)) return;
    (e.sets || []).forEach(z => { if (ex.type === 'time') { if (z.r >= 15) out[g]++; } else if (z.r > 0 && !(z.rpe > 0 && z.rpe < 6)) out[g]++; }); }));
  return out;
}
function setsCard() {
  if (!S.sessions.length) return '';
  const ws = weekStart(Date.now()) - SETW * 7 * DAY, hs = hardSets(ws), low = [];
  const rows = MUS.map(g => {
    const n = hs[g], [lo, hi] = SET_RANGE[g], st = n < 4 ? ['Rất ít', '#EF4444'] : n < lo ? ['Đủ giữ cơ', '#F59E0B'] : n <= hi ? ['Tốt', '#84CC16'] : ['Nhiều', '#3B82F6'];
    if (n < lo) low.push(g);
    return `<div style="margin:10px 0"><div class="row"><b class="sp">${g}</b><b>${n} set</b><span class="chip" style="background:color-mix(in srgb,${st[1]} 24%,var(--card))">${st[0]}</span></div><div class="bar"><i style="width:${Math.min(100, n / hi * 100)}%;background:${st[1]}"></i></div><div class="sub">Mục tiêu ${lo}–${hi} set/tuần</div></div>`;
  }).join('');
  const sug = low.slice(0, 3).map(g => { const ex = EXERCISES.filter(x => gOf(x.g) === g && x.type !== 'time').slice(0, 2).map(x => x.name.replace(/ \(.*/, '')); return ex.length ? `${g}: ${ex.join(', ')}` : ''; }).filter(Boolean);
  return `<h2>Set cứng mỗi nhóm cơ</h2><div class="card"><div class="tabs"><button class="btn sm ${SETW === 0 ? 'on' : ''}" data-a="setsWk" data-v="0">Tuần này</button><button class="btn sm ${SETW === 1 ? 'on' : ''}" data-a="setsWk" data-v="1">Tuần trước</button></div>
  ${SETW === 0 ? '<div class="sub">Tuần đang diễn ra: số set còn tăng tiếp.</div>' : ''}${rows}
  ${sug.length ? `<div class="hint">Nhóm còn thiếu so với mục tiêu: ${sug.map(esc).join(' · ')}</div>` : ''}
  <div class="sub">Set cứng là set làm việc, gần giới hạn (không tính khởi động; set RPE dưới 6 không tính). Khoảng 10–20 set mỗi nhóm mỗi tuần là mức nhiều nghiên cứu khuyến nghị để tăng cơ; giữ cơ khi giảm mỡ chỉ cần khoảng 4–6 set. Vai và tay còn được tập gián tiếp qua bài đẩy và kéo. Đây là hướng dẫn chung, hãy điều chỉnh theo khả năng phục hồi của bạn.</div></div>`;
}

/* Chạy bộ C25K */
let SQ = null;
const SQL = { warm: ['KHỞI ĐỘNG · đi bộ nhanh', '#F59E0B'], j: ['CHẠY CHẬM', 'var(--acc)'], w: ['ĐI BỘ NHANH', '#3B82F6'], cool: ['THẢ LỎNG · đi bộ', '#14B8A6'] };
function c25kSegs(idx) {
  const wk = Math.floor(idx / 3), r = idx % 3, run = (C25K_WEEKS[wk] || [])[r]; if (!run) return null;
  return [{ k: 'warm', s: 300 }, ...run.map(([k, m]) => ({ k, s: Math.round(m * 60) })), { k: 'cool', s: 300 }];
}
const c25kDesc = idx => { const sg = c25kSegs(idx); if (!sg) return ''; const t = k => sg.filter(x => x.k === k).reduce((a, x) => a + x.s, 0) / 60; return `chạy chậm ${round(t('j'), 1)} phút, đi bộ xen kẽ ${round(t('w'), 1)} phút, cộng 5 phút khởi động và 5 phút thả lỏng (tổng ${Math.round((t('j') + t('w') + 10))} phút)`; };
function sqStart(title, segs, meta) {
  SQ = { title, segs, i: 0, end: Date.now() + segs[0].s * 1000, start: Date.now(), on: true, done: false, paused: false, beeped: '', meta };
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => SQ && (SQ.lock = l)).catch(() => {}); } catch (e) {}
  beep();
}
function sqEnd() { try { SQ && SQ.lock && SQ.lock.release(); } catch (e) {} }
function sqTick() {
  if (!SQ || !SQ.on || SQ.paused) return; const left = Math.ceil((SQ.end - Date.now()) / 1000), key = SQ.i + ':' + left;
  if (left <= 3 && left > 0 && SQ.beeped !== key) { SQ.beeped = key; beep(); }
  if (left <= 0) { SQ.i++; if (SQ.i >= SQ.segs.length) { SQ.on = false; SQ.done = true; beep(); sqEnd(); } else { SQ.end = Date.now() + SQ.segs[SQ.i].s * 1000; beep(); } rerender(); return; }
  const b = $('#sq-box'); if (b) b.innerHTML = sqBox(left);
}
function sqBox(left) {
  const sg = SQ.segs[SQ.i], lb = SQL[sg.k], nx = SQ.segs[SQ.i + 1], total = SQ.segs.reduce((a, x) => a + x.s, 0), remain = left + SQ.segs.slice(SQ.i + 1).reduce((a, x) => a + x.s, 0);
  return `<div style="text-align:center;padding:14px 0"><div class="sub">Đoạn ${SQ.i + 1}/${SQ.segs.length} · còn ${fmtDur(remain)} / ${fmtDur(total)}</div><div style="font-size:26px;font-weight:800;color:${lb[1]}">${lb[0]}</div><div style="font-size:84px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1">${fmtDur(left)}</div>${nx ? `<div class="sub">Tiếp theo: ${SQL[nx.k][0].split(' · ')[0].toLowerCase()} ${fmtDur(nx.s)}</div>` : '<div class="sub">Đoạn cuối</div>'}</div>`;
}
function vC25k() {
  const C = S.c25k = S.c25k || { idx: 0, log: [] }, total = C25K_WEEKS.length * 3;
  if (SQ && SQ.on) return `${head('Chạy bộ C25K', '#/train')}<div class="card"><div class="sub" style="text-align:center">${esc(SQ.title)}</div><div id="sq-box">${sqBox(Math.max(0, Math.ceil((SQ.end - Date.now()) / 1000)))}</div><div class="grid2"><button class="btn" data-a="sqPause">${SQ.paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}</button><button class="btn danger" data-a="sqStop">Dừng</button></div></div><div class="sub mt">Chạy chậm đủ để vẫn nói được từng câu ngắn. Nếu đau ngực, khó thở bất thường, chóng mặt hoặc đau khớp, dừng lại.</div>`;
  if (SQ && SQ.done) { const m = SQ.meta, jog = SQ.segs.filter(x => x.k === 'j').reduce((a, x) => a + x.s, 0) / 3600, wl = SQ.segs.filter(x => x.k !== 'j').reduce((a, x) => a + x.s, 0) / 3600, est = round(jog * 7 + wl * 5, 1), mins = Math.round(SQ.segs.reduce((a, x) => a + x.s, 0) / 60);
    return `${head('Chạy bộ C25K', '#/train')}<div class="card"><h3>Hoàn thành buổi ${m.idx + 1}! 🎉</h3><div class="sub">${mins} phút. Uống nước và giãn cơ nhẹ.</div><label>Quãng đường (km) nếu bạn biết</label><input id="sq-km" inputmode="decimal" value="${est}"><div class="sub">Số này là ước tính (chạy chậm khoảng 7 km/giờ, đi bộ khoảng 5 km/giờ). Sửa nếu bạn có số thật từ đồng hồ hoặc GPS.</div><div class="grid2 mt"><button class="btn pri" data-a="sqSave">Lưu buổi này</button><button class="btn" data-a="sqDiscard">Không lưu</button></div></div>`; }
  const nextI = Math.min(C.idx, total - 1), done = C.idx >= total, sg = c25kSegs(nextI), wk = Math.floor(nextI / 3) + 1, r = nextI % 3 + 1;
  const weeks = C25K_WEEKS.map((w, i) => `<div class="item" style="padding:8px 0"><b style="width:64px">Tuần ${i + 1}</b><div class="sp row" style="gap:6px">${[0, 1, 2].map(k => { const ix = i * 3 + k; return `<span class="chip ${ix < C.idx ? 'good' : ix === C.idx ? 'info' : ''}" style="${ix === C.idx ? 'outline:2px solid var(--acc)' : ix >= C.idx ? 'opacity:.6' : ''}">${ix < C.idx ? '✓ ' : ''}Buổi ${k + 1}</span>`; }).join('')}</div></div>`).join('');
  return `${head('Chạy bộ cho người mới (C25K)', '#/train')}<div class="sub">Chương trình 9 tuần, 3 buổi mỗi tuần, cách ngày, theo mô hình Couch to 5K: xen kẽ chạy chậm và đi bộ, tăng dần đến chạy liên tục 30 phút (khoảng 5 km).</div>
  ${done ? `<div class="card hero"><h3>Hoàn thành 9 tuần! 🏅</h3><div class="sub">Bạn đã chạy liên tục 30 phút. Có thể bắt đầu lại hoặc tăng quãng đường dần.</div></div>` : `<div class="card"><div class="sub">Buổi kế tiếp</div><h3>Tuần ${wk} · Buổi ${r}</h3><div class="sub">${c25kDesc(nextI)}.</div>
  <details><summary class="sub" style="cursor:pointer">Xem chi tiết các đoạn</summary><div class="sub">${sg.map(x => SQL[x.k][0].split(' · ')[0] + ' ' + fmtDur(x.s)).join(' → ')}</div></details>
  <button class="btn pri block mt" data-a="sqGo">▶ Bắt đầu buổi này</button><div class="row mt"><button class="btn sm" data-a="c25kBack">‹ Lùi 1 buổi</button><button class="btn sm" data-a="c25kSkip">Bỏ qua buổi ›</button><span class="sp"></span><button class="btn sm danger" data-a="c25kReset">Đặt lại</button></div></div>`}
  <h2>Lộ trình</h2><div class="card">${weeks}</div>
  <div class="warn"><b>Lưu ý an toàn</b><div class="sub">Nếu bạn có bệnh tim, huyết áp, đau khớp, hoặc đang có cơn gout, hãy hỏi bác sĩ trước khi chạy. Bắt đầu chậm, chọn giày tốt và mặt đường êm. Nghỉ ít nhất 1 ngày giữa các buổi. ${uricHigh() ? 'Với acid uric cao: uống đủ nước trước và sau khi chạy, tránh chạy khi khớp đang sưng đau. ' : ''}Nếu buổi nào quá nặng, lặp lại tuần đó thay vì tăng.</div></div>`;
}

/* Chương trình 4–8 tuần */
const progDef = () => S.program ? PROGRAMS.find(p => p.id === S.program.id) : null;
function progInfo() {
  const d = progDef(); if (!d) return null; const P = S.program, w = Math.floor((Date.now() - P.start) / (7 * DAY)) + 1, n = d.wk.length, wi = Math.min(Math.max(w, 1), n);
  const a = P.start + (wi - 1) * 7 * DAY, b = a + 7 * DAY, ss = S.sessions.filter(x => x.date >= a && x.date < b), cm = S.cardio.filter(c => c.date >= a && c.date < b).reduce((t, c) => t + (c.min || 0), 0);
  return { d, w, n, wi, over: w > n, plan: d.wk[wi - 1], a, b, doneDays: d.days.map(id => ss.some(x => x.routineId === id)), sessions: ss.length, cm };
}
function programBanner() {
  const I = progInfo(); if (!I || S.active) return '';
  if (I.over) return `<a class="card" href="#/program" style="display:block"><b>${I.d.icon} ${esc(I.d.name)}</b><div class="sub">Đã hết thời gian chương trình. Xem kết quả của bạn.</div></a>`;
  const nd = I.d.days.length;
  return `<a class="card" href="#/program" style="display:block"><div class="row"><b class="sp">${I.d.icon} ${esc(I.d.name)} · Tuần ${I.wi}/${I.n}</b><span class="chip ${I.plan.deload ? 'good' : 'info'}">${esc(I.plan.t)}</span></div><div class="sub">Buổi tạ: ${I.doneDays.filter(Boolean).length}/${nd} · Cardio: ${I.cm}/${I.plan.cm} phút · RPE mục tiêu ${I.plan.rpe}</div></a>`;
}
function programNote(routineId) {
  const I = progInfo(); if (!I || I.over || !I.d.days.includes(routineId)) return '';
  return `<div class="hint">📅 ${esc(I.d.name)}, tuần ${I.wi} (${esc(I.plan.t)}): ${esc(I.plan.sets)}, RPE mục tiêu ${esc(I.plan.rpe)}. ${esc(I.plan.tip)}${I.plan.deload ? ' Giảm khoảng 10% tạ.' : ''}</div>`;
}
function vProgram() {
  const I = progInfo();
  if (!I) return `${head('Chương trình 4–8 tuần', '#/train')}<div class="sub">Chọn một chương trình có lộ trình từng tuần: số set, mức RPE, cardio mục tiêu và tuần nhẹ. App tự theo dõi bạn đã tập đủ chưa.</div>${PROGRAMS.map(p => `<div class="card"><div class="row"><h3 class="sp">${p.icon} ${esc(p.name)}</h3><span class="chip">${p.wk.length} tuần</span></div><div class="sub">${esc(p.desc)}</div><div class="sub mt">${p.days.length} buổi tạ mỗi tuần: ${p.days.map(id => esc((S.routines.find(r => r.id === id) || (PACKS.flatMap(k => k.routines).find(r => r.id === id)) || { name: id }).name)).join(', ')}</div><button class="btn pri block mt" data-a="progStart" data-id="${p.id}">Bắt đầu chương trình này</button></div>`).join('')}
  <div class="sub mt">Chương trình mang tính hướng dẫn chung. Nếu bạn có bệnh nền (acid uric cao, gan nhiễm mỡ, tim mạch, khớp), hãy hỏi bác sĩ về cường độ phù hợp.</div>`;
  const { d, wi, n, plan } = I, names = id => (S.routines.find(r => r.id === id) || { name: id }).name;
  if (I.over) { const f = S.body.filter(b => b.weight).sort((a, b) => a.date - b.date), w0 = f.filter(b => b.date <= S.program.start + DAY).pop() || f[0], w1 = f[f.length - 1], all = S.sessions.filter(x => x.date >= S.program.start && d.days.includes(x.routineId)).length, want = d.days.length * n;
    return `${head('Chương trình 4–8 tuần', '#/train')}<div class="card hero"><h3>${d.icon} Hoàn thành ${esc(d.name)}!</h3><div class="sub">${all}/${want} buổi tạ theo kế hoạch (${Math.round(all / want * 100)}%).${w0 && w1 && w0 !== w1 ? ` Cân nặng ${w0.weight} → ${w1.weight} kg (${w1.weight - w0.weight > 0 ? '+' : ''}${round(w1.weight - w0.weight, 1)} kg).` : ''}</div></div><div class="sub">Hãy đo lại cân, mỡ cơ thể và vòng eo ở Tiến độ → Cơ thể để so sánh với lúc bắt đầu.</div><button class="btn pri block mt" data-a="progEnd">Kết thúc và chọn chương trình khác</button>`; }
  const pct = Math.round((wi - 1) / n * 100);
  return `${head('Chương trình 4–8 tuần', '#/train')}<div class="card"><div class="row"><h3 class="sp">${d.icon} ${esc(d.name)}</h3><span class="chip ${plan.deload ? 'good' : 'info'}">Tuần ${wi}/${n}</span></div><div class="bar"><i style="width:${pct}%"></i></div><div class="sub">${esc(plan.t)}${plan.deload ? ' (tuần nhẹ, giảm khoảng 10% tạ)' : ''}</div></div>
  <h2>Tuần này</h2><div class="card">${d.days.map((id, i) => `<div class="item"><span style="font-size:20px">${I.doneDays[i] ? '✅' : '⬜'}</span><div class="sp"><b>${esc(names(id))}</b><div class="sub">${esc(plan.sets)} · RPE mục tiêu ${esc(plan.rpe)}</div></div>${I.doneDays[i] ? '' : `<button class="btn sm pri" data-a="start" data-id="${id}">Tập</button>`}</div>`).join('')}
  <div class="item"><span style="font-size:20px">${I.cm >= plan.cm ? '✅' : '⬜'}</span><div class="sp"><b>Cardio: ${I.cm}/${plan.cm} phút</b><div class="sub">${esc(plan.cardio)}</div></div><a class="btn sm" href="#/cardio">Ghi</a></div></div>
  <div class="hint">💡 ${esc(plan.tip)}</div>
  <div class="sub mt">Bỏ lỡ buổi nào thì bạn có thể tập bù trong tuần đó, đừng gộp thêm vào tuần sau.</div><div class="row mt"><a class="btn sm" href="#/c25k">🏃 Chạy bộ C25K</a><a class="btn sm" href="#/interval">⏱ Interval</a><span class="sp"></span><button class="btn sm danger" data-a="progEnd">Dừng chương trình</button></div>`;
}
setInterval(sqTick, 500);

/* ---------- Đồng hồ nghỉ ---------- */
let rest = null, actx = null;
function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); o.frequency.value = 880; g.gain.setValueAtTime(.2, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + .6); o.start(); o.stop(actx.currentTime + .6); } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function startRest(sec) { rest = { end: Date.now() + sec * 1000 }; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} tickRest(); }
function stopRest() { rest = null; $('#restbar').hidden = true; }
function tickRest() {
  const bar = $('#restbar');
  if (!rest) { bar.hidden = true; return; }
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) { beep(); toast('Hết giờ nghỉ, vào set tiếp theo!'); stopRest(); return; }
  bar.hidden = false;
  bar.innerHTML = `<span>Nghỉ</span><b>${fmtDur(left)}</b><span class="sp"></span><button class="btn sm" data-a="restAdd">+15s</button><button class="btn sm" data-a="restStop">Bỏ qua</button>`;
}
setInterval(() => { tickRest(); if (TMR) { const t = $('#tmr-t'), el = Math.floor((Date.now() - TMR.t0) / 1000); if (t) t.textContent = fmtMS(el); if (TMR.target && el >= TMR.target && !TMR.warned) { TMR.warned = 1; try { beep(); navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { } toast('Đủ ' + TMR.target + ' giây! Có thể dừng.'); } } const el = $('#elapsed'); if (el && S.active && !S.active.backfill) el.textContent = fmtDur((Date.now() - S.active.start) / 1000); }, 500);

/* ---------- Chỉnh buổi tập ---------- */
function vRoutine(id) {
  let r = S.routines.find(x => x.id === id);
  if (id === 'new') { r = { id: uid(), name: 'Buổi tập mới', sub: '', ex: [] }; S.routines.push(r); save(); location.replace('#/routine/' + r.id); return ''; }
  if (!r) { location.hash = '#/train'; return ''; }
  return `${head('Sửa buổi tập', '#/train')}<div class="card"><label>Tên</label><input data-in="rt" data-f="name" value="${esc(r.name)}"><label>Mô tả ngắn</label><input data-in="rt" data-f="sub" value="${esc(r.sub || '')}"></div>
  <h2>Các bài</h2>${r.ex.map((e, i) => `<div class="card row"><div class="sp"><b>${esc(exOf(e.id).name)}</b><div class="sub">${esc(exOf(e.id).g)}</div></div>
  <button class="btn sm" data-a="setsDec" data-i="${i}">−</button><b>${e.sets} set</b><button class="btn sm" data-a="setsInc" data-i="${i}">+</button>
  <button class="x" data-a="rtUp" data-i="${i}" aria-label="Lên">↑</button><button class="x" data-a="rtRm" data-i="${i}" aria-label="Xoá">✕</button></div>`).join('') || '<div class="empty">Chưa có bài nào.</div>'}
  <button class="btn block" data-a="rtAdd">+ Thêm bài</button><button class="btn block danger mt" data-a="rtDel">Xoá buổi tập này</button>`;
}
function openPicker(cb) { pickCb = cb; pickQ = ''; drawPicker(); }
function drawPicker() {
  const q = fold(pickQ), list = q ? exSearch(q) : allEx();
  modal(`<div class="row"><h3 class="sp">Chọn bài tập</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="row mt"><input id="pq" placeholder="Tìm bài hoặc nhóm cơ..." value="${esc(pickQ)}" data-in="pq" style="flex:1"><button class="btn" data-a="micFill" data-t="pq" id="mic-pq" aria-label="Tìm bằng giọng nói" style="flex:none;width:52px">🎤</button></div>
  <div id="plist">${pickList(list)}</div>`);
}
const pickList = list => list.map(e => `<div class="item" data-a="pick" data-id="${e.id}" style="cursor:pointer"><div class="sp"><b>${esc(e.name)}</b><div class="sub">${esc(e.g)}</div></div><span class="chip">+</span></div>`).join('') || '<div class="empty">Không tìm thấy.</div>';

/* ---------- Theo dõi GPS, nhập GPX/TCX ---------- */
const TKEY = 'mgh-track-v1', TLIM = { run: { acc: 30, vmax: 7.5, min: 3 }, walk: { acc: 30, vmax: 3.5, min: 3 }, cycle: { acc: 40, vmax: 18, min: 5 } };
const hav = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon), x = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const fmtPace = m => { if (!isFinite(m) || m <= 0) return '--:--'; let mi = Math.floor(m), sc = Math.round((m - mi) * 60); if (sc === 60) { mi++; sc = 0; } return mi + ':' + String(sc).padStart(2, '0'); };
const strideOf = type => (S.profile.height || 170) / 100 * (type === 'walk' ? 0.415 : type === 'run' ? 0.65 : 0);
const stepsOf = c => c.steps || (c.km && strideOf(c.type) ? Math.round(c.km * 1000 / strideOf(c.type)) : 0);
let TR = null, trWatch = null, wl = null, trSaveAt = 0, dimOn = false, lastTouch = Date.now(), holdT = null, IMP = [];
const autoDim = () => { try { return localStorage.getItem('mgh-dim') !== '0'; } catch (e) { return true; } };
(function trkLoad() { try { const d = JSON.parse(localStorage.getItem(TKEY)); if (d && d.points && d.start) { TR = d; if (TR.status === 'tracking') TR.status = 'recovered'; } } catch (e) {} })();
function trkSave(force) { if (!TR) return; const n = Date.now(); if (!force && n - trSaveAt < 5000) return; trSaveAt = n; TR.seen = n; try { localStorage.setItem(TKEY, JSON.stringify(TR)); } catch (e) {} }
const trkClear = () => { TR = null; try { localStorage.removeItem(TKEY); } catch (e) {} };
const trkElapsed = () => { const end = TR.status === 'tracking' ? Date.now() : TR.status === 'paused' ? TR.pauseStart : (TR.seen || Date.now()); return Math.max(0, (end - TR.start - (TR.pausedMs || 0)) / 1000); };
function trkStats() {
  const km = TR.dist / 1000, el = trkElapsed(), pace = km > 0.02 ? el / 60 / km : 0; let now = 0; const P = TR.points;
  if (P.length > 1) { const last = P[P.length - 1]; let j = P.length - 1, d = 0; while (j > 0 && last.t - P[j - 1].t <= 30000) j--; for (let i = j + 1; i < P.length; i++) if (!P[i].g) d += hav(P[i - 1], P[i]); const dt = (last.t - P[j].t) / 1000; if (d >= 15 && dt >= 10) now = dt / 60 / (d / 1000); }
  const sl = strideOf(TR.type); return { km, el, pace, now, spd: el > 0 ? km / (el / 3600) : 0, kcal: cardioKcal({ type: TR.type, km, min: el / 60 }), steps: sl ? Math.round(TR.dist / sl) : 0 };
}
function onPos(pos) {
  if (!TR || TR.status !== 'tracking') return; const c = pos.coords, lim = TLIM[TR.type] || TLIM.run; TR.acc = c.accuracy;
  if (c.accuracy > lim.acc) return;
  const p = { t: pos.timestamp, lat: +c.latitude.toFixed(6), lon: +c.longitude.toFixed(6) }, last = TR.points[TR.points.length - 1];
  if (!last || TR.gap) { if (last && TR.gap) p.g = 1; TR.gap = false; TR.points.push(p); trkSave(); return; }
  const d = hav(last, p), dt = (p.t - last.t) / 1000; if (dt <= 0 || d < Math.max(lim.min, c.accuracy * 0.3) || d / dt > lim.vmax) return;
  if (dt > 30) TR.interrupted = true; TR.dist += d; TR.points.push(p); trkSave();
}
function onGeoErr(e) { if (e.code === 1) { toast('Bạn chưa cho phép truy cập vị trí. Hãy bật quyền Vị trí cho trang này.'); stopWatch(); wlOff(); trkClear(); rerender(); } else if (TR) TR.acc = 0; }
function trkWatch() { stopWatch(); trWatch = navigator.geolocation.watchPosition(onPos, onGeoErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }); }
function stopWatch() { if (trWatch !== null) { try { navigator.geolocation.clearWatch(trWatch); } catch (e) {} trWatch = null; } }
async function wlOn() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) { wl = null; } }
async function wlOff() { try { if (wl) await wl.release(); } catch (e) {} wl = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && TR && TR.status === 'tracking') wlOn(); });
function showDim() { if (dimOn) return; dimOn = true; const d = $('#dim'); d.hidden = false; d.innerHTML = '<div id="dim-main"></div><button id="dim-hold" type="button"><i></i><span>Giữ 1,5 giây để mở khoá</span></button>'; dimTick(); }
function hideDim() { dimOn = false; const d = $('#dim'); d.hidden = true; d.innerHTML = ''; lastTouch = Date.now(); }
function dimTick() { const m = $('#dim-main'); if (!m || !TR) return; const s = trkStats(); m.innerHTML = `<b>${s.km.toFixed(2)} km</b><span>${fmtDur(s.el)} · ${fmtPace(s.pace)}/km</span>`; }
document.addEventListener('pointerdown', e => { lastTouch = Date.now(); const h = e.target.closest && e.target.closest('#dim-hold'); if (h) { h.classList.add('holding'); clearTimeout(holdT); holdT = setTimeout(hideDim, 1500); } }, true);
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { clearTimeout(holdT); const h = $('#dim-hold'); if (h) h.classList.remove('holding'); }, true));
document.addEventListener('touchmove', e => { if (dimOn) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => { if (dimOn) e.preventDefault(); });
function trkTick() {
  const bar = $('#trkbar'); if (!TR) { bar.hidden = true; return; }
  const s = trkStats(), set = (id, v) => { const e = $('#' + id); if (e) e.textContent = v; };
  set('t-time', fmtDur(s.el)); set('t-dist', s.km.toFixed(2)); set('t-pace', fmtPace(s.pace)); set('t-now', fmtPace(s.now)); set('t-spd', round(s.spd, 1)); set('t-kcal', Math.round(s.kcal)); set('t-steps', s.steps ? s.steps.toLocaleString('vi-VN') : '–');
  const g = $('#t-gps'); if (g) g.textContent = TR.status === 'paused' ? '⏸ Đang tạm dừng' : !TR.points.length ? '📡 Đang tìm tín hiệu GPS, hãy ra chỗ thoáng...' : TR.acc ? (TR.acc <= 20 ? '🟢' : '🟠') + ' GPS ±' + Math.round(TR.acc) + ' m' : '';
  const w = $('#t-warn'); if (w) w.hidden = !TR.interrupted;
  if (dimOn) dimTick();
  const show = !location.hash.startsWith('#/cardio') && !dimOn; if (show && bar.hidden) bar.innerHTML = '<span id="trkbar-t"></span><a class="btn sm" href="#/cardio">Mở</a>'; bar.hidden = !show;
  if (show) { const t = $('#trkbar-t'); if (t) t.textContent = TR.status === 'recovered' ? '⚠ Buổi theo dõi dở dang' : (TR.status === 'paused' ? '⏸ ' : '📍 ') + s.km.toFixed(2) + ' km · ' + fmtDur(s.el); }
  if (TR.status === 'tracking' && autoDim() && !dimOn && document.visibilityState === 'visible' && Date.now() - lastTouch > 20000) showDim();
}
setInterval(trkTick, 1000);
function routeOf(P) {
  if (!P.length) return []; let tot = 0; for (let i = 1; i < P.length; i++) if (!P[i].g) tot += hav(P[i - 1], P[i]);
  const step = Math.max(5, tot / 250), out = [[P[0].lat, P[0].lon]]; let acc = 0;
  for (let i = 1; i < P.length; i++) { const g = P[i].g; acc += g ? 0 : hav(P[i - 1], P[i]); if (g || acc >= step || i === P.length - 1) { out.push(g ? [P[i].lat, P[i].lon, 1] : [P[i].lat, P[i].lon]); acc = 0; } }
  return out;
}
function routeSvg(R) {
  if (R.length < 2) return ''; const la = R.map(p => p[0]), lo = R.map(p => p[1]), a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos((a0 + a1) / 2 * Math.PI / 180), W = 300, pad = 16;
  const w = Math.max((o1 - o0) * k, 1e-6), h = Math.max(a1 - a0, 1e-6), sc = Math.min((W - 2 * pad) / w, (W - 2 * pad) / h), ox = (W - w * sc) / 2, oy = (W - h * sc) / 2, X = x => ox + (x - o0) * k * sc, Y = y => W - (oy + (y - a0) * sc);
  let d = ''; R.forEach((p, i) => { d += (i === 0 || p[2] ? 'M' : 'L') + X(p[1]).toFixed(1) + ' ' + Y(p[0]).toFixed(1) + ' '; }); const a = R[0], z = R[R.length - 1];
  return `<svg viewBox="0 0 300 300" style="width:100%;background:var(--bg);border-radius:14px"><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(a[1]).toFixed(1)}" cy="${Y(a[0]).toFixed(1)}" r="6" fill="#2FA84F"/><circle cx="${X(z[1]).toFixed(1)}" cy="${Y(z[0]).toFixed(1)}" r="6" fill="#E5484D"/></svg>`;
}
function trkPanel() {
  const types = [['run', '🏃 Chạy bộ'], ['walk', '🚶 Đi bộ nhanh'], ['cycle', '🚴 Đạp xe']];
  if (!TR) return `<div class="card"><b>📍 Theo dõi GPS</b><div class="sub">Đo km, pace, kcal và bước chân ước tính. Mở app, app sẽ giữ màn hình sáng và tự làm tối để chống chạm nhầm.</div><label>Loại</label><select id="trk-type">${types.map(t => `<option value="${t[0]}">${t[1]}</option>`).join('')}</select><button class="btn pri block mt" data-a="trkStart">▶ Bắt đầu</button><label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" style="width:auto" data-in="dimAuto" ${autoDim() ? 'checked' : ''}> Tự làm tối màn hình sau 20 giây khi đang theo dõi</label></div>`;
  if (TR.status === 'recovered') { const s = trkStats(); return `<div class="card"><div class="ins warn"><b>⚠️ Buổi theo dõi dở dang</b><div class="sub">${s.km.toFixed(2)} km, ${fmtDur(s.el)}. App đã bị đóng hoặc tải lại giữa chừng.</div></div><div class="grid2 mt"><button class="btn pri" data-a="trkResume">Tiếp tục</button><button class="btn" data-a="trkFinish">Lưu buổi này</button></div><button class="btn danger block mt" data-a="trkDiscard">Bỏ buổi này</button></div>`; }
  const st = (id, v, l) => `<div class="stat"><b id="${id}">${v}</b><span>${l}</span></div>`;
  return `<div class="card trk"><div class="sub" id="t-gps"></div><div class="grid2 mt">${st('t-dist', '0.00', 'km')}${st('t-time', '0:00', 'thời gian')}${st('t-pace', '--:--', 'pace trung bình (/km)')}${st('t-now', '--:--', 'pace hiện tại (/km)')}${st('t-spd', '0', 'km/h')}${st('t-kcal', '0', 'kcal ước tính')}</div>
  <div class="sub mt">Bước chân ước tính: <b id="t-steps">–</b> (tính từ quãng đường và chiều cao)</div><div class="hint" id="t-warn" hidden>Có đoạn GPS bị gián đoạn (khoá màn hình hoặc mất tín hiệu), quãng đường có thể thiếu.</div>
  <div class="grid2 mt">${TR.status === 'paused' ? '<button class="btn pri" data-a="trkResume">▶ Tiếp tục</button>' : '<button class="btn" data-a="trkPause">⏸ Tạm dừng</button>'}<button class="btn" data-a="dimNow">🌑 Làm tối màn hình</button></div><button class="btn pri block mt" data-a="trkFinish">⏹ Kết thúc và lưu</button></div>`;
}
function mkType(s) { s = String(s || '').toLowerCase(); return /run|chạy/.test(s) ? 'run' : /walk|hik|đi bộ/.test(s) ? 'walk' : /bik|cycl|ride|đạp/.test(s) ? 'cycle' : 'other'; }
function finishAct(pts, type, dist, secs, fname, start) {
  if (!pts.length && !dist) return null; let d = 0; const lim = type === 'cycle' ? 25 : type === 'other' ? 30 : 12;
  for (let i = 1; i < pts.length; i++) { if (pts[i].g) continue; const dd = hav(pts[i - 1], pts[i]), a = pts[i - 1].t, b = pts[i].t, dt = a && b ? (b - a) / 1000 : 0; if (dt > 0 && dd / dt > lim) continue; d += dd; }
  const ts = pts.filter(p => p.t), st = start || (ts[0] && ts[0].t) || null, hrs = pts.filter(p => p.hr > 30 && p.hr < 230).map(p => p.hr);
  return { name: fname, type, start: st, km: (dist || d) / 1000, min: secs ? secs / 60 : ts.length > 1 ? (ts[ts.length - 1].t - ts[0].t) / 60000 : 0, hr: hrs.length ? avgOf(hrs) : 0, route: routeOf(pts) };
}
function parseActivities(text, fname) {
  const doc = new DOMParser().parseFromString(text, 'application/xml'); if (doc.getElementsByTagName('parsererror').length) throw new Error('xml');
  const q = (n, r = doc) => [...r.getElementsByTagNameNS('*', n)], tx = (el, n) => { const e = q(n, el)[0]; return e ? e.textContent.trim() : ''; }, out = [];
  if (q('trk').length) q('trk').forEach(trk => { const pts = []; q('trkseg', trk).forEach(sg => q('trkpt', sg).forEach((pt, i) => { const t = Date.parse(tx(pt, 'time')); pts.push({ lat: +pt.getAttribute('lat'), lon: +pt.getAttribute('lon'), t: isFinite(t) ? t : null, g: i === 0 && pts.length ? 1 : 0, hr: +tx(pt, 'hr') || 0 }); })); out.push(finishAct(pts, mkType(tx(trk, 'type') || tx(trk, 'name')), 0, 0, fname)); });
  else if (q('Activity').length) q('Activity').forEach(act => {
    const laps = q('Lap', act), pts = []; let dist = 0, secs = 0;
    laps.forEach(l => { dist += +tx(l, 'DistanceMeters') || 0; secs += +tx(l, 'TotalTimeSeconds') || 0; q('Trackpoint', l).forEach((tp, i) => { const la = tx(tp, 'LatitudeDegrees'), lo = tx(tp, 'LongitudeDegrees'), t = Date.parse(tx(tp, 'Time')); if (la && lo) pts.push({ lat: +la, lon: +lo, t: isFinite(t) ? t : null, g: i === 0 && pts.length ? 1 : 0, hr: +tx(q('HeartRateBpm', tp)[0] || tp, 'Value') || 0 }); }); });
    out.push(finishAct(pts, mkType(act.getAttribute('Sport')), dist, secs, fname, Date.parse(tx(act, 'Id')) || (laps[0] && Date.parse(laps[0].getAttribute('StartTime'))) || null));
  });
  return out.filter(Boolean);
}
function impModal() {
  modal(`<div class="row"><h3 class="sp">Nhập buổi tập từ file</h3><button class="btn sm" data-a="closeModal">Đóng</button></div>${IMP.map((a, i) => `<div class="item"><input type="checkbox" style="width:auto" data-in="impck" data-i="${i}" ${a.on ? 'checked' : ''} ${a.bad ? 'disabled' : ''}><div class="sp"><b>${a.start ? new Date(a.start).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : 'Không rõ ngày'}</b><div class="sub">${round(a.km, 2)} km · ${Math.round(a.min)} phút${a.km && a.min ? ' · ' + fmtPace(a.min / a.km) + '/km' : ''}${a.hr ? ' · ❤ ' + Math.round(a.hr) : ''}</div><div class="sub">${esc(a.name)}${a.dup ? ' · đã có trong app' : ''}${a.bad ? ' · thiếu dữ liệu' : ''}</div></div><select data-in="imptype" data-i="${i}" style="width:auto">${CARDIO_TYPES.map(t => `<option value="${t.id}" ${t.id === a.type ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div>`).join('') || '<div class="empty">Không đọc được buổi tập nào.</div>'}<button class="btn pri block mt" data-a="impDo">Nhập các buổi đã chọn</button>`);
}

/* ---------- Cardio ---------- */
function vCardio() {
  const ts = CARDIO_TYPES.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
  const list = [...S.cardio].sort((a, b) => b.date - a.date).slice(0, 20).map(c => {
    const t = CARDIO_TYPES.find(x => x.id === c.type) || CARDIO_TYPES[5], pace = c.km && c.min ? c.min / c.km : 0, st = stepsOf(c);
    return `<div class="item"><div class="sp"><b>${t.name}</b> ${c.src === 'gps' ? '📍' : c.src ? '📥' : ''} <span class="sub">${fmtD(c.date)} ${new Date(c.date).toTimeString().slice(0, 5)}</span><div class="sub">${c.km ? round(c.km, 2) + ' km · ' : ''}${Math.round(c.min)} phút${pace ? ' · ' + fmtPace(pace) + '/km' : ''}${st ? ' · ~' + st.toLocaleString('vi-VN') + ' bước' : ''}${c.hr ? ' · ❤ ' + Math.round(c.hr) : ''} · ~${cardioKcal(c)} kcal</div></div>${c.route ? `<button class="btn sm" data-a="routeView" data-id="${c.id}">Lộ trình</button>` : ''}<button class="x" data-a="delCardio" data-id="${c.id}">✕</button></div>`;
  }).join('');
  const wk = weeksBack(8).map((t, i, a) => ({ label: fmtD(t), v: S.cardio.filter(c => c.date >= t && c.date < t + 7 * DAY).reduce((s, c) => s + (c.km || 0), 0), cur: i === a.length - 1 }));
  return `${head('Cardio & chạy bộ', '#/train')}${goutTrain()}<div id="trk">${trkPanel()}</div>
  <h2>Ghi tay</h2><div class="card"><label>Loại</label><select id="c-type">${ts}</select>
  <div class="grid2"><div><label>Quãng đường (km)</label><input id="c-km" inputmode="decimal" placeholder="vd 3.5"></div><div><label>Thời gian (phút)</label><input id="c-min" inputmode="decimal" placeholder="vd 25"></div></div>
  <button class="btn pri block mt" data-a="addCardio">Lưu buổi tập</button><div class="sub mt">Người mới nên chạy xen đi bộ, tăng không quá 10% quãng đường mỗi tuần.</div></div>
  <h2>Nhập từ app hoặc đồng hồ khác</h2><div class="card"><div class="sub">Xuất file GPX hoặc TCX từ Strava, Garmin, Coros, Samsung Health, Google Fit... rồi chọn ở đây. Chọn được nhiều file một lúc.</div><label class="btn block mt" style="margin:12px 0 0">📥 Chọn file GPX / TCX<input type="file" multiple accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" data-in="gpx" hidden></label></div>
  <h2>Km mỗi tuần</h2><div class="card">${barChart(wk)}</div><h2>Gần đây</h2><div class="card">${list || '<div class="empty">Chưa có buổi cardio nào.</div>'}</div>`;
}

/* ---------- Cơ thể ---------- */
/* ---------- Thành phần cơ thể ---------- */
function bandEdges(k) { const d = BAND_DEF[k]; if (!d) return null; const u = S.bands && S.bands[k]; if (u && u.length === d.labels.length - 1) return u; return d.edges || (S.profile.sex === 'm' && d.edges_m) || null; }
function classify(k, v) { const d = BAND_DEF[k], e = bandEdges(k); if (!d || !e || !(v > 0)) return null; let i = 0; while (i < e.length && v >= e[i]) i++; return { idx: i, label: d.labels[i], color: d.colors[i], good: d.good.includes(i) }; }
function latestBc(k, days = 120) { const r = S.body.filter(b => b[k] > 0 && b.date >= Date.now() - days * DAY).sort((a, b) => b.date - a.date)[0]; return r ? { v: r[k], date: r.date } : null; }
const formulaBmr = () => { const p = S.profile; return Math.round(10 * (p.weight || 70) + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161)); };
const hasBc = b => BC_FIELDS.some(f => b[f[0]] > 0);
function bandBar(k, v) {
  const d = BAND_DEF[k], e = bandEdges(k); if (!d || !e) return ''; const n = d.labels.length; let i = 0; while (i < e.length && v >= e[i]) i++;
  const frac = i === 0 ? Math.max(0, Math.min(1, v / e[0])) : i === e.length ? Math.max(0, Math.min(1, (v - e[e.length - 1]) / (e[e.length - 1] * 0.25))) : (v - e[i - 1]) / (e[i] - e[i - 1]);
  return `<div class="bandbar"><div class="bb-seg">${d.colors.map(c => `<i style="background:${c}"></i>`).join('')}</div><div class="bb-pin" style="left:${((i + frac) / n * 100).toFixed(1)}%"></div></div><div class="bb-lab">${d.labels.map((l, j) => `<span style="${j === i ? 'color:var(--ink);font-weight:700' : ''}">${esc(l)}</span>`).join('')}</div><div class="sub" style="text-align:center">Mốc: ${e.join(' · ')}</div>`;
}
function bcRow(k, name, val, unit, bandKey) {
  const c = classify(bandKey || k, val), mf = 1;
  return `<div class="item" style="display:block;padding:12px 0"><div class="row"><b class="sp">${esc(name)}</b><b>${round(val, k === 'bone' ? 2 : 1)}${unit ? ' ' + unit : ''}</b>${c ? `<span class="chip" style="background:color-mix(in srgb,${c.color} 22%,var(--card))">${esc(c.label)}</span>` : ''}</div>${c ? bandBar(bandKey || k, val) : ''}</div>`;
}
function bcDelta(days = 90) {
  const recs = S.body.filter(b => b.weight && b.fat).sort((a, b) => a.date - b.date), L = recs[recs.length - 1]; if (!L) return null;
  const F = recs.filter(b => b.date >= L.date - days * DAY)[0]; if (!F || F === L || L.date - F.date < 10 * DAY) return { L, F: null };
  const fk = r => r.weight * r.fat / 100, dW = L.weight - F.weight, dF = fk(L) - fk(F); return { L, F, dW, dF, dL: dW - dF, days: Math.round((L.date - F.date) / DAY), fk };
}
function rapidDrop() {
  const w = S.body.filter(b => b.weight > 0).sort((a, b) => a.date - b.date); if (w.length < 2) return null;
  const L = w[w.length - 1]; if (Date.now() - L.date > 10 * DAY) return null;
  const P = [...w].reverse().find(b => b !== L && L.date - b.date >= 12 * 36e5 && L.date - b.date <= 7 * DAY); if (!P) return null;
  const dW = L.weight - P.weight, pct = dW / P.weight * 100, days = Math.max(1, Math.round((L.date - P.date) / DAY));
  return dW <= -1 && pct <= -1.2 ? { dW, pct, days, from: P.weight, to: L.weight } : null;
}
function bcInsights() {
  const I = [], D0 = bcDelta(90), sg = v => (v > 0 ? '+' : '') + round(v, 1);
  const rd = rapidDrop(); if (rd) I.push({ lvl: 'warn', title: 'Cân giảm nhanh trong ít ngày', body: `Cân ${sg(rd.dW)} kg trong ${rd.days} ngày (${round(rd.from, 1)} → ${round(rd.to, 1)} kg). Mức giảm này chủ yếu là nước và glycogen, không phải mỡ.${uricHigh() ? ' Với acid uric cao cần chú ý: giảm cân quá nhanh hoặc thiếu nước có thể làm acid uric tăng tạm thời.' : ''} Mục tiêu bền vững là khoảng 0,3–0,5 kg mỗi tuần. Đừng dựa vào một lần cân, hãy xem xu hướng qua vài tuần.` });
  if (!D0) return I;
  if (D0.F) { const { dW, dF, dL, days } = D0;
    if (dW <= -0.5) { const share = dF / dW * 100; I.push({ lvl: share >= 70 ? 'good' : dL < -1.5 ? 'warn' : 'info', title: 'Giảm cân gồm mỡ hay nạc', body: `Trong ${days} ngày: cân ${sg(dW)} kg, trong đó mỡ ${sg(dF)} kg và nạc ${sg(dL)} kg (mỡ chiếm ${Math.round(share)}% mức giảm). ${share >= 70 ? 'Phần lớn là mỡ, đúng hướng.' : 'Mất khá nhiều nạc: hãy đủ đạm, giữ tạ nặng dần và đừng ăn quá ít.'} Cân điện trở có sai số, nên nhìn xu hướng qua nhiều lần đo.` }); }
    else if (dW >= 0.5) I.push({ lvl: dF > dL ? 'warn' : 'good', title: 'Tăng cân gồm mỡ hay nạc', body: `Trong ${days} ngày: cân ${sg(dW)} kg, gồm mỡ ${sg(dF)} kg và nạc ${sg(dL)} kg. ${dF > dL ? 'Phần lớn là mỡ: xem lại calo dư.' : 'Phần lớn là nạc, phù hợp mục tiêu tăng cơ.'}` });
    else if (dF <= -0.3 && dL >= 0.3) I.push({ lvl: 'good', title: 'Tái cấu trúc cơ thể (recomp)', body: `Cân gần như giữ nguyên nhưng mỡ ${sg(dF)} kg, nạc ${sg(dL)} kg trong ${days} ngày. Đây là kết quả tốt khi vừa giảm mỡ vừa tăng cơ.` });
    else I.push({ lvl: 'info', title: 'Thành phần cơ thể ổn định', body: `Trong ${days} ngày: cân ${sg(dW)} kg, mỡ ${sg(dF)} kg, nạc ${sg(dL)} kg.` });
  } else I.push({ lvl: 'info', title: 'Cần thêm lần đo để so sánh mỡ và nạc', body: 'Đo thêm sau ít nhất 10 ngày, cùng điều kiện (buổi sáng, trước khi ăn, sau khi đi vệ sinh) để phân biệt mỡ và nạc.' });
  const vs = latestBc('visc'); if (vs) { const c = classify('visc', vs.v), e = bandEdges('visc'); if (c && c.idx >= 1) I.push({ lvl: 'warn', title: 'Mỡ nội tạng ' + c.label.toLowerCase(), body: `Mức ${vs.v} (tiêu chuẩn dưới ${e[0]}).${fattyLiver() ? ' Bạn có gan nhiễm mỡ nên mục tiêu này rất quan trọng: giảm cân từ từ, tập đều, hạn chế rượu bia và đường.' : ' Giảm cân từ từ và tập đều giúp mỡ nội tạng giảm trước.'}` }); else if (c) I.push({ lvl: 'good', title: 'Mỡ nội tạng trong mức tiêu chuẩn', body: `Mức ${vs.v}, dưới mốc ${e[0]}.` }); }
  const wt = latestBc('water'); if (wt) { const c = classify('water', wt.v); if (c && c.idx === 0) { const lb = S.body.filter(b => b.water > 0).sort((a, b) => b.date - a.date)[0], hr = lb ? new Date(lb.date).getHours() : 8; I.push({ lvl: uricHigh() || rapidDrop() ? 'warn' : 'info', title: 'Tỷ lệ nước thấp', body: `${wt.v}% thấp hơn mốc tiêu chuẩn.${hr >= 16 ? ' Lần đo này vào buổi chiều tối, nước trong cơ thể dao động theo ngày nên số dễ lệch.' : ''} Đo ngay sau tập, tắm hoặc khi thiếu nước cũng cho số thấp giả. Hãy đo buổi sáng, cùng điều kiện (nhịn ăn, sau khi đi vệ sinh) và so sánh theo xu hướng.${uricHigh() ? ' Với acid uric cao, nếu bạn thực sự uống ít, hãy uống đủ khoảng 2–2,5 lít nước/ngày (trừ khi bác sĩ hạn chế).' : ''}` }); } }
  const ms = S.body.filter(b => b.muscle > 0 && b.date >= Date.now() - 90 * DAY).sort((a, b) => a.date - b.date); if (ms.length >= 2 && ms[ms.length - 1].date - ms[0].date >= 10 * DAY) { const d = ms[ms.length - 1].muscle - ms[0].muscle; if (d <= -1) I.push({ lvl: 'warn', title: 'Khối lượng cơ giảm', body: `Cơ ${sg(d)} kg so với lần đo đầu. Hãy đủ đạm (khoảng ${targets().protein}g/ngày), tập kháng lực đều và không ăn thiếu calo quá nhiều.` }); else if (d >= 0.5) I.push({ lvl: 'good', title: 'Khối lượng cơ tăng', body: `Cơ ${sg(d)} kg so với lần đo đầu.` }); }
  const br = latestBc('bmr'); if (br) I.push({ lvl: 'info', title: 'BMR của cân và của công thức', body: `Cân báo ${Math.round(br.v)} kcal, công thức Mifflin theo hồ sơ cho ${formulaBmr()} kcal. Cả hai là ước tính. Bật "Dùng BMR từ cân" trong Hồ sơ nếu bạn muốn app tính mục tiêu calo theo số của cân. Mục tiêu calo hằng ngày nên không thấp hơn BMR quá nhiều và nên có sự đồng ý của bác sĩ nếu bạn muốn ăn rất ít.` });
  const bn = latestBc('bone'); if (bn) { const c = classify('bone', bn.v); if (c && c.idx === 0) I.push({ lvl: 'info', title: 'Khối lượng xương "không đủ" chỉ là ước tính của cân', body: `Cân điện trở sinh học (BIA) chỉ ước tính xương, không đo mật độ xương. Đừng lo vì một con số này. Muốn kiểm tra xương cần đo bằng máy chuyên dụng. Tập kháng lực, đủ đạm, canxi và vitamin D giúp giữ xương khoẻ.` }); }
  const ba = latestBc('bage'); if (ba && S.profile.age) { const d = ba.v - S.profile.age; I.push({ lvl: d <= 0 ? 'good' : 'info', title: d < 0 ? `Tuổi cơ thể trẻ hơn tuổi thật ${-d} tuổi` : d > 0 ? `Tuổi cơ thể lớn hơn tuổi thật ${d} tuổi` : 'Tuổi cơ thể bằng tuổi thật', body: 'Tuổi cơ thể là điểm ước tính của cân từ cân nặng, mỡ và cơ, chỉ để tham khảo, không phản ánh sức khoẻ thật của các cơ quan.' }); }
  return I;
}
function vBcLatest() {
  const L = S.body.filter(hasBc).sort((a, b) => b.date - a.date)[0]; if (!L) return '<div class="empty">Chưa có số đo thành phần cơ thể. Nhập các chỉ số từ cân Xiaomi/Zepp ở khung phía trên.</div>';
  const h = (S.profile.height || 170) / 100, w = L.weight || lastWeight(), bmi = w / (h * h), rows = [];
  rows.push(bcRow('bmi', 'BMI', bmi, ''));
  BC_FIELDS.forEach(([k, n, u]) => { if (!(L[k] > 0)) return; if (k === 'bmr') { const std = S.bands && S.bands.bmrStd; rows.push(`<div class="item" style="padding:12px 0"><div class="sp"><b>${n}</b><div class="sub">${std ? (L.bmr >= std ? 'Đạt mức chuẩn' : 'Chưa đạt mức chuẩn') + ' ' + std + ' kcal (theo Zepp)' : 'Công thức Mifflin: ' + formulaBmr() + ' kcal'}</div></div><b>${Math.round(L.bmr)} kcal</b>${std ? `<span class="chip" style="background:color-mix(in srgb,${L.bmr >= std ? '#84CC16' : '#EF4444'} 22%,var(--card))">${L.bmr >= std ? 'Đạt' : 'Chưa đạt'}</span>` : ''}</div>`); return; }
    if (k === 'bage') { const d = L.bage - (S.profile.age || L.bage); rows.push(`<div class="item" style="padding:12px 0"><div class="sp"><b>${n}</b><div class="sub">${d < 0 ? 'Trẻ hơn tuổi thật ' + (-d) + ' tuổi' : d > 0 ? 'Già hơn tuổi thật ' + d + ' tuổi' : 'Bằng tuổi thật'} (tuổi trong Hồ sơ: ${S.profile.age})</div></div><b>${L.bage} tuổi</b></div>`); return; }
    if (k === 'score') { rows.push(`<div class="item" style="padding:12px 0"><b class="sp">${n}</b><b>${L.score}/100</b></div>`); return; }
    rows.push(bcRow(k, n, L[k], u)); });
  if (L.weight && L.fat) { const fk = L.weight * L.fat / 100; rows.push(`<div class="item" style="padding:12px 0"><div class="sp"><b>Khối lượng mỡ và nạc</b><div class="sub">Tính từ cân nặng và % mỡ</div></div><div style="text-align:right"><b>${round(fk, 1)} kg mỡ</b><div class="sub">${round(L.weight - fk, 1)} kg nạc</div></div></div>`); }
  return `<div class="sub">Lần đo gần nhất: ${new Date(L.date).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</div>${rows.join('')}<button class="btn sm mt" data-a="bandEdit">⚙️ Chỉnh ngưỡng phân loại</button><div class="sub mt">Ngưỡng ban đầu lấy từ thanh màu trong Zepp Life${S.profile.sex === 'm' ? '' : ' (chỉ BMI và mỡ nội tạng có sẵn; các ngưỡng khác bạn nhập theo thanh màu của bạn)'}. Zepp tính ngưỡng theo giới, tuổi, chiều cao nên hãy chỉnh khi cần.</div>`;
}
function vBcAnalysis() {
  const D0 = bcDelta(90); if (!D0) return ''; const ins = bcInsights().map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '💡' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  const stats = D0.F ? `<div class="grid3"><div class="stat"><b>${(D0.dW > 0 ? '+' : '') + round(D0.dW, 1)}</b><span>Cân (kg)</span></div><div class="stat"><b>${(D0.dF > 0 ? '+' : '') + round(D0.dF, 1)}</b><span>Mỡ (kg)</span></div><div class="stat"><b>${(D0.dL > 0 ? '+' : '') + round(D0.dL, 1)}</b><span>Nạc (kg)</span></div></div><div class="sub mt">So lần đo ${fmtD(D0.F.date)} với ${fmtD(D0.L.date)} (${D0.days} ngày).</div>` : '';
  return `<h2>Phân tích mỡ và nạc</h2>${stats}${ins}`;
}
function vBodyTrend() {
  const ms = [['fat', 'Mỡ cơ thể (%)'], ['muscle', 'Cơ bắp (kg)'], ['water', 'Lượng nước (%)'], ['visc', 'Mỡ nội tạng'], ['bone', 'Xương (kg)'], ['bmr', 'BMR (kcal)'], ['bage', 'Tuổi cơ thể'], ['score', 'Điểm cơ thể']].filter(m => S.body.filter(b => b[m[0]] > 0).length >= 2);
  if (!ms.length) return ''; const cur = window.__bm && ms.find(m => m[0] === window.__bm) ? window.__bm : ms[0][0];
  return `<h2>Xu hướng thành phần cơ thể</h2><div class="card"><select data-in="bcMetric">${ms.map(m => `<option value="${m[0]}" ${m[0] === cur ? 'selected' : ''}>${m[1]}</option>`).join('')}</select><div class="mt">${lineChart(S.body.filter(b => b[cur] > 0).sort((a, b) => a.date - b.date).map(b => ({ x: fmtD(b.date), y: b[cur] })))}</div></div>`;
}
function vBody() {
  const b = [...S.body].sort((a, c) => a.date - c.date), p = S.profile, w = lastWeight(), bmi = w / ((p.height / 100) ** 2);
  const wpts = b.filter(x => x.weight).map(x => ({ x: fmtD(x.date), y: x.weight })), cur = wpts.length ? wpts[wpts.length - 1].y : null;
  const gw = p.goalWeight, rem = gw && cur ? round(cur - gw, 1) : null;
  const tags = x => [x.fat ? 'Mỡ ' + x.fat + '%' : '', x.muscle ? 'Cơ ' + x.muscle + ' kg' : '', x.water ? 'Nước ' + x.water + '%' : '', x.visc ? 'MNT ' + x.visc : '', x.bmr ? 'BMR ' + Math.round(x.bmr) : ''].filter(Boolean).join(' · ');
  const list = [...b].reverse().slice(0, 15).map(x => `<div class="item"><div class="sp"><b>${x.weight ? x.weight + ' kg' : '—'}</b> <span class="sub">${fmtD(x.date)} ${new Date(x.date).toTimeString().slice(0, 5)}</span><div class="sub">${[x.waist ? 'Eo ' + x.waist + ' cm' : '', tags(x)].filter(Boolean).join(' · ')}</div></div><button class="x" data-a="delBody" data-id="${x.id}">✕</button></div>`).join('');
  const inp = ([k, n, u]) => `<div><label>${n}${u ? ' (' + u + ')' : ''}</label><input id="b-${k}" inputmode="decimal"></div>`;
  return `${head('Cơ thể', '#/progress')}<div class="grid3"><div class="stat"><b>${cur || '—'}</b><span>Cân (kg)</span></div><div class="stat"><b>${round(bmi, 1)}</b><span>BMI (chiều cao ${p.height} cm)</span></div><div class="stat"><b>${rem === null ? '—' : (rem > 0 ? rem : 0)}</b><span>kg tới mục tiêu</span></div></div>
  <div class="card"><div class="grid2"><div><label>Cân nặng (kg)</label><input id="b-w" inputmode="decimal"></div><div><label>Vòng eo (cm)</label><input id="b-waist" inputmode="decimal"></div></div>
  <details class="mt" open><summary class="sub" style="cursor:pointer">Thành phần cơ thể (từ cân Xiaomi, Zepp Life)</summary><div class="grid2">${BC_FIELDS.map(inp).join('')}</div></details>
  <label>Thời điểm đo</label><input id="b-date" type="datetime-local" value="${dtl(Date.now())}" max="${dtl(Date.now())}">
  <button class="btn pri block mt" data-a="addBody">Lưu số đo</button><div class="sub mt">Nhập đúng số Zepp báo. Muốn nhập lần đo cũ, đổi thời điểm đo. Để so sánh đúng, hãy đo cùng điều kiện: buổi sáng, trước khi ăn, sau khi đi vệ sinh.</div></div>
  <h2>Phân tích thành phần cơ thể</h2><div class="card">${vBcLatest()}</div>${vBcAnalysis()}${vBodyTrend()}
  <h2>Cân nặng</h2><div class="card">${lineChart(wpts)}</div><h2>Lịch sử</h2><div class="card">${list || '<div class="empty">Chưa có số đo nào.</div>'}</div>${vBodyPhotos()}`;
}

/* ---------- Ảnh tiến độ (IndexedDB) ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('fittrack-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbDo = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('p', mode), rq = fn(t.objectStore('p')); t.oncomplete = () => { db.close(); res(rq && rq.result); }; t.onerror = () => rej(t.error); }); };
const shrink = (file, max = 1000) => new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', .82); }; img.onerror = () => rej(new Error('img')); img.src = u; });
let photos = [];
async function loadPhotos() {
  const box = $('#photos'); if (!box) return;
  try { photos = ((await idbDo('readonly', s => s.getAll())) || []).filter(p => !p.kind).sort((a, b) => a.date - b.date); } catch (e) { box.innerHTML = '<div class="empty">Trình duyệt này không cho lưu ảnh.</div>'; return; }
  photos.forEach(p => p.url = URL.createObjectURL(p.blob));
  box.innerHTML = photos.length ? `<div class="grid3">${[...photos].reverse().map(p => `<div data-a="photoView" data-id="${p.id}" style="cursor:pointer"><img src="${p.url}" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><div class="sub" style="text-align:center">${fmtD(p.date)} · ${esc(p.label)}</div></div>`).join('')}</div><button class="btn block mt" data-a="photoCmp">↔ So sánh trước và sau</button>` : '<div class="empty">Chưa có ảnh nào. Chụp cùng góc, cùng ánh sáng mỗi 2–4 tuần để so sánh rõ nhất.</div>';
}
function vBodyPhotos() {
  return `<h2>Ảnh tiến độ</h2><div class="card"><div class="row"><select id="ph-label" style="flex:1"><option>Trước</option><option>Bên</option><option>Sau</option></select><label class="btn pri" style="margin:0">📷 Thêm ảnh<input type="file" accept="image/*" data-in="photo" hidden></label></div>
  <div class="sub mt">Ảnh chỉ lưu trên điện thoại này, không tải lên đâu cả. Ảnh không nằm trong file sao lưu JSON.</div><div id="photos" class="mt"><div class="empty">Đang tải...</div></div></div>`;
}

/* ---------- Ăn uống ---------- */
const fold = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
function waterAdd(ml, t, day = foodDay) { S.water[day] = Math.max(0, (S.water[day] || 0) + ml); (S.waterLog[day] = S.waterLog[day] || []).push({ id: uid(), t, ml }); }
const hitQ = (text, q) => { const t = fold(q).split(/\s+/).filter(Boolean), h = fold(text); return t.every(w => h.includes(w)); };
const foodPool = () => [...FOODS, ...S.customFoods.map(f => ({ ...f, mine: 1 }))];
let foodSel = null;
function openFood(name) {
  const f = foodPool().find(x => x.n === name); if (!f) return; foodSel = f; const lq = (S.lastQty || {})[f.n];
  modal(`<div class="row"><h3 class="sp">${esc(f.n)}</h3><button class="btn sm ${isFav(f.n) ? 'pri' : ''}" data-a="favTog" data-n="${esc(f.n)}" aria-label="Yêu thích">⭐</button></div><div class="sub">${f.g ? `${round(f.k / f.g * 100)} kcal · ${round(f.p / f.g * 100, 1)}g đạm mỗi 100${f.ml ? 'ml' : 'g'} (1 khẩu phần ≈ ${f.g}${f.ml ? 'ml' : 'g'})` : `${f.k} kcal · ${f.p}g đạm mỗi khẩu phần`}</div>
  ${f.w ? '<div class="sub">Gần như không calo, được cộng vào mục nước uống.</div>' : ''}${f.fry && fattyLiver() ? '<div class="hint">🍟 Món chiên rán nhiều dầu. Bạn có gan nhiễm mỡ nên hạn chế: ưu tiên hấp, luộc, nướng ít dầu hoặc áp chảo.</div>' : ''}${S.profile.noSugar && f.ml && !f.sf && !f.alc && !f.w && f.k >= 40 ? '<div class="hint">🍬 Đồ uống này thường có đường thêm. Bạn đang ưu tiên không đường: thử bản "không đường" (tìm theo từ khoá hoặc chọn nhóm 🚫 Không đường).</div>' : ''}${f.ua && uricHigh() ? '<div class="hint">🌿 Hợp lý khi acid uric cao: ít purin, ít đường fructose, nhiều rau và nước. Đừng thêm đường hay mật ong. Nước ép chỉ hỗ trợ, không thay thế điều trị; nước lọc vẫn là lựa chọn số một.</div>' : ''}${f.fru && uricHigh() ? '<div class="hint">⚠️ Nhiều đường fructose từ trái cây ngọt hoặc đường thêm: fructose có thể làm tăng acid uric. Nên uống ly nhỏ (khoảng 200 ml) và không thường xuyên.</div>' : ''}${(f.pur || f.alc) && uricHigh() ? '<div class="hint">⚠️ Acid uric của bạn đang cao: nên hạn chế món/đồ uống này (nhiều purin hoặc đường fructose, hoặc cồn).</div>' : ''}${f.alc ? '<div class="hint">Cồn cộng calo "rỗng" và làm chậm phục hồi cơ, nên hạn chế khi đang giảm mỡ hoặc tăng cơ.</div>' : ''}<div class="grid2"><div><label>${f.ml ? 'Số ly/lon/chai' : 'Số khẩu phần'}</label><input id="fm-q" inputmode="decimal" data-in="fm" data-f="q" value="${lq ? lq.q : 1}"></div>${f.g ? `<div><label>${f.ml ? 'Hoặc nhập ml' : 'Hoặc nhập gam'}</label><input id="fm-g" inputmode="decimal" data-in="fm" data-f="g" value="${lq ? round(lq.q * f.g) : f.g}"></div>` : ''}</div>
  <div class="row mt"><label style="margin:0">Giờ ăn</label><input id="fm-t" type="time" data-in="fm" data-f="t" value="${nowT()}" style="width:auto;flex:1"></div>${blHint(f)}<div class="hint" id="fm-sub" hidden></div><div class="stat mt" id="fm-pre"></div><button class="btn pri block mt" data-a="foodAdd">Thêm vào ${dayLabel(foodDay).toLowerCase()}</button><button class="btn ghost block" data-a="closeModal">Đóng</button>`);
  fmUpdate('q');
}
function fmUpdate(src) {
  const f = foodSel, q = $('#fm-q'), g = $('#fm-g'); if (!f) return;
  if (g && src === 'q') g.value = round(num(q.value) * f.g); else if (g && src === 'g') q.value = round(num(g.value) / f.g, 2);
  const sb = $('#fm-sub'); if (sb) { const mm = num(q.value), tt = $('#fm-t') ? hm($('#fm-t').value || '0:0') : 0, ps = []; if (f.caf) ps.push(`☕ ≈ ${Math.round(f.caf * mm)} mg caffeine${tt >= 14 * 60 ? '. Caffeine sau 14h có thể làm khó ngủ, nhất là nếu bạn đi ngủ trước 23h.' : '.'}`); if (f.eth) ps.push(`🍺 ≈ ${round(f.eth * mm / 10, 1)} đơn vị cồn (1 đơn vị = 10 g cồn nguyên chất).`); if (purineOn() && f.pu != null) { const v = f.pu * mm; ps.push(`🧪 ≈ ${Math.round(v)} mg purin (mức ${PUL[puLevel(v)].toLowerCase()})`); } sb.hidden = !ps.length; sb.innerHTML = ps.map(esc).join('<br>'); }
  const m = num(q.value); $('#fm-pre').innerHTML = f.w ? `<b>${round(f.g * m)} ml nước</b>` : `<b>${Math.round(f.k * m)} kcal</b><span> · ${round(f.p * m, 1)}g đạm${f.c != null ? ` · bột ${round(f.c * m)}g · béo ${round(f.f * m)}g · đường ${round(f.su * m)}g` : ''}</span>`;
}
// Từ đồng nghĩa vùng miền: chỉ dùng khi tìm nguyên văn không ra món nào.
const FSYN = [['kho qua', 'muop dang'], ['dau hu', 'dau phu', 'tau hu'], ['dau phong', 'lac'], ['heo', 'lon'], ['rim', 'ram'], ['bap', 'ngo'], ['ca loc', 'ca qua'], ['trung', 'hot'], ['me', 'vung'], ['khom', 'dua', 'thom'], ['cha gio', 'nem ran'], ['banh trang', 'banh da']];
const ed1 = (a, b) => { if (a === b) return true; if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); };
const fWords = t => fold(t).split(/[^a-z0-9]+/).filter(Boolean);
function foodSyn(pool, q) {
  const fq = ' ' + fWords(q).join(' ') + ' ', out = new Map();
  FSYN.forEach(g => g.forEach(w => { if (fq.includes(' ' + w + ' ')) g.filter(x => x !== w).forEach(x => { const t = fWords(fq.replace(' ' + w + ' ', ' ' + x + ' ')); pool.forEach(f => { const h = fWords(f.n); if (t.every(k => h.includes(k))) out.set(f.n, f); }); }); }));
  return [...out.values()];
}
function foodNear(pool, q) {
  const t = fWords(q).filter(w => w.length > 1); if (!t.length) return [];
  const raw = q.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean);
  return pool.map(f => { const h = fWords(f.n.replace(/\(.*/, '')), hn = f.n.toLowerCase().normalize('NFC'); let s = 0, hit = 0; t.forEach(w => { if (h.includes(w)) { s += 2; hit++; } else if (w.length >= 4 && h.some(x => x.length >= 3 && ed1(w, x))) { s += 1; hit++; } }); raw.forEach(w => { if (w.length > 1 && hn.includes(w)) s += 0.5; }); return { f, r: hit / t.length, s: s - h.length * 0.05 }; }).filter(x => x.r >= 0.5).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.f);
}
let foodCap = 60;
function foodButtons() {
  const q = fold(foodQ).trim(), raw = foodQ.trim(), pool = foodPool(); let all = pool.filter(f => !q || hitQ(f.n, q));
  if (foodCat === 'drink') all = all.filter(f => f.ml); else if (foodCat === 'alc') all = all.filter(f => f.alc); else if (foodCat === 'snack') all = all.filter(f => f.snk && !f.ml); else if (foodCat === 'mix') all = all.filter(f => f.mix); else if (foodCat === 'sf') all = all.filter(f => f.sf); else if (foodCat === 'flat') all = all.filter(f => blGood(f) && !f.w);
  if (foodCat === 'drink' && S.profile.noSugar) all = [...all].sort((x, y) => (y.sf ? 1 : 0) - (x.sf ? 1 : 0));
  if (q) { const tk = q.split(/\s+/).filter(Boolean), sc = new Map(all.map(f => { const ws = fWords(f.n); return [f, tk.reduce((t, k) => t + (ws.includes(k) ? 3 : ws.some(w => w.startsWith(k)) ? 2 : 1), 0)]; })); all = [...all].sort((x, y) => (x.mine ? 1 : 0) - (y.mine ? 1 : 0) || sc.get(y) - sc.get(x)); }
  const btn = f => `<button class="btn sm" data-a="addFood" data-n="${esc(f.n)}" style="margin:3px 3px 0 0">${f.mine ? '⭐ ' : f.ua && uricHigh() ? '🌿 ' : ''}${esc(f.n)} · ${f.k}</button>`;
  const own = `<div class="row mt" style="flex-wrap:wrap;gap:8px"><button class="btn sm pri" data-a="aiAsk" ${aiAskBusy ? 'disabled' : ''}>🤖 Ước tính “${esc(raw.slice(0, 40))}” bằng AI</button><button class="btn sm" data-a="ownFood">✏️ Tự nhập món này</button></div>`;
  if (q && !all.length) {
    const other = foodCat ? pool.filter(f => hitQ(f.n, q)) : [], syn = other.length ? other.slice(0, 12) : foodSyn(pool, raw).slice(0, 12), near = syn.length ? syn : foodNear(pool, raw);
    return `<div class="sub"><b>${other.length ? 'Nhóm đang chọn không có món này. Có ở nhóm khác:' : syn.length ? 'Món cùng nghĩa, khác tên gọi:' : near.length ? 'Chưa có đúng món này. Gần giống nhất:' : 'Chưa có món này trong kho.'}</b></div>${near.map(btn).join('')}${own}`;
  }
  const list = (q || foodCat) ? all : [...all.filter(f => !f.mine).slice(0, 14), ...all.filter(f => f.mine).slice(-8)];
  if (!list.length) return '<span class="sub">Nhóm này chưa có món nào.</span>';
  const sys = list.filter(f => !f.mine), mine = list.filter(f => f.mine), rest = sys.length - foodCap;
  return [...sys.slice(0, foodCap), ...mine].map(btn).join('') + (rest > 0 ? `<button class="btn block sm mt" data-a="foodMore">Hiện thêm (còn ${rest} món)</button>` : '') + (raw.length >= 4 && list.length <= 12 ? `<div class="sub mt">Không có đúng món bạn cần?</div>${own}` : '');
}
function vFood() {
  const t = targets(), tot = foodTotal(foodDay), items = foodOf(foodDay), wt = S.water[foodDay] || 0, isToday = foodDay === dk();
  const shown = foodButtons();
  return `${head('Ăn uống')}<div class="row"><button class="btn sm" data-a="dayPrev">‹</button><b class="sp" style="text-align:center">${dayLabel(foodDay)}</b><button class="btn sm" data-a="dayNext" ${isToday ? 'disabled style="opacity:.4"' : ''}>›</button></div>
  <a class="btn block" href="#/subs">☕🍺 Caffeine và rượu bia</a>
  <a class="btn block mt" href="#/track">💊 Thuốc và rượu bia theo ngày</a>
  <a class="btn pri block mt" href="#/scan">📷 Chụp / tải ảnh tính calo (AI)</a>
  <div class="grid2 mt"><a class="btn" href="#/next">🍽 Ăn gì tiếp?</a><button class="btn" data-a="copyOpen">📋 Chép bữa</button><button class="btn" data-a="tplOpen">⭐ Mẫu bữa</button><button class="btn" data-a="rbOpen">🧮 Tạo món</button><a class="btn" href="#/window">🕗 Cửa sổ ăn</a><a class="btn" href="#/adapt">🎯 Calo thích ứng</a></div>
  <div class="card"><div class="row"><b style="font-size:24px">${Math.round(tot.k)}</b><span class="sub">/ ${t.kcal} kcal</span><span class="sp"></span><span class="sub">còn ${Math.max(0, Math.round(t.kcal - tot.k))}</span></div>
  <div class="bar"><i class="${tot.k > t.kcal * 1.1 ? 'over' : ''}" style="width:${Math.min(100, tot.k / t.kcal * 100)}%"></i></div>
  <div class="row"><b>${Math.round(tot.p)}g</b><span class="sub">/ ${t.protein}g đạm</span></div><div class="bar"><i style="width:${Math.min(100, tot.p / t.protein * 100)}%"></i></div>
  <div class="row"><b>${wt} ml</b><span class="sub">/ ${t.water * 1} ml nước</span><span class="sp"></span><button class="btn sm" data-a="water" data-v="250">+250</button><button class="btn sm" data-a="water" data-v="-250">−</button></div><div class="bar"><i style="width:${Math.min(100, wt / t.water * 100)}%"></i></div>${(() => { const wl = [...(S.waterLog[foodDay] || [])].sort((a, b) => a.t.localeCompare(b.t)), rest = wt - wl.reduce((u, w) => u + w.ml, 0); return wl.length || rest > 0 ? `<div class="mt">${wl.map(w => `<div class="row" style="padding:3px 0"><input type="time" class="tin" data-in="wtime" data-id="${w.id}" value="${w.t}"><b>${w.ml} ml</b><span class="sp"></span><button class="x" data-a="waterDel" data-id="${w.id}" aria-label="Xoá">✕</button></div>`).join('')}${rest > 0 ? `<div class="sub">Ngoài ra ${rest} ml chưa ghi giờ</div>` : ''}</div>` : ''; })()}</div>
  ${blDayCard(foodDay)}
  ${macroDonut(foodDay)}
  ${macroCard(foodDay)}
  ${purineCard(foodDay)}
  <h2>Đã ăn</h2><div class="card">${items.map((f, i) => ({ f, i })).sort((a, b) => (a.f.t || '99').localeCompare(b.f.t || '99')).map(({ f, i }) => `<div class="item fitem"><span class="fic" aria-hidden="true">${foodIc(f.n)}</span><div class="sp"><b>${esc(f.n)}</b><div class="sub">${f.gr ? f.gr + (f.ml ? ' ml' : ' g') + ' · ' : ''}${Math.round(f.k * f.q)} kcal · ${round(f.p * f.q, 1)}g đạm · ${round(macOf(f, 'c'), 1)}g bột · ${round(macOf(f, 'f'), 1)}g béo${cafOf(f) ? ' · ☕ ' + Math.round(cafOf(f)) + ' mg' : ''}${ethOf(f) ? ' · 🍺 ' + round(ethOf(f) / 10, 1) + ' đv' : ''}${purineOn() && puOf(f) >= 20 ? ' · 🧪 ' + Math.round(puOf(f)) + ' mg' : ''}</div><input type="time" class="tin" data-in="ftime" data-i="${i}" value="${f.t || ''}" aria-label="Giờ ăn"></div><div class="fq"><button class="btn sm" data-a="qty" data-i="${i}" data-v="-0.5">−</button><b>${f.gr ? f.gr + (f.ml ? ' ml' : ' g') : round(f.q, 2)}</b><button class="btn sm" data-a="qty" data-i="${i}" data-v="0.5">+</button><button class="x" data-a="delFood" data-i="${i}">✕</button></div></div>`).join('') || '<div class="empty">Chưa ghi món nào.</div>'}</div>
  <h2>Thêm món</h2><div class="card">${quickRows()}<div class="tabs">${[['', 'Gợi ý'], ['snack', '🍞 Ăn sáng, ăn vặt'], ['drink', '🥤 Đồ uống'], ['sf', '🚫 Không đường'], ['flat', '🎯 Bụng phẳng'], ['mix', '🥒 Nước ép mix'], ['alc', '🍺 Rượu bia'], ['all', 'Tất cả']].map(c => `<button class="btn sm ${foodCat === c[0] ? 'on' : ''}" data-a="cat" data-c="${c[0]}">${c[1]}</button>`).join('')}</div><div class="row"><input id="fq" data-in="fq" placeholder="Tìm: cơm, phở, ức gà..." value="${esc(foodQ)}" style="flex:1"><button class="btn" data-a="micFill" data-t="fq" id="mic-fq" aria-label="Tìm bằng giọng nói" style="flex:none;width:52px">🎤</button></div><div id="flist" class="mt">${shown}</div>
  <a class="scancta" href="#/scan"><span class="scan-ic" aria-hidden="true">📷</span><span class="sp"><b>Chụp hoặc tải ảnh để tự tính calo</b><small>${AI.key ? 'AI nhận diện món, ước tính calo, đạm, purin rồi thêm vào bữa ăn' : 'Cần khoá API miễn phí, cài một lần khoảng 3 phút'}</small></span><span aria-hidden="true">›</span></a><label>Món riêng</label><input id="f-n" placeholder="Tên món"><div class="grid3"><div><label>kcal</label><input id="f-k" inputmode="decimal"></div><div><label>Đạm (g)</label><input id="f-p" inputmode="decimal"></div><div><label>Gam/phần</label><input id="f-g" inputmode="decimal" placeholder="tuỳ chọn"></div></div><label>Purin (mg/phần, tuỳ chọn)</label><input id="f-pu" inputmode="decimal" placeholder="để trống nếu không biết"><button class="btn block mt" data-a="addCustomFood">Thêm món này</button></div>
  ${S.customFoods.length ? `<h2>Món của tôi</h2><div class="card">${S.customFoods.map((f, i) => `<div class="item"><div class="sp"><b>${esc(f.n)}</b><div class="sub">${f.k} kcal · ${f.p}g đạm</div></div><button class="x" data-a="delCustomFood" data-i="${i}">✕</button></div>`).join('')}</div>` : ''}<div class="sub">Số liệu calo/đạm là ước tính theo khẩu phần phổ biến. Điều chỉnh theo thực tế của bạn.</div>`;
}

/* ---------- Tiến độ ---------- */
function vProgress() {
  const t = S.sessions.length, tv = S.sessions.reduce((s, x) => s + x.vol, 0), km = S.cardio.reduce((s, c) => s + (c.km || 0), 0);
  const wk = weeksBack(8), vol = wk.map((w, i) => ({ label: fmtD(w), v: weekStats(w).vol / 1000, cur: i === 7 })), cnt = wk.map((w, i) => ({ label: fmtD(w), v: weekStats(w).sessions, cur: i === 7 }));
  const used = [...new Set(S.sessions.flatMap(s => s.exs.map(e => e.id)))]; if (!used.includes(progEx)) progEx = used[0] || '';
  let lift = '';
  if (progEx) {
    const ex = exOf(progEx), pts = S.sessions.filter(s => s.exs.some(e => e.id === progEx)).map(s => { const e = s.exs.find(x => x.id === progEx); return { x: fmtD(s.date), y: round(Math.max(...e.sets.map(z => ex.type === 'time' ? z.r : e1rm(z.w, z.r))), 1) }; });
    lift = `<select data-in="progEx">${used.map(id => `<option value="${id}" ${id === progEx ? 'selected' : ''}>${esc(exOf(id).name)}</option>`).join('')}</select><div class="sub mt">${ex.type === 'time' ? 'Thời gian tốt nhất mỗi buổi (giây)' : 'Sức mạnh ước tính (1RM) mỗi buổi, kg'}</div>${lineChart(pts)}${vRepPR(progEx)}`;
  } else lift = '<div class="empty">Hoàn thành vài buổi tập để xem tiến bộ từng bài.</div>';
  return `${head('Tiến độ')}<div class="grid3"><div class="stat"><b>${t}</b><span>Buổi tạ</span></div><div class="stat"><b>${round(tv / 1000, 1)}t</b><span>Tổng tạ</span></div><div class="stat"><b>${round(km, 1)}</b><span>Km đã chạy</span></div></div>
  <div class="grid2 mt"><button class="btn" data-a="rcOpen">🗓️ Tổng kết (tháng, quý, năm)</button><a class="btn" href="#/tools">🧮 Máy tính tạ</a></div><div class="grid2 mt"><a class="btn" href="#/belly">🎯 Bụng phẳng</a><a class="btn" href="#/form">📹 Phân tích kỹ thuật</a></div><div class="grid2 mt"><a class="btn" href="#/body">⚖️ Cân nặng & số đo</a><a class="btn" href="#/cardio">🏃 Cardio</a></div><div class="grid2 mt"><a class="btn" href="#/report">📊 Báo cáo tuần</a><a class="btn" href="#/health">🩺 Sức khoẻ</a></div><div class="grid2 mt"><a class="btn" href="#/sleep">😴 Giấc ngủ</a><a class="btn" href="#/subs">☕🍺 Caffeine, rượu bia</a></div>
  ${vInsights()}
  ${vHeat()}${vMuscle()}<h2>Số buổi tạ mỗi tuần</h2><div class="card">${barChart(cnt)}</div><h2>Khối lượng tạ mỗi tuần (tấn)</h2><div class="card">${barChart(vol)}</div><h2>Tiến bộ theo bài</h2><div class="card">${lift}</div>${vTiming()}`;
}

/* ---------- Phân tích thời gian ---------- */
const BANDS = ['Sáng', 'Trưa', 'Chiều', 'Tối', 'Khuya'];
function vTiming() {
  const feelIc = v => v ? ['😫', '😐', '🙂', '💪'][Math.max(0, Math.min(3, Math.round(v) - 1))] : '–';
  // Tập
  const g = {}; BANDS.forEach(b => g[b] = { n: 0, vol: 0, f: 0, fn: 0 });
  S.sessions.forEach(x => { const b = g[hband(new Date(x.date).getHours())]; b.n++; b.vol += x.vol; if (x.feel) { b.f += x.feel; b.fn++; } });
  let wk;
  if (S.sessions.length < 3) wk = '<div class="empty">Cần ít nhất 3 buổi tập để phân tích.</div>';
  else {
    const rows = BANDS.filter(b => g[b].n).map(b => `<div class="item"><b style="width:64px">${b}</b><span class="sub sp">${g[b].n} buổi · ${Math.round(g[b].vol / g[b].n)} kg/buổi</span><span>${feelIc(g[b].fn ? g[b].f / g[b].fn : 0)}</span></div>`).join('');
    const ok = BANDS.filter(b => g[b].n >= 3 && g[b].fn >= 3).sort((a, b) => g[b].f / g[b].fn - g[a].f / g[a].fn || g[b].vol / g[b].n - g[a].vol / g[a].n);
    const best = ok[0];
    wk = `<div class="card">${barChart(BANDS.map(b => ({ label: b, v: g[b].n, cur: b === best })))}${rows}
    <div class="hint">${best ? `Bạn thường cảm thấy tốt nhất khi tập buổi <b>${best.toLowerCase()}</b> (${g[best].n} buổi, khối lượng TB ${Math.round(g[best].vol / g[best].n)} kg). Đây chỉ là tương quan từ dữ liệu của bạn, chưa chắc là nguyên nhân.` : 'Chọn cảm giác sau mỗi buổi (😫 → 💪) và tập ít nhất 3 buổi ở một khung giờ để app so sánh.'}</div></div>`;
  }
  // Ăn uống
  const since = dk(Date.now() - 30 * DAY), days = Object.keys(S.food).filter(k => k >= since && S.food[k].some(f => f.t));
  const kc = {}, pr = {}; BANDS.forEach(b => { kc[b] = 0; pr[b] = 0; });
  days.forEach(k => S.food[k].forEach(f => { if (!f.t) return; const b = hband(Math.floor(hm(f.t) / 60)); kc[b] += f.k * f.q; pr[b] += f.p * f.q; }));
  const tk = BANDS.reduce((t, b) => t + kc[b], 0); let fd;
  if (days.length < 3 || !tk) fd = `<div class="empty">Ghi món ăn kèm giờ trong ít nhất 3 ngày để xem phân tích (hiện có ${days.length} ngày).</div>`;
  else {
    const pc = b => Math.round(kc[b] / tk * 100), notes = [], lbl = { Sáng: 'Sáng (5–11h)', Trưa: 'Trưa (11–14h)', Chiều: 'Chiều (14–18h)', Tối: 'Tối (18–22h)', Khuya: 'Khuya (22–5h)' };
    if (pc('Khuya') >= 15) notes.push(`Ăn khuya chiếm ${pc('Khuya')}% năng lượng: khi giảm mỡ nên dồn bữa sớm hơn, ăn khuya dễ làm vượt mục tiêu calo và ngủ kém.`);
    if (pr['Sáng'] / days.length < 15) notes.push(`Đạm bữa sáng trung bình chỉ ${Math.round(pr['Sáng'] / days.length)}g/ngày. Thêm trứng, sữa chua hoặc sữa đậu nành để đạt 20–30g, giúp no lâu và giữ cơ.`);
    if (pc('Tối') >= 50) notes.push(`Bữa tối chiếm ${pc('Tối')}% năng lượng: thử chia đều hơn sang bữa trưa để đỡ nặng bụng và tập luyện tốt hơn.`);
    if (!notes.length) notes.push('Phân bổ năng lượng trong ngày khá cân đối.');
    fd = `<div class="card">${barChart(BANDS.map(b => ({ label: lbl[b].split(' ')[0], v: pc(b), cur: kc[b] === Math.max(...BANDS.map(x => kc[x])) })), '%')}<div class="sub">Tỷ lệ năng lượng theo khung giờ, ${days.length} ngày gần nhất có ghi giờ ăn.</div>${notes.map(n => `<div class="hint">${esc(n)}</div>`).join('')}</div>`;
  }
  // Ăn so với giờ tập
  let pre = 0, post = 0, cnt = 0;
  S.sessions.filter(x => x.date >= Date.now() - 60 * DAY).forEach(x => {
    const fs = (S.food[dk(x.date)] || []).filter(f => f.t); if (!fs.length) return; cnt++;
    const d = new Date(x.date), st = d.getHours() * 60 + d.getMinutes(), en = st + Math.round(x.dur / 60);
    if (fs.some(f => { const m = hm(f.t); return m >= st - 180 && m <= st - 30 && f.k * f.q >= 150; })) pre++;
    if (fs.filter(f => { const m = hm(f.t); return m >= en - 15 && m <= en + 120; }).reduce((t, f) => t + f.p * f.q, 0) >= 20) post++;
  });
  const lk = cnt < 3 ? '<div class="empty">Cần ít nhất 3 ngày vừa có buổi tập vừa có ghi giờ ăn.</div>'
    : `<div class="card"><div class="grid2"><div class="stat"><b>${Math.round(pre / cnt * 100)}%</b><span>có bữa ăn 0,5–3 giờ trước tập</span></div><div class="stat"><b>${Math.round(post / cnt * 100)}%</b><span>có ≥20g đạm trong 2 giờ sau tập</span></div></div>
    <div class="hint">${post / cnt < .6 ? 'Hãy bổ sung bữa giàu đạm (20–40g) trong 2 giờ sau tập để hỗ trợ phục hồi cơ. ' : ''}${pre / cnt < .6 ? 'Ăn nhẹ có tinh bột (chuối, yến mạch, cơm) 1–2 giờ trước tập giúp bạn có sức hơn.' : ''}${post / cnt >= .6 && pre / cnt >= .6 ? 'Bạn đang ăn trước và sau tập khá tốt, hãy duy trì.' : ''}</div><div class="sub">Dựa trên ${cnt} buổi tập trong 60 ngày qua.</div></div>`;
  // Nước uống
  const nowT0 = Date.now(), wdays = Object.keys(S.waterLog || {}).filter(k => k >= dk(nowT0 - 14 * DAY)).map(k => ({ k, l: [...S.waterLog[k]].sort((a, b) => a.t.localeCompare(b.t)) })).filter(x => x.l.length);
  let wt;
  if (wdays.length < 3) wt = `<div class="empty">Ghi nước kèm giờ trong ít nhất 3 ngày để xem nhịp uống nước (hiện có ${wdays.length} ngày).</div>`;
  else {
    const mlB = {}; BANDS.forEach(b => mlB[b] = 0); wdays.forEach(x => x.l.forEach(w => { mlB[hband(Math.floor(hm(w.t) / 60))] += w.ml; }));
    const tot = BANDS.reduce((t, b) => t + mlB[b], 0), pcw = b => Math.round(mlB[b] / tot * 100);
    const gaps = wdays.filter(x => x.l.length >= 2).map(x => Math.max(...x.l.slice(1).map((w, i) => hm(w.t) - hm(x.l[i].t)))), avgGap = gaps.length ? avgOf(gaps) : 0, perDay = avgOf(wdays.map(x => x.l.length)), mlDay = tot / wdays.length;
    const notes = [];
    if (avgGap >= 240) notes.push(`Khoảng cách dài nhất giữa hai lần uống trung bình ${round(avgGap / 60, 1)} giờ. Nên uống rải đều, mỗi 1–2 giờ một ly nhỏ, thay vì dồn một lúc.`);
    if (pcw('Tối') + pcw('Khuya') >= 40) notes.push(`${pcw('Tối') + pcw('Khuya')}% lượng nước uống sau 18h. Dồn nước về tối dễ phải thức giấc đi vệ sinh, hãy uống nhiều hơn từ sáng đến chiều.`);
    if (pcw('Sáng') < 15) notes.push('Buổi sáng uống ít nước. Một ly nước sau khi thức dậy giúp bù nước sau một đêm.');
    if (!notes.length) notes.push('Nhịp uống nước khá đều trong ngày.');
    wt = `<div class="card">${barChart(BANDS.map(b => ({ label: b, v: pcw(b), cur: mlB[b] === Math.max(...BANDS.map(x => mlB[x])) })), '%')}<div class="grid2"><div class="stat"><b>${Math.round(mlDay)}</b><span>ml/ngày (14 ngày)</span></div><div class="stat"><b>${round(perDay, 1)}</b><span>lần uống/ngày</span></div></div>${notes.map(n => `<div class="hint">${esc(n)}</div>`).join('')}</div>`;
  }
  let wpre = 0, wdur = 0, wc = 0;
  S.sessions.filter(x => x.date >= nowT0 - 60 * DAY).forEach(x => {
    const l = S.waterLog[dk(x.date)]; if (!l || !l.length) return; wc++;
    const d = new Date(x.date), st = d.getHours() * 60 + d.getMinutes(), en = st + Math.round(x.dur / 60);
    if (l.filter(w => { const m = hm(w.t); return m >= st - 120 && m <= st; }).reduce((u, w) => u + w.ml, 0) >= 250) wpre++;
    if (l.filter(w => { const m = hm(w.t); return m > st && m <= en + 60; }).reduce((u, w) => u + w.ml, 0) >= 250) wdur++;
  });
  const wl2 = wc >= 3 ? `<div class="card"><div class="grid2"><div class="stat"><b>${Math.round(wpre / wc * 100)}%</b><span>có uống ≥250ml trong 2 giờ trước tập</span></div><div class="stat"><b>${Math.round(wdur / wc * 100)}%</b><span>có uống ≥250ml trong lúc và 1 giờ sau tập</span></div></div>${wpre / wc < .6 || wdur / wc < .6 ? '<div class="hint">Hãy uống một ly nước trước khi tập và nhấp từng ngụm giữa các set, nhất là khi acid uric cao hoặc trời nóng.</div>' : '<div class="hint">Bạn bù nước quanh buổi tập khá tốt.</div>'}<div class="sub">Dựa trên ${wc} buổi tập có ghi nước cùng ngày.</div></div>` : '';
  return `<h2>Phân tích: giờ tập</h2>${wk}<h2>Phân tích: giờ ăn</h2>${fd}<h2>Ăn uống quanh buổi tập</h2>${lk}<h2>Phân tích: giờ uống nước</h2>${wt}${wl2}`;
}

/* ---------- Phân tích chuyên sâu ---------- */
const GROUPS = { 'Ngực': 10, 'Lưng': 10, 'Chân': 10, 'Vai': 8, 'Tay trước': 6, 'Tay sau': 6, 'Mông': 6, 'Core': 6, 'Bắp chân': 6 };
const GSHORT = { 'Tay trước': 'Tay T.', 'Tay sau': 'Tay S.', 'Bắp chân': 'B.chân' };
const PUSHG = ['Ngực', 'Vai', 'Tay sau'], PULLG = ['Lưng', 'Tay trước'];
const avgOf = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function lsSlope(pts) { // độ dốc bình phương tối thiểu (đơn vị y trên mỗi ngày)
  const mx = avgOf(pts.map(p => p.t)), my = avgOf(pts.map(p => p.y)); let n = 0, d = 0;
  pts.forEach(p => { n += (p.t - mx) * (p.y - my); d += (p.t - mx) ** 2; }); return d ? n / d : 0;
}
function vInsights() {
  const now = Date.now(), I = [], P = S.profile, T = targets(), gl = P.goal;
  const add = (lvl, title, body) => I.push({ lvl, title, body });
  const ss = [...S.sessions].sort((a, b) => a.date - b.date), first = ss.length ? ss[0].date : now, histDays = (now - first) / DAY;
  const kpi = { adh: null, kc: null, pr: null, wt: null };
  sleepInsights(14).slice(0, 2).forEach(x => add(x.lvl, x.title, x.body));
  if (uricHigh()) {
    const since = dk(now - 14 * DAY), ents = Object.keys(S.food).filter(k => k >= since).flatMap(k => S.food[k]), bad = ents.filter(f => f.pur || f.alc);
    const wd = Object.keys(S.water).filter(k => k >= since && S.water[k] > 0).map(k => S.water[k]), wavg = avgOf(wd);
    add(bad.length ? 'warn' : 'good', 'Acid uric: món cần hạn chế', bad.length ? `14 ngày qua bạn ghi ${bad.length} lần món hoặc đồ uống dễ làm tăng acid uric (${[...new Set(bad.map(f => f.n.replace(/ \(.*/, '')))].slice(0, 5).join(', ')}). Thử giảm dần, nhất là bia rượu và nước ngọt.` : 'Nhật ký 14 ngày qua chưa có món nhiều purin hoặc đường. Hãy duy trì.');
    add(wd.length && wavg >= 2000 ? 'good' : 'warn', 'Uống nước khi acid uric cao', wd.length ? `Trung bình ${Math.round(wavg)} ml/ngày. Thường khuyến nghị khoảng 2000–2500 ml/ngày nếu bác sĩ không hạn chế.` : 'Chưa ghi lượng nước. Hãy ghi nước lọc ở tab Ăn uống để theo dõi mục tiêu 2–2,5 lít/ngày.');
  }
  macroInsights(14).slice(0, 2).forEach(x => add(x.lvl, x.title, x.body));
  { const es = eatStats(); if (es.n >= 3) eatInsights(es).filter(x => x.lvl !== 'good').slice(0, 1).forEach(x => add(x.lvl, x.title, x.body)); }
  if (adaptDue()) { const a = adaptive(); if (Math.abs(a.target - a.cur) >= 30) add('info', 'Đến lúc xem lại mục tiêu calo', `Đề xuất chỉnh từ ${a.cur} lên ${a.target} kcal/ngày dựa trên cân nặng và nhật ký ăn 4 tuần. Xem ở Ăn uống → Calo thích ứng.`); }
  if (purineOn()) { const pd = Object.keys(S.food).filter(k => k >= dk(now - 14 * DAY) && S.food[k].length >= 2).map(k => ({ k, v: dayPurine(k) })); if (pd.length >= 3) { const av = avgOf(pd.map(x => x.v)), over = pd.filter(x => x.v > purLimit()).length;
    add(over >= 2 || av > purLimit() ? 'warn' : 'good', 'Purin hằng ngày (ước tính)', `Trung bình ${Math.round(av)} mg/ngày trong ${pd.length} ngày có ghi, vượt mức tham khảo ${purLimit()} mg ở ${over} ngày. Số này là ước tính theo nhóm thực phẩm; hãy dùng để so sánh giữa các ngày chứ không phải số tuyệt đối.`); } }
  if (fattyLiver()) {
    const bw = S.body.filter(b => b.weight).sort((a, b) => a.date - b.date);
    if (bw.length >= 2) { const p = (bw[0].weight - bw[bw.length - 1].weight) / bw[0].weight * 100; add(p >= 5 ? 'good' : 'info', 'Gan nhiễm mỡ: tiến độ giảm cân', `Đã ${p >= 0 ? 'giảm' : 'tăng'} ${round(Math.abs(p), 1)}% cân nặng so với lần cân đầu (${bw[0].weight} → ${bw[bw.length - 1].weight} kg). Giảm 5–10% cân nặng thường cải thiện rõ gan nhiễm mỡ.`); }
    else add('info', 'Gan nhiễm mỡ: mục tiêu cân nặng', `Giảm khoảng 5–10% cân nặng (${round(lastWeight() * .05, 1)}–${round(lastWeight() * .1, 1)} kg) thường cải thiện rõ. Hãy ghi cân nặng đều để theo dõi.`);
  }

  /* 1. Tuân thủ lịch tập */
  const fullWeeks = weeksBack(5).slice(0, -1).filter(w => w >= weekStart(first)).map(w => weekStats(w).sessions);
  if (fullWeeks.length) {
    const ok = fullWeeks.filter(n => n >= P.weeklyGoal).length; kpi.adh = Math.round(ok / fullWeeks.length * 100);
    const av = round(avgOf(fullWeeks), 1);
    if (kpi.adh >= 75) add('good', 'Tập rất đều đặn', `Đạt mục tiêu ${P.weeklyGoal} buổi ở ${ok}/${fullWeeks.length} tuần gần nhất (trung bình ${av} buổi/tuần). Đều đặn là yếu tố dự báo kết quả mạnh nhất.`);
    else if (kpi.adh >= 40) add('info', 'Tuân thủ lịch ở mức trung bình', `Đạt mục tiêu ${ok}/${fullWeeks.length} tuần, trung bình ${av} buổi/tuần. Thử đặt sẵn ngày giờ cố định trong phần Nhắc lịch tập.`);
    else add('warn', 'Chưa đạt mục tiêu số buổi', `Chỉ ${ok}/${fullWeeks.length} tuần đạt ${P.weeklyGoal} buổi (trung bình ${av}). Nếu mục tiêu hiện quá cao, hạ xuống ${Math.max(2, Math.round(av) || 2)} buổi/tuần: đều đặn quan trọng hơn lý tưởng.`);
  } else if (ss.length) add('info', 'Bạn vừa bắt đầu', `Mới có ${ss.length} buổi tập. Cần hết ít nhất một tuần đầy đủ để đánh giá mức tuân thủ.`);

  /* 2. Tải tập (acute:chronic) */
  if (histDays >= 14) {
    const vol = (a, b) => ss.filter(s => s.date >= a && s.date < b).reduce((t, s) => t + s.vol, 0);
    const acute = vol(now - 7 * DAY, now + 1), chronic = vol(now - 35 * DAY, now - 7 * DAY) / Math.min(4, (histDays - 7) / 7 || 1);
    if (chronic > 0) { const r = acute / chronic, pct = Math.round((r - 1) * 100);
      if (r > 1.5) add('warn', 'Tải tập tăng quá nhanh', `7 ngày qua cao hơn trung bình các tuần trước ${pct}%. Tăng đột ngột trên khoảng 30–50% làm tăng nguy cơ đau khớp, chấn thương. Cân nhắc giữ tải tuần này hoặc làm tuần nhẹ.`);
      else if (r < 0.6) add('info', 'Tải tập giảm rõ rệt', `7 ngày qua thấp hơn trung bình các tuần trước ${Math.abs(pct)}%. Nếu không chủ ý nghỉ nhẹ, hãy kiểm tra lịch và mức mệt.`);
      else add('good', 'Tải tập tăng ổn định', `Khối lượng 7 ngày qua ${pct >= 0 ? '+' : ''}${pct}% so với trung bình các tuần trước, nằm trong vùng an toàn.`); }
  }

  /* 3. Cân đối nhóm cơ */
  const wkDiv = Math.max(1, Math.min(4, histDays / 7)), gs = {}; Object.keys(GROUPS).forEach(g => gs[g] = 0);
  ss.filter(s => s.date >= now - 28 * DAY).forEach(s => s.exs.forEach(e => { const g = exOf(e.id).g; if (g in gs) gs[g] += e.sets.length; }));
  const perWk = g => gs[g] / wkDiv;
  if (ss.length >= 3) {
    const low = Object.keys(GROUPS).filter(g => perWk(g) < GROUPS[g] * 0.6);
    if (low.length) add('warn', 'Nhóm cơ đang tập ít', `${low.map(g => `${g} (${round(perWk(g), 1)}/${GROUPS[g]} set/tuần)`).join(', ')}. Mức tối thiểu hiệu quả thường là khoảng ${GROUPS['Ngực']} set cứng mỗi tuần cho nhóm lớn và ${GROUPS['Tay sau']} cho nhóm nhỏ.`);
    else add('good', 'Phân bổ nhóm cơ cân đối', 'Mọi nhóm cơ chính đều đạt gần mức set tối thiểu mỗi tuần.');
    const push = PUSHG.reduce((t, g) => t + perWk(g), 0), pull = PULLG.reduce((t, g) => t + perWk(g), 0);
    if (push > 0 && pull < push * 0.7) add('warn', 'Lệch đẩy nhiều hơn kéo', `Tỷ lệ đẩy:kéo hiện là ${round(push / Math.max(pull, .1), 1)}:1. Nên kéo bằng hoặc nhiều hơn đẩy để bảo vệ vai và tư thế. Thêm bài kéo xô, kéo cáp, face pull.`);
  }

  /* 4. Sức mạnh theo bài */
  const lifts = {}; ss.forEach(s => s.exs.forEach(e => { const ex = exOf(e.id); if (ex.type === 'time' || !e.sets.length) return; (lifts[e.id] = lifts[e.id] || []).push({ d: s.date, v: Math.max(...e.sets.map(z => e1rm(z.w, z.r))) }); }));
  const multi = Object.entries(lifts).filter(([, l]) => l.length >= 2).map(([id, l]) => ({ id, n: l.length, pct: (l[l.length - 1].v / l[0].v - 1) * 100, l }));
  const up = multi.filter(x => x.pct > 1).sort((a, b) => b.pct - a.pct).slice(0, 3);
  { const rs = S.sessions.filter(x => x.date > now - 14 * DAY).flatMap(x => x.exs.flatMap(e => (e.sets || []).map(z => z.rpe).filter(v => v > 0))); if (rs.length >= 10) { const av = rs.reduce((p, q) => p + q, 0) / rs.length; if (av >= 9) add('warn', 'Bạn thường tập sát giới hạn', `RPE trung bình 2 tuần qua là ${round(av, 1)}. Tập quá sát giới hạn liên tục dễ gây mệt và chấn thương. Hãy giữ phần lớn set ở RPE 7–8 và chỉ đẩy sát giới hạn ở set cuối của bài chính.`); else if (av <= 6.5) add('info', 'Bạn có thể tập nặng hơn', `RPE trung bình 2 tuần qua chỉ ${round(av, 1)}. Nếu kỹ thuật tốt, thử tăng tạ hoặc reps để set cuối đạt RPE 7–8.`); } }
  plateaus().slice(0, 2).forEach(x => add('info', 'Bài đang chững lại: ' + exOf(x.id).name.replace(/ \(.*/, ''), `${x.n} buổi trong 8 tuần, 4 buổi gần nhất chưa vượt mức tốt nhất trước đó (ước tính 1RM ${x.best}). Thử: ngủ đủ và đạm đủ; đổi dải reps (ví dụ 6–8 thay 10–12) hoặc thêm 1 set; đổi biến thể; nếu mệt kéo dài thì làm tuần nhẹ.`));
  if (up.length) add('good', 'Bài đang tiến bộ nhanh', up.map(x => `${exOf(x.id).name.replace(/ \(.*/, '')} +${round(x.pct, 1)}% (${x.n} buổi)`).join('; ') + '.');
  const stall = multi.filter(x => x.n >= 4 && Math.max(...x.l.slice(-3).map(z => z.v)) <= Math.max(...x.l.slice(0, -3).map(z => z.v)) + 0.01);
  if (stall.length) add('warn', 'Bài đang chững', `${stall.map(x => exOf(x.id).name.replace(/ \(.*/, '')).join(', ')}: 3 buổi gần nhất chưa vượt đỉnh trước. Thử tăng reps trong vùng 8–12, đổi thứ tự bài, nghỉ nhẹ một tuần hoặc ăn thêm đủ calo.`);

  /* 5. Cân nặng, vòng eo */
  const wpts = S.body.filter(b => b.weight && b.date >= now - 42 * DAY).sort((a, b) => a.date - b.date);
  let wSlopeWk = null;
  if (wpts.length >= 3 && (wpts[wpts.length - 1].date - wpts[0].date) >= 7 * DAY) {
    wSlopeWk = lsSlope(wpts.map(b => ({ t: b.date / DAY, y: b.weight }))) * 7; kpi.wt = wSlopeWk;
    const cur = wpts[wpts.length - 1].weight, pct = wSlopeWk / cur * 100, rate = `${wSlopeWk > 0 ? '+' : ''}${round(wSlopeWk, 2)} kg/tuần (${round(pct, 2)}% cân nặng)`;
    let eta = '';
    if (P.goalWeight && ((gl === 'giam-mo' && wSlopeWk < -0.05 && cur > P.goalWeight) || (gl === 'tang-co' && wSlopeWk > 0.05 && cur < P.goalWeight))) eta = ` Giữ tốc độ này, bạn đạt ${P.goalWeight} kg sau khoảng ${Math.ceil(Math.abs((cur - P.goalWeight) / wSlopeWk))} tuần.`;
    if (gl === 'giam-mo') {
      if (pct < -1) add('warn', 'Giảm cân hơi nhanh', `Xu hướng ${rate}. Giảm trên 1%/tuần dễ mất cơ và tụt năng lượng: tăng nhẹ calo hoặc đạm.`);
      else if (pct <= -0.25) add('good', 'Tốc độ giảm cân hợp lý', `Xu hướng ${rate}, nằm trong vùng 0,25–1%/tuần là bền vững.${eta}`);
      else add('info', 'Cân nặng đang đi ngang', `Xu hướng ${rate}. Nếu mục tiêu là giảm mỡ, cân nhắc giảm 100–200 kcal/ngày hoặc thêm 1 buổi cardio, rồi theo dõi 2 tuần.`);
    } else if (gl === 'tang-co') {
      if (pct > 0.5) add('warn', 'Tăng cân hơi nhanh', `Xu hướng ${rate}. Trên 0,5%/tuần phần lớn là mỡ: giảm nhẹ calo dư.`);
      else if (pct >= 0.1) add('good', 'Tốc độ tăng cân hợp lý', `Xu hướng ${rate}, vùng 0,1–0,5%/tuần phù hợp để tăng cơ.${eta}`);
      else add('info', 'Cân nặng chưa tăng', `Xu hướng ${rate}. Muốn tăng cơ cần dư khoảng 200–300 kcal/ngày.`);
    } else add(Math.abs(pct) <= 0.5 ? 'good' : 'info', 'Xu hướng cân nặng (recomp)', `${rate}. Với giảm mỡ và tăng cơ đồng thời, cân đi ngang hoặc thay đổi nhẹ là bình thường, hãy theo dõi vòng eo và sức mạnh.`);
  } else add('info', 'Chưa đủ số đo cân', `Cần ít nhất 3 lần cân cách nhau từ 7 ngày để tính xu hướng (hiện ${wpts.length}). Nên cân cùng giờ mỗi sáng, 2–3 lần/tuần.`);
  bcInsights().sort((x, y) => (y.lvl === 'warn') - (x.lvl === 'warn')).slice(0, 4).forEach(x => add(x.lvl, x.title, x.body));
  const wa = S.body.filter(b => b.waist && b.date >= now - 56 * DAY).sort((a, b) => a.date - b.date);
  if (wa.length >= 2 && wa[wa.length - 1].date - wa[0].date >= 7 * DAY) {
    const d = round(wa[wa.length - 1].waist - wa[0].waist, 1);
    add(d < 0 ? 'good' : d > 1 ? 'warn' : 'info', 'Vòng eo', `Thay đổi ${d > 0 ? '+' : ''}${d} cm trong ${Math.round((wa[wa.length - 1].date - wa[0].date) / DAY)} ngày.${wSlopeWk !== null && Math.abs(wSlopeWk) < .15 && d < 0 ? ' Cân giữ nguyên nhưng eo giảm là dấu hiệu tốt của giảm mỡ, tăng cơ.' : ''}`);
  }

  /* 6. Dinh dưỡng */
  const fd = Object.keys(S.food).filter(k => k >= dk(now - 28 * DAY)).map(k => { const t = foodTotal(k); return { day: k, kc: t.k, pr: t.p }; });
  const valid = fd.filter(d => d.kc >= 800), v14 = valid.filter(d => d.day >= dk(now - 14 * DAY));
  if (v14.length >= 3) {
    const ak = avgOf(v14.map(d => d.kc)), ap = avgOf(v14.map(d => d.pr));
    kpi.kc = Math.round(v14.filter(d => Math.abs(d.kc - T.kcal) / T.kcal <= .1).length / v14.length * 100);
    kpi.pr = Math.round(v14.filter(d => d.pr >= T.protein * .9).length / v14.length * 100);
    const diff = Math.round(ak - T.kcal);
    add(Math.abs(diff) <= T.kcal * .1 ? 'good' : 'warn', 'Năng lượng so với mục tiêu', `Trung bình ${Math.round(ak)} kcal/ngày (mục tiêu ${T.kcal}), ${diff >= 0 ? 'dư' : 'thiếu'} ${Math.abs(diff)} kcal. Đạt ±10% mục tiêu ở ${kpi.kc}% số ngày (${v14.length} ngày có dữ liệu).`);
    add(ap >= T.protein * .9 ? 'good' : 'warn', 'Đạm', `Trung bình ${Math.round(ap)}g/ngày (mục tiêu ${T.protein}g), đạt ở ${kpi.pr}% số ngày.${ap < T.protein * .9 ? ' Thêm trứng, ức gà, sữa chua, đậu hũ hoặc whey vào các bữa còn thiếu.' : ''}`);
    const wk = valid.filter(d => [0, 6].includes(new Date(d.day + 'T12:00').getDay())), wd = valid.filter(d => ![0, 6].includes(new Date(d.day + 'T12:00').getDay()));
    if (wk.length >= 2 && wd.length >= 3) { const a = avgOf(wk.map(d => d.kc)), b = avgOf(wd.map(d => d.kc)), p = Math.round((a / b - 1) * 100);
      if (p >= 15) add('warn', 'Cuối tuần ăn nhiều hơn', `Thứ 7 và CN trung bình ${Math.round(a)} kcal, cao hơn ngày thường ${p}%. Đây là nguyên nhân phổ biến khiến cân đứng yên dù tuần ăn đúng.`); }
  } else add('info', 'Chưa đủ dữ liệu ăn uống', `Cần ít nhất 3 ngày ghi đủ bữa (từ 800 kcal trở lên) để đánh giá. Hiện có ${v14.length} ngày. Ngày ghi dở dang sẽ không được tính để tránh kết luận sai.`);
  const wp28 = S.body.filter(b => b.weight && b.date >= now - 28 * DAY).sort((a, b) => a.date - b.date);
  if (wp28.length >= 3 && wp28[wp28.length - 1].date - wp28[0].date >= 14 * DAY && valid.length >= 10) {
    const sl = lsSlope(wp28.map(b => ({ t: b.date / DAY, y: b.weight }))), est = Math.round(avgOf(valid.map(d => d.kc)) - sl * 7700);
    add('info', 'Mức đốt calo thực tế (ước tính)', `Từ ăn uống và cân nặng 4 tuần: khoảng ${est} kcal/ngày, so với công thức ${T.tdee}. Nếu chênh nhiều, hãy dùng số thực tế để đặt mục tiêu calo. Chính xác khi bạn ghi ăn đầy đủ.`);
  }

  /* 7. Cardio */
  const cs = S.cardio, c7 = cs.filter(c => c.date >= now - 7 * DAY), c14 = cs.filter(c => c.date >= now - 14 * DAY && c.date < now - 7 * DAY);
  const k7 = c7.reduce((t, c) => t + (c.km || 0), 0), k14 = c14.reduce((t, c) => t + (c.km || 0), 0), m28 = cs.filter(c => c.date >= now - 28 * DAY).reduce((t, c) => t + c.min, 0) / 4;
  if (k14 > 0 && k7 > k14 * 1.1) add('warn', 'Tăng quãng đường chạy nhanh', `7 ngày qua ${round(k7, 1)} km so với ${round(k14, 1)} km tuần trước (+${Math.round((k7 / k14 - 1) * 100)}%). Quy tắc an toàn là tăng không quá khoảng 10% mỗi tuần.`);
  const runs8 = cs.filter(c => c.type === 'run' && c.km >= 1 && c.min > 0 && c.date >= now - 56 * DAY).sort((a, b) => a.date - b.date);
  if (runs8.length >= 4) { const sl = lsSlope(runs8.map(c => ({ t: c.date / DAY, y: c.min / c.km }))) * 28 * 60;
    add(sl < -5 ? 'good' : 'info', 'Xu hướng pace chạy', sl < -5 ? `Pace đang nhanh dần khoảng ${Math.round(-sl)} giây/km mỗi 4 tuần (${runs8.length} buổi chạy).` : sl > 8 ? `Pace đang chậm dần khoảng ${Math.round(sl)} giây/km mỗi 4 tuần. Có thể do mệt, thời tiết nóng hoặc chạy dài hơn; hãy kiểm tra giấc ngủ và nghỉ ngơi.` : `Pace gần như ổn định (${runs8.length} buổi chạy gần đây).`); }
  if (cs.length >= 2) add(m28 >= 150 ? 'good' : 'info', 'Cardio hằng tuần', `Trung bình ${Math.round(m28)} phút/tuần trong 4 tuần. Khuyến nghị sức khoẻ chung là từ 150 phút/tuần cường độ vừa.`);

  /* Hiển thị */
  const order = { warn: 0, good: 1, info: 2 }, ic = { warn: '⚠️', good: '✅', info: '💡' };
  I.sort((a, b) => order[a.lvl] - order[b.lvl]);
  const pctTxt = v => v === null ? '—' : v + '%';
  const kp = `<div class="grid2">
    <div class="stat"><b>${pctTxt(kpi.adh)}</b><span>Tuần đạt mục tiêu buổi tập</span></div><div class="stat"><b>${pctTxt(kpi.kc)}</b><span>Ngày đạt calo (±10%)</span></div>
    <div class="stat"><b>${pctTxt(kpi.pr)}</b><span>Ngày đủ đạm (≥90%)</span></div><div class="stat"><b>${kpi.wt === null ? '—' : (kpi.wt > 0 ? '+' : '') + round(kpi.wt, 2)}</b><span>Cân nặng kg/tuần</span></div></div>`;
  const maxLift = Math.max(0, ...Object.values(lifts).map(l => l.length)), wspan = wpts.length >= 2 ? (wpts[wpts.length - 1].date - wpts[0].date) / DAY : 0;
  const need = [['Buổi tập', ss.length, 3, 'tải tập và cân đối nhóm cơ'], ['Ngày ghi ăn đủ bữa', v14.length, 3, 'đánh giá calo và đạm'], ['Lần cân', wspan >= 7 ? wpts.length : Math.min(wpts.length, 2), 3, 'xu hướng cân nặng (cách ≥7 ngày)'], ['Buổi cho một bài tập', maxLift, 4, 'phát hiện bài đang chững']].filter(n => n[1] < n[2]);
  const unlock = need.length ? `<div class="card"><b>Mở khoá thêm phân tích</b><div class="sub">Càng nhiều dữ liệu, kết luận càng đáng tin.</div>${need.map(n => `<div class="mt"><div class="row"><span class="sp">${n[0]}</span><b>${n[1]}/${n[2]}</b></div><div class="bar"><i style="width:${Math.round(n[1] / n[2] * 100)}%"></i></div><div class="sub">Mở khoá: ${n[3]}</div></div>`).join('')}</div>` : '';
  const cards = I.map(x => `<div class="ins ${x.lvl}"><b>${ic[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  // Biểu đồ
  const charts = [];
  if (ss.length >= 1) { const keys = Object.keys(GROUPS); charts.push(`<h2>Set mỗi nhóm cơ (trung bình/tuần)</h2><div class="card">${barChart(keys.map(g => ({ label: GSHORT[g] || g, v: round(perWk(g), 1), cur: perWk(g) >= GROUPS[g] })))}<div class="sub">Màu nổi bật là nhóm đã đạt mức tối thiểu (${GROUPS['Ngực']} set cho nhóm lớn, ${GROUPS['Tay sau']} cho nhóm nhỏ).</div></div>`); }
  if (wpts.length >= 2) charts.push(`<h2>Xu hướng cân nặng (6 tuần)</h2><div class="card">${lineChart(wpts.map(b => ({ x: fmtD(b.date), y: b.weight })))}</div>`);
  if (fd.length) { const days = Array.from({ length: 10 }, (_, i) => now - (9 - i) * DAY); charts.push(`<h2>Calo 10 ngày gần nhất</h2><div class="card">${barChart(days.map((t, i) => { const k = foodTotal(dk(t)).k; return { label: fmtD(t), v: Math.round(k), cur: k > 0 && Math.abs(k - T.kcal) / T.kcal <= .1 }; }))}<div class="sub">Mục tiêu ${T.kcal} kcal. Cột nổi bật là ngày nằm trong ±10%.</div></div>`); }
  if (ss.length >= 4) { const wd = [0, 0, 0, 0, 0, 0, 0]; ss.forEach(s => wd[(new Date(s.date).getDay() + 6) % 7]++); charts.push(`<h2>Bạn hay tập vào thứ mấy</h2><div class="card">${barChart(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((l, i) => ({ label: l, v: wd[i], cur: wd[i] === Math.max(...wd) })))}</div>`); }
  if (runs8.length >= 3) charts.push(`<h2>Pace chạy theo buổi (phút/km, thấp là nhanh)</h2><div class="card">${lineChart(runs8.map(c => ({ x: fmtD(c.date), y: round(c.min / c.km, 2) })))}</div>`);
  const stp = weeksBack(8).map((t, i, a) => ({ label: fmtD(t), v: cs.filter(c => c.date >= t && c.date < t + 7 * DAY).reduce((u, c) => u + stepsOf(c), 0) / 1000, cur: i === a.length - 1 }));
  if (stp.some(x => x.v > 0)) charts.push(`<h2>Bước chân ước tính mỗi tuần (nghìn bước)</h2><div class="card">${barChart(stp, 'k')}<div class="sub">Tính từ quãng đường cardio đi bộ và chạy, không gồm bước đi trong ngày.</div></div>`);
  return `<h2>Chỉ số chính</h2>${kp}${unlock}${setsCard()}<h2>Nhận định của chuyên gia</h2>${cards || '<div class="empty">Chưa có nhận định.</div>'}<div class="sub" style="margin:6px 4px">Nhận định dựa trên quy tắc phổ biến trong huấn luyện và dinh dưỡng thể thao, mang tính tham khảo, không thay thế tư vấn y tế hay huấn luyện viên.</div>${charts.join('')}`;
}

/* ---------- Purin, gợi ý "Ăn gì tiếp?", ghi nhanh ---------- */
const FMAP = () => { const n = S.customFoods.length; if (!FMAP.c || FMAP.n !== n) { FMAP.c = new Map(foodPool().map(f => [f.n, f])); FMAP.n = n; } return FMAP.c; };
const puOf = e => (e.pu != null ? e.pu : ((FMAP().get(e.n) || {}).pu || 0)) * e.q;
const PUL = ['Thấp', 'Vừa', 'Cao', 'Rất cao'], puLevel = v => v < 50 ? 0 : v < 150 ? 1 : v < 300 ? 2 : 3, PUC = ['#84CC16', '#EAB308', '#F59E0B', '#EF4444'];
const purLimit = () => S.profile.purineLimit || 400;
const purineOn = () => S.profile.purineOn !== undefined ? S.profile.purineOn : uricHigh();
const dayPurine = k => foodOf(k).reduce((t, e) => t + puOf(e), 0);
const isFav = n => (S.favs || []).includes(n);
function purineCard(k) {
  if (!purineOn()) return ''; const tot = dayPurine(k), lim = purLimit(), over = tot > lim;
  const top = foodOf(k).map(e => ({ n: e.n.replace(/ \(.*/, ''), v: puOf(e) })).filter(x => x.v >= 20).sort((a, b) => b.v - a.v).slice(0, 3);
  return `<div class="card"><div class="row"><b style="font-size:20px">🧪 ${Math.round(tot)}</b><span class="sub">/ ${lim} mg purin (ước tính)</span><span class="sp"></span><span class="sub">còn ${Math.max(0, Math.round(lim - tot))}</span></div><div class="bar"><i class="${over ? 'over' : ''}" style="width:${Math.min(100, tot / lim * 100)}%"></i></div>${top.length ? `<div class="sub">Nhiều nhất: ${top.map(x => esc(x.n) + ' ' + Math.round(x.v)).join(' · ')}</div>` : ''}${over ? '<div class="hint">Đã vượt mức purin tham khảo. Các bữa còn lại hãy chọn món ít purin: rau, trứng, sữa chua, cơm, đậu hũ.</div>' : ''}<div class="sub">Purin là ước tính theo nhóm thực phẩm, sai số có thể lớn. Mức ${lim} mg/ngày chỉ để tham khảo, bác sĩ có thể khuyên mức khác. Rượu bia, nước ngọt và đường fructose cũng ảnh hưởng acid uric.</div></div>`;
}
function recentFoods() {
  const cnt = {}, last = {}; Object.keys(S.food).filter(k => k >= dk(Date.now() - 30 * DAY)).sort().reverse().forEach(k => foodOf(k).forEach(e => { if (!FMAP().get(e.n)) return; cnt[e.n] = (cnt[e.n] || 0) + 1; if (!last[e.n]) last[e.n] = k + (e.t || ''); }));
  return Object.keys(cnt).filter(n => !isFav(n) && !(FMAP().get(n) || {}).w).sort((a, b) => cnt[b] - cnt[a] || (last[b] > last[a] ? 1 : -1)).slice(0, 8);
}
function quickRows() {
  const fv = (S.favs || []).filter(n => FMAP().get(n)), rc = recentFoods(), ch = a => a.map(n => `<button class="btn sm" data-a="addFood" data-n="${esc(n)}" style="margin:3px 3px 0 0">${esc(n)}</button>`).join('');
  return `${fv.length ? `<div class="sub">⭐ Yêu thích</div><div>${ch(fv)}</div>` : ''}${rc.length ? `<div class="sub mt">🕘 Hay ăn gần đây</div><div>${ch(rc)}</div>` : ''}${fv.length || rc.length ? '<hr style="border:0;border-top:1px solid var(--line);margin:12px 0">' : ''}`;
}
/* --- chép bữa --- */
let cpSrc = '';
const cpItems = src => foodOf(src).map((e, i) => `<label class="item" style="margin:0;font-size:14px;color:var(--ink)"><input type="checkbox" style="width:auto" data-cp="${i}" checked><div class="sp"><b>${esc(e.n)}</b><div class="sub">${e.t || '--:--'} · ${Math.round(e.k * e.q)} kcal</div></div></label>`).join('') || '<div class="empty">Ngày này chưa ghi món nào.</div>';
const copyHtml = src => `<div class="row"><h3 class="sp">Chép bữa ăn</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><label>Chép từ ngày</label><select data-in="cpday">${Array.from({ length: 14 }, (_, i) => { const k = dk(Date.now() - (i + 1) * DAY); return `<option value="${k}" ${k === src ? 'selected' : ''}>${dayLabel(k)}${foodOf(k).length ? ' (' + foodOf(k).length + ' món)' : ''}</option>`; }).join('')}</select><div id="cp-list" class="mt">${cpItems(src)}</div><button class="btn pri block mt" data-a="copyDo">Chép vào ${dayLabel(foodDay).toLowerCase()}</button>`;
/* --- mẫu bữa --- */
function tplHtml() {
  const T = S.meals || [], td = foodOf(foodDay);
  return `<div class="row"><h3 class="sp">Mẫu bữa</h3><button class="btn sm" data-a="closeModal">Đóng</button></div>${T.map(m => `<div class="item"><div class="sp"><b>${esc(m.name)}</b><div class="sub">${m.items.length} món · ${Math.round(m.items.reduce((t, e) => t + e.k * e.q, 0))} kcal · ${round(m.items.reduce((t, e) => t + e.p * e.q, 0))}g đạm</div><div class="sub">${esc(m.items.map(e => e.n.replace(/ \(.*/, '')).join(', '))}</div></div><button class="btn pri sm" data-a="tplAdd" data-id="${m.id}">Thêm</button><button class="x" data-a="tplDel" data-id="${m.id}" aria-label="Xoá">✕</button></div>`).join('') || '<div class="empty">Chưa có mẫu nào.</div>'}
  <h3 class="mt">Lưu mẫu mới</h3>${td.length ? `<div class="sub">Chọn các món của ${dayLabel(foodDay).toLowerCase()} để gộp thành một mẫu:</div>${td.map((e, i) => `<label class="item" style="margin:0;font-size:14px;color:var(--ink)"><input type="checkbox" style="width:auto" data-tp="${i}"><div class="sp"><b>${esc(e.n)}</b><div class="sub">${Math.round(e.k * e.q)} kcal</div></div></label>`).join('')}<input id="tp-name" class="mt" placeholder="Tên mẫu, ví dụ: Bữa sáng quen"><button class="btn block mt" data-a="tplSave">Lưu mẫu</button>` : '<div class="sub">Hãy ghi món vào nhật ký trước, rồi chọn các món để lưu thành mẫu.</div>'}`;
}
/* --- tạo món từ nguyên liệu --- */
let RB = null;
function rbTotals() {
  const t = { k: 0, p: 0, pu: 0, caf: 0, eth: 0, g: 0, c: 0, f: 0, su: 0 };
  RB.items.forEach(it => { const f = FMAP().get(it.n); t.g += it.g; if (!f || !f.g) return; const sc = it.g / f.g; t.k += f.k * sc; t.p += f.p * sc; t.pu += (f.pu || 0) * sc; t.c += (f.c || 0) * sc; t.f += (f.f || 0) * sc; t.su += (f.su || 0) * sc; t.caf += (f.caf || 0) * sc; t.eth += (f.eth || 0) * sc; });
  return t;
}
const rbSum = () => { const t = rbTotals(), s = Math.max(1, RB.servings || 1); return `<b>${Math.round(t.k / s)} kcal</b> · ${round(t.p / s, 1)}g đạm${purineOn() ? ` · 🧪 ${Math.round(t.pu / s)} mg purin` : ''} <span class="sub">mỗi phần (${Math.round(t.g / s)} g)</span>`; };
const rbRes = q => foodPool().filter(f => f.g && (!q || hitQ(f.n, q))).slice(0, 14).map(f => `<button class="btn sm" data-a="rbAdd" data-n="${esc(f.n)}" style="margin:3px 3px 0 0">${esc(f.n)}</button>`).join('') || '<span class="sub">Không thấy nguyên liệu này.</span>';
function rbHtml() {
  return `<div class="row"><h3 class="sp">Tạo món từ nguyên liệu</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="sub">Ghép các nguyên liệu theo gam, app tự cộng calo, đạm, purin. Hợp cho món nấu ở nhà.</div>
  <label>Tên món</label><input data-in="rbname" value="${esc(RB.name)}" placeholder="Ví dụ: Canh chua cá nhà nấu">
  <label>Chia làm mấy phần?</label><input data-in="rbserv" inputmode="decimal" value="${RB.servings}">
  <h3 class="mt">Nguyên liệu</h3>${RB.items.map((it, i) => `<div class="row" style="padding:4px 0"><span class="sp">${esc(it.n.replace(/ \(.*/, ''))}</span><input data-in="rbg" data-i="${i}" inputmode="decimal" value="${it.g}" style="width:80px"><span class="sub">g</span><button class="x" data-a="rbDel" data-i="${i}" aria-label="Xoá">✕</button></div>`).join('') || '<div class="empty">Chưa có nguyên liệu. Tìm và chạm để thêm.</div>'}
  <input data-in="rbq" class="mt" placeholder="Tìm nguyên liệu: ức gà, cơm, rau luộc..."><div id="rb-res" class="mt">${rbRes('')}</div>
  <div class="stat mt" id="rb-sum">${rbSum()}</div><button class="btn pri block mt" data-a="rbSave">Lưu thành món của tôi</button>`;
}
/* --- Ăn gì tiếp? --- */
let NX = { meal: 'auto', purine: null, fry: null, sugar: null };
const mealOfHour = h => h < 10 ? 'sáng' : h < 14 ? 'trưa' : h < 17 ? 'xế' : h < 21 ? 'tối' : 'khuya';
function nextCard() {
  const T = targets(), tt = foodTotal(dk()), rk = Math.round(T.kcal - tt.k), rp = Math.round(T.protein - tt.p);
  return `<a class="card row" href="#/next" style="display:flex"><div class="sp"><b>🍽 Ăn gì tiếp?</b><div class="sub">${rk > 0 ? `Còn ${rk} kcal, ${Math.max(0, rp)} g đạm` : 'Đã đủ năng lượng hôm nay'}${purineOn() ? ` · purin còn ${Math.max(0, Math.round(purLimit() - dayPurine(dk())))} mg` : ''}</div></div><span class="chip">Gợi ý</span></a>`;
}
function suggest() {
  const T = targets(), tt = foodTotal(dk()), h = new Date().getHours(), meal = NX.meal === 'auto' ? mealOfHour(h) : NX.meal;
  const fPur = NX.purine === null ? purineOn() : NX.purine, fFry = NX.fry === null ? fattyLiver() : NX.fry, fSug = NX.sugar === null ? !!S.profile.noSugar : NX.sugar;
  const remK = T.kcal - tt.k, remP = T.protein - tt.p, remPu = purLimit() - dayPurine(dk()), left = { sáng: 3, trưa: 2, xế: 1.4, tối: 1, khuya: 0.5 }[meal];
  let tk = Math.max(120, Math.min(850, remK / left)); if (meal === 'xế') tk = Math.min(tk, 300); if (meal === 'khuya') tk = Math.min(tk, 180);
  const tp = Math.max(0, remP / left), eaten = new Set(foodOf(dk()).map(e => e.n)), skip = /ăn kèm|thêm|nước dùng|nước lẩu|nước chấm|mỡ hành|huyết heo|bì heo|muỗng/i;
  const pool = foodPool().filter(f => !f.alc && !f.w && f.k >= 50 && f.k <= 1000 && (!f.ml || (f.sf && f.p >= 4 && !f.caf)) && !(f.caf >= 50 && h >= 14) && !skip.test(f.n)
    && !(fFry && f.fry) && !(fSug && (f.sw || (f.ml && !f.sf && f.k >= 40))) && !(fPur && f.pu != null && (puLevel(f.pu) >= 2 || f.pur || f.pu > Math.max(remPu, 60))));
  const fit = (k, p) => Math.max(0, 1 - Math.abs(k - tk) / Math.max(tk, 150)), pf = p => tp > 0 ? Math.min(1, p / tp) : 0.5;
  const score = f => { const dens = Math.min(1, (f.p / f.k * 100) / 8); let s = 0.4 * fit(f.k, f.p) + 0.4 * pf(f.p) + 0.2 * dens;
    if (f.k > remK * 1.15 + 50) s -= 0.5; if (fPur && f.pu > remPu) s -= 0.3; if (eaten.has(f.n)) s -= 0.25; if (fattyLiver() && f.f != null && f.f * 9 / f.k > 0.42) s -= 0.15; if (fSug && f.su > 12) s -= 0.3;
    s += meal === 'sáng' ? (f.snk ? 0.12 : -0.08) : (meal === 'trưa' || meal === 'tối') ? (f.snk ? -0.05 : 0.05) : meal === 'xế' ? (f.k <= 300 ? 0.1 : -0.15) : (f.k <= 200 ? 0.1 : -0.3); return s; };
  const ranked = pool.map(f => ({ f, s: score(f) })).sort((a, b) => b.s - a.s), per = {}, list = [];
  for (const r of ranked) { const w = r.f.n.split(/[\s,(]/)[0]; per[w] = (per[w] || 0) + 1; if (per[w] <= 2) list.push(r); if (list.length >= 8) break; }
  const sides = pool.filter(f => f.k <= 200 && /rau|canh|salad|trứng gà luộc|sữa chua|đậu hũ|chuối|táo|cam|ổi|dưa|thanh long|xoài/i.test(f.n)), combos = [];
  list.slice(0, 8).forEach(a => sides.forEach(b => { if (a.f.n === b.n) return; const k = a.f.k + b.k, p = a.f.p + b.p; if (k > remK * 1.15 + 50 || k > 1000) return; const pu = (a.f.pu || 0) + (b.pu || 0); if (fPur && pu > Math.max(remPu, 80)) return; combos.push({ a: a.f, b, k, p, pu, s: 0.5 * fit(k, p) + 0.5 * pf(p) }); }));
  combos.sort((x, y) => y.s - x.s); const cb = [], seen = new Set(); for (const c of combos) { const key = c.a.n.split(/[\s,(]/)[0] + '|' + c.b.n.split(/[\s,(]/)[0]; if (seen.has(key)) continue; seen.add(key); cb.push(c); if (cb.length >= 3) break; }
  return { T, tt, meal, remK, remP, remPu, tk, tp, list, combos: cb, fPur, fFry, fSug };
}
function vNext() {
  foodDay = dk(); const R = suggest(), pi = f => purineOn() && f.pu != null ? `<span class="chip" style="background:color-mix(in srgb,${PUC[puLevel(f.pu)]} 22%,var(--card))">🧪 ${f.pu} mg</span>` : '';
  const reason = f => [f.p >= R.tp * 0.8 && R.tp > 0 ? 'đạm tốt cho bữa này' : '', f.pu != null && puLevel(f.pu) === 0 ? 'ít purin' : '', f.p / f.k * 100 >= 8 ? 'đạm cao so với calo' : '', f.k <= R.tk * 1.1 && f.k >= R.tk * 0.6 ? 'vừa lượng calo' : ''].filter(Boolean).slice(0, 3).join(' · ');
  const tg = (k, on, lb) => `<button class="btn sm ${on ? 'on' : ''}" data-a="nxTog" data-k="${k}">${on ? '✓ ' : ''}${lb}</button>`;
  const meals = [['auto', 'Tự động'], ['sáng', 'Sáng'], ['trưa', 'Trưa'], ['xế', 'Xế'], ['tối', 'Tối'], ['khuya', 'Ăn nhẹ khuya']];
  const low = R.remK < 100;
  return `${head('Ăn gì tiếp?', '#/food')}<div class="card"><div class="grid2"><div class="stat"><b>${Math.round(R.remK)}</b><span>kcal còn lại</span></div><div class="stat"><b>${Math.round(R.remP)}g</b><span>đạm còn lại</span></div></div>${purineOn() ? `<div class="sub mt">🧪 Purin còn khoảng ${Math.max(0, Math.round(R.remPu))} mg</div>` : ''}<div class="sub mt">Gợi ý cho bữa <b>${R.meal}</b>: khoảng ${Math.round(R.tk)} kcal và ${Math.round(R.tp)}g đạm.</div></div>
  <div class="tabs">${meals.map(m => `<button class="btn sm ${NX.meal === m[0] ? 'on' : ''}" data-a="nxMeal" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
  <div class="sub">Bộ lọc theo sức khoẻ của bạn:</div><div class="tabs">${tg('purine', R.fPur, 'Ít purin')}${tg('fry', R.fFry, 'Không chiên')}${tg('sugar', R.fSug, 'Không đường')}<button class="btn sm on" disabled>✓ Không rượu bia</button></div>
  ${low ? `<div class="hint">Bạn gần đủ năng lượng hôm nay. Nếu còn đói, chọn món ít calo nhiều đạm dưới đây.</div>` : ''}
  <h2>Món gợi ý</h2>${R.list.map(r => `<div class="card"><div class="row"><div class="sp"><b>${esc(r.f.n)}</b><div class="sub">${Math.round(r.f.k)} kcal · ${r.f.p}g đạm${r.f.f != null ? ' · béo ' + Math.round(r.f.f) + 'g' : ''}</div>${reason(r.f) ? `<div class="sub">${esc(reason(r.f))}</div>` : ''}</div>${pi(r.f)}<button class="btn pri sm" data-a="addFood" data-n="${esc(r.f.n)}">Thêm</button></div></div>`).join('') || '<div class="empty">Không có món phù hợp với bộ lọc hiện tại. Thử tắt bớt bộ lọc.</div>'}
  ${R.combos.length ? `<h2>Ghép hai món</h2>${R.combos.map(c => `<div class="card"><div class="row"><div class="sp"><b>${esc(c.a.n.replace(/ \(.*/, ''))} + ${esc(c.b.n.replace(/ \(.*/, ''))}</b><div class="sub">${Math.round(c.k)} kcal · ${round(c.p, 1)}g đạm${purineOn() ? ' · 🧪 ' + Math.round(c.pu) + ' mg' : ''}</div></div><button class="btn pri sm" data-a="nxBoth" data-a1="${esc(c.a.n)}" data-b1="${esc(c.b.n)}">Thêm cả hai</button></div></div>`).join('')}` : ''}
  <div class="sub mt">Gợi ý dựa trên phần còn lại của ngày và hồ sơ sức khoẻ của bạn, chỉ mang tính tham khảo. Số purin và calo là ước tính.</div>`;
}

/* ---------- Tinh bột, chất béo, đường ---------- */
const macOf = (e, key) => { const f = FMAP().get(e.n) || {}; let v = e[key] != null ? e[key] : f[key]; if (v == null) { const R = Math.max(0, e.k - 4 * e.p); v = key === 'c' ? R * 0.6 / 4 : key === 'f' ? R * 0.4 / 9 : R * 0.6 / 4 * 0.1; } return v * e.q; };
const dayMac = k => foodOf(k).reduce((t, e) => ({ c: t.c + macOf(e, 'c'), f: t.f + macOf(e, 'f'), su: t.su + macOf(e, 'su') }), { c: 0, f: 0, su: 0 });
/* Biểu tượng món ăn (emoji, nhận theo tên) và biểu đồ vòng đạm, bột, béo */
const FIC = (() => { const R = [
  ['probi|yakult|sữa chua uống', '🥛'], ['burger|hamburger', '🍔'], ['pizza', '🍕'],
  ['sài gòn export|halida|sài gòn special|tiger|heineken|larue|333|budweiser|huda|bivina|sapporo|corona|bia|beer', '🍺'], ['rượu vang|champagne', '🍷'], ['rượu|vodka|whisky|cocktail|soju|sake', '🥃'],
  ['trà sữa', '🧋'], ['americano|latte|espresso|bạc xỉu|cà phê|cafe|coffee|espresso|cappuccino|latte|milo|ovaltine', '☕'], ['trà|matcha', '🍵'],
  ['nước ngọt|coca|pepsi|7 ?up|sprite|fanta|soda|bò húc|red ?bull|sting|có gas|nước tăng lực', '🥤'], ['nước ép|nước râu|sinh tố|smoothie|nước mía|nước dừa|nước cam|nước chanh|nước gừng|nước sấu', '🧃'], ['nước lọc|nước suối|nước khoáng', '💧'],
  ['whey|casein|bcaa|protein|bột đạm|creatine', '💪'],
  ['chè|sương sa|rau câu|thạch|flan|pudding|bánh flan', '🍮'], ['kem', '🍨'], ['sữa chua|yaourt|yogurt|phô mai|cottage|sữa', '🥛'],
  ['trứng ốp la|trứng chiên|trứng rán|trứng ốp|trứng đúc', '🍳'], ['trứng', '🥚'],
  ['canh|lẩu|súp|cháo|hầm', '🍲'], ['phở|bún|hủ tiếu|mì|miến|bánh canh|bánh đa|nui|spaghetti|pasta', '🍜'],
  ['cơm|xôi', '🍚'], ['bánh mì|sandwich|croissant|bánh sừng bò', '🥖'], ['bánh xèo|bánh khọt|bánh khoái|bánh căn', '🥞'], ['bánh bao|há cảo|hoành thánh|sủi cảo|chả giò|nem rán|bánh gối', '🥟'],
  ['bánh cuốn|gỏi cuốn|bì cuốn|nem cuốn|phở cuốn|cuốn|bánh tráng', '🌯'], ['bánh đúc|bánh tét|bánh chưng|bánh ít|bánh dày|bánh giò|bánh bột lọc|bánh nậm|bánh bèo|bánh rán|bánh ram|bánh trôi|bánh gai|bánh pía|bánh quy|bánh táo', '🍙'], ['yến mạch|granola|ngũ cốc|oat', '🥣'], ['taco', '🌮'], ['gạo', '🍚'], ['tép', '🦐'], ['mật ong', '🍯'],
  ['tôm', '🦐'], ['cua|ghẹ', '🦀'], ['mực|bạch tuộc', '🦑'], ['ốc|sò|nghêu|ngao|hàu', '🐚'], ['dưa món|củ kiệu|dưa chua|kim chi', '🥒'], ['cá|lươn|hải sản|ếch|tuna', '🐟'],
  ['xúc xích|hot ?dog', '🌭'], ['bò|steak|nạm|gân', '🥩'], ['gà|vịt|ngan|ức|đùi|cánh|chân gà|chicken|nugget', '🍗'], ['heo|thịt|sườn|giò|ba chỉ|ba rọi|xá xíu|lạp xưởng|chả|nem|dồi|tai|lòng|pate|ruốc|chà bông|dăm bông', '🍖'],
  ['bơ đậu phộng|đậu phộng|lạc|hạnh nhân|óc chó|hạt|điều', '🥜'],
  ['đậu hũ|đậu phụ|tàu hũ', '🧈'], ['nấm', '🍄'],
  ['khoai tây chiên|khoai chiên|snack|bim bim', '🍟'], ['bắp cải|salad|xà lách|rau|cải|bí|mướp|bầu|măng|đọt|đậu bắp|đậu que|su su|su hào|củ cải|giá|hoa|nộm|gỏi|đồ chua|dưa muối|dưa chua', '🥬'],
  ['khoai lang', '🍠'], ['khoai|sắn', '🥔'], ['bắp|ngô', '🌽'],
  ['bông cải|súp lơ', '🥦'], ['cà chua', '🍅'], ['cà tím', '🍆'], ['cà rốt', '🥕'], ['dưa leo|dưa chuột', '🥒'], ['ớt', '🌶️'],
  ['sơ ri|roi|mận|mãng cầu|na', '🍒'], ['chuối', '🍌'], ['táo', '🍎'], ['cam|quýt|bưởi', '🍊'], ['chanh', '🍋'], ['dưa hấu', '🍉'], ['dưa lưới|đu đủ', '🍈'], ['nho', '🍇'], ['dâu|việt quất|cherry', '🍓'], ['xoài', '🥭'], ['thơm|dứa', '🍍'], ['đào', '🍑'], ['lê|ổi', '🍐'], ['kiwi', '🥝'], ['bơ trái|quả bơ|bơ', '🥑'], ['dừa', '🥥'], ['mít|sầu riêng|nhãn|vải|chôm chôm|măng cụt|thanh long|trái cây|hoa quả|vú sữa', '🍇'],
  ['bánh|kẹo|socola|chocolate|oreo|donut|thanh protein', '🍪'],
  ['meal prep|hộp cơm', '🍱']];
  return R.map(([p, e]) => [new RegExp('(?<![\\p{L}])(' + p + ')(?![\\p{L}])', 'iu'), e]); })();
const foodIc = n => { if (/\+/.test(n) && /\bly\b/i.test(n)) return '🧃'; const m = FIC.find(x => x[0].test(n)); return m ? m[1] : '🍽'; };
function macroDonut(k) {
  const ft = foodTotal(k); if (!ft.k) return '';
  const m = dayMac(k), P = ft.p, C = m.c, F = m.f, E = [['Chất béo', F, F * 9, '#5B8DEF'], ['Tinh bột', C, C * 4, '#A78BFA'], ['Đạm', P, P * 4, '#F5A524']], sum = Math.max(1, E.reduce((t, e) => t + e[2], 0)), R = 52, CC = 2 * Math.PI * R; let off = 0;
  const arcs = E.map(e => { const len = e[2] / sum * CC, a = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${e[3]}" stroke-width="18" stroke-dasharray="${len.toFixed(1)} ${(CC - len).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 70 70)"/>`; off += len; return a; }).join('');
  return `<div class="card"><div class="row" style="gap:14px;align-items:center"><svg viewBox="0 0 140 140" width="132" height="132" role="img" aria-label="Biểu đồ đạm, tinh bột, chất béo"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--line)" stroke-width="18"/>${arcs}<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">${Math.round(ft.k)}</text><text x="70" y="86" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">kcal</text></svg><div class="sp">${E.map(e => `<div class="row" style="gap:8px;margin:5px 0"><i style="width:10px;height:10px;border-radius:3px;background:${e[3]};display:inline-block"></i><span class="sp">${e[0]}</span><b>${round(e[1], 1)}g</b><span class="sub" style="min-width:38px;text-align:right">${Math.round(e[2] / sum * 100)}%</span></div>`).join('')}</div></div><div class="sub mt">Tỉ lệ theo năng lượng (đạm và tinh bột 4 kcal/g, béo 9 kcal/g). Mục tiêu đạm hôm nay: ${targets().protein}g.</div></div>`;
}
function macroCard(k) {
  const m = dayMac(k), t = targets(), ft = foodTotal(k), kc = Math.max(1, ft.k);
  const row = (lb, v, tg) => `<div><div class="sub">${lb}</div><b>${Math.round(v)}g</b><span class="sub"> / ${tg}g</span><div class="bar"><i class="${v > tg * 1.1 ? 'over' : ''}" style="width:${Math.min(100, v / tg * 100)}%"></i></div></div>`;
  return `<div class="card"><div class="grid3">${row('Tinh bột', m.c, t.carb)}${row('Chất béo', m.f, t.fat)}${row('Đường', m.su, t.sugar)}</div><div class="sub mt">Cơ cấu năng lượng: đạm ${Math.round(ft.p * 4 / kc * 100)}% · tinh bột ${Math.round(m.c * 4 / kc * 100)}% · béo ${Math.round(m.f * 9 / kc * 100)}%. Số ước tính, sai số khoảng ±30%. Đường là tổng đường (gồm cả đường tự nhiên); mốc ${t.sugar}g chỉ để tham khảo.</div></div>`;
}
function macroInsights(days = 14) {
  const I = [], T = targets(), ds = Object.keys(S.food).filter(k => k >= dk(Date.now() - days * DAY) && foodTotal(k).k >= 800); if (ds.length < 3) return I;
  const rows = ds.map(k => { const m = dayMac(k), t = foodTotal(k); return { k, c: m.c, f: m.f, su: m.su, fp: m.f * 9 / t.k * 100, cp: m.c * 4 / t.k * 100 }; }), A = avgOf, fp = A(rows.map(r => r.fp)), cp = A(rows.map(r => r.cp)), su = A(rows.map(r => r.su)), suOver = rows.filter(r => r.su > T.sugar).length;
  if (fp > 35) I.push({ lvl: fattyLiver() ? 'warn' : 'info', title: 'Chất béo hơi cao', body: `Chất béo chiếm khoảng ${Math.round(fp)}% năng lượng (mốc thường dùng 25–30%).${fattyLiver() ? ' Với gan nhiễm mỡ, hãy bớt đồ chiên, mỡ, da, nước béo và ưu tiên hấp, luộc, nướng ít dầu.' : ''}`.trim() });
  else I.push({ lvl: 'good', title: 'Chất béo trong mức vừa phải', body: `Chất béo chiếm khoảng ${Math.round(fp)}% năng lượng, tinh bột khoảng ${Math.round(cp)}%.` });
  if (su > T.sugar || suOver >= 3) I.push({ lvl: 'warn', title: 'Đường hơi nhiều', body: `Tổng đường trung bình ${Math.round(su)}g/ngày, vượt mốc tham khảo ${T.sugar}g ở ${suOver} ngày. Đồ uống ngọt, nước ép và bánh ngọt thường là nguồn chính; nước ép trái cây cũng chứa nhiều fructose, không tốt cho acid uric.` });
  else I.push({ lvl: 'good', title: 'Đường trong mức thấp', body: `Tổng đường trung bình ${Math.round(su)}g/ngày, dưới mốc ${T.sugar}g.` });
  if (cp > 60) I.push({ lvl: 'info', title: 'Tinh bột chiếm phần lớn', body: `Tinh bột khoảng ${Math.round(cp)}% năng lượng. Bớt cơm, bún, bánh mì bằng cách thêm rau và đạm có thể giúp ổn định cân nặng và mỡ gan.` });
  return I;
}

/* ---------- Mục tiêu calo thích ứng hằng tuần ---------- */
function adaptive() {
  const now = Date.now(), P = S.profile, out = { ok: false, reason: '' };
  const wp = S.body.filter(b => b.weight && b.date >= now - 28 * DAY).sort((a, b) => a.date - b.date);
  const days = Object.keys(S.food).filter(k => k >= dk(now - 28 * DAY)).map(k => foodTotal(k).k).filter(v => v >= 800);
  out.wpN = wp.length; out.days = days.length;
  if (wp.length < 3 || wp[wp.length - 1].date - wp[0].date < 14 * DAY) { out.reason = `Cần ít nhất 3 lần cân cách nhau từ 14 ngày (hiện có ${wp.length} lần).`; return out; }
  if (days.length < 10) { out.reason = `Cần ít nhất 10 ngày ghi ăn đủ bữa (từ 800 kcal) trong 28 ngày gần nhất (hiện có ${days.length} ngày).`; return out; }
  const slopeDay = lsSlope(wp.map(b => ({ t: b.date / DAY, y: b.weight }))), avgIn = avgOf(days), tdee = avgIn - slopeDay * 7700, w = wp[wp.length - 1].weight, T = targets();
  const adj = P.goal === 'giam-mo' ? -Math.round(0.005 * w * 7700 / 7 / 10) * 10 : P.goal === 'tang-co' ? 250 : -150;
  const floor = Math.round(Math.max(T.bmr, P.sex === 'f' ? 1200 : 1500) / 10) * 10, proposal = Math.max(floor, Math.round((tdee + adj) / 10) * 10), cur = T.kcal;
  return { ok: true, slopeWk: slopeDay * 7, rate: slopeDay * 7 / w * 100, avgIn, tdee, adj, floor, proposal, target: Math.max(cur - 200, Math.min(cur + 200, proposal)), cur, wpN: wp.length, days: days.length, w };
}
function adaptDue() { const a = adaptive(); if (!a.ok) return false; const l = (S.adapt || [])[S.adapt.length - 1]; return !l || Date.now() - l.date >= 7 * DAY; }
function adaptBanner() {
  if (!adaptDue()) return ''; const a = adaptive(); if (Math.abs(a.target - a.cur) < 30) return '';
  return `<div class="banner row"><div class="sp"><b>🎯 Đề xuất chỉnh calo tuần này</b><div class="sub">Mục tiêu ${a.cur} → ${a.target} kcal/ngày dựa trên cân nặng và nhật ký ăn của bạn.</div></div><a class="btn pri sm" href="#/adapt">Xem</a></div>`;
}
function vAdapt() {
  const a = adaptive(), T = targets(), P = S.profile, hist = [...(S.adapt || [])].reverse().slice(0, 8);
  const goalTxt = { 'giam-mo': 'giảm mỡ (khoảng 0,5% cân nặng mỗi tuần)', 'tang-co': 'tăng cơ (dư khoảng 250 kcal)', recomp: 'săn chắc, giữ cân (thâm hụt nhẹ 150 kcal)' }[P.goal];
  const rdn = rapidDrop() ? `<div class="warn"><b>⚠️ Cân vừa giảm nhanh ${round(-rapidDrop().dW, 1)} kg trong ${rapidDrop().days} ngày</b><div class="sub">Phần lớn là nước, có thể làm đề xuất bị lệch. Hãy dựa vào xu hướng qua vài tuần, đừng dựa vào một lần cân.</div></div>` : '';
  let body;
  if (!a.ok) body = `<div class="card"><div class="empty">${esc(a.reason)}</div><div class="sub">Mục tiêu calo thích ứng cần cả cân nặng và nhật ký ăn đủ dài để tính mức đốt calo thực tế của bạn.</div></div>`;
  else {
    const diff = a.target - a.cur, st = a.rate < -1 ? 'Cân giảm hơi nhanh (trên 1%/tuần): nên nâng calo.' : a.rate > 0.5 && P.goal === 'giam-mo' ? 'Cân đang tăng dù mục tiêu giảm mỡ: cần giảm calo.' : 'Xu hướng cân phù hợp với mục tiêu.';
    body = `<div class="card"><div class="grid2"><div class="stat"><b>${a.cur}</b><span>Mục tiêu hiện tại (kcal)</span></div><div class="stat"><b>${a.target}</b><span>Đề xuất tuần này (kcal)</span></div></div>
    <div class="hint">${diff === 0 ? 'Giữ nguyên mục tiêu hiện tại.' : (diff > 0 ? 'Tăng ' : 'Giảm ') + Math.abs(diff) + ' kcal/ngày so với hiện tại.'}${a.proposal !== a.target ? ` Mức lý tưởng ${a.proposal} kcal, app chỉ chỉnh tối đa 200 kcal mỗi lần để an toàn.` : ''}</div>
    <h3 class="mt">Cách tính</h3><div class="sub">• Cân nặng ${a.wpN} lần đo trong 28 ngày: xu hướng <b>${a.slopeWk >= 0 ? '+' : ''}${round(a.slopeWk, 2)} kg/tuần</b> (${round(a.rate, 2)}%/tuần). ${esc(st)}<br>• Bạn ăn trung bình <b>${Math.round(a.avgIn)} kcal/ngày</b> (${a.days} ngày có ghi đủ).<br>• Mức đốt calo thực tế ước tính = lượng ăn − thay đổi cân × 7.700 kcal/kg ≈ <b>${Math.round(a.tdee)} kcal/ngày</b> (công thức theo hồ sơ cho ${T.tdee}).<br>• Mục tiêu: ${esc(goalTxt)}, tức ${a.adj > 0 ? '+' : ''}${a.adj} kcal so với mức đốt calo. Không thấp hơn ${a.floor} kcal.</div>
    <div class="grid2 mt"><button class="btn pri" data-a="adaptApply">${P.adaptOn ? 'Áp dụng ' + a.target + ' kcal' : 'Bật và áp dụng ' + a.target + ' kcal'}</button><button class="btn" data-a="adaptKeep">Giữ nguyên</button></div></div>`;
  }
  return `${head('Calo thích ứng', '#/food')}<div class="sub">Mỗi tuần app so sánh những gì bạn ăn với xu hướng cân nặng để tìm mức đốt calo thực tế, rồi đề xuất điều chỉnh mục tiêu, giống cách các app như MacroFactor làm.</div>${rdn}${body}
  <h2>Trạng thái</h2><div class="card"><div class="row"><span class="sp">${P.adaptOn ? '🟢 Đang dùng mục tiêu thích ứng: <b>' + P.kcalTarget + ' kcal</b>' : '⚪ Đang dùng mục tiêu theo công thức: <b>' + T.kcal + ' kcal</b>'}</span>${P.adaptOn ? '<button class="btn sm" data-a="adaptOff">Tắt</button>' : ''}</div></div>
  <h2>Lịch sử điều chỉnh</h2><div class="card">${hist.map(h => `<div class="item"><div class="sp"><b>${fmtD(h.date)}</b> <span class="sub">${h.applied ? 'Đã áp dụng' : 'Giữ nguyên'}</span><div class="sub">${h.cur} → ${h.target} kcal · mức đốt calo ước tính ${h.tdee}</div></div></div>`).join('') || '<div class="empty">Chưa có điều chỉnh nào.</div>'}</div>
  <div class="sub mt">Kết quả chỉ chính xác khi bạn ghi ăn đầy đủ và cân đều. Cân nặng dao động theo nước nên app dùng xu hướng 4 tuần. Đây là ước tính tham khảo, không thay thế tư vấn của chuyên gia dinh dưỡng.</div>`;
}

/* ---------- Cửa sổ ăn ---------- */
function eatDays(n = 14) {
  const out = []; for (let i = n; i >= 0; i--) { const k = dk(Date.now() - i * DAY), L = foodOf(k).filter(e => e.t && e.k * e.q >= 40); if (!L.length) continue; const ms = L.map(e => hm(e.t)); out.push({ k, first: Math.min(...ms), last: Math.max(...ms), win: Math.max(...ms) - Math.min(...ms), kc: L.reduce((t, e) => t + e.k * e.q, 0), late: L.filter(e => hm(e.t) >= 1200).reduce((t, e) => t + e.k * e.q, 0), n: L.length }); }
  return out;
}
function eatStats() {
  const D = eatDays(14).filter(d => d.n >= 2); if (D.length < 3) return { D, n: D.length };
  const fasts = []; D.forEach((d, i) => { if (i && dk(new Date(d.k + 'T12:00').getTime() - DAY) === D[i - 1].k) fasts.push((1440 - D[i - 1].last + d.first) / 60); });
  const kcT = D.reduce((t, d) => t + d.kc, 0);
  return { D, n: D.length, first: avgOf(D.map(d => d.first)), last: avgOf(D.map(d => d.last)), win: avgOf(D.map(d => d.win)) / 60, fast: fasts.length ? avgOf(fasts) : 0, lateShare: kcT ? D.reduce((t, d) => t + d.late, 0) / kcT * 100 : 0, lateDays: D.filter(d => d.late > 150).length };
}
function eatInsights(st) {
  const I = []; if (st.n < 3) return [{ lvl: 'info', title: 'Chưa đủ dữ liệu giờ ăn', body: `Cần ghi giờ ăn trong ít nhất 3 ngày (có từ 2 bữa trở lên). Hiện có ${st.n} ngày.` }];
  if (st.win > 12.5) I.push({ lvl: 'warn', title: 'Cửa sổ ăn khá dài', body: `Bạn ăn trải trong khoảng ${round(st.win, 1)} giờ mỗi ngày (từ ${hmStr(st.first)} đến ${hmStr(st.last)}). Gom bữa ăn trong 10–12 giờ giúp dễ kiểm soát calo, ăn khuya ít hơn và ngủ tốt hơn.` });
  else if (st.win >= 7) I.push({ lvl: 'good', title: 'Cửa sổ ăn gọn', body: `Bạn ăn trong khoảng ${round(st.win, 1)} giờ mỗi ngày (${hmStr(st.first)} đến ${hmStr(st.last)}).` });
  if (st.win < 6 && st.n >= 5) I.push({ lvl: 'info', title: 'Cửa sổ ăn rất ngắn', body: `Chỉ khoảng ${round(st.win, 1)} giờ. Nếu không chủ ý nhịn ăn gián đoạn, hãy kiểm tra có bỏ bữa hay ghi thiếu không. Ghi đủ các bữa để phân tích đúng.` });
  if (st.lateShare >= 20) I.push({ lvl: 'warn', title: 'Ăn khuya', body: `${Math.round(st.lateShare)}% năng lượng sau 20h (${st.lateDays} ngày có hơn 150 kcal). Ăn muộn thường làm tăng calo thừa và ảnh hưởng giấc ngủ, mỡ gan.` });
  if (st.fast) { if (st.fast < 10) I.push({ lvl: 'info', title: 'Nhịn qua đêm hơi ngắn', body: `Khoảng cách từ bữa cuối đến bữa đầu hôm sau trung bình ${round(st.fast, 1)} giờ. Mốc 11–13 giờ thường dễ duy trì.` }); else if (st.fast > 15 && uricHigh()) I.push({ lvl: 'warn', title: 'Nhịn đói qua đêm dài', body: `Trung bình ${round(st.fast, 1)} giờ. Với acid uric cao, nhịn ăn kéo dài có thể làm acid uric tăng tạm thời; nên giữ khoảng 12–14 giờ và uống đủ nước.` }); else I.push({ lvl: 'good', title: 'Khoảng nhịn qua đêm hợp lý', body: `Trung bình ${round(st.fast, 1)} giờ giữa bữa cuối và bữa đầu hôm sau.` }); }
  return I;
}
function vWindow() {
  const st = eatStats(), t = eatDays(0)[0], by = S.profile.lastMealBy || '20:00', now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
  const today = t ? `Bữa đầu ${hmStr(t.first)}, bữa cuối ${hmStr(t.last)}${t.n > 1 ? ` (cửa sổ ${round(t.win / 60, 1)} giờ)` : ''}. ${nm > t.last ? `Đã ${round((nm - t.last) / 60, 1)} giờ từ bữa cuối.` : ''}` : 'Hôm nay chưa ghi món có giờ.';
  const left = hm(by) - nm, cd = left > 0 ? `Còn ${Math.floor(left / 60)} giờ ${left % 60} phút đến giờ ăn xong mục tiêu (${by}).` : `Đã qua giờ ăn xong mục tiêu (${by}).`;
  const ins = eatInsights(st).map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '💡' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  const kp = st.n >= 3 ? `<div class="grid2"><div class="stat"><b>${round(st.win, 1)}g</b><span>Cửa sổ ăn TB</span></div><div class="stat"><b>${hmStr(st.first)}</b><span>Bữa đầu TB</span></div><div class="stat"><b>${hmStr(st.last)}</b><span>Bữa cuối TB</span></div><div class="stat"><b>${st.fast ? round(st.fast, 1) + 'g' : '—'}</b><span>Nhịn qua đêm TB</span></div></div>` : '';
  const D = st.D || [];
  return `${head('Cửa sổ ăn', '#/food')}<div class="card"><b>Hôm nay</b><div class="sub mt">${esc(today)}</div><div class="hint">${esc(cd)}</div></div>${kp}
  ${D.length >= 2 ? `<h2>Cửa sổ ăn mỗi ngày (giờ)</h2><div class="card">${barChart(D.slice(-14).map(d => ({ label: fmtD(new Date(d.k + 'T12:00').getTime()), v: round(d.win / 60, 1), cur: d.win / 60 <= 12 })))}<div class="sub">Cột nổi bật là ngày gọn trong 12 giờ.</div></div><h2>Giờ bữa cuối mỗi ngày</h2><div class="card">${lineChart(D.slice(-14).map(d => ({ x: fmtD(new Date(d.k + 'T12:00').getTime()), y: round(d.last / 60, 2) })))}</div>` : ''}
  <h2>Nhận định</h2>${ins}<h2>Mục tiêu</h2><div class="card"><label>Ăn xong bữa cuối trước (giờ)</label><input type="time" data-in="lmb" value="${esc(by)}"><div class="sub mt">Ăn xong sớm 2–3 giờ trước khi ngủ giúp ngủ ngon và dễ kiểm soát calo. Không nên nhịn ăn kéo dài khi acid uric cao.</div></div>
  <div class="sub mt">Dựa trên giờ bạn ghi cho từng món (chỉ tính món từ 40 kcal). Ghi giờ ăn đủ để phân tích chính xác.</div>`;
}

/* ---------- Báo cáo gửi bác sĩ ---------- */
let DR = { weeks: 4, gout: true, labs: true, body: true, food: true, move: true, sleep: true, notes: true };
function drData(weeks) {
  const now = Date.now(), from = now - weeks * 7 * DAY, keys = Object.keys(S.food).filter(k => k >= dk(from)), valid = keys.filter(k => foodTotal(k).k >= 800), A = avgOf;
  const nut = valid.length ? { n: valid.length, kcal: A(valid.map(k => foodTotal(k).k)), pro: A(valid.map(k => foodTotal(k).p)), c: A(valid.map(k => dayMac(k).c)), f: A(valid.map(k => dayMac(k).f)), su: A(valid.map(k => dayMac(k).su)), pu: A(valid.map(dayPurine)), puOver: valid.filter(k => dayPurine(k) > purLimit()).length } : null;
  const agg = {}; keys.forEach(k => foodOf(k).forEach(e => { const v = puOf(e), nm = e.n.replace(/ \(.*/, ''); if (v > 0) agg[nm] = (agg[nm] || 0) + v; }));
  const days = Array.from({ length: weeks * 7 }, (_, i) => dk(now - i * DAY)), ss = S.sessions.filter(x => x.date >= from), cs = S.cardio.filter(c => c.date >= from), cafD = days.map(k => subDay(k).caf).filter(v => v > 0), wd = days.map(k => S.water[k] || 0).filter(v => v > 0), sl = S.sleep.filter(x => x.wake >= from), units = days.reduce((t, k) => t + subDay(k).units, 0);
  return { from, weeks, nut, topPu: Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 5), sessWk: ss.length / weeks, cardioMin: cs.reduce((t, c) => t + c.min, 0) / weeks, kmWk: cs.reduce((t, c) => t + (c.km || 0), 0) / weeks, unitsWk: units / weeks, cafAvg: cafD.length ? A(cafD) : 0, waterAvg: wd.length ? A(wd) : 0, sleepN: sl.length, sleepAvg: sl.length ? A(sl.map(slDur)) : 0, sleepShort: sl.filter(x => slDur(x) < 6).length };
}
function drQuestions() {
  const q = [], ul = hLatest('uric'), vs = latestBc('visc');
  if (uricHigh()) q.push(`Acid uric ${round(ul.v, 2)} mg/dL (${fmtD(ul.date)}): khi nào nên xét nghiệm lại, và có cần dùng thuốc hạ acid uric không? Chế độ ăn và lượng nước hiện tại đã phù hợp chưa?`);
  if (fattyLiver()) q.push('Gan nhiễm mỡ: mục tiêu giảm cân bao nhiêu và trong bao lâu? Khi nào nên siêu âm và xét nghiệm men gan lại? Cường độ tập luyện nào là phù hợp?');
  if (vs && classify('visc', vs.v) && classify('visc', vs.v).idx >= 1) q.push(`Mỡ nội tạng ${vs.v} (cao): cần chú ý gì thêm ngoài giảm cân và tập luyện?`);
  const miss = [['ldl', 'LDL'], ['hdl', 'HDL'], ['hba1c', 'HbA1c'], ['sbp', 'huyết áp']].filter(m => !hLatest(m[0])).map(m => m[1]); if (miss.length) q.push(`Có cần bổ sung xét nghiệm hoặc đo: ${miss.join(', ')} không?`);
  const f12 = flaresIn(365).length, fxm = medId(/febuxostat/i), mbm = medId(/mobic|meloxicam/i);
  if (f12) q.push(`Tôi có ${f12} cơn gút trong 12 tháng qua: mục tiêu acid uric của tôi là bao nhiêu và liều thuốc hạ acid uric hiện tại đã phù hợp chưa?`);
  if ((fxm && medDays(fxm, 90)) || (mbm && medDays(mbm, 90))) q.push('Với Febuxostat và Mobic: cần xét nghiệm men gan, chức năng thận bao lâu một lần? Dùng Mobic bao nhiêu ngày mỗi tháng là an toàn khi tôi có gan nhiễm mỡ? Tôi có cần theo dõi tim mạch khi dùng Febuxostat không?');
  if ((fattyLiver() || uricHigh()) && drData(4).unitsWk > 0) q.push('Tôi vẫn uống rượu bia ở mức nhỏ: có nên kiêng hoàn toàn không?');
  return q;
}
const KEYMK = ['uric', 'alt', 'ast', 'ggt', 'tg', 'chol', 'ldl', 'hdl', 'glucose', 'hba1c', 'creat', 'urea', 'hgb', 'wbc', 'plt', 'vitd', 'tsh', 'ferritin', 'sbp', 'dbp'];
function drText(d) {
  const P = S.profile, L = [`BÁO CÁO SỨC KHOẺ · ${P.name || ''} · ${P.sex === 'f' ? 'Nữ' : 'Nam'}, ${P.age} tuổi, cao ${P.height} cm, nặng ${lastWeight()} kg`, `Giai đoạn: ${d.weeks} tuần đến ${new Date().toLocaleDateString('vi-VN')}`];
  if (DR.labs) { const fl = hFlags(); L.push('Xét nghiệm: ' + (fl.length ? fl.map(x => `${x.m.n} ${round(x.l.v, 2)} ${x.m.u} (${stInfo[x.st][0].toLowerCase()})`).join('; ') : 'chưa có chỉ số lệch') + (fattyLiver() ? '; siêu âm: gan nhiễm mỡ' : '')); }
  if (DR.gout) L.push('Gút và thuốc:', ...goutDoc(d).map(x => '- ' + x));
  if (DR.food && d.nut) L.push(`Ăn uống (${d.nut.n} ngày): ${Math.round(d.nut.kcal)} kcal, đạm ${Math.round(d.nut.pro)}g, bột ${Math.round(d.nut.c)}g, béo ${Math.round(d.nut.f)}g, đường ${Math.round(d.nut.su)}g, purin ước tính ${Math.round(d.nut.pu)} mg/ngày, rượu bia ${round(d.unitsWk, 1)} đơn vị/tuần, nước ${Math.round(d.waterAvg)} ml/ngày`);
  if (DR.move) L.push(`Vận động: ${round(d.sessWk, 1)} buổi tạ/tuần, cardio ${Math.round(d.cardioMin)} phút/tuần`);
  if (DR.sleep && d.sleepN) L.push(`Giấc ngủ: ${durStr(d.sleepAvg)}/đêm, ${d.sleepShort} đêm dưới 6 giờ`);
  const q = drQuestions(); if (DR.notes && q.length) L.push('Câu hỏi cho bác sĩ:', ...q.map((x, i) => `${i + 1}. ${x}`));
  return L.join('\n');
}
function vDoctor() {
  const P = S.profile, d = drData(DR.weeks), w = lastWeight(), bmi = w / ((P.height / 100) ** 2), now = new Date().toLocaleDateString('vi-VN');
  const chk = (k, lb) => `<label class="btn sm ${DR[k] ? 'on' : ''}" style="margin:0 6px 6px 0;font-size:13px;color:${DR[k] ? 'var(--acc-ink)' : 'var(--ink)'}"><input type="checkbox" hidden data-in="drchk" data-k="${k}" ${DR[k] ? 'checked' : ''}>${lb}</label>`;
  const sec = (t, h) => `<h2>${t}</h2><div class="card">${h}</div>`;
  const labs = (() => { const rows = KEYMK.map(mkOf).filter(Boolean).filter(m => hLatest(m.k)).map(m => { const l = hLatest(m.k), st = hStatus(m, l.v), [tx, cl] = stInfo[st]; return `<tr><td>${esc(m.n)}</td><td><b>${round(l.v, 2)}</b> ${esc(m.u)}</td><td>${refTxt(m)}</td><td><span class="chip ${cl}">${tx}</span></td><td>${l.prev ? round(l.prev.v, 2) + ' (' + fmtD(l.prev.date) + ')' : '—'}</td><td>${fmtD(l.date)}</td></tr>`; }).join('');
    const img = S.health.imaging.map(i => `<div class="sub">• ${fmtD(i.date)} ${esc(i.title)}: ${esc(i.conclusion)}</div>`).join(''), nt = S.health.notes.map(n => `<div class="sub">• Bác sĩ dặn: ${esc(n.text)}</div>`).join('');
    return rows ? `<table class="rt"><tr><th>Chỉ số</th><th>Kết quả</th><th>Tham chiếu</th><th>Đánh giá</th><th>Lần trước</th><th>Ngày</th></tr>${rows}</table>${img}${nt}` : '<div class="empty">Chưa có xét nghiệm nào trong app.</div>'; })();
  const body = (() => { const ws = S.body.filter(b => b.weight && b.date >= d.from).sort((a, b) => a.date - b.date), L = S.body.filter(hasBc).sort((a, b) => b.date - a.date)[0], D0 = bcDelta(90), sg = v => (v > 0 ? '+' : '') + round(v, 1);
    return `<div class="grid2"><div class="stat"><b>${w} kg</b><span>Cân nặng hiện tại${ws.length > 1 ? ' (' + sg(ws[ws.length - 1].weight - ws[0].weight) + ' kg trong kỳ)' : ''}</span></div><div class="stat"><b>${round(bmi, 1)}</b><span>BMI (cao ${P.height} cm)</span></div></div>
    ${L ? `<div class="sub mt">Thành phần cơ thể (${fmtD(L.date)}): ${[L.fat ? 'mỡ ' + L.fat + '%' : '', L.muscle ? 'cơ ' + L.muscle + ' kg' : '', L.water ? 'nước ' + L.water + '%' : '', L.visc ? 'mỡ nội tạng ' + L.visc : '', L.bmr ? 'BMR ' + Math.round(L.bmr) + ' kcal' : ''].filter(Boolean).join(' · ')}</div>${D0 && D0.F ? `<div class="sub">Thay đổi ${D0.days} ngày: cân ${sg(D0.dW)} kg, mỡ ${sg(D0.dF)} kg, nạc ${sg(D0.dL)} kg.</div>` : ''}` : '<div class="sub mt">Chưa có số đo thành phần cơ thể.</div>'}`; })();
  const food = d.nut ? `<div class="grid2"><div class="stat"><b>${Math.round(d.nut.kcal)}</b><span>kcal TB/ngày (${d.nut.n} ngày)</span></div><div class="stat"><b>${Math.round(d.nut.pro)}g</b><span>Đạm TB</span></div><div class="stat"><b>${Math.round(d.nut.c)}g</b><span>Tinh bột TB</span></div><div class="stat"><b>${Math.round(d.nut.f)}g</b><span>Chất béo TB</span></div><div class="stat"><b>${Math.round(d.nut.su)}g</b><span>Tổng đường TB</span></div><div class="stat"><b>${Math.round(d.nut.pu)} mg</b><span>Purin ước tính TB${d.nut.puOver ? ' (vượt ' + d.nut.puOver + ' ngày)' : ''}</span></div></div>
    <div class="sub mt">Rượu bia: ${round(d.unitsWk, 1)} đơn vị cồn/tuần · Caffeine: ${d.cafAvg ? Math.round(d.cafAvg) + ' mg/ngày' : 'không ghi'} · Nước uống: ${d.waterAvg ? Math.round(d.waterAvg) + ' ml/ngày' : 'không ghi'}</div>${d.topPu.length ? `<div class="sub">Nguồn purin nhiều nhất: ${d.topPu.map(x => esc(x[0]) + ' (' + Math.round(x[1]) + ' mg)').join(', ')}</div>` : ''}<div class="sub">Số liệu ăn uống là ước tính từ nhật ký tự ghi.</div>` : '<div class="empty">Chưa đủ ngày ghi ăn trong giai đoạn này.</div>';
  const move = `<div class="grid2"><div class="stat"><b>${round(d.sessWk, 1)}</b><span>Buổi tập tạ mỗi tuần</span></div><div class="stat"><b>${Math.round(d.cardioMin)}</b><span>Phút cardio mỗi tuần${d.kmWk ? ' (' + round(d.kmWk, 1) + ' km)' : ''}</span></div></div>`;
  const sleep = d.sleepN ? `<div class="grid2"><div class="stat"><b>${durStr(d.sleepAvg)}</b><span>Ngủ TB/đêm (${d.sleepN} đêm)</span></div><div class="stat"><b>${d.sleepShort}</b><span>Đêm ngủ dưới 6 giờ</span></div></div>` : '<div class="empty">Chưa ghi giấc ngủ trong giai đoạn này.</div>';
  const q = drQuestions(), notes = `${q.length ? '<ol class="sub" style="padding-left:18px">' + q.map(x => `<li>${esc(x)}</li>`).join('') + '</ol>' : ''}<label class="noprint">Câu hỏi hoặc ghi chú thêm của bạn</label><textarea data-in="drnotes" rows="3" class="noprint" placeholder="Ví dụ: triệu chứng, thuốc đang dùng...">${esc(S.doctorNotes || '')}</textarea>${S.doctorNotes ? `<div class="sub" style="white-space:pre-wrap">${esc(S.doctorNotes)}</div>` : ''}`;
  return `${head('Báo cáo gửi bác sĩ', '#/health')}<div class="card noprint"><div class="sub">Chọn giai đoạn và các phần muốn đưa vào báo cáo.</div><select data-in="drweeks" class="mt"><option value="4" ${DR.weeks === 4 ? 'selected' : ''}>4 tuần gần nhất</option><option value="8" ${DR.weeks === 8 ? 'selected' : ''}>8 tuần gần nhất</option><option value="12" ${DR.weeks === 12 ? 'selected' : ''}>12 tuần gần nhất</option></select><div class="mt">${chk('labs', 'Xét nghiệm')}${chk('gout', 'Gút và thuốc')}${chk('body', 'Cơ thể')}${chk('food', 'Ăn uống')}${chk('move', 'Vận động')}${chk('sleep', 'Giấc ngủ')}${chk('notes', 'Câu hỏi')}</div><div class="grid2 mt"><button class="btn pri" data-a="drPrint">🖨️ In / lưu PDF</button><button class="btn" data-a="drCopy">📋 Sao chép tóm tắt</button></div></div>
  <div class="card"><h3>Báo cáo sức khoẻ cá nhân</h3><div class="sub">${esc(P.name || '')} · ${P.sex === 'f' ? 'Nữ' : 'Nam'} · ${P.age} tuổi · cao ${P.height} cm · nặng ${w} kg<br>Giai đoạn: ${d.weeks} tuần đến ${now}</div></div>
  ${DR.labs ? sec('Xét nghiệm và chẩn đoán', labs) : ''}${DR.gout ? sec('Gút, acid uric và thuốc', goutDoc(d).map(x => `<div class="sub">• ${esc(x)}</div>`).join('')) : ''}${DR.body ? sec('Cân nặng và thành phần cơ thể', body) : ''}${DR.food ? sec('Ăn uống (' + d.weeks + ' tuần)', food) : ''}${DR.move ? sec('Vận động', move) : ''}${DR.sleep ? sec('Giấc ngủ', sleep) : ''}${DR.notes ? sec('Câu hỏi cho bác sĩ', notes) : ''}
  <div class="sub mt">Báo cáo tự tổng hợp từ dữ liệu người dùng tự ghi trong ứng dụng, mang tính tham khảo, không phải chẩn đoán. Số liệu dinh dưỡng và purin là ước tính. Khoảng tham chiếu lấy từ phiếu xét nghiệm hoặc giá trị phổ biến.</div>`;
}

/* ---------- Caffeine và rượu bia ---------- */
const subChips = a => a.map(f => `<button class="btn sm" data-a="addFood" data-n="${esc(f.n)}" style="margin:3px 3px 0 0">${esc(f.n)}</button>`).join('');
const cafOf = e => (e.caf != null ? e.caf : ((foodPool().find(f => f.n === e.n) || {}).caf || 0)) * e.q;
const ethOf = e => (e.eth != null ? e.eth : ((foodPool().find(f => f.n === e.n) || {}).eth || 0)) * e.q;
function subDay(k) {
  let caf = 0, cafPm = 0, cafLast = null, eth = 0; foodOf(k).forEach(e => { const c = cafOf(e), a = ethOf(e), m = e.t ? hm(e.t) : null; caf += c; eth += a; if (c > 0 && m !== null) { if (m >= 14 * 60) cafPm += c; cafLast = cafLast === null ? m : Math.max(cafLast, m); } });
  eth = Math.max(eth, trkEth(k)); return { caf, cafPm, cafLast, eth, units: eth / 10, drank: trkDrank(k) };
}
function subLinks() {
  const out = [], A = avgOf, rows = S.sleep.map(x => ({ x, s: subDay(dk(new Date(x.d + 'T12:00').getTime() - DAY)), dur: slDur(x), q: x.q })); if (rows.length < 3) return out;
  const qa = a => { const z = a.filter(r => r.q); return z.length >= 3 ? round(A(z.map(r => r.q)), 1) + '/4' : '–'; };
  const cmp = (g1, g0) => ({ d1: A(g1.map(r => r.dur)), d0: A(g0.map(r => r.dur)), bad: A(g1.map(r => r.dur)) < A(g0.map(r => r.dur)) - 0.3 || (g1.filter(r => r.q).length >= 3 && g0.filter(r => r.q).length >= 3 && A(g1.filter(r => r.q).map(r => r.q)) < A(g0.filter(r => r.q).map(r => r.q)) - 0.3) });
  const c1 = rows.filter(r => r.s.cafPm >= 50), c0 = rows.filter(r => r.s.cafPm < 50);
  if (c1.length >= 3 && c0.length >= 3) { const c = cmp(c1, c0); out.push({ lvl: c.bad ? 'warn' : 'info', title: 'Caffeine sau 14h và giấc ngủ', body: `Đêm sau ngày uống từ 50 mg caffeine trở lên sau 14h: ngủ TB ${durStr(c.d1)}, chất lượng ${qa(c1)} (${c1.length} đêm). Các đêm khác: ${durStr(c.d0)}, ${qa(c0)} (${c0.length} đêm).` }); }
  else out.push({ lvl: 'info', title: 'Caffeine sau 14h và giấc ngủ', body: `Cần ít nhất 3 đêm sau ngày có caffeine sau 14h và 3 đêm không để so sánh. Hiện ${c1.length} và ${c0.length}.` });
  const gaps = rows.filter(r => r.s.cafLast !== null).map(r => (r.x.bed - (new Date(dk(new Date(r.x.d + 'T12:00').getTime() - DAY) + 'T00:00').getTime() + r.s.cafLast * 60000)) / 36e5).filter(g => g >= 0 && g <= 18);
  if (gaps.length >= 3) { const near = gaps.filter(g => g < 8).length; out.push({ lvl: near / gaps.length >= .5 ? 'warn' : 'good', title: 'Caffeine cuối so với giờ ngủ', body: `Caffeine cuối cùng trong ngày cách giờ đi ngủ trung bình ${round(A(gaps), 1)} giờ; ${near}/${gaps.length} đêm cách dưới 8 giờ. Nên ngừng caffeine ít nhất 8 giờ trước khi ngủ.` }); }
  const a1 = rows.filter(r => r.s.eth > 0), a0 = rows.filter(r => r.s.eth === 0);
  if (a1.length >= 3 && a0.length >= 3) { const c = cmp(a1, a0); out.push({ lvl: c.bad ? 'warn' : 'info', title: 'Rượu bia và giấc ngủ', body: `Đêm sau ngày uống rượu bia: ngủ TB ${durStr(c.d1)}, chất lượng ${qa(a1)} (${a1.length} đêm). Các đêm khác: ${durStr(c.d0)}, ${qa(a0)} (${a0.length} đêm). Cồn thường làm giấc ngủ nông và hay tỉnh giấc.` }); }
  else if (a1.length) out.push({ lvl: 'info', title: 'Rượu bia và giấc ngủ', body: `Có ${a1.length} đêm sau ngày uống rượu bia; cần ít nhất 3 đêm có và 3 đêm không để so sánh.` });
  return out;
}
function subInsights(rows) {
  const I = [], last7 = rows.slice(-7), ca = last7.filter(r => r.s.caf > 0), units7 = last7.reduce((t, r) => t + r.s.units, 0), hl = fattyLiver() || uricHigh();
  if (ca.length >= 2) { const av = A_(ca.map(r => r.s.caf)), over = ca.filter(r => r.s.caf > 400).length; I.push({ lvl: over || av > 400 ? 'warn' : 'good', title: 'Caffeine hằng ngày', body: `Trung bình ${Math.round(av)} mg/ngày (7 ngày, ${ca.length} ngày có uống)${over ? `, ${over} ngày vượt 400 mg` : ''}. Mức tối đa thường khuyến nghị cho người trưởng thành khoẻ mạnh là khoảng 400 mg/ngày (≈ 4 ly cà phê phin nhỏ).` }); const pm = ca.filter(r => r.s.cafPm >= 50).length; if (pm >= 2) I.push({ lvl: 'warn', title: 'Caffeine buổi chiều tối', body: `${pm}/7 ngày có từ 50 mg caffeine sau 14h. Caffeine tồn tại trong cơ thể 6–8 giờ, nên chuyển sang trước 14h để ngủ ngon hơn.` }); }
  if (units7 > 0) I.push({ lvl: hl || units7 > 14 ? 'warn' : 'info', title: 'Rượu bia 7 ngày qua', body: `${round(units7, 1)} đơn vị cồn trong ${last7.filter(r => r.s.units > 0).length} ngày. ${hl ? 'Bạn có gan nhiễm mỡ hoặc acid uric cao: bia và rượu làm nặng hơn cả hai, tốt nhất nên tránh hẳn (hãy hỏi bác sĩ).' : 'Mức giới hạn thường dùng là không quá 14 đơn vị/tuần và không quá 2 đơn vị/ngày với nam, kèm các ngày không uống.'}` });
  else if (hl) I.push({ lvl: 'good', title: 'Không uống rượu bia', body: 'Tuần qua bạn không ghi rượu bia. Rất tốt cho gan và acid uric.' });
  return I;
}
const A_ = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function vSubs() {
  foodDay = dk(); const T = subDay(dk()), days = Array.from({ length: 14 }, (_, i) => Date.now() - (13 - i) * DAY), rows = days.map(t => ({ t, s: subDay(dk(t)) }));
  const wkU = rows.slice(-7).reduce((t, r) => t + r.s.units, 0), hl = fattyLiver() || uricHigh(), pool = foodPool();
  const chips = a => a.map(f => `<button class="btn sm" data-a="addFood" data-n="${esc(f.n)}" style="margin:3px 3px 0 0">${esc(f.n)}</button>`).join('');
  const cafChips = chips(pool.filter(f => f.caf >= 50)), eth = pool.filter(f => f.eth), beers = eth.filter(f => f.beer), others = eth.filter(f => !f.beer), cnt = {};
  Object.keys(S.food).filter(k => k >= dk(Date.now() - 60 * DAY)).forEach(k => foodOf(k).forEach(e => { if (ethOf(e) > 0) cnt[e.n] = (cnt[e.n] || 0) + 1; }));
  const recent = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => pool.find(f => f.n === x[0])).filter(Boolean);
  const ethChips = `${recent.length ? `<div class="sub">Hay uống</div>${chips(recent)}<hr style="border:0;border-top:1px solid var(--line);margin:12px 0">` : ''}<div class="sub">Bia (${beers.length} loại)</div><input id="beer-q" data-in="beerq" placeholder="Tìm bia: tiger bac 250, heineken, saigon..." class="mt"><div id="beer-list" class="mt">${chips(beers.slice(0, 12))}</div><div class="sub" id="beer-more">Gõ tên để tìm trong ${beers.length} loại bia.</div><hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div class="sub">Rượu khác</div>${chips(others)}`;
  const sinceBed = T.cafLast !== null ? `Caffeine cuối lúc ${hmStr(T.cafLast)}.${(() => { const b = hm(S.profile.bedTarget || '23:00'), g = ((b - T.cafLast + 1440) % 1440) / 60; return ` Còn ${round(g, 1)} giờ đến giờ ngủ mục tiêu (nên từ 8 giờ trở lên).`; })()}` : 'Hôm nay chưa ghi caffeine.';
  const ins = subInsights(rows).map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '💡' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  const links = subLinks().map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '🔎' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  return `${head('Caffeine và rượu bia', '#/food')}
  <div class="card"><div class="row"><b style="font-size:24px">${Math.round(T.caf)}</b><span class="sub">/ 400 mg caffeine hôm nay</span></div><div class="bar"><i class="${T.caf > 400 ? 'over' : ''}" style="width:${Math.min(100, T.caf / 4)}%"></i></div><div class="sub">${esc(sinceBed)}</div></div>
  <div class="card"><div class="row"><b style="font-size:24px">${round(T.units, 1)}</b><span class="sub">đơn vị cồn hôm nay · 7 ngày: ${round(wkU, 1)} / 14</span></div><div class="bar"><i class="${wkU > 14 || (hl && wkU > 0) ? 'over' : ''}" style="width:${Math.min(100, wkU / 14 * 100)}%"></i></div><div class="sub">1 đơn vị = 10 g cồn nguyên chất (≈ 1 lon bia 330 ml). ${hl ? 'Bạn có gan nhiễm mỡ hoặc acid uric cao nên tốt nhất không uống.' : ''}</div></div>
  <h2>Ghi nhanh caffeine</h2><div class="card">${cafChips}<div class="sub mt">Chạm một món để chọn lượng và giờ, mặc định là giờ hiện tại.</div></div>
  <h2>Ghi nhanh rượu bia</h2><div class="card">${ethChips}</div>
  <h2>Ghi tay</h2><div class="card"><b>☕ Caffeine</b><input id="sc-name" class="mt" placeholder="Tên, ví dụ: Cà phê quán"><div class="grid2"><div><label>Caffeine (mg)</label><input id="sc-mg" inputmode="decimal" placeholder="vd 120"></div><div><label>Giờ</label><input id="sc-t" type="time" value="${nowT()}"></div></div><button class="btn block mt" data-a="subCaf">Lưu caffeine</button>
  <hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><b>🍺 Rượu bia</b><input id="sa-name" class="mt" placeholder="Tên, ví dụ: Rượu nhà nấu"><div class="grid3"><div><label>Thể tích (ml)</label><input id="sa-ml" inputmode="decimal" placeholder="vd 100"></div><div><label>Nồng độ (%)</label><input id="sa-abv" inputmode="decimal" placeholder="vd 40"></div><div><label>Giờ</label><input id="sa-t" type="time" value="${nowT()}"></div></div><button class="btn block mt" data-a="subAlc">Lưu rượu bia</button></div>
  <h2>Nhận định</h2>${ins || '<div class="empty">Ghi vài ngày để có nhận định.</div>'}${links ? `<h2>Liên hệ với giấc ngủ</h2>${links}` : '<div class="sub">Để liên hệ với giấc ngủ, hãy ghi giờ ngủ trong mục <a href="#/sleep" style="text-decoration:underline">Giấc ngủ</a> (cần ít nhất 3 đêm).</div>'}
  <h2>Caffeine 14 ngày (mg)</h2><div class="card">${barChart(rows.map(r => ({ label: fmtD(r.t), v: Math.round(r.s.caf), cur: r.s.caf > 0 && r.s.caf <= 400 })))}<div class="sub">Cột nổi bật là ngày trong mức dưới 400 mg.</div></div>
  <h2>Rượu bia 14 ngày (đơn vị cồn)</h2><div class="card">${barChart(rows.map(r => ({ label: fmtD(r.t), v: round(r.s.units, 1), cur: false })))}</div>
  <div class="sub mt">Hàm lượng caffeine và cồn là ước tính theo cỡ ly phổ biến. Cà phê phin ở quán thường mạnh hơn mức ước tính. Thông tin chỉ mang tính tham khảo.</div>`;
}

/* ---------- Theo dõi thuốc, rượu bia theo ngày ---------- */
const TK_ALC = [['b250', '🍺 Lon bia 250ml', 9.1], ['b330', '🍺 Lon bia 330ml', 11.7], ['bc', '🍺 Chai bia 450ml', 16], ['bh', '🍺 Ly bia hơi 300ml', 9.5], ['v150', '🍷 Ly vang 150ml', 15], ['r50', '🥃 Chén rượu đế 50ml', 16], ['sh', '🥃 Ly rượu mạnh 30ml', 9.5]];
const TK_DEF = () => [{ id: 'fx', n: 'Febuxostat 80mg', t: 'med' }, { id: 'mb', n: 'Mobic 15mg', t: 'med' }, { id: 'cf', n: 'Cà phê', t: 'hab' }, { id: 'gau', n: 'Trị gàu', t: 'hab' }, { id: 'kem', n: 'Kem dưỡng CeraVe SA', t: 'hab' }];
const trkFix = () => { if (!S.trk || typeof S.trk !== 'object') S.trk = {}; if (!Array.isArray(S.trk.items) || !S.trk.items.length) S.trk.items = TK_DEF(); if (!S.trk.days) S.trk.days = {}; if (!S.trk.kemSeen) { S.trk.kemSeen = 1; if (!S.trk.items.some(i => i.id === 'kem')) S.trk.items.push({ id: 'kem', n: 'Kem dưỡng CeraVe SA', t: 'hab' }); } return S.trk; };
const trkOf = k => (trkFix().days[k]) || null;
const trkEthOf = d => d ? TK_ALC.reduce((t, a) => t + (d.al && d.al[a[0]] > 0 ? d.al[a[0]] * a[2] : 0), 0) + (d.x || []).reduce((t, x) => t + x.ml * x.abv / 100 * 0.789 * (x.q || 1), 0) : 0;
const trkEth = k => trkEthOf(S.trk && S.trk.days ? S.trk.days[k] : null);
const trkFood = k => foodOf(k).map(e => ({ e, eth: ethOf(e) })).filter(x => x.eth > 0);
const trkFoodEth = k => trkFood(k).reduce((t, x) => t + x.eth, 0);
const trkDayEth = k => Math.max(trkEth(k), trkFoodEth(k));
const trkDrank = k => { const d = S.trk && S.trk.days ? S.trk.days[k] : null; return (!!d && (!!d.drank || trkEthOf(d) > 0)) || trkFoodEth(k) > 0; };
const trkEmpty = d => !Object.values(d.ck || {}).some(Boolean) && !d.drank && !Object.values(d.al || {}).some(v => v > 0) && !(d.x || []).length && !d.note;
function trkEdit(k, fn) { const T = trkFix(); const d = T.days[k] || (T.days[k] = { ck: {}, al: {}, x: [], note: '' }); d.ck = d.ck || {}; d.al = d.al || {}; d.x = d.x || []; fn(d); if (trkEmpty(d)) delete T.days[k]; save(); }
let tkM = dk().slice(0, 7), tkD = dk();
// Tồn thuốc: i.stk = { q số viên lúc ghi, d ngày ghi, c0 số lần đã đánh dấu từ ngày d lúc ghi, per viên mỗi lần }
const stkUsed = (i, d) => Object.entries(trkFix().days).filter(([k, e]) => k >= d && e.ck && e.ck[i.id]).length;
const stkLeft = i => { if (!i.stk) return null; const left = Math.max(0, round(i.stk.q - (stkUsed(i, i.stk.d) - i.stk.c0) * i.stk.per, 1)); return { left: Math.min(left, 9999), times: Math.floor(left / i.stk.per) }; };
const stkWarn = () => trkFix().items.filter(i => i.t === 'med' && i.stk).map(i => ({ i, s: stkLeft(i) })).filter(x => x.s.times <= 7).map(x => `<div class="ins warn"><b>📦 ${x.s.times ? `${esc(x.i.n)}: còn ${x.s.left} viên, đủ ${x.s.times} lần dùng` : `${esc(x.i.n)}: đã hết theo sổ ghi`}</b><div class="sub">Mua thêm theo đơn hoặc hẹn tái khám. Đã mua rồi thì <a href="#/track" style="text-decoration:underline">cập nhật số viên</a>.</div></div>`).join('');
// So cùng kỳ: từ 1/1 đến cùng ngày tháng của hai năm.
function tkCompare(y) {
  const P = tkYearStat(y - 1), C = tkYearStat(y); if (!P.drink || !C.n) return '';
  const end = y === +dk().slice(0, 4) ? dk().slice(5) : '12-31', sum = yy => { const r = { n: 0, d: 0, u: 0 }; for (let t = new Date(yy, 0, 1, 12); dk(t.getTime()) <= yy + '-' + end; t.setDate(t.getDate() + 1)) { const k = dk(t.getTime()); r.n++; if (trkDrank(k)) { r.d++; r.u += trkDayEth(k) / 10; } } return r; }, a = sum(y - 1), b = sum(y), df = b.d - a.d, c = (v, m) => m.passed ? v || 0 : '–';
  return `<h2>So với năm ${y - 1}</h2><div class="card"><div class="ins ${df > 0 ? 'warn' : df < 0 ? 'good' : 'info'}"><b>${df < 0 ? '📉 Ít hơn ' + -df : df > 0 ? '📈 Nhiều hơn ' + df : 'Bằng nhau: 0'} ngày uống so với cùng kỳ</b><div class="sub">Từ 1/1 đến ${end.split('-').reverse().map(Number).join('/')}: năm ${y - 1} uống ${a.d}/${a.n} ngày, ${round(a.u, 1)} đơn vị cồn; năm ${y} uống ${b.d}/${b.n} ngày, ${round(b.u, 1)} đơn vị cồn.</div></div>
  <table class="rt"><tr><th>Tháng</th><th>Ngày ${y - 1}</th><th>Ngày ${y}</th><th>Cồn ${y - 1}</th><th>Cồn ${y}</th></tr>${C.months.map((m, i) => { const q = P.months[i]; return `<tr><td>${i + 1}</td><td>${c(q.drink, q)}</td><td>${c(m.drink, m)}</td><td>${c(round(q.units, 1), q)}</td><td>${c(round(m.units, 1), m)}</td></tr>`; }).join('')}</table><div class="sub">Ngày không ghi được tính là không uống, nên tháng ghi thiếu sẽ thấp hơn thực tế. Cồn tính theo đơn vị, chỉ gồm ngày có ghi số lượng.</div></div>`;
}
const tkMonthStat = ym => {
  const T = trkFix(), [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), today = dk(), o = { n, passed: 0, drink: 0, units: 0, cnt: {}, fcnt: {}, x: 0, med: {}, streak: 0, noQty: 0 };
  T.items.forEach(i => o.med[i.id] = 0);
  for (let d = 1; d <= n; d++) {
    const k = ym + '-' + String(d).padStart(2, '0'); if (k > today) break; o.passed++; const e = T.days[k], fe = trkFoodEth(k); if (!e && !fe) continue;
    if (e) T.items.forEach(i => { if (e.ck && e.ck[i.id]) o.med[i.id]++; });
    const te = trkEthOf(e), eth = Math.max(te, fe); if ((e && e.drank) || eth > 0) { o.drink++; o.units += eth / 10; if (eth === 0) o.noQty++; }
    if (fe > 0 && fe >= te) trkFood(k).forEach(x => { o.fcnt[x.e.n] = (o.fcnt[x.e.n] || 0) + x.e.q; });
    else if (e) { TK_ALC.forEach(a => { if (e.al && e.al[a[0]] > 0) o.cnt[a[0]] = (o.cnt[a[0]] || 0) + e.al[a[0]]; }); (e.x || []).forEach(x => o.x += x.q || 1); }
  }
  return o;
};
const tkDry = () => { let s = 0; for (let i = 0; i < 400; i++) { const k = dk(Date.now() - i * DAY); if (trkDrank(k)) break; s++; } return s; };
const pc = x => round(x * 100, 1) + '%';
function tkYearStat(y) {
  const end = Math.min(Date.now(), new Date(y, 11, 31, 12).getTime()), days = [];
  for (let t = new Date(y, 0, 1, 12).getTime(); t <= end; t += DAY) days.push(dk(t));
  const rows = days.map(k => ({ k, dr: trkDrank(k), eth: trkDayEth(k) })), dr = rows.filter(r => r.dr), q = dr.filter(r => r.eth > 0);
  let bestDry = 0, bestDrink = 0, run = 0, runD = 0, curDry = 0;
  rows.forEach(r => { if (r.dr) { runD++; bestDrink = Math.max(bestDrink, runD); run = 0; } else { run++; bestDry = Math.max(bestDry, run); runD = 0; } }); curDry = run;
  const wd = [0, 0, 0, 0, 0, 0, 0]; dr.forEach(r => wd[new Date(r.k + 'T12:00').getDay()]++);
  const months = Array.from({ length: 12 }, (_, i) => tkMonthStat(y + '-' + String(i + 1).padStart(2, '0'))), n = days.length;
  const last = rows.slice(-90), prev = rows.slice(-180, -90);
  const cans = months.reduce((t, m) => t + Object.values(m.cnt).reduce((a, b) => a + b, 0) + Object.values(m.fcnt).reduce((a, b) => a + b, 0) + m.x, 0);
  return { n, drink: dr.length, pct: n ? dr.length / n : 0, bestDry, bestDrink, curDry, wd, months, withQty: q.length, units: q.reduce((t, r) => t + r.eth / 10, 0), maxU: q.reduce((m, r) => Math.max(m, r.eth / 10), 0), heavy: q.filter(r => r.eth / 10 >= 4).length, over2: q.filter(r => r.eth / 10 > 2).length, cans, last: last.filter(r => r.dr).length / Math.max(1, last.length), prev: prev.length >= 60 ? prev.filter(r => r.dr).length / prev.length : null, lastN: last.length };
}
function tkYearCard(y) {
  const Y = tkYearStat(y), hl = fattyLiver() || uricHigh(), MN = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'], WN = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  if (!Y.n) return '<div class="empty">Chưa có dữ liệu cho năm này.</div>';
  const mp = Y.months.map(m => m.passed ? m.drink / m.passed : 0), avg = Y.pct, played = Y.months.filter(m => m.passed);
  const hi = played.length ? played.reduce((a, m, i) => (m.drink / m.passed > a.p ? { p: m.drink / m.passed, i: Y.months.indexOf(m), d: m.drink } : a), { p: -1 }) : null, lo = played.length ? played.reduce((a, m) => (m.drink / m.passed < a.p ? { p: m.drink / m.passed, i: Y.months.indexOf(m), d: m.drink } : a), { p: 2 }) : null;
  const wk = Y.wd.map((v, i) => ({ label: WN[i], v, cur: false })), order = [1, 2, 3, 4, 5, 6, 0].map(i => wk[i]), topW = [...Y.wd.keys()].sort((a, b) => Y.wd[b] - Y.wd[a])[0];
  const wkend = Y.wd[5] + Y.wd[6] + Y.wd[0], perMonth = Y.drink / Math.max(1, Y.n / 30.44), perWeek = Y.drink / Math.max(1, Y.n / 7);
  const L = [];
  L.push(`<div class="ins ${avg > 0.25 || (hl && avg > 0) ? 'warn' : 'info'}"><b>Uống ${Y.drink}/${Y.n} ngày = ${pc(avg)} số ngày trong năm</b><div class="sub">Trung bình ${round(perMonth, 1)} ngày mỗi tháng, ${round(perWeek, 1)} ngày mỗi tuần (khoảng 1 ngày trong ${avg ? round(1 / avg, 1) : '–'} ngày). ${hl ? 'Bạn có gan nhiễm mỡ hoặc acid uric cao, nên giảm dần.' : ''}</div></div>`);
  if (hi && lo && played.length > 1) L.push(`<div class="ins info"><b>Tháng nhiều nhất: ${MN[hi.i]} (${hi.d} ngày, ${pc(hi.p)}). Ít nhất: ${MN[lo.i]} (${lo.d} ngày, ${pc(lo.p)})</b></div>`);
  if (Y.prev !== null) { const d = Y.last - Y.prev; L.push(`<div class="ins ${d > 0.03 ? 'warn' : d < -0.03 ? 'good' : 'info'}"><b>${d > 0.03 ? '📈 Đang uống nhiều hơn' : d < -0.03 ? '📉 Đang uống ít hơn' : 'Mức uống gần như giữ nguyên'}</b><div class="sub">${Y.lastN} ngày gần nhất: ${pc(Y.last)} số ngày có uống. ${Y.prev !== null ? '90 ngày trước đó: ' + pc(Y.prev) + '.' : ''}</div></div>`); }
  if (Y.drink >= 5) L.push(`<div class="ins info"><b>Hay uống vào ${WN[topW]} (${Y.wd[topW]} lần). Cuối tuần (T6, T7, CN): ${pc(wkend / Y.drink)} số lần uống</b></div>`);
  L.push(`<div class="ins good"><b>Chuỗi không uống dài nhất: ${Y.bestDry} ngày. Hiện tại: ${Y.curDry} ngày</b><div class="sub">Chuỗi uống liên tiếp dài nhất: ${Y.bestDrink} ngày.</div></div>`);
  let qty;
  if (Y.withQty >= 3) {
    const au = Y.units / Y.withQty, wkU = Y.units / Math.max(1, Y.n / 7);
    qty = `<div class="ins ${au > 4 || Y.heavy ? 'warn' : 'info'}"><b>Ngày có số lượng: ${Y.withQty}/${Y.drink} (${pc(Y.withQty / Y.drink)})</b><div class="sub">Tổng ${Y.cans ? round(Y.cans, 1) + ' lon/ly, ' : ''}${round(Y.units, 1)} đơn vị cồn. Trung bình ${round(au, 1)} đơn vị mỗi ngày uống (nhiều nhất ${round(Y.maxU, 1)}). ${Y.heavy} ngày uống nhiều (từ 4 đơn vị trở lên), ${Y.over2} ngày trên 2 đơn vị. Tính trên toàn năm khoảng ${round(wkU, 1)} đơn vị mỗi tuần (mức thường dùng không quá 14). Mới ${pc(Y.withQty / Y.drink)} ngày uống có số lượng nên con số có thể thấp hơn thực tế.</div></div>`;
  } else qty = `<div class="ins info"><b>Chưa đủ số lon/ly để phân tích sâu</b><div class="sub">Mới có ${Y.withQty}/${Y.drink} ngày uống kèm số lượng. Khi có từ 3 ngày trở lên, phần này sẽ tính trung bình số lon và đơn vị cồn mỗi ngày uống, ngày uống nhiều, tổng cồn mỗi tuần so với mức khuyến nghị.</div></div>`;
  return `<div class="card"><div class="grid3"><div style="text-align:center"><b style="font-size:22px">${Y.drink}</b><div class="sub">ngày uống</div></div><div style="text-align:center"><b style="font-size:22px">${pc(avg)}</b><div class="sub">tỷ lệ ngày uống</div></div><div style="text-align:center"><b style="font-size:22px">${Y.n - Y.drink}</b><div class="sub">ngày không uống</div></div></div>
  <div class="bar mt"><i style="width:${Math.min(100, avg * 100)}%"></i></div></div>${L.join('')}${qty}
  <h2>Tỷ lệ ngày uống theo tháng (%)</h2><div class="card">${barChart(mp.map((v, i) => ({ label: MN[i], v: Math.round(v * 100), cur: Y.months[i].passed > 0 && v <= avg })), '%')}<div class="sub">Cột nổi bật là tháng thấp hơn mức trung bình cả năm.</div></div>
  <h2>Số lần uống theo thứ trong tuần</h2><div class="card">${barChart(order)}</div>`;
}
const zipStore = files => {
  const te = new TextEncoder(), T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const u16 = v => [v & 255, v >>> 8 & 255], u32 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255];
  const parts = [], cen = []; let off = 0;
  files.forEach(([name, txt]) => { const nb = te.encode(name), d = te.encode(txt), cr = crc(d);
    const lh = [0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(cr), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0)];
    parts.push(new Uint8Array(lh), nb, d);
    cen.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(cr), ...u32(d.length), ...u32(d.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += lh.length + nb.length + d.length; });
  const cl = cen.reduce((t, b) => t + b.length, 0);
  return new Blob([...parts, ...cen, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cl), ...u32(off), 0, 0])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
const xlCol = i => { let s = ''; i++; while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; };
const xlEsc = v => String(v).replace(/[<>&"\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] || ''));
const xlSheet = rows => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="12" width="16" customWidth="1"/></cols><sheetData>' + rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${xlCol(ci)}${ri + 1}"><v>${v}</v></c>` : `<c r="${xlCol(ci)}${ri + 1}" t="inlineStr"><is><t xml:space="preserve">${xlEsc(v)}</t></is></c>`).join('') + '</row>').join('') + '</sheetData></worksheet>';
function tkXlsx(y) {
  const T = trkFix(), today = dk(), end = Math.min(Date.now(), new Date(y, 11, 31, 12).getTime()), WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const h1 = ['Ngày', 'Thứ', ...T.items.map(i => i.n + (i.t === 'med' ? ' (thuốc)' : '')), 'Có uống rượu bia', 'Cồn (g)', 'Đơn vị cồn', 'Chi tiết rượu bia', 'Ghi chú'], r1 = [h1];
  for (let t = new Date(y, 0, 1, 12).getTime(); t <= end; t += DAY) {
    const k = dk(t); if (k > today) break; const e = T.days[k], eth = trkDayEth(k), det = [];
    if (e) { TK_ALC.forEach(a => { if (e.al && e.al[a[0]] > 0) det.push(e.al[a[0]] + ' × ' + a[1].replace(/^\S+\s/, '')); }); (e.x || []).forEach(x => det.push((x.q || 1) + ' × ' + (x.n || 'Rượu bia khác') + ' ' + x.ml + 'ml ' + x.abv + '%')); }
    trkFood(k).forEach(x => det.push(round(x.e.q, 1) + ' × ' + x.e.n));
    r1.push([k.split('-').reverse().join('/'), WD[new Date(k + 'T12:00').getDay()], ...T.items.map(i => e && e.ck && e.ck[i.id] ? 1 : ''), trkDrank(k) ? 1 : '', eth ? round(eth, 1) : '', eth ? round(eth / 10, 2) : '', det.join('; '), e && e.note || '']);
  }
  const r2 = [['Tháng', 'Số ngày đã qua', 'Ngày uống', 'Lon/ly', 'Đơn vị cồn', ...T.items.map(i => 'Ngày: ' + i.n)]], tot = { p: 0, d: 0, q: 0, u: 0, m: T.items.map(() => 0) };
  for (let i = 0; i < 12; i++) { const s = tkMonthStat(y + '-' + String(i + 1).padStart(2, '0')), q = Object.values(s.cnt).reduce((a, b) => a + b, 0) + Object.values(s.fcnt).reduce((a, b) => a + b, 0) + s.x;
    r2.push([i + 1, s.passed, s.drink, q, round(s.units, 1), ...T.items.map(x => s.med[x.id] || 0)]); tot.p += s.passed; tot.d += s.drink; tot.q += q; tot.u += s.units; T.items.forEach((x, j) => tot.m[j] += s.med[x.id] || 0); }
  r2.push(['Cả năm', tot.p, tot.d, tot.q, round(tot.u, 1), ...tot.m]);
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zipStore([
    ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Theo ngày" sheetId="1" r:id="rId1"/><sheet name="Theo tháng" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', xlSheet(r1)], ['xl/worksheets/sheet2.xml', xlSheet(r2)]]);
}
function vTrack() {
  const T = trkFix(), [y, m] = tkM.split('-').map(Number), n = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, today = dk();
  if (tkD.slice(0, 7) !== tkM) tkD = tkM === today.slice(0, 7) ? today : tkM + '-01';
  const st = tkMonthStat(tkM), pm = new Date(y, m - 2, 1), ps = tkMonthStat(dk(pm.getTime()).slice(0, 7));
  let cells = '<i></i>'.repeat(off);
  for (let d = 1; d <= n; d++) {
    const k = tkM + '-' + String(d).padStart(2, '0'), e = T.days[k], fut = k > today, med = e && T.items.some(i => i.t === 'med' && e.ck && e.ck[i.id]), dr = trkDrank(k), oth = e && T.items.some(i => i.t !== 'med' && e.ck && e.ck[i.id]);
    cells += `<button class="tkc${k === tkD ? ' sel' : ''}${k === today ? ' today' : ''}${dr ? ' drk' : ''}" ${fut ? 'disabled' : ''} data-a="tkSel" data-d="${k}"><b>${d}</b><span>${med ? '💊' : ''}${dr ? '🍺' : ''}${oth && !med && !dr ? '·' : ''}</span></button>`;
  }
  const cal = `<div class="tkg">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<em>${x}</em>`).join('')}${cells}</div><div class="sub">💊 có uống thuốc · 🍺 có uống rượu bia · chạm một ngày để ghi hoặc sửa.</div>`;
  const e = T.days[tkD] || { ck: {}, al: {}, x: [], note: '' }, eth = Math.max(trkEthOf(e), trkFoodEth(tkD)), fl = trkFood(tkD), dd = new Date(tkD + 'T12:00'), dlabel = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][dd.getDay()] + ' ' + dd.getDate() + '/' + (dd.getMonth() + 1) + '/' + dd.getFullYear();
  const items = T.items.map(i => `<div class="row"><button class="btn tkck${e.ck && e.ck[i.id] ? ' on' : ''} sp" data-a="tkCk" data-id="${i.id}">${e.ck && e.ck[i.id] ? '✅' : '⬜'} ${i.t === 'med' ? '💊' : '🔹'} ${esc(i.n)}</button></div>`).join('');
  const alc = TK_ALC.map(a => { const q = (e.al && e.al[a[0]]) || 0; return `<div class="tkal"><span class="sp">${a[1]}</span><button class="btn sm" data-a="tkAl" data-id="${a[0]}" data-v="-1" ${q ? '' : 'disabled'}>−</button><b>${q}</b><button class="btn sm" data-a="tkAl" data-id="${a[0]}" data-v="1">+</button></div>`; }).join('');
  const xs = (e.x || []).map((x, i) => `<div class="tkal"><span class="sp">${esc(x.n || 'Rượu bia khác')} · ${x.ml}ml ${x.abv}%${(x.q || 1) > 1 ? ' × ' + x.q : ''}</span><button class="btn sm" data-a="tkXdel" data-i="${i}">Xoá</button></div>`).join('');
  const sum = eth > 0 ? `<div class="ins ${fattyLiver() || uricHigh() ? 'warn' : 'info'}"><b>${round(eth / 10, 1)} đơn vị cồn (${Math.round(eth)} g cồn)</b><div class="sub">${fattyLiver() || uricHigh() ? 'Bạn có gan nhiễm mỡ hoặc acid uric cao: bia rượu làm nặng thêm cả hai.' : '1 đơn vị = 10 g cồn.'}</div></div>` : e.drank ? '<div class="sub mt">Ngày này có uống nhưng chưa ghi số lượng.</div>' : '';
  const mrows = Array.from({ length: 12 }, (_, i) => { const ym = y + '-' + String(i + 1).padStart(2, '0'), s = tkMonthStat(ym), q = Object.values(s.cnt).reduce((a, b) => a + b, 0) + Object.values(s.fcnt).reduce((a, b) => a + b, 0) + s.x; return { ym, i, s, q, any: s.drink || Object.values(s.med).some(v => v) }; });
  const mm = r => Math.max(0, ...T.items.filter(x => x.t === 'med').map(x => r.s.med[x.id])), tot = mrows.reduce((a, r) => ({ d: a.d + r.s.drink, q: a.q + r.q, u: a.u + r.s.units, m: a.m + mm(r) }), { d: 0, q: 0, u: 0, m: 0 }), totRow = `<tr style="font-weight:700;border-top:2px solid var(--line)"><td>Cả năm</td><td>${tot.d || '–'}</td><td>${tot.q || '–'}</td><td>${tot.u ? round(tot.u, 1) : '–'}</td><td>${tot.m || '–'}</td></tr>`;
  const year = `<table class="rt"><tr><th>Tháng</th><th>Ngày uống</th><th>Lon/ly</th><th>Cồn (đv)</th><th>Ngày thuốc</th></tr>${mrows.map(r => `<tr${r.ym === tkM ? ' style="font-weight:700"' : ''}><td>${r.i + 1}</td><td>${r.s.drink || '–'}</td><td>${r.q || (r.s.noQty ? '?' : '–')}</td><td>${r.s.units ? round(r.s.units, 1) : '–'}</td><td>${T.items.filter(x => x.t === 'med').map(x => r.s.med[x.id]).some(v => v) ? Math.max(...T.items.filter(x => x.t === 'med').map(x => r.s.med[x.id])) : '–'}</td></tr>`).join('')}${totRow}</table><div class="sub">"?" là ngày có uống nhưng chưa ghi số lượng. Ngày thuốc là số ngày nhiều nhất trong các loại thuốc.</div>`;
  const cnt = TK_ALC.filter(a => st.cnt[a[0]]).map(a => `${st.cnt[a[0]]} × ${a[1].replace(/^\S+\s/, '')}`).concat(Object.entries(st.fcnt).map(([n, q]) => `${round(q, 1)} × ${n}`)).concat(st.x ? [st.x + ' lần rượu bia khác'] : []).join(', ');
  const dry = tkDry(), hl = fattyLiver() || uricHigh();
  const ins = [];
  if (st.passed) ins.push(`<div class="ins ${st.drink > 8 || (hl && st.drink) ? 'warn' : 'good'}"><b>Tháng ${m}: ${st.drink} ngày uống rượu bia / ${st.passed} ngày</b><div class="sub">${st.units ? round(st.units, 1) + ' đơn vị cồn' + (cnt ? ' (' + esc(cnt) + ')' : '') + '. ' : ''}${st.noQty ? st.noQty + ' ngày chưa ghi số lượng. ' : ''}${ps.passed ? `Tháng trước: ${ps.drink} ngày.` : ''}${hl && st.drink ? ' Bạn có gan nhiễm mỡ hoặc acid uric cao, nên giảm dần và hỏi bác sĩ.' : ''}</div></div>`);
  if (dry > 0) ins.push(`<div class="ins good"><b>🌿 ${dry} ngày liên tiếp không uống rượu bia</b><div class="sub">Giữ nhịp này giúp gan và acid uric cải thiện.</div></div>`);
  const meds = T.items.filter(i => i.t === 'med').map(i => `<span class="chip ${st.passed && st.med[i.id] === st.passed ? 'good' : ''}">${esc(i.n)}: ${st.med[i.id]}/${st.passed} ngày</span>`).join(' ');
  const manage = `<div class="card"><b>Danh sách theo dõi</b>${T.items.map(i => `<div class="tkal"><span class="sp">${i.t === 'med' ? '💊' : '🔹'} ${esc(i.n)}${i.stk ? (x => `<small class="sub" style="display:block">📦 Còn ${x.left} viên, đủ ${x.times} lần dùng</small>`)(stkLeft(i)) : ''}</span>${i.t === 'med' ? `<button class="btn sm" data-a="stkOpen" data-id="${i.id}">📦 Số viên</button>` : ''}<button class="btn sm danger" data-a="tkRm" data-id="${i.id}">Xoá</button></div>`).join('')}<div class="grid2 mt"><input id="tk-new" placeholder="Tên thuốc hoặc thói quen"><select id="tk-type"><option value="med">💊 Thuốc</option><option value="hab">🔹 Thói quen</option></select></div><button class="btn block mt" data-a="tkAdd">Thêm vào danh sách</button></div>`;
  return `${head('Thuốc và rượu bia theo ngày', '#/profile')}
  <div class="row"><button class="btn sm" data-a="tkMonth" data-v="-1">‹</button><b class="sp" style="text-align:center">Tháng ${m}/${y}</b><button class="btn sm" data-a="tkMonth" data-v="1" ${tkM >= today.slice(0, 7) ? 'disabled' : ''}>›</button></div>
  <div class="card">${cal}</div>${meds ? `<div class="mt">${meds}</div>` : ''}${ins.join('')}
  <h2>${dlabel}</h2><div class="card">${items}
  <hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><b>🍺 Rượu bia ngày này</b>${fl.length ? `<div class="ins info"><b>🍽️ Đã ghi ở mục Ăn uống</b><div class="sub">${fl.map(x => round(x.e.q, 1) + ' × ' + esc(x.e.n) + ' (' + round(x.eth / 10, 1) + ' đơn vị cồn)').join('<br>')}</div><div class="sub">Tính tự động. Nếu ghi thêm cùng số bia ở dưới, app lấy số lớn hơn, không cộng đôi.</div></div>` : ''}${alc}${xs}
  <div class="sub mt">Rượu bia khác (ghi theo thể tích và nồng độ):</div><div class="grid3"><div><label>Tên</label><input id="tk-xn" placeholder="vd Rượu nhà"></div><div><label>ml</label><input id="tk-xml" inputmode="decimal" placeholder="100"></div><div><label>Độ cồn %</label><input id="tk-xabv" inputmode="decimal" placeholder="40"></div></div><button class="btn block mt" data-a="tkX">Thêm rượu bia khác</button>
  <button class="btn block mt tkck${e.drank ? ' on' : ''}" data-a="tkDrank">${e.drank ? '✅' : '⬜'} Có uống nhưng không nhớ số lượng</button>${sum}
  <label>Ghi chú</label><input data-in="tkNote" value="${esc(e.note || '')}" placeholder="vd: nhậu tối, đau khớp, uống nhiều nước"></div>
  <div class="grid2 mt"><a class="btn" href="#/body">⚖️ Ghi cân nặng</a><a class="btn" href="#/health">🩺 Acid uric, triglyceride</a></div>
  <h2>Tổng kết năm ${y}</h2><div class="row"><button class="btn sm" data-a="tkYear" data-v="-1">‹ ${y - 1}</button><b class="sp" style="text-align:center">Năm ${y}</b><button class="btn sm" data-a="tkYear" data-v="1" ${y >= +today.slice(0, 4) ? 'disabled' : ''}>${y + 1} ›</button></div>${tkYearCard(y)}
  <h2>Theo từng tháng (năm ${y})</h2><div class="card">${year}<button class="btn block mt" data-a="tkXlsx">📊 Xuất Excel năm ${y} (.xlsx)</button><div class="sub">File có 2 trang: theo ngày (thuốc, thói quen, rượu bia, ghi chú) và theo tháng.</div></div>
  ${tkCompare(y)}
  <h2>Quản lý danh sách</h2>${manage}
  <h2>Nhập từ file</h2><div class="card"><label class="btn block" style="margin:0">📥 Nhập file theo dõi (.json)<input type="file" accept="application/json" data-in="himport" hidden></label><div class="sub mt">Dùng cùng nút nhập file sức khoẻ. Dữ liệu cũ được giữ, chỉ bổ sung thêm.</div></div>
  <div class="sub mt">Đơn vị cồn tính theo công thức: ml × % × 0,789 ÷ 10 g. Số liệu rượu bia chỉ để theo dõi, thuốc cần dùng theo chỉ định bác sĩ.</div>`;
}
const trkQuick = () => { const T = trkFix(), k = dk(), e = T.days[k] || { ck: {} }, meds = T.items.filter(i => i.t === 'med'), eth = trkDayEth(k);
  return `<h2>Thuốc và rượu bia hôm nay</h2>${stkWarn()}<div class="card">${meds.map(i => `<button class="btn sm tkck${e.ck && e.ck[i.id] ? ' on' : ''}" data-a="tkCkH" data-id="${i.id}" style="margin:0 6px 6px 0">${e.ck && e.ck[i.id] ? '✅' : '⬜'} ${esc(i.n)}</button>`).join('')}<div class="row"><span class="sp sub">${trkDrank(k) ? '🍺 Hôm nay có uống' + (eth ? ': ' + round(eth / 10, 1) + ' đơn vị cồn' : '') : 'Hôm nay chưa ghi rượu bia'}</span><a class="btn sm" href="#/track">Mở bảng tháng</a></div></div>`; };

/* ---------- Gút và acid uric ---------- */
const GJOINT = ['Ngón chân cái', 'Mu bàn chân', 'Mắt cá chân', 'Gối', 'Cổ tay, bàn tay', 'Khác'];
const goutFix = () => { if (!S.gout || !Array.isArray(S.gout.flares)) S.gout = { flares: [] }; return S.gout; };
const dAdd = (k, n) => dk(new Date(k + 'T12:00').getTime() + n * DAY);
const medId = re => { const i = trkFix().items.find(x => re.test(x.n)); return i ? i.id : null; };
const medOn = (id, k) => { const d = id && S.trk && S.trk.days ? S.trk.days[k] : null; return !!(d && d.ck && d.ck[id]); };
const medDays = (id, n, to = dk()) => { let c = 0; for (let i = 0; i < n; i++) if (medOn(id, dAdd(to, -i))) c++; return c; };
const medStreak = id => { let c = 0; for (let i = 0; i < 60; i++) { if (medOn(id, dk(Date.now() - i * DAY))) c++; else if (i > 0 || c) break; } return c; };
const flaresIn = (days) => goutFix().flares.filter(f => f.date >= dk(Date.now() - days * DAY)).sort((a, b) => b.date.localeCompare(a.date));
/* Gút và tập luyện: cơn đang diễn ra (acute) hoặc vừa dứt dưới 7 ngày (after). Chỉ là nhắc an toàn, không phải chỉ định y khoa. */
function flareState() {
  const t = dk(), L = goutFix().flares.filter(f => f.date <= t).map(f => { const end = f.end || dAdd(f.date, Math.max(1, f.days || 7)); return { f, end, acute: t < end, after: t >= end && t < dAdd(end, 7), day: Math.round((kDate(t) - kDate(f.date)) / DAY) + 1 }; }).filter(x => x.acute || x.after);
  if (!L.length) return null; const ac = L.filter(x => x.acute), use = ac.length ? ac : L;
  return { acute: ac.length > 0, joints: [...new Set(use.map(x => x.f.joint))], pain: Math.max(...use.map(x => x.f.pain || 0)), day: Math.max(...use.map(x => x.day)), ids: use.map(x => x.f.id) };
}
const JREG = j => /Ngón chân|Mu bàn chân|Mắt cá/.test(j) ? 'foot' : /Gối/.test(j) ? 'knee' : /tay/.test(j) ? 'hand' : '';
function jointLoad(ex) {
  const id = ex.id, g = ex.g, r = new Set(), plank = /^(plank|bear-crawl|mountain-climber|ab-roller)/.test(id) && id !== 'plank-reverse';
  if (['Chân', 'Bắp chân', 'Cardio', 'Thể thao'].includes(g) && !/^(pb-shadow|vn-punch)$/.test(id)) { if (!/^(leg-ext|leg-curl|mr-leg-curl-band)$/.test(id)) r.add('foot'); if (g !== 'Bắp chân' || id === 'pb-ankle-hops') r.add('knee'); }
  if (/^(pb-shadow|vn-punch)$/.test(id)) { r.add('foot'); r.add('hand'); }
  if (g === 'Mông') { if (!/^(side-leg-raise|clamshell)$/.test(id)) r.add('knee'); if (!/^(side-leg-raise|clamshell|donkey-kick|fire-hydrant)$/.test(id)) r.add('foot'); }
  if (plank || /^(pushup|knee-pushup|mr-rack-pull|mr-rdl-barbell|mr-barbell-row|mr-smith-row|mr-landmine-|rd-landmine|db-farmer|mr-woodchop|yoga-(downdog|warrior2|triangle|chair|tree|bridge)|vn-(duong-sinh|thai-cuc)|stretch-hipflexor)/.test(id)) r.add('foot');
  if (/^(knee-pushup|ab-roller|mr-cable-crunch|bird-dog|mountain-climber|plank-(bear|dance|knee|walkout)|bear-crawl|db-farmer|mr-rack-pull|mr-rdl-barbell|mr-landmine-(twist|row)|mr-woodchop|yoga-(catcow|warrior2|chair|pigeon|child|tree|bridge)|vn-(duong-sinh|thai-cuc)|stretch-hipflexor)/.test(id)) r.add('knee');
  if (['Ngực', 'Vai', 'Lưng', 'Tay trước', 'Tay sau'].includes(g) && id !== 'superman') r.add('hand');
  if ((plank && !/^(plank|plank-hip-dip)$/.test(id)) || /^(plank-reverse|bird-dog|db-farmer|mr-(hanging|woodchop|pallof|landmine|cable-crunch|smith-squat|barbell-squat|smith-split|db-rdl|cable-pullthrough|good-morning)|twister-|db-(goblet|lunge-walk|step-up|sumo-dl|thruster|calf)|donkey-kick|fire-hydrant|jump-rope|yoga-(downdog|catcow|cobra)|stretch-chest)/.test(id)) r.add('hand');
  return r;
}
const riskEx = (ex, F) => { if (!F) return ''; const l = jointLoad(ex); return F.joints.filter(j => l.has(JREG(j))).map(j => j.toLowerCase()).join(', '); };
const riskCount = (ids, F) => ids.filter(id => riskEx(exOf(id), F)).length;
const safeRoutine = F => S.routines.filter(r => r.ex.length && !riskCount(r.ex.map(e => e.id), F)).sort((a, b) => lastDoneOf(a.id) - lastDoneOf(b.id))[0] || null;
const drankWhen = () => { const t = dk(); return trkDrank(t) ? 'Hôm nay' : trkDrank(dAdd(t, -1)) ? 'Hôm qua' : ''; };
function goutTrain(inWorkout) {
  const F = flareState(), dr = drankWhen(); let h = '';
  if (F) {
    const jn = esc(F.joints.join(', ').toLowerCase()), known = F.joints.some(JREG), rest = F.acute && F.pain >= 7, sf = !inWorkout && !rest && known ? safeRoutine(F) : null;
    h += `<div class="ins warn"><b>${F.acute ? `🦶 Đang có cơn gút ở ${jn} (ngày thứ ${F.day}, đau ${F.pain}/10)` : `🦶 Vừa dứt cơn gút ở ${jn}`}</b><div class="sub">${rest ? 'Đau nhiều: nên nghỉ tập hôm nay, kê cao và chườm lạnh khớp đau.' : F.acute ? 'Khớp còn sưng, nóng, đau thì để khớp đó nghỉ hẳn. Chỉ tập nhẹ các phần khác nếu thấy khoẻ.' : 'Tuần đầu sau cơn: tập lại từ từ, tạ nhẹ hơn thường lệ, dừng ngay nếu khớp đau lại.'} Uống đủ nước. Bác sĩ dặn khác thì theo bác sĩ.${known ? ` Bài dồn lực lên khớp này có dấu ⚠️.` : ''}</div>${sf ? `<div class="row mt"><span class="sp"><b>Buổi tránh được khớp này: ${esc(sf.name)}</b></span><button class="btn sm" data-a="start" data-id="${sf.id}">Tập</button></div>` : ''}${F.acute && !inWorkout ? '<div class="row mt"><button class="btn sm" data-a="gtEnd">Cơn gút đã hết</button><a class="btn sm" href="#/gout">Mở mục Gút</a></div>' : ''}</div>`;
  }
  if (dr) h += `<div class="ins info"><b>🍺 ${dr} có uống rượu bia</b><div class="sub">${dr === 'Hôm nay' ? 'Chưa tỉnh hẳn thì đừng tập tạ. ' : ''}Tập nhẹ, không tập đến kiệt sức, uống thêm nước trước và trong khi tập vì mất nước dễ kích cơn gút.</div></div>`;
  return h;
}
function flareTrig(f) {
  const ks = [-3, -2, -1, 0].map(n => dAdd(f.date, n)), units = ks.map(k => trkDayEth(k) / 10), w = ks.map(k => S.water[k] || 0).filter(v => v > 0);
  return { alc: ks.some(k => trkDrank(k)), uMax: Math.max(...units), uSum: units.reduce((a, b) => a + b, 0), pur: ks.filter(k => foodOf(k).length >= 2 && dayPurine(k) > purLimit()).length, low: w.length >= 2 && avgOf(w) < 1500, wAvg: w.length ? avgOf(w) : 0, logged: ks.some(k => foodOf(k).length || trkOf(k)) };
}
const alcBase = () => { let c = 0; for (let i = 0; i < 365; i++) { const e = dk(Date.now() - i * DAY); if ([0, 1, 2, 3].some(n => trkDrank(dAdd(e, -n)))) c++; } return c / 365; };
function goutRisk() {
  const t = dk(), y = dAdd(t, -1), f = []; let s = 0; const add = (n, txt, tip) => { s += n; f.push({ n, txt, tip }); };
  const u48 = (trkDayEth(t) + trkDayEth(y)) / 10;
  if (u48 >= 4) add(4, `Rượu bia 2 ngày qua: ${round(u48, 1)} đơn vị cồn`, 'Uống nhiều nước, không uống thêm và để ý khớp.');
  else if (u48 > 0 || trkDrank(t) || trkDrank(y)) add(3, 'Có uống rượu bia trong 2 ngày qua', 'Uống đủ nước, tránh uống tiếp.');
  if ([t, y].some(k => foodOf(k).length >= 2 && dayPurine(k) > purLimit())) add(2, 'Purin vượt giới hạn trong 2 ngày qua', 'Bữa tới chọn món ít purin, tránh nội tạng, hải sản, nước hầm.');
  if ((S.water[y] || 0) > 0 && S.water[y] < 1500) add(1, 'Hôm qua uống nước dưới 1,5 lít', 'Uống đều trong ngày, mục tiêu 2 đến 2,5 lít.');
  if (rapidDrop()) add(1, 'Cân nặng giảm nhanh gần đây', 'Giảm cân quá nhanh có thể làm acid uric tăng tạm thời, nên giảm từ từ.');
  if (flaresIn(14).length) add(1, 'Vừa có cơn gút trong 14 ngày qua', 'Khớp còn dễ tái phát, tránh rượu bia và thức ăn nhiều purin.');
  const ul = hLatest('uric'); if (ul && ul.v >= 9) add(2, `Acid uric lần gần nhất ${round(ul.v, 1)} mg/dL (rất cao)`, 'Hỏi bác sĩ về điều chỉnh thuốc hạ acid uric.'); else if (ul && ul.v > 7) add(1, `Acid uric lần gần nhất ${round(ul.v, 1)} mg/dL (cao)`, 'Duy trì thuốc và chế độ ăn theo chỉ định.');
  const fx = medId(/febuxostat/i); if (fx && medDays(fx, 14) >= 3 && !medOn(fx, y)) add(1, 'Hôm qua chưa ghi uống Febuxostat', 'Nếu quên, uống đều trở lại theo chỉ định, không uống gấp đôi.');
  return { s, f, lvl: s >= 5 ? ['Cao', 'warn', '🔴'] : s >= 3 ? ['Trung bình', 'info', '🟠'] : ['Thấp', 'good', '🟢'] };
}
const goutRiskCard = (link = true) => {
  const R = goutRisk();
  return `<div class="ins ${R.lvl[1]}"><b>${R.lvl[2]} Nguy cơ lên cơn gút hôm nay: ${R.lvl[0]} (${R.s} điểm)</b>${R.f.length ? `<ul class="sub" style="margin:6px 0 0;padding-left:18px">${R.f.map(x => `<li>${esc(x.txt)}. ${esc(x.tip)}</li>`).join('')}</ul>` : '<div class="sub">Chưa thấy yếu tố nguy cơ nào trong dữ liệu 2 ngày qua.</div>'}<div class="sub mt">Ước tính từ các yếu tố nguy cơ đã biết dựa trên dữ liệu anh ghi, không phải chẩn đoán. Nếu khớp sưng, nóng, đỏ, đau, hãy ghi lại và liên hệ bác sĩ.</div>${link ? '<a class="btn sm mt" href="#/gout">Mở mục Gút và acid uric</a>' : ''}</div>`;
};
const goutHome = () => (uricHigh() || goutFix().flares.length || medId(/febuxostat/i) && medDays(medId(/febuxostat/i), 30)) ? `<h2>Gút và acid uric</h2>${goutRiskCard(true)}` : '';
function vGout() {
  const G = goutFix(), ul = hLatest('uric'), recs = S.health.records.filter(r => r.v && r.v.uric != null).sort((a, b) => a.date - b.date), TG = 6;
  const fx = medId(/febuxostat/i), mb = medId(/mobic|meloxicam/i), f12 = flaresIn(365), all = [...G.flares].sort((a, b) => b.date.localeCompare(a.date));
  const since = ul ? Math.floor((Date.now() - ul.date) / DAY) : null;
  const uricCard = ul ? `<div class="card"><div class="row"><b style="font-size:26px">${round(ul.v, 2)}</b><span class="sub">mg/dL ngày ${fmtD(ul.date)} (≈ ${Math.round(ul.v * 59.48)} µmol/L)</span></div>
    <div class="bar"><i class="${ul.v > TG ? 'over' : ''}" style="width:${Math.min(100, TG / Math.max(ul.v, TG) * 100)}%"></i></div>
    <div class="sub">${ul.v > TG ? `Mục tiêu thường dùng khi đã điều trị là dưới ${TG} mg/dL (người có hạt tophi thường dưới 5). Hiện cao hơn ${round(ul.v - TG, 2)} mg/dL (cần giảm khoảng ${Math.round((ul.v - TG) / ul.v * 100)}%).` : `Đang dưới mục tiêu ${TG} mg/dL. Duy trì thuốc và lối sống, xét nghiệm lại định kỳ.`}</div>
    ${ul.prev ? `<div class="sub">Lần trước ${round(ul.prev.v, 2)} mg/dL (${fmtD(ul.prev.date)}): ${ul.v < ul.prev.v ? 'giảm' : ul.v > ul.prev.v ? 'tăng' : 'không đổi'} ${round(Math.abs(ul.v - ul.prev.v), 2)} mg/dL.</div>` : ''}
    <div class="sub">Đã ${since} ngày kể từ lần xét nghiệm gần nhất. Hướng dẫn chung: khi đang chỉnh thuốc nên xét nghiệm sau mỗi vài tuần, khi đã ổn định thì khoảng 6 tháng một lần. Hỏi bác sĩ lịch phù hợp với anh.</div>
    ${recs.length > 1 ? `<div class="sub mt">Các lần đo: ${recs.slice(-8).map(r => fmtD(r.date) + ': ' + round(r.v.uric, 2)).join(' · ')}</div>` : ''}<a class="btn sm mt" href="#/health">Thêm kết quả xét nghiệm</a></div>` : '<div class="empty">Chưa có kết quả acid uric. Hãy thêm ở Hồ sơ sức khoẻ.</div>';
  const alcB = alcBase(), trg = f12.map(flareTrig), nA = trg.filter(x => x.alc).length, nP = trg.filter(x => x.pur).length, nW = trg.filter(x => x.low).length;
  const agg = f12.length >= 2 ? `<div class="ins info"><b>Yếu tố trước cơn (3 ngày trước đến ngày lên cơn)</b><div class="sub">Có uống rượu bia: ${nA}/${f12.length} cơn (${Math.round(nA / f12.length * 100)}%)${alcB ? `, trong khi ${Math.round(alcB * 100)}% các khoảng 4 ngày bất kỳ trong năm có uống` : ''}. Purin vượt giới hạn: ${nP}/${f12.length} cơn. Uống nước dưới 1,5 lít: ${nW}/${f12.length} cơn. Số cơn còn ít và dữ liệu chưa ghi đủ nên chỉ để tham khảo.</div></div>` : '<div class="sub">Ghi từ 2 cơn trở lên để app so sánh các yếu tố trước cơn với ngày bình thường.</div>';
  const list = all.length ? all.map(f => { const t = flareTrig(f), tg = [t.alc ? `🍺 có uống rượu bia (tối đa ${round(t.uMax, 1)} đơn vị/ngày)` : '', t.pur ? `🧪 purin vượt giới hạn ${t.pur} ngày` : '', t.low ? `💧 nước TB ${Math.round(t.wAvg)} ml` : ''].filter(Boolean);
    return `<div class="item"><div class="sp"><b>${fmtD(new Date(f.date + 'T12:00'))}/${f.date.slice(0, 4)} · ${esc(f.joint)} · đau ${f.pain}/10${f.days ? ' · ' + f.days + ' ngày' : ''}</b>${f.note ? `<div class="sub">${esc(f.note)}</div>` : ''}<div class="sub">${tg.length ? tg.join(' · ') : t.logged ? 'Không thấy yếu tố rõ trong dữ liệu đã ghi.' : 'Chưa có dữ liệu ăn uống hoặc rượu bia quanh ngày này.'}</div></div><button class="x" data-a="gtDel" data-id="${f.id}">✕</button></div>`; }).join('') : '<div class="empty">Chưa ghi cơn gút nào.</div>';
  const iv = all.length > 1 ? all.slice(0, -1).map((f, i) => Math.round((new Date(f.date) - new Date(all[i + 1].date)) / DAY)) : [];
  const fxd = fx ? medDays(fx, 30) : 0, mbd = mb ? medDays(mb, 30) : 0, mbs = mb ? medStreak(mb) : 0, alt = hLatest('alt'), ast = hLatest('ast'), cr = hLatest('creat');
  const labL = (l, nm) => l ? `${nm} ${round(l.v, 1)} (${fmtD(l.date)})` : `${nm}: chưa có`;
  const meds = `<div class="card"><b>💊 Febuxostat</b><div class="sub">30 ngày qua có ghi uống: <b>${fxd}/30</b> ngày. Thuốc hạ acid uric chỉ có tác dụng khi dùng đều theo chỉ định. Nếu anh uống đều mà chưa tick, hãy ghi ở <a href="#/track" style="text-decoration:underline">Thuốc và rượu bia theo ngày</a>.</div>
    <div class="sub">Theo dõi khi dùng: ${[labL(alt, 'ALT'), labL(ast, 'AST'), labL(cr, 'creatinine')].join(' · ')}. Hỏi bác sĩ lịch xét nghiệm men gan, chức năng thận. Nếu có bệnh tim mạch, hỏi thêm về an toàn tim mạch của thuốc này.</div>
    <hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><b>💊 Mobic (thuốc giảm đau chống viêm)</b><div class="sub">30 ngày qua có ghi dùng: <b>${mbd}</b> ngày${mbs >= 2 ? `, đang liên tiếp ${mbs} ngày` : ''}.</div>
    ${mbd >= 10 || mbs >= 5 ? '<div class="ins warn"><b>⚠️ Dùng nhiều ngày</b><div class="sub">Nhóm thuốc này dùng kéo dài có thể ảnh hưởng dạ dày, thận và huyết áp. Anh có gan nhiễm mỡ, nên báo bác sĩ về số ngày dùng.</div></div>' : ''}
    <div class="sub">Lưu ý chung: uống sau ăn, không uống cùng rượu bia (dễ tổn thương dạ dày), không tự dùng thêm thuốc giảm đau cùng nhóm. Chỉ dùng theo chỉ định của bác sĩ.</div></div>`;
  const form = `<div class="card"><div class="grid2"><div><label>Ngày bắt đầu</label><input id="gt-date" type="date" value="${dk()}" max="${dk()}"></div><div><label>Vị trí khớp</label><select id="gt-joint">${GJOINT.map(j => `<option>${j}</option>`).join('')}</select></div></div>
    <div class="grid2"><div><label>Mức đau (1 đến 10)</label><input id="gt-pain" inputmode="numeric" placeholder="vd 7"></div><div><label>Kéo dài (ngày)</label><input id="gt-days" inputmode="numeric" placeholder="vd 3"></div></div><label>Ghi chú (thuốc đã dùng, có sốt không...)</label><input id="gt-note" placeholder="vd: sưng đỏ ngón chân cái, uống Mobic"><button class="btn pri block mt" data-a="gtAdd">Lưu cơn gút</button></div>`;
  return `${head('Gút và acid uric', '#/profile')}${goutRiskCard(false)}<h2>Acid uric và mục tiêu</h2>${uricCard}
  <h2>Nhật ký cơn gút</h2><div class="card"><div class="grid3"><div style="text-align:center"><b style="font-size:22px">${f12.length}</b><div class="sub">cơn / 12 tháng</div></div><div style="text-align:center"><b style="font-size:22px">${all.length ? Math.max(0, Math.floor((Date.now() - new Date(all[0].date)) / DAY)) : '–'}</b><div class="sub">ngày từ cơn gần nhất</div></div><div style="text-align:center"><b style="font-size:22px">${iv.length ? Math.round(avgOf(iv)) : '–'}</b><div class="sub">ngày giữa 2 cơn (TB)</div></div></div></div>${agg}${list}
  <h2>Ghi cơn gút mới</h2>${form}<h2>Thuốc và theo dõi an toàn</h2>${meds}
  <h2>Khi lên cơn gút cấp</h2><div class="card"><ul class="sub" style="margin:0;padding-left:18px"><li>Nghỉ ngơi, kê cao chân, chườm lạnh vài lần mỗi ngày, uống nhiều nước.</li><li>Dùng đúng thuốc bác sĩ đã dặn cho cơn cấp. Không tự ngưng thuốc hạ acid uric giữa chừng khi chưa hỏi bác sĩ.</li><li>Tránh rượu bia, nội tạng, hải sản, nước hầm xương.</li><li>Đi khám sớm nếu: sốt, khớp sưng đỏ nóng rõ, đau không giảm sau 1 đến 2 ngày, hoặc nhiều khớp cùng lúc. Đi cấp cứu nếu đau ngực, khó thở.</li></ul></div>
  <div class="sub mt">Nội dung chỉ để tự theo dõi và chuẩn bị hỏi bác sĩ, không thay thế chẩn đoán hay chỉ định điều trị.</div>`;
}
function goutDoc(d) {
  const recs = S.health.records.filter(r => r.v && r.v.uric != null).sort((a, b) => a.date - b.date), f12 = flaresIn(365), fx = medId(/febuxostat/i), mb = medId(/mobic|meloxicam/i), n = d.weeks * 7;
  const Y = tkYearStat(new Date().getFullYear()), L = [];
  L.push(`Acid uric: ${recs.length ? recs.slice(-8).map(r => fmtD(r.date) + ' ' + round(r.v.uric, 2)).join('; ') + ' mg/dL' : 'chưa có kết quả'}`);
  L.push(`Cơn gút 12 tháng: ${f12.length ? f12.length + ' cơn (' + f12.map(f => fmtD(new Date(f.date + 'T12:00')) + ' ' + f.joint + ' đau ' + f.pain + '/10').join('; ') + ')' : 'không ghi nhận'}`);
  L.push(`Thuốc đã ghi ${n} ngày qua: Febuxostat ${fx ? medDays(fx, n) : 0} ngày, Mobic ${mb ? medDays(mb, n) : 0} ngày`);
  L.push(`Rượu bia: ${Y.drink}/${Y.n} ngày trong năm có uống (${pc(Y.pct)}); ${round(d.unitsWk, 1)} đơn vị cồn/tuần trong kỳ báo cáo`);
  if (d.nut) L.push(`Ngày purin vượt giới hạn ${purLimit()} mg: ${d.nut.puOver}/${d.nut.n}`);
  return L;
}

/* ---------- Video hướng dẫn tập ---------- */
const ytUrl = n => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(n + ' cách tập đúng kỹ thuật');
const vidBtns = ex => { const mine = (S.exVid || {})[ex.id]; return `<div class="row mt" style="gap:6px;flex-wrap:wrap">${ex.vids ? ex.vids.map(v => `<a class="btn sm" href="${SPRING_VID}&t=${v[1]}s" target="_blank" rel="noopener">▶️ ${esc(v[0])} (${Math.floor(v[1] / 60)}:${String(v[1] % 60).padStart(2, '0')})</a>`).join('') : `<a class="btn sm" href="${ytUrl(ex.name)}" target="_blank" rel="noopener">▶️ Xem video hướng dẫn</a>`}${mine ? `<a class="btn sm" href="${esc(mine)}" target="_blank" rel="noopener">🎬 Video của tôi</a>` : ''}<button class="btn sm" data-a="exVid" data-id="${esc(ex.id)}">${mine ? 'Đổi' : 'Gắn'} link video</button></div>`; };

/* ---------- Chụp ảnh tính calo bằng AI (dùng khoá API của bạn) ---------- */
const AIK = 'mgh-ai-v1', AI_DEF = { gemini: 'gemini-2.5-flash', claude: 'claude-haiku-5-5' };
let AI = (() => { try { return { p: 'gemini', key: '', model: '', ...JSON.parse(localStorage.getItem(AIK)) }; } catch (e) { return { p: 'gemini', key: '', model: '' }; } })();
const aiSave = () => { try { localStorage.setItem(AIK, JSON.stringify(AI)); } catch (e) {} };
let scan = { img: null, res: null, busy: false, err: '', ref: 'none', note: '' };
const SCAN_REF = { none: 'Không có vật tham chiếu. Giả định đĩa ăn đường kính 24–26 cm, bát cơm miệng 11–12 cm.', chopsticks: 'Có đôi đũa trong ảnh (dài khoảng 23–25 cm), dùng làm thước đo.', spoon: 'Có muỗng canh trong ảnh (dài khoảng 17–19 cm), dùng làm thước đo.', card: 'Có thẻ ngân hàng trong ảnh (8,56 × 5,4 cm), dùng làm thước đo.', hand: 'Có bàn tay người lớn cạnh món (lòng bàn tay ngang khoảng 8–9 cm), dùng làm thước đo.' };
const aiImg = file => new Promise((res, rej) => { const r = new FileReader(); r.onerror = () => rej(new Error('img')); r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('img')); im.onload = () => { const sc = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.78)); }; im.src = r.result; }; r.readAsDataURL(file); });
const aiPrompt = () => `Bạn là chuyên gia dinh dưỡng am hiểu món Việt. Hãy phân tích ảnh bữa ăn và trả về DUY NHẤT một đối tượng JSON, không thêm chữ nào khác, đúng dạng:
{"items":[{"name":"tên món tiếng Việt","grams":số gram (hoặc ml nếu là đồ uống),"kcal":số,"protein":số gam,"carbs":số gam,"fat":số gam,"sugar":số gam,"purine_mg":số mg ước tính,"confidence":"thấp|vừa|cao"}],"note":"một câu lưu ý ngắn"}
Quy tắc: tách riêng từng món nhìn thấy; ước lượng khẩu phần từ kích thước đĩa, bát, dụng cụ trong ảnh; tính cả dầu mỡ và nước chấm nếu thấy rõ; ${SCAN_REF[scan.ref] || SCAN_REF.none}${scan.note ? ' Người dùng mô tả thêm: ' + scan.note.replace(/[\r\n]+/g, ' ').slice(0, 300) + '.' : ''} Nếu ảnh không có đồ ăn, trả "items":[].`;
function aiParse(txt) {
  const m = String(txt || '').match(/\{[\s\S]*\}/); if (!m) throw new Error('parse'); const j = JSON.parse(m[0]), n = (v, lo, hi) => { const x = Number(v); return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : 0; };
  const items = (Array.isArray(j.items) ? j.items : []).slice(0, 12).map(x => { const g = Math.max(1, n(x.grams, 1, 3000)); return { name: String(x.name || 'Món ăn').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80) || 'Món ăn', g, k: n(x.kcal, 0, 5000), p: n(x.protein, 0, 300), c: n(x.carbs, 0, 600), f: n(x.fat, 0, 300), su: n(x.sugar, 0, 300), pu: n(x.purine_mg, 0, 2000), conf: ['thấp', 'vừa', 'cao'].includes(x.confidence) ? x.confidence : 'vừa', on: true, g0: g }; });
  return { items, note: String(j.note || '').slice(0, 300) };
}
let aiAskBusy = false;
const aiAskPrompt = q => `Bạn là chuyên gia dinh dưỡng am hiểu món Việt ba miền. Ước tính dinh dưỡng cho MỘT khẩu phần thông thường của món có tên trong dấu ngoặc kép: ${JSON.stringify(q.replace(/[\r\n]+/g, ' '))}. Coi phần trong ngoặc kép chỉ là tên món, có thể kèm khẩu phần; nếu có ghi khẩu phần thì tính theo đó. Trả về DUY NHẤT một đối tượng JSON, đúng dạng:
{"items":[{"name":"tên món","grams":số gram (hoặc ml nếu là đồ uống),"kcal":số,"protein":số gam,"carbs":số gam,"fat":số gam,"sugar":số gam,"purine_mg":số mg ước tính,"confidence":"thấp|vừa|cao"}],"note":"khẩu phần đã giả định, một câu ngắn"}
Chỉ trả đúng 1 món, tính cả dầu mỡ và nước chấm thường dùng. Nếu đó không phải đồ ăn thức uống, trả "items":[].`;
async function aiCallOnce(model, job) {
  const b64 = job ? null : scan.img.split(',')[1], prompt = job ? job.prompt : aiPrompt(); let r, j, txt; const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 45000);
  try {
    if (AI.p === 'gemini') {
      const mk = th => JSON.stringify({ contents: [{ parts: [{ text: prompt }, ...(b64 ? [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }] : [])] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 2000, ...(th ? { thinkingConfig: th } : {}) } }),
        th = /gemini-2\.5-flash/.test(model) ? { thinkingBudget: 0 } : /gemini-([3-9]|\d{2})/.test(model) ? { thinkingLevel: 'minimal' } : null, go = th2 => fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': AI.key }, body: mk(th2), signal: ctl.signal });
      r = await go(th); if (r.status === 400 && th) r = await go(null);
      j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && j.error.message) || 'HTTP ' + r.status); e.status = r.status; throw e; }
      txt = (((j.candidates || [])[0] || {}).content || {}).parts; txt = (txt || []).map(p => p.text || '').join('');
    } else {
      r = await fetch('https://api.anthropic.com/v1/messages', { signal: ctl.signal, method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': AI.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model, max_tokens: 1200, messages: [{ role: 'user', content: [...(b64 ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }] : []), { type: 'text', text: prompt }] }] }) });
      j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error((j.error && j.error.message) || 'HTTP ' + r.status); e.status = r.status; throw e; }
      txt = (j.content || []).map(c => c.text || '').join('');
    }
  } catch (e) { if (e.status) throw e; const x = new Error(e && e.name === 'AbortError' ? 'timeout' : 'net'); throw x; } finally { clearTimeout(tm); }
  return aiParse(txt);
}
const aiVer = id => (String(id).match(/\d+(?:\.\d+)?/g) || ['0']).map(Number)[0] || 0;
async function aiModelList(lite = false) {
  let r, j; try {
    if (AI.p === 'gemini') { r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': AI.key } }); j = await r.json().catch(() => ({})); }
    else { r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': AI.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } }); j = await r.json().catch(() => ({})); }
  } catch (e) { throw new Error('net'); }
  if (!r.ok) { const e = new Error((j.error && j.error.message) || 'HTTP ' + r.status); e.status = r.status; throw e; }
  let ids;
  if (AI.p === 'gemini') ids = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')).filter(id => /^gemini/.test(id) && !(lite ? /image|tts|audio|live|embed|robot|computer|imagen|veo|thinking/ : /image|tts|audio|live|embed|robot|computer|imagen|veo|thinking|lite/).test(id));
  else ids = (j.data || []).map(m => m.id).filter(id => /claude/.test(id));
  const rank = id => (AI.p === 'gemini' ? (/flash/.test(id) ? 1000 : 0) : (/haiku/.test(id) ? 1000 : /sonnet/.test(id) ? 500 : 0)) + aiVer(id) * 10 - id.length / 100 - (/preview|exp/.test(id) ? 5 : 0);
  ids.sort((a, b) => rank(b) - rank(a)); if (!ids.length) throw new Error('nomodel'); return ids;
}
const aiPickModel = async () => (await aiModelList())[0];
const aiWait = ms => new Promise(r => setTimeout(r, ms)), AI_BUSY = [500, 502, 503, 504];
async function aiTry(m, job) { for (let i = 0; i < 3; i++) { try { return await aiCallOnce(m, job); } catch (e) { if (!AI_BUSY.includes(e.status) || i === 2) throw e; await aiWait(1500 * (i + 1)); } } }
async function aiScanCall(job) {
  const first = AI.model || AI_DEF[AI.p];
  try { return await aiTry(first, job); }
  catch (e0) {
    if (!(e0.status === 404 || e0.status === 429 || AI_BUSY.includes(e0.status))) throw e0;
    let list; try { list = await aiModelList(true); } catch (e) { throw e0; }
    for (const m of list.filter(x => x !== first).slice(0, 4)) {
      try { const r = await aiTry(m, job); scan.picked = m; if (e0.status === 404) { AI.model = m; aiSave(); } return r; } catch (e) { if (e.status === 401 || e.status === 403) throw e; }
    }
    throw e0;
  }
}
const aiErr = e => { const m = e && e.message, s = e && e.status; return m === 'timeout' ? 'Quá 45 giây chưa có kết quả. Mạng yếu hoặc mô hình đang chậm. Thử lại, hoặc đổi sang mô hình “flash-lite” trong Cài đặt AI.' : m === 'net' ? 'Không kết nối được. Kiểm tra mạng rồi thử lại.' : s === 400 && /key|api/i.test(m) ? 'Khoá API không hợp lệ.' : s === 401 || s === 403 ? 'Khoá API sai hoặc chưa có quyền. Kiểm tra lại khoá.' : s === 404 ? 'Không tìm thấy mô hình "' + (AI.model || AI_DEF[AI.p]) + '". Hãy đổi tên mô hình trong phần cài đặt.' : AI_BUSY.includes(s) ? 'Máy chủ AI đang quá tải (phía nhà cung cấp, không phải lỗi của app). Đã thử tự đổi mô hình khác nhưng chưa được. Đợi vài phút rồi bấm Phân tích lại.' : s === 429 ? 'Đã hết lượt dùng hoặc gọi quá nhanh. Đợi một lúc rồi thử lại.' : m === 'nomodel' ? 'Khoá này chưa có mô hình nào dùng được. Kiểm tra khoá hoặc dùng nhà cung cấp khác.' : m === 'parse' ? 'AI trả về kết quả khó đọc. Hãy thử lại với ảnh rõ hơn.' : 'Lỗi: ' + String(m || 'không rõ').slice(0, 160); };
function vScan() {
  const hasKey = !!AI.key, tot = scan.res ? scan.res.items.filter(x => x.on).reduce((t, x) => ({ k: t.k + x.k, p: t.p + x.p, c: t.c + x.c, f: t.f + x.f, pu: t.pu + x.pu }), { k: 0, p: 0, c: 0, f: 0, pu: 0 }) : null;
  const setup = `<div class="card"><label>Nhà cung cấp AI</label><select id="ai-p"><option value="gemini" ${AI.p === 'gemini' ? 'selected' : ''}>Google Gemini (có hạn mức miễn phí)</option><option value="claude" ${AI.p === 'claude' ? 'selected' : ''}>Anthropic Claude (tính phí theo lượt)</option></select>
    <label>Khoá API</label><input id="ai-key" type="password" autocomplete="off" autocapitalize="off" placeholder="${hasKey ? '•••••••• (đã lưu, nhập mới để thay)' : 'Dán khoá API'}">
    <label>Tên mô hình (để trống dùng mặc định)</label><input id="ai-model" value="${esc(AI.model || '')}" placeholder="${esc(AI_DEF[AI.p])}" autocapitalize="off">
    <button class="btn block mt" data-a="aiAuto">Tự tìm mô hình đang dùng được</button><div class="grid2 mt"><button class="btn pri" data-a="aiSaveKey">Lưu</button>${hasKey ? '<button class="btn danger" data-a="aiClear">Xoá khoá</button>' : '<span></span>'}</div>
    <details class="mt"><summary class="sub">Cách lấy khoá API</summary><ol class="sub" style="padding-left:18px"><li><b>Gemini:</b> mở aistudio.google.com/apikey, đăng nhập Google, bấm Create API key rồi sao chép.</li><li><b>Claude:</b> mở console.anthropic.com, vào API Keys, tạo khoá (cần nạp một ít tiền trước).</li><li>Dán khoá vào ô trên rồi bấm Lưu.</li></ol></details>
    <div class="sub mt">Riêng tư: ảnh được gửi thẳng từ điện thoại của bạn đến nhà cung cấp AI bằng khoá của bạn, không qua máy chủ nào của app. Khoá chỉ lưu trên máy này, không đồng bộ và không nằm trong file xuất. Chỉ chụp món ăn, tránh chụp giấy tờ hay khuôn mặt.</div></div>`;
  if (!hasKey) return `${head('Chụp ảnh tính calo', '#/food')}<div class="ins info"><b>Cần khoá API để dùng AI nhận diện món</b><div class="sub">Làm một lần, mất vài phút. Sau đó chụp ảnh là có ước tính calo, đạm, bột, béo và purin.</div></div>${setup}`;
  const refs = [['none', 'Không có'], ['chopsticks', 'Đôi đũa'], ['spoon', 'Muỗng canh'], ['card', 'Thẻ ATM'], ['hand', 'Bàn tay']];
  const cap = `<div class="card"><div class="grid2"><label class="btn pri" style="margin:0;text-align:center">📷 Chụp ảnh<input type="file" accept="image/*" capture="environment" data-in="scanImg" hidden></label><label class="btn" style="margin:0;text-align:center">🖼️ Chọn từ máy<input type="file" accept="image/*" data-in="scanImg" hidden></label></div>
    ${scan.img ? `<img src="${scan.img}" alt="Ảnh món ăn" style="width:100%;border-radius:14px;margin-top:12px;display:block">` : '<div class="sub mt">Chụp thẳng từ trên xuống, đủ sáng, thấy rõ cả đĩa. Đặt đôi đũa hoặc muỗng cạnh món giúp ước lượng khẩu phần chính xác hơn.</div>'}
    <label>Vật để so sánh kích thước trong ảnh</label><select data-in="scanRef">${refs.map(r => `<option value="${r[0]}" ${scan.ref === r[0] ? 'selected' : ''}>${r[1]}</option>`).join('')}</select>
    <label>Mô tả thêm (không bắt buộc)</label><input data-in="scanNote" value="${esc(scan.note)}" placeholder="vd: 1 bát cơm đầy, thịt kho ít nước mắm">
    <button class="btn pri block mt" data-a="scanGo" ${scan.img && !scan.busy ? '' : 'disabled'}>${scan.busy ? '⏳ Đang phân tích (tối đa 45 giây)...' : '🔎 Phân tích bằng AI'}</button>${scan.err ? `<div class="ins warn"><b>${esc(scan.err)}</b></div>` : ''}</div>`;
  let res = '';
  if (scan.res) {
    res = scan.res.items.length ? `<h2>Kết quả ước tính</h2><div class="card">${scan.res.items.map((x, i) => `<div class="item" style="align-items:flex-start"><label style="margin:0"><input type="checkbox" data-in="scanOn" data-i="${i}" ${x.on ? 'checked' : ''}></label><div class="sp"><input data-in="scanN" data-i="${i}" value="${esc(x.name)}" style="font-weight:700"><div class="grid2 mt"><div><label>Khối lượng (g/ml)</label><input data-in="scanG" data-i="${i}" inputmode="decimal" value="${Math.round(x.g)}"></div><div><label>kcal</label><input data-in="scanK" data-i="${i}" inputmode="decimal" value="${Math.round(x.k)}"></div></div><div class="sub">Đạm ${round(x.p, 1)} g · Bột ${round(x.c, 1)} g · Béo ${round(x.f, 1)} g · Đường ${round(x.su, 1)} g · 🧪 purin ${Math.round(x.pu)} mg · độ tin cậy ${x.conf}</div></div></div>`).join('')}
      <div class="row mt"><b class="sp">Tổng: ${Math.round(tot.k)} kcal · đạm ${Math.round(tot.p)} g · 🧪 ${Math.round(tot.pu)} mg purin</b></div><label>Giờ ăn</label><input id="sc-t" type="time" value="${nowT()}"><button class="btn pri block mt" data-a="scanAdd">Thêm vào nhật ký ăn uống</button></div>${scan.res.note ? `<div class="ins info"><b>Lưu ý từ AI</b><div class="sub">${esc(scan.res.note)}</div></div>` : ''}` : '<div class="ins warn"><b>AI không thấy món ăn trong ảnh</b><div class="sub">Thử chụp gần hơn, đủ sáng, hoặc mô tả thêm.</div></div>';
  }
  return `${head('Chụp ảnh tính calo', '#/food')}${cap}${res}<div class="sub mt">Đây là ước tính từ ảnh, sai số thường khoảng 20 đến 30% hoặc hơn, nhất là nước chấm, dầu mỡ và phần bị che khuất. Hãy chỉnh khối lượng và kcal cho đúng thực tế. Purin chỉ để tham khảo, không phải kết quả xét nghiệm.</div><details class="mt"><summary class="sub">Cài đặt AI (nhà cung cấp, khoá, mô hình)</summary>${setup}</details>`;
}

/* ---------- Cộng đồng & thành tích ---------- */
// Dữ liệu cộng đồng nằm ở khoá riêng, không nằm trong S: không xuất hiện trong bản sao lưu/đồng bộ dữ liệu sức khoẻ.
// Chỉ các SỐ TỔNG HỢP (buổi tập, khối lượng tạ, bước, chuỗi ngày) + biệt danh mới được đẩy lên, và chỉ khi người dùng bật.
const CKEY = 'mgh-club-v1', CL_EMO = ['💪', '🔥', '🏃', '🦁', '🐯', '🐉', '🦅', '⚡', '🌟', '🐺', '🦊', '🐼'];
const CL_RULES = "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n\n    function num(v, mx) { return v is number && v >= 0 && v <= mx; }\n    function okStats(x, s, v, st, km) {\n      return x.keys().hasOnly(['s', 'v', 'st', 'km']) && num(x.s, s) && num(x.v, v) && num(x.st, st) && num(x.km, km);\n    }\n    function ok(d) {\n      return d.keys().hasOnly(['nick', 'emo', 'wk', 'mo', 'w', 'm', 'str', 'wstr', 'ts', 'sh'])\n        && d.nick is string && d.nick.size() >= 2 && d.nick.size() <= 20\n        && d.emo is string && d.emo.size() <= 8\n        && d.wk is string && d.wk.size() == 10 && d.mo is string && d.mo.size() == 7\n        && okStats(d.w, 28, 400000, 600000, 700)\n        && okStats(d.m, 120, 1600000, 2400000, 2800)\n        && num(d.str, 5000) && num(d.wstr, 600) && d.ts is number\n        && d.sh is list && d.sh.size() <= 4;\n    }\n\n    // Bảng xếp hạng công khai: chỉ người đã đăng nhập mới đọc được, chỉ ghi được hồ sơ của chính mình.\n    match /board/{u} {\n      allow read: if request.auth != null;\n      allow create, update: if request.auth != null && request.auth.uid == u && ok(request.resource.data);\n      allow delete: if request.auth != null && request.auth.uid == u;\n    }\n\n    // Nhóm riêng: biết mã nhóm mới vào được; chỉ thành viên mới đọc được danh sách.\n    match /groups/{c} {\n      allow get: if request.auth != null;\n      allow create: if request.auth != null && c.size() == 8\n        && request.resource.data.keys().hasOnly(['name', 'owner', 'ts'])\n        && request.resource.data.owner == request.auth.uid\n        && request.resource.data.name is string && request.resource.data.name.size() <= 30;\n      allow delete: if request.auth != null && resource.data.owner == request.auth.uid;\n\n      match /m/{u} {\n        allow read: if request.auth != null\n          && exists(/databases/$(database)/documents/groups/$(c)/m/$(request.auth.uid));\n        allow create, update: if request.auth != null && request.auth.uid == u\n          && exists(/databases/$(database)/documents/groups/$(c)) && ok(request.resource.data);\n        allow delete: if request.auth != null && request.auth.uid == u;\n      }\n    }\n  }\n}\n";
const clDef = () => ({ nick: '', emo: '💪', pub: false, sh: ['s', 'v', 'st', 'str'], groups: [], cfg: null, hint: false, last: 0 });
let CL = clDef(); try { CL = { ...clDef(), ...JSON.parse(localStorage.getItem(CKEY) || '{}') }; } catch (e) { }
const clSave = () => { try { localStorage.setItem(CKEY, JSON.stringify(CL)); } catch (e) { } };
const CLS = { user: null, ready: false, started: false, busy: '', err: '', mode: 'in', metric: 'v', per: 'w', scope: 'pub', rows: null, loading: false, f: { email: '', pw: '', cfg: '', gname: '', gcode: '' } };
const clCfg = () => CL.cfg || window.CLUB_CFG || null;
const clRe = () => { if (/^#\/club/.test(location.hash)) rerender(); };
const CL_M = { s: ['Buổi tập', '🏋️'], v: ['Khối lượng tạ', '🏗️'], st: ['Bước chân', '👟'], str: ['Chuỗi ngày', '🔥'] };
const clFmt = (m, v) => m === 'v' ? (v >= 1000 ? round(v / 1000, 1).toLocaleString('vi-VN') + ' tấn' : Math.round(v) + ' kg') : m === 'st' ? Math.round(v).toLocaleString('vi-VN') + ' bước' : m === 'str' ? v + ' ngày' : v + ' buổi';

/* --- Thống kê (chỉ tính dữ liệu thật, bỏ dữ liệu demo) --- */
const clSes = () => S.sessions.filter(x => !x.demo), clCar = () => S.cardio.filter(x => !x.demo);
function clDays() { const s = new Set(); clSes().forEach(x => s.add(dk(x.date))); clCar().forEach(x => s.add(dk(x.date))); return s; }
function clStreakNow(days) { const d = new Date(); d.setHours(12, 0, 0, 0); if (!days.has(dk(d.getTime()))) d.setDate(d.getDate() - 1); let n = 0; while (days.has(dk(d.getTime())) && n < 5000) { n++; d.setDate(d.getDate() - 1); } return n; }
function clStreakBest(days) { let best = 0, run = 0, prev = null; for (const k of [...days].sort()) { const [y, m, d] = k.split('-').map(Number), t = new Date(y, m - 1, d, 12).getTime(); run = prev !== null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; prev = t; if (run > best) best = run; } return best; }
function clAgg(a, b) {
  const ss = clSes().filter(s => s.date >= a && s.date < b), cs = clCar().filter(c => c.date >= a && c.date < b), ds = new Set();
  ss.forEach(s => ds.add(dk(s.date))); cs.forEach(c => ds.add(dk(c.date)));
  return { s: ss.length + cs.length, v: Math.round(ss.reduce((t, s) => t + (s.vol || 0), 0)), st: Math.round(cs.reduce((t, c) => t + stepsOf(c), 0)), km: round(cs.reduce((t, c) => t + (c.km || 0), 0), 1), d: ds.size };
}
function clStats() {
  const now = new Date(), w0 = weekStart(now.getTime()), m0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime(), m1 = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(), days = clDays();
  return { w: clAgg(w0, w0 + 7 * DAY), m: clAgg(m0, m1), tot: clAgg(0, Infinity), str: clStreakNow(days), best: clStreakBest(days), wstr: weekStreak(), wk: dk(w0), mo: dk(now.getTime()).slice(0, 7), w0 };
}
function clPayload(st) {
  const g = k => CL.sh.includes(k), pick = x => ({ s: g('s') ? x.s : 0, v: g('v') ? x.v : 0, st: g('st') ? x.st : 0, km: g('st') ? x.km : 0 });
  return { nick: CL.nick, emo: CL.emo, wk: st.wk, mo: st.mo, w: pick(st.w), m: pick(st.m), str: g('str') ? st.str : 0, wstr: g('str') ? st.wstr : 0, ts: Date.now(), sh: [...CL.sh] };
}

/* --- Huy hiệu và thử thách --- */
const CL_B = [['s1', '🎯', 'Buổi tập đầu tiên', 's', 1], ['s10', '🥉', '10 buổi tập', 's', 10], ['s50', '🥈', '50 buổi tập', 's', 50], ['s100', '🥇', '100 buổi tập', 's', 100], ['s250', '🏅', '250 buổi tập', 's', 250], ['s500', '👑', '500 buổi tập', 's', 500],
['v10', '🏋️', '10 tấn tạ tích luỹ', 'v', 1e4], ['v100', '💪', '100 tấn tạ', 'v', 1e5], ['v500', '🦍', '500 tấn tạ', 'v', 5e5], ['v1000', '🦣', '1.000 tấn tạ', 'v', 1e6],
['k50', '🏃', '50 km', 'k', 50], ['k200', '🏃‍♂️', '200 km', 'k', 200], ['k500', '🚀', '500 km', 'k', 500], ['k1000', '🌏', '1.000 km', 'k', 1000],
['p1', '👟', '100.000 bước', 'p', 1e5], ['p2', '👣', '1 triệu bước', 'p', 1e6],
['d3', '🔥', 'Chuỗi 3 ngày', 'd', 3], ['d7', '🔥', 'Chuỗi 7 ngày', 'd', 7], ['d14', '⚡', 'Chuỗi 14 ngày', 'd', 14], ['d30', '🌟', 'Chuỗi 30 ngày', 'd', 30], ['d60', '💎', 'Chuỗi 60 ngày', 'd', 60], ['d100', '🏆', 'Chuỗi 100 ngày', 'd', 100],
['w4', '📆', '4 tuần liền đạt mục tiêu', 'w', 4], ['w12', '📅', '12 tuần liền đạt mục tiêu', 'w', 12], ['w26', '🗓️', '26 tuần liền đạt mục tiêu', 'w', 26], ['w52', '🎖️', '52 tuần liền đạt mục tiêu', 'w', 52]];
const clBv = (st, k) => ({ s: st.tot.s, v: st.tot.v, k: st.tot.km, p: st.tot.st, d: st.best, w: st.wstr })[k] || 0;
const clBadges = st => CL_B.map(b => ({ id: b[0], ico: b[1], n: b[2], cur: clBv(st, b[3]), tar: b[4], ok: clBv(st, b[3]) >= b[4] }));
const clChall = st => [['🏋️', '12 buổi tập trong tháng', st.m.s, 12, 'buổi'], ['📅', '20 ngày hoạt động trong tháng', st.m.d, 20, 'ngày'], ['🏗️', '50 tấn tạ trong tháng', st.m.v, 5e4, 'kg'], ['👟', '150.000 bước trong tháng', st.m.st, 15e4, 'bước']];

/* --- Thẻ thành tích (ảnh PNG để chia sẻ) --- */
function clCardCanvas(st, per) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), ac = S.profile.accent || '#B7E21E', o = per === 'm' ? st.m : st.w;
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#0f1115'); g.addColorStop(1, '#1c2330'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = ac; x.fillRect(0, 0, 1080, 16); x.textBaseline = 'alphabetic';
  const T = (t, px, py, sz, col, w = 'bold', al = 'left') => { x.font = `${w} ${sz}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); };
  const who = CL.nick || (S.profile.name || '').trim() || 'Thành viên My Gym Home';
  T('MY GYM HOME', 70, 120, 40, ac); T(`${CL.emo} ${who}`.slice(0, 26), 70, 230, 76, '#ffffff');
  const lbl = per === 'm' ? 'Tháng ' + st.mo.slice(5) + '/' + st.mo.slice(0, 4) : 'Tuần ' + fmtD(st.w0) + ' – ' + fmtD(st.w0 + 6 * DAY); T(lbl, 70, 300, 44, '#9aa6b8', 'normal');
  const tile = (i, ico, val, lab) => { const px = 70 + (i % 2) * 480, py = 370 + Math.floor(i / 2) * 330; x.fillStyle = '#ffffff12'; x.beginPath(); x.roundRect(px, py, 460, 300, 36); x.fill(); T(ico, px + 40, py + 100, 64, '#fff', 'normal'); T(String(val), px + 40, py + 210, 78, ac); T(lab, px + 40, py + 262, 34, '#9aa6b8', 'normal'); };
  tile(0, '🏋️', o.s, 'buổi tập'); tile(1, '🏗️', o.v >= 1000 ? round(o.v / 1000, 1).toLocaleString('vi-VN') + ' tấn' : o.v + ' kg', 'khối lượng tạ');
  tile(2, '👟', o.st.toLocaleString('vi-VN'), 'bước chân'); tile(3, '🔥', st.str + ' ngày', 'chuỗi ngày liên tiếp');
  const nb = clBadges(st).filter(b => b.ok).length; T(`🏅 ${nb} huy hiệu · ${st.tot.s} buổi tập tổng cộng`, 70, 1100, 40, '#ffffff', 'normal');
  const top = clBadges(st).filter(b => b.ok).slice(-8).map(b => b.ico).join(' '); if (top) T(top, 70, 1180, 56, '#fff', 'normal');
  T('Tập luyện mỗi ngày, tiến bộ mỗi tuần', 70, 1280, 34, '#9aa6b8', 'normal'); return c;
}
async function clShareImg(per) {
  const c = clCardCanvas(clStats(), per), blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) return toast('Không tạo được ảnh');
  const f = new File([blob], 'my-gym-home-thanh-tich.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Thành tích My Gym Home' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Đã tải ảnh về máy');
}

/* --- Lớp kết nối Firebase (tải SDK khi cần; có thể thay bằng bản giả khi kiểm thử) --- */
const clReal = {
  async load() {
    if (this.m) return this.m; const cfg = clCfg(); if (!cfg || !cfg.apiKey || !cfg.projectId) throw { code: 'club/no-config' };
    const B = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const [a, u, f] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
    const app = a.initializeApp(cfg); this.m = { u, f, auth: u.getAuth(app), db: f.getFirestore(app) }; return this.m;
  },
  async watch(cb) { const m = await this.load(); m.u.onAuthStateChanged(m.auth, x => cb(x ? { uid: x.uid, email: x.email || '', name: x.displayName || '' } : null)); },
  async google() { const m = await this.load(), p = new m.u.GoogleAuthProvider(); try { await m.u.signInWithPopup(m.auth, p); } catch (e) { if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await m.u.signInWithRedirect(m.auth, p); else throw e; } },
  async up(e, p) { const m = await this.load(); await m.u.createUserWithEmailAndPassword(m.auth, e, p); },
  async inn(e, p) { const m = await this.load(); await m.u.signInWithEmailAndPassword(m.auth, e, p); },
  async reset(e) { const m = await this.load(); await m.u.sendPasswordResetEmail(m.auth, e); },
  async out() { const m = await this.load(); await m.u.signOut(m.auth); },
  async delUser() { const m = await this.load(); await m.u.deleteUser(m.auth.currentUser); },
  async put(path, d) { const m = await this.load(); await m.f.setDoc(m.f.doc(m.db, ...path.split('/')), d); },
  async get(path) { const m = await this.load(), s = await m.f.getDoc(m.f.doc(m.db, ...path.split('/'))); return s.exists() ? s.data() : null; },
  async del(path) { const m = await this.load(); await m.f.deleteDoc(m.f.doc(m.db, ...path.split('/'))); },
  async list(path, eq) { const m = await this.load(), c = m.f.collection(m.db, ...path.split('/')), q = eq ? m.f.query(c, m.f.where(eq[0], '==', eq[1]), m.f.limit(200)) : m.f.query(c, m.f.limit(200)), s = await m.f.getDocs(q); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
};
const cloud = () => window.__CLOUD || clReal;
function clErr(e) {
  const c = (e && e.code) || '', M = {
    'club/no-config': 'Chưa có cấu hình Firebase. Dán cấu hình ở phần Thiết lập.', 'auth/invalid-credential': 'Sai email hoặc mật khẩu.', 'auth/wrong-password': 'Sai email hoặc mật khẩu.', 'auth/user-not-found': 'Sai email hoặc mật khẩu.',
    'auth/email-already-in-use': 'Email này đã đăng ký. Hãy chuyển sang Đăng nhập.', 'auth/weak-password': 'Mật khẩu cần ít nhất 6 ký tự.', 'auth/invalid-email': 'Email không hợp lệ.', 'auth/missing-password': 'Nhập mật khẩu.',
    'auth/network-request-failed': 'Không có mạng hoặc mạng yếu. Thử lại sau.', 'auth/too-many-requests': 'Thử quá nhiều lần. Đợi vài phút rồi thử lại.', 'auth/popup-closed-by-user': 'Đã đóng cửa sổ đăng nhập.', 'auth/cancelled-popup-request': 'Đã đóng cửa sổ đăng nhập.',
    'auth/unauthorized-domain': 'Tên miền ' + location.hostname + ' chưa được thêm vào Authentication → Settings → Authorized domains.', 'auth/operation-not-allowed': 'Chưa bật phương thức đăng nhập này trong Firebase (Authentication → Sign-in method).',
    'auth/requires-recent-login': 'Cần đăng nhập lại rồi mới xoá được tài khoản. Đăng xuất, đăng nhập lại và thử lần nữa.', 'permission-denied': 'Firebase từ chối (chưa dán Rules hoặc dữ liệu không hợp lệ). Kiểm tra bước 3 phần Thiết lập.', 'unavailable': 'Máy chủ không phản hồi. Thử lại sau.'
  };
  return M[c] || (c ? 'Lỗi: ' + c : e && e.message && /import|fetch|module|network/i.test(e.message) ? 'Không tải được thư viện Firebase. Cần có mạng.' : 'Có lỗi: ' + ((e && e.message) || 'không rõ'));
}
async function clDo(tag, fn) { CLS.busy = tag; CLS.err = ''; clRe(); try { await fn(); } catch (e) { CLS.err = clErr(e); } CLS.busy = ''; clRe(); }
const clNickOk = () => /^[\p{L}\p{N} ._-]{2,20}$/u.test(CL.nick || '');

async function clStart() {
  if (CLS.started || !clCfg()) return; CLS.started = true;
  try { await cloud().watch(u => { CLS.user = u; CLS.ready = true; if (u) { CL.hint = true; clSave(); clPush(); if (!CLS.rows) clLoad(); } clRe(); }); }
  catch (e) { CLS.started = false; CLS.ready = true; CLS.err = clErr(e); clRe(); }
}
async function clPush(force) {
  if (!CLS.user || !clNickOk() || (!CL.pub && !CL.groups.length)) return; if (!force && Date.now() - CL.last < 6e5) return;
  const p = clPayload(clStats()), id = CLS.user.uid; CL.last = Date.now(); clSave();
  try { if (CL.pub) await cloud().put('board/' + id, p); for (const g of CL.groups) await cloud().put(`groups/${g.c}/m/${id}`, p); } catch (e) { CL.last = 0; CLS.err = clErr(e); clRe(); }
}
async function clLoad() {
  if (!CLS.user) return; CLS.loading = true; CLS.err = ''; clRe(); const st = clStats();
  try { CLS.rows = CLS.scope === 'pub' ? await cloud().list('board', CLS.per === 'm' || CLS.metric === 'str' ? ['mo', st.mo] : ['wk', st.wk]) : await cloud().list(`groups/${CLS.scope}/m`); }
  catch (e) { CLS.err = clErr(e); CLS.rows = null; }
  CLS.loading = false; clRe();
}
function clVal(r, m, per, st) {
  if (!(r.sh || []).includes(m)) return null;
  if (m === 'str') { const y = new Date(); y.setHours(0, 0, 0, 0); y.setDate(y.getDate() - 1); return (r.ts || 0) >= y.getTime() ? (r.str || 0) : 0; }
  const cur = per === 'm' ? r.mo === st.mo : r.wk === st.wk; if (!cur) return 0; const o = (per === 'm' ? r.m : r.w) || {}; return o[m] || 0;
}
const clCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = new Uint32Array(8); crypto.getRandomValues(b); return [...b].map(n => a[n % a.length]).join(''); };

/* --- Giao diện --- */
function clMine(st) {
  const row = (t, o) => `<div class="sub mt"><b>${t}</b></div><div class="grid2" style="margin-top:6px"><div class="stat"><b>${o.s}</b><span>🏋️ buổi tập</span></div><div class="stat"><b>${clFmt('v', o.v)}</b><span>🏗️ khối lượng tạ</span></div><div class="stat"><b>${o.st.toLocaleString('vi-VN')}</b><span>👟 bước (từ cardio)</span></div><div class="stat"><b>${o.d}</b><span>📅 ngày hoạt động</span></div></div>`;
  return `<div class="card"><div class="row"><b class="sp">🔥 Chuỗi hiện tại: ${st.str} ngày</b><span class="chip">Kỷ lục ${st.best}</span></div>${row('Tuần này', st.w)}${row('Tháng này', st.m)}
  <div class="grid2 mt"><button class="btn pri" data-a="clShow" data-p="w">📤 Thẻ tuần</button><button class="btn" data-a="clShow" data-p="m">📤 Thẻ tháng</button></div><div class="sub mt">Thẻ là ảnh chỉ có số tổng hợp, để đăng Zalo/Facebook. Không có dữ liệu sức khoẻ.</div></div>`;
}
function clChBar(cur, tar) { const p = Math.min(100, Math.round(cur / tar * 100)); return `<div class="bar"><i style="width:${p}%"></i></div>`; }
function clChCard(st) {
  return `<h2>Thử thách tháng ${st.mo.slice(5)}</h2><div class="card">${clChall(st).map(c => { const ok = c[2] >= c[3]; return `<div style="margin:8px 0"><div class="row"><b class="sp">${ok ? '🏆' : c[0]} ${c[1]}</b><span class="sub">${ok ? 'Hoàn thành' : Math.round(c[2]).toLocaleString('vi-VN') + '/' + c[3].toLocaleString('vi-VN')}</span></div>${clChBar(c[2], c[3])}</div>`; }).join('')}</div>`;
}
function clBadgeCard(st) {
  const L = clBadges(st), got = L.filter(b => b.ok), next = L.filter(b => !b.ok).sort((a, b) => b.cur / b.tar - a.cur / a.tar).slice(0, 3);
  return `<h2>Huy hiệu (${got.length}/${L.length})</h2><div class="card"><div style="display:flex;flex-wrap:wrap;gap:6px">${L.map(b => `<span class="chip" title="${esc(b.n)}" style="${b.ok ? '' : 'opacity:.35;filter:grayscale(1)'}">${b.ico} ${esc(b.n)}</span>`).join('')}</div>
  ${next.length ? `<div class="sub mt"><b>Sắp đạt</b></div>${next.map(b => `<div style="margin:6px 0"><div class="row"><span class="sp">${b.ico} ${esc(b.n)}</span><span class="sub">${Math.round(b.cur).toLocaleString('vi-VN')}/${b.tar.toLocaleString('vi-VN')}</span></div>${clChBar(b.cur, b.tar)}</div>`).join('')}` : ''}</div>`;
}
function clSetup() {
  const dom = location.hostname;
  return `<h2>Thiết lập cộng đồng (làm một lần)</h2><div class="card"><div class="sub">Cần một dự án Firebase miễn phí. Khoảng 10 phút:</div>
  <ol class="sub" style="padding-left:18px;line-height:1.6"><li>Vào <b>console.firebase.google.com</b> → <b>Add project</b> → đặt tên → tắt Google Analytics → Create.</li>
  <li><b>Build → Authentication → Get started</b> → bật <b>Google</b> và <b>Email/Password</b>. Rồi <b>Settings → Authorized domains → Add domain</b>: <b>${esc(dom)}</b></li>
  <li><b>Build → Firestore Database → Create database</b> → chọn vị trí <b>asia-southeast1 (Singapore)</b> → Production mode. Mở tab <b>Rules</b>, xoá hết, dán đoạn Rules bên dưới → <b>Publish</b>.</li>
  <li><b>Project settings (bánh răng) → Your apps → biểu tượng &lt;/&gt; (Web)</b> → đặt tên → Register. Sao chép khối <b>firebaseConfig</b> và dán vào ô dưới.</li></ol>
  <button class="btn block" data-a="clCopyRules">📋 Sao chép Rules (bước 3)</button>
  <label class="mt">Dán firebaseConfig</label><textarea id="cl-cfg" rows="6" data-in="clf" data-f="cfg" placeholder='const firebaseConfig = {&#10;  apiKey: "...",&#10;  authDomain: "...",&#10;  projectId: "...",&#10;  appId: "..."&#10;};'>${esc(CLS.f.cfg)}</textarea>
  <button class="btn pri block mt" data-a="clSaveCfg">💾 Lưu cấu hình</button>
  <div class="sub mt">Khoá trong firebaseConfig không phải mật khẩu và được phép công khai. Bảo mật nằm ở Rules (bước 3). Nếu anh gửi cấu hình cho tôi, tôi có thể gắn vào app để cả nhà không phải dán lại.</div></div>`;
}
function clAuth() {
  const up = CLS.mode === 'up', b = CLS.busy;
  return `<h2>Tài khoản</h2><div class="card"><button class="btn pri block" data-a="clGoogle" ${b ? 'disabled' : ''}>${b === 'g' ? '⏳ Đang mở Google...' : '🔐 Tiếp tục với Google'}</button>
  <div class="sub mt" style="text-align:center">hoặc dùng email</div><div class="tabs"><button class="btn sm ${up ? '' : 'on'}" data-a="clMode" data-v="in">Đăng nhập</button><button class="btn sm ${up ? 'on' : ''}" data-a="clMode" data-v="up">Đăng ký</button></div>
  <label>Email</label><input type="email" autocomplete="email" data-in="clf" data-f="email" value="${esc(CLS.f.email)}"><label>Mật khẩu${up ? ' (ít nhất 6 ký tự)' : ''}</label><input type="password" autocomplete="${up ? 'new-password' : 'current-password'}" data-in="clf" data-f="pw" value="${esc(CLS.f.pw)}">
  <button class="btn block mt" data-a="clEmail" ${b ? 'disabled' : ''}>${b === 'e' ? '⏳ Đang xử lý...' : up ? 'Tạo tài khoản' : 'Đăng nhập'}</button>${up ? '' : '<button class="btn sm block mt" data-a="clReset">Quên mật khẩu? Gửi email đặt lại</button>'}
  <div class="sub mt">Chỉ cần tài khoản khi muốn lên bảng xếp hạng hoặc vào nhóm. Dùng app và xem huy hiệu không cần tài khoản.</div></div>`;
}
function clProfile() {
  const u = CLS.user, sh = k => CL.sh.includes(k), tg = (f, on, t) => `<label class="clt"><input type="checkbox" data-in="clf" data-f="${f}" ${on ? 'checked' : ''}><span class="sp">${t}</span></label>`;
  return `<div class="card"><div class="row"><b class="sp">👤 ${esc(u.name || u.email || 'Đã đăng nhập')}</b><button class="btn sm" data-a="clOut">Đăng xuất</button></div><div class="sub">${esc(u.email)}</div>
  <label class="mt">Biệt danh hiển thị (2–20 ký tự)</label><input data-in="clf" data-f="nick" maxlength="20" value="${esc(CL.nick)}" placeholder="Ví dụ: Khanh Gym">
  <div class="tabs mt">${CL_EMO.map(e => `<button class="btn sm ${CL.emo === e ? 'on' : ''}" data-a="clEmo" data-e="${e}">${e}</button>`).join('')}</div>
  <div class="sub mt"><b>Số liệu được chia sẻ</b> (tắt mục nào thì mục đó hiện "–")</div>${tg('sh:s', sh('s'), '🏋️ Số buổi tập')}${tg('sh:v', sh('v'), '🏗️ Khối lượng tạ')}${tg('sh:st', sh('st'), '👟 Bước chân và km')}${tg('sh:str', sh('str'), '🔥 Chuỗi ngày')}
  ${tg('pub', CL.pub, '🌍 <b>Lên bảng xếp hạng công khai</b> (mọi người dùng app đều thấy biệt danh và số liệu trên)')}
  <button class="btn block mt" data-a="clSync">🔄 Đồng bộ số liệu ngay</button></div>`;
}
function clRows(st) {
  const m = CLS.metric, per = m === 'str' ? 'w' : CLS.per; let rows = (CLS.rows || []).map(r => ({ r, v: clVal(r, m, per, st) }));
  rows.sort((a, b) => (b.v === null ? -1 : b.v) - (a.v === null ? -1 : a.v)); const me = CLS.user && CLS.user.uid;
  if (!rows.length) return '<div class="empty">Chưa có ai trong bảng này. Hãy bật chia sẻ và đồng bộ để là người đầu tiên.</div>';
  return rows.slice(0, 50).map((x, i) => { const top = x.v > 0 && i < 3, medal = x.v > 0 ? ['🥇', '🥈', '🥉'][i] || (i + 1) + '.' : '–';
    return `<div class="item" style="${x.r.id === me ? 'background:var(--acc-soft)' : ''}"><div class="row"><b style="min-width:30px">${medal}</b><span class="sp"><b>${esc(x.r.emo || '')} ${esc(x.r.nick || 'Ẩn danh')}</b>${x.r.id === me ? ' <span class="chip">Bạn</span>' : ''}${i === 0 && x.v > 0 ? ' 🏆' : ''}</span><b style="margin-left:auto">${x.v === null ? '–' : clFmt(m, x.v)}</b></div></div>`; }).join('');
}
function clBoards(st) {
  const m = CLS.metric, sc = CLS.scope, g = CL.groups.find(x => x.c === sc);
  return `<h2>Bảng xếp hạng</h2><div class="card"><div class="tabs"><button class="btn sm ${sc === 'pub' ? 'on' : ''}" data-a="clScope" data-c="pub">🌍 Công khai</button>${CL.groups.map(x => `<button class="btn sm ${sc === x.c ? 'on' : ''}" data-a="clScope" data-c="${x.c}">👥 ${esc(x.n)}</button>`).join('')}</div>
  <div class="tabs">${Object.keys(CL_M).map(k => `<button class="btn sm ${m === k ? 'on' : ''}" data-a="clMetric" data-k="${k}">${CL_M[k][1]} ${CL_M[k][0]}</button>`).join('')}</div>
  ${m === 'str' ? '<div class="sub">Chuỗi ngày tập liên tiếp tính đến hôm nay.</div>' : `<div class="tabs"><button class="btn sm ${CLS.per === 'w' ? 'on' : ''}" data-a="clPer" data-v="w">Tuần này</button><button class="btn sm ${CLS.per === 'm' ? 'on' : ''}" data-a="clPer" data-v="m">Tháng này</button></div>`}
  ${g ? `<div class="row sub"><span class="sp">Mã nhóm: <b>${g.c}</b></span><button class="btn sm" data-a="clCopy" data-c="${g.c}">📋 Chép link mời</button></div>` : ''}
  ${CLS.loading ? '<div class="empty">⏳ Đang tải...</div>' : CLS.rows ? clRows(st) : '<div class="empty">Chưa tải được bảng. Bấm Làm mới.</div>'}
  <button class="btn sm block mt" data-a="clRefresh">🔄 Làm mới</button><div class="sub mt">Số liệu do người dùng tự ghi nên chỉ mang tính vui, thi đua. App giới hạn mức tối đa mỗi tuần/tháng để tránh số ảo quá lố.</div></div>`;
}
function clGroups() {
  const pre = CLS.f.gcode ? `<div class="hint">Anh được mời vào nhóm <b>${esc(CLS.f.gcode)}</b>. Bấm "Tham gia" để vào.</div>` : '';
  return `<h2>Nhóm riêng (gia đình, bạn tập)</h2><div class="card">${CL.groups.length ? CL.groups.map(x => `<div class="row" style="margin:6px 0"><span class="sp">👥 <b>${esc(x.n)}</b> <span class="sub">(${x.c})</span></span><button class="btn sm" data-a="clLeave" data-c="${x.c}">Rời nhóm</button></div>`).join('') : '<div class="sub">Chưa vào nhóm nào.</div>'}
  <label class="mt">Tạo nhóm mới</label><div class="row"><input class="sp" data-in="clf" data-f="gname" maxlength="30" placeholder="Tên nhóm" value="${esc(CLS.f.gname)}"><button class="btn" data-a="clNewG">Tạo</button></div>
  ${pre}<label class="mt">Vào nhóm bằng mã (8 ký tự)</label><div class="row"><input class="sp" data-in="clf" data-f="gcode" maxlength="8" autocapitalize="characters" placeholder="ABCD2345" value="${esc(CLS.f.gcode)}"><button class="btn" data-a="clJoinG">Tham gia</button></div>
  <div class="sub mt">Nhóm riêng: chỉ thành viên mới xem được số liệu của nhau, người ngoài nhóm không thấy. Ai có mã đều vào được, nên chỉ gửi cho người anh tin.</div></div>`;
}
function clDanger() { return `<h2>Quyền riêng tư</h2><div class="card"><div class="sub">Cộng đồng chỉ nhận: biệt danh, biểu tượng và các số tổng hợp anh bật ở trên. Không bao giờ gửi nhật ký ăn uống, cân nặng, xét nghiệm, thuốc, rượu bia, ảnh.</div><button class="btn block mt" data-a="clUnpub">Gỡ khỏi bảng công khai</button><button class="btn block mt" style="color:var(--bad)" data-a="clDelAll">🗑️ Xoá tài khoản và toàn bộ dữ liệu cộng đồng</button></div>`; }
function vClub(param) {
  const st = clStats(), cfg = clCfg();
  if (param && /^[A-Za-z0-9]{8}$/.test(param) && !CLS.f.gcode && !CL.groups.some(g => g.c === param.toUpperCase())) CLS.f.gcode = param.toUpperCase();
  let h = head('🏆 Cộng đồng & thành tích', '#/profile') + clMine(st) + clChCard(st) + clBadgeCard(st);
  if (!cfg) return h + clSetup();
  clStart();
  if (CLS.err && !CLS.user) h += `<div class="ins warn"><b>${esc(CLS.err)}</b></div>`;
  if (!CLS.ready) return h + '<div class="empty">⏳ Đang kết nối cộng đồng...</div>';
  if (!CLS.user) return h + clAuth();
  if (CLS.err) h += `<div class="ins warn"><b>${esc(CLS.err)}</b></div>`;
  return h + clProfile() + clBoards(st) + clGroups() + clDanger() + `<div class="card"><button class="btn sm block" data-a="clSetupShow">⚙️ Xem lại hướng dẫn thiết lập</button></div>${CLS.showSetup ? clSetup() : ''}`;
}
function clHome() {
  const st = clStats(); if (!st.tot.s) return '';
  return `<a class="card" href="#/club" style="display:block;text-decoration:none;color:inherit"><div class="row"><b class="sp">🏆 Thành tích & cộng đồng</b><span class="chip">🔥 ${st.str} ngày</span></div><div class="sub">Tuần này: ${st.w.s} buổi · ${clFmt('v', st.w.v)}${st.w.st ? ' · ' + st.w.st.toLocaleString('vi-VN') + ' bước' : ''}</div></a>`;
}
function clParseCfg(t) {
  const o = {}; String(t || '').replace(/["']?(\w+)["']?\s*:\s*["']([^"']*)["']/g, (_, k, v) => { o[k] = v.trim(); });
  return o.apiKey && o.projectId && o.appId ? { apiKey: o.apiKey, authDomain: o.authDomain || o.projectId + '.firebaseapp.com', projectId: o.projectId, appId: o.appId, ...(o.storageBucket ? { storageBucket: o.storageBucket } : {}), ...(o.messagingSenderId ? { messagingSenderId: o.messagingSenderId } : {}) } : null;
}
function clInput(el, committed) {
  const f = el.dataset.f; if (f in CLS.f) { CLS.f[f] = el.value; return; } if (!committed) return;
  if (f === 'nick') { const v = el.value.trim().replace(/\s+/g, ' '); if (v && !/^[\p{L}\p{N} ._-]{2,20}$/u.test(v)) { toast('Biệt danh 2–20 ký tự: chữ, số, dấu cách, . _ -'); el.value = CL.nick; return; } CL.nick = v; clSave(); clPush(true); toast('Đã lưu biệt danh'); }
  else if (f === 'pub') clPubSet(el.checked, el);
  else if (f.startsWith('sh:')) { const k = f.slice(3); CL.sh = el.checked ? [...new Set([...CL.sh, k])] : CL.sh.filter(x => x !== k); clSave(); clPush(true); }
}
async function clPubSet(on, el) {
  if (on && !clNickOk()) { if (el) el.checked = false; return toast('Nhập biệt danh (2–20 ký tự) trước'); }
  CL.pub = on; clSave();
  if (on) { await clPush(true); toast('Đã lên bảng công khai'); } else if (CLS.user) { try { await cloud().del('board/' + CLS.user.uid); toast('Đã gỡ khỏi bảng công khai'); } catch (e) { CLS.err = clErr(e); } }
  clLoad();
}
const CA = {
  clShow(el) { const p = el.dataset.p, c = clCardCanvas(clStats(), p); modal(`<h3>Thẻ thành tích</h3><img alt="Thẻ thành tích" style="width:100%;border-radius:14px" src="${c.toDataURL('image/png')}"><button class="btn pri block mt" data-a="clShare" data-p="${p}">📤 Chia sẻ / tải ảnh</button><button class="btn block mt" data-a="closeModal">Đóng</button>`); },
  clShare(el) { clShareImg(el.dataset.p); },
  clMode(el) { CLS.mode = el.dataset.v; CLS.err = ''; rerender(); },
  clGoogle() { clDo('g', () => cloud().google()); },
  clEmail() { const e = CLS.f.email.trim(), p = CLS.f.pw; if (!e || !p) return toast('Nhập email và mật khẩu'); clDo('e', () => CLS.mode === 'up' ? cloud().up(e, p) : cloud().inn(e, p)); },
  async clReset() { const e = CLS.f.email.trim(); if (!e) return toast('Nhập email ở trên trước'); try { await cloud().reset(e); toast('Đã gửi email đặt lại mật khẩu (xem cả thư rác)'); } catch (x) { CLS.err = clErr(x); rerender(); } },
  async clOut() { try { await cloud().out(); CLS.rows = null; CL.hint = false; clSave(); toast('Đã đăng xuất'); } catch (e) { CLS.err = clErr(e); } rerender(); },
  clEmo(el) { CL.emo = el.dataset.e; clSave(); clPush(true); rerender(); },
  async clSync() { if (!clNickOk()) return toast('Nhập biệt danh trước'); if (!CL.pub && !CL.groups.length) return toast('Bật "Lên bảng xếp hạng công khai" hoặc vào một nhóm trước'); await clPush(true); toast(CLS.err ? 'Chưa đồng bộ được' : 'Đã đồng bộ'); clLoad(); },
  clScope(el) { CLS.scope = el.dataset.c; CLS.rows = null; clLoad(); },
  clMetric(el) { CLS.metric = el.dataset.k; CLS.rows = null; clLoad(); },
  clPer(el) { CLS.per = el.dataset.v; CLS.rows = null; clLoad(); },
  clRefresh() { clLoad(); },
  clSetupShow() { CLS.showSetup = !CLS.showSetup; rerender(); },
  async clCopyRules() { try { await navigator.clipboard.writeText(CL_RULES); toast('Đã sao chép Rules'); } catch (e) { modal(`<h3>Rules</h3><textarea rows="14" readonly style="width:100%;font-size:11px">${esc(CL_RULES)}</textarea><button class="btn block mt" data-a="closeModal">Đóng</button>`); } },
  clSaveCfg() { const c = clParseCfg(CLS.f.cfg); if (!c) return toast('Chưa đọc được cấu hình: cần apiKey, projectId, appId'); CL.cfg = c; clSave(); CLS.started = false; CLS.ready = false; CLS.err = ''; toast('Đã lưu cấu hình'); rerender(); },
  async clNewG() {
    if (!clNickOk()) return toast('Nhập biệt danh trước'); const n = CLS.f.gname.trim() || 'Nhóm của tôi', c = clCode(), id = CLS.user.uid;
    try { await cloud().put('groups/' + c, { name: n, owner: id, ts: Date.now() }); await cloud().put(`groups/${c}/m/${id}`, clPayload(clStats())); CL.groups.push({ c, n }); CLS.scope = c; CLS.f.gname = ''; clSave(); toast('Đã tạo nhóm ' + n); clLoad(); } catch (e) { CLS.err = clErr(e); rerender(); }
  },
  async clJoinG() {
    if (!clNickOk()) return toast('Nhập biệt danh trước'); const c = CLS.f.gcode.trim().toUpperCase(); if (!/^[A-Z0-9]{8}$/.test(c)) return toast('Mã gồm 8 ký tự'); if (CL.groups.some(g => g.c === c)) return toast('Anh đã ở trong nhóm này');
    try { const m = await cloud().get('groups/' + c); if (!m) return toast('Mã nhóm không đúng'); await cloud().put(`groups/${c}/m/${CLS.user.uid}`, clPayload(clStats())); CL.groups.push({ c, n: m.name || 'Nhóm' }); CLS.scope = c; CLS.f.gcode = ''; clSave(); toast('Đã vào nhóm ' + (m.name || '')); clLoad(); } catch (e) { CLS.err = clErr(e); rerender(); }
  },
  async clLeave(el) { const c = el.dataset.c; if (!confirm('Rời nhóm này? Số liệu của anh sẽ bị xoá khỏi nhóm.')) return; try { await cloud().del(`groups/${c}/m/${CLS.user.uid}`); } catch (e) { } CL.groups = CL.groups.filter(g => g.c !== c); if (CLS.scope === c) CLS.scope = 'pub'; clSave(); CLS.rows = null; clLoad(); },
  async clCopy(el) { const u = location.origin + location.pathname + '#/club/' + el.dataset.c; try { if (navigator.share) { await navigator.share({ title: 'Vào nhóm My Gym Home', text: 'Vào nhóm tập cùng mình, mã ' + el.dataset.c, url: u }); return; } await navigator.clipboard.writeText(u); toast('Đã chép link mời'); } catch (e) { if (e.name !== 'AbortError') prompt('Link mời:', u); } },
  async clUnpub() { CL.pub = false; clSave(); try { await cloud().del('board/' + CLS.user.uid); } catch (e) { } toast('Đã gỡ khỏi bảng công khai'); clLoad(); },
  async clDelAll() {
    if (!confirm('Xoá tài khoản cộng đồng và toàn bộ số liệu đã đăng? Dữ liệu tập trong app trên máy vẫn giữ nguyên.')) return; const id = CLS.user.uid;
    try { try { await cloud().del('board/' + id); } catch (e) { } for (const g of CL.groups) { try { await cloud().del(`groups/${g.c}/m/${id}`); } catch (e) { } } await cloud().delUser(); const cfg = CL.cfg; CL = { ...clDef(), cfg }; clSave(); CLS.rows = null; CLS.user = null; toast('Đã xoá tài khoản và dữ liệu cộng đồng'); } catch (e) { CLS.err = clErr(e); }
    rerender();
  }
};
const clBoot = () => { if (clCfg() && CL.hint) setTimeout(clStart, 2500); };

/* ---------- Giấc ngủ ---------- */
const slMin = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const hmStr = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const tmStr = t => hmStr(slMin(t));
const durStr = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + 'g' + String(m % 60).padStart(2, '0'); };
const slGoal = () => S.profile.sleepGoal || 7.5;
const shiftBed = m => (m - 1080 + 1440) % 1440, unshiftBed = x => (x + 1080) % 1440, shiftWake = m => (m - 720 + 1440) % 1440, unshiftWake = x => (x + 720) % 1440;
const sdOf = a => { if (a.length < 2) return 0; const m = avgOf(a); return Math.sqrt(avgOf(a.map(x => (x - m) ** 2))); };
const QI = ['😫', '😐', '🙂', '🤩'], QT = ['Kém', 'Tạm', 'Tốt', 'Rất tốt'];
const slDur = x => (x.wake - x.bed) / 36e5;
function mkSleep(dstr, bedHM, wakeHM, q) {
  const wake = new Date(dstr + 'T' + wakeHM + ':00').getTime(); let bed = new Date(dstr + 'T' + bedHM + ':00').getTime(); if (bed >= wake) bed -= DAY;
  const h = (wake - bed) / 36e5; if (!isFinite(h) || h < 1 || h > 16) return null;
  return { id: uid(), d: dstr, bed, wake, q: q || 0 };
}
function putSleep(e) { S.sleep = S.sleep.filter(x => x.d !== e.d); S.sleep.push(e); S.sleep.sort((a, b) => a.wake - b.wake); }
function sleepStats(days) {
  const since = Date.now() - days * DAY, L = S.sleep.filter(x => x.wake >= since).sort((a, b) => a.wake - b.wake), n = L.length; if (!n) return { L, n };
  const dur = L.map(slDur), bs = L.map(x => shiftBed(slMin(x.bed))), ws = L.map(x => shiftWake(slMin(x.wake)));
  return { L, n, dur, avg: avgOf(dur), bed: unshiftBed(avgOf(bs)), wake: unshiftWake(avgOf(ws)), sdBed: sdOf(bs), sdWake: sdOf(ws), short: dur.filter(h => h < 6).length };
}
function sleepInsights(days = 14) {
  const st = sleepStats(days), P = S.profile, goal = slGoal(), I = []; if (st.n < 3) return [{ lvl: 'info', title: 'Chưa đủ dữ liệu giấc ngủ', body: `Cần ít nhất 3 đêm có ghi để phân tích (hiện ${st.n}). Mỗi sáng ghi giờ đi ngủ và giờ dậy, hoặc bấm "Đi ngủ" tối và "Thức dậy" sáng.` }];
  const diff = goal - st.avg;
  if (diff > 0.5) I.push({ lvl: 'warn', title: 'Ngủ chưa đủ', body: `Trung bình ${durStr(st.avg)}/đêm, thiếu ${durStr(diff)} so với mục tiêu ${durStr(goal)} (${st.n} đêm). Nợ ngủ tích luỹ khoảng ${durStr(Math.max(0, diff * Math.min(7, st.n)))} trong 7 đêm gần nhất. Thiếu ngủ làm giảm sức mạnh, tăng thèm ăn và khó giảm mỡ.` });
  else if (diff < -1.5) I.push({ lvl: 'info', title: 'Ngủ khá nhiều', body: `Trung bình ${durStr(st.avg)}/đêm, nhiều hơn mục tiêu ${durStr(goal)}. Nếu vẫn mệt, thời lượng không phải vấn đề chính, hãy xem chất lượng và độ đều giờ giấc.` });
  else I.push({ lvl: 'good', title: 'Thời lượng ngủ đạt mục tiêu', body: `Trung bình ${durStr(st.avg)}/đêm (mục tiêu ${durStr(goal)}).` });
  if (st.short >= 2) I.push({ lvl: 'warn', title: 'Nhiều đêm ngủ dưới 6 giờ', body: `${st.short}/${st.n} đêm dưới 6 giờ. Đêm ngủ ngắn nên giảm cường độ buổi tập hôm sau hoặc ưu tiên bài nhẹ.` });
  if (st.sdBed > 60) I.push({ lvl: 'warn', title: 'Giờ đi ngủ không đều', body: `Giờ đi ngủ lệch trung bình ±${Math.round(st.sdBed)} phút (trung bình ${hmStr(st.bed)}). Đi ngủ cùng giờ mỗi ngày (±30 phút) giúp ngủ sâu hơn.` });
  else if (st.n >= 4) I.push({ lvl: 'good', title: 'Giờ giấc khá đều', body: `Giờ đi ngủ lệch ±${Math.round(st.sdBed)} phút, trung bình ${hmStr(st.bed)}; giờ dậy trung bình ${hmStr(st.wake)}.` });
  const bt = P.bedTarget || '23:00', late = shiftBed(slMin(new Date(2000, 0, 1, +bt.split(':')[0], +bt.split(':')[1]))) ; const lateBy = shiftBed(Math.round(st.bed)) - late;
  if (lateBy > 45) I.push({ lvl: 'info', title: 'Đi ngủ muộn hơn mục tiêu', body: `Trung bình ${hmStr(st.bed)}, muộn ${Math.round(lateBy)} phút so với mục tiêu ${bt}. Hãy đặt nhắc "chuẩn bị đi ngủ" 30 phút trước.` });
  const mids = st.L.map(x => ({ we: [0, 6].includes(new Date(x.wake).getDay()), m: shiftBed(slMin(x.bed)) + slDur(x) * 30 })), wk = mids.filter(x => !x.we), we = mids.filter(x => x.we);
  if (wk.length >= 3 && we.length >= 2) { const d = avgOf(we.map(x => x.m)) - avgOf(wk.map(x => x.m)); if (d >= 60) I.push({ lvl: 'info', title: 'Cuối tuần ngủ lệch nhịp', body: `Giữa giấc ngủ cuối tuần muộn hơn ngày thường ${Math.round(d)} phút ("lệch múi giờ xã hội"). Cố giữ giờ dậy chênh không quá 1 giờ.` }); }
  return I;
}
function sleepLinks() {
  const out = [], byD = {}; S.sleep.forEach(x => byD[x.d] = x); const goal = slGoal(), A = avgOf;
  const pr = S.sessions.filter(s => s.feel && byD[dk(s.date)]).map(s => ({ f: s.feel, h: slDur(byD[dk(s.date)]) })), lo = pr.filter(p => p.h < goal - 1), hi = pr.filter(p => p.h >= goal - 0.5);
  out.push(lo.length >= 3 && hi.length >= 3 ? { lvl: A(hi.map(p => p.f)) > A(lo.map(p => p.f)) + 0.3 ? 'good' : 'info', title: 'Giấc ngủ và buổi tập', body: `Sau đêm ngủ đủ, cảm giác buổi tập TB ${round(A(hi.map(p => p.f)), 1)}/4 (${hi.length} buổi); sau đêm thiếu ngủ ${round(A(lo.map(p => p.f)), 1)}/4 (${lo.length} buổi).` } : { lvl: 'info', title: 'Giấc ngủ và buổi tập', body: `Cần ít nhất 3 buổi tập (có chọn cảm giác) sau đêm ngủ đủ và 3 buổi sau đêm thiếu ngủ để so sánh. Hiện ${hi.length} và ${lo.length}.` });
  const gaps = [], caf = [];
  S.sleep.forEach(x => { const prev = dk(new Date(x.d + 'T12:00').getTime() - DAY), fs = (S.food[prev] || []).filter(f => f.t && hm(f.t) >= 15 * 60), ds = new Date(prev + 'T00:00').getTime();
    if (fs.length) { const g = (x.bed - (ds + Math.max(...fs.map(f => hm(f.t))) * 60000)) / 36e5; if (g >= -0.5 && g <= 10) gaps.push({ g: Math.max(0, g), q: x.q, h: slDur(x) }); }
    if ((S.food[prev] || []).some(f => f.t && hm(f.t) >= 15 * 60 && /cà phê|bạc xỉu|trà sữa|tăng lực|matcha|latte|cappuccino|americano/i.test(f.n))) caf.push(x); });
  if (gaps.length >= 3) { const near = gaps.filter(x => x.g < 2), far = gaps.filter(x => x.g >= 3), q = a => a.filter(x => x.q); out.push({ lvl: near.length / gaps.length >= .4 ? 'warn' : 'good', title: 'Bữa cuối so với giờ ngủ', body: `Khoảng cách từ bữa cuối đến giờ đi ngủ trung bình ${round(A(gaps.map(x => x.g)), 1)} giờ; ${near.length}/${gaps.length} đêm ăn trong vòng 2 giờ trước khi ngủ.${near.length >= 3 && far.length >= 3 && q(near).length >= 3 && q(far).length >= 3 ? ` Chất lượng ngủ khi ăn sát giờ ngủ: ${round(A(q(near).map(x => x.q)), 1)}/4, khi ăn cách ≥3 giờ: ${round(A(q(far).map(x => x.q)), 1)}/4.` : ''} Nên ăn xong trước giờ ngủ ít nhất 2–3 giờ.` }); }
  else out.push({ lvl: 'info', title: 'Bữa cuối so với giờ ngủ', body: `Cần ghi giờ ăn tối và giờ ngủ trong ít nhất 3 đêm (hiện ${gaps.length}).` });
  out.push(...subLinks());
  const lw = [], ot = []; S.sleep.forEach(x => { const prev = dk(new Date(x.d + 'T12:00').getTime() - DAY), late = S.sessions.some(s => dk(s.date) === prev && slMin(s.date + s.dur * 1000) >= 20 * 60 && slMin(s.date + s.dur * 1000) < 24 * 60); (late ? lw : ot).push(x); });
  const qq = a => a.filter(x => x.q); if (lw.length >= 3 && ot.length >= 3 && qq(lw).length >= 3 && qq(ot).length >= 3) out.push({ lvl: A(qq(lw).map(x => x.q)) < A(qq(ot).map(x => x.q)) - 0.3 ? 'warn' : 'info', title: 'Tập muộn (kết thúc sau 20h)', body: `Chất lượng ngủ sau buổi tập muộn ${round(A(qq(lw).map(x => x.q)), 1)}/4 (${lw.length} đêm); đêm khác ${round(A(qq(ot).map(x => x.q)), 1)}/4 (${ot.length} đêm).` });
  return out;
}
function sleepCard() {
  if (S.sleepNow) return `<div class="banner row"><div class="sp"><b>🌙 Đang ngủ từ ${tmStr(S.sleepNow.bed)}</b><div class="sub">Sáng dậy bấm nút để tính giấc ngủ. Bấm nhầm thì chạm Huỷ.</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn pri sm" data-a="sleepWake">☀️ Thức dậy</button><button class="btn sm" data-a="sleepCancel">✕ Huỷ</button></div></div>`;
  const e = S.sleep.find(x => x.d === dk());
  return `<div class="card row"><div class="sp"><b>😴 Giấc ngủ</b><div class="sub">${e ? `${durStr(slDur(e))} (${tmStr(e.bed)} → ${tmStr(e.wake)})${e.q ? ' · ' + QI[e.q - 1] : ''}` : 'Chưa ghi đêm qua'}</div></div>${e ? '<a class="btn sm" href="#/sleep">Chi tiết</a>' : '<a class="btn sm" href="#/sleep">Ghi đêm qua</a>'}<button class="btn pri sm" data-a="sleepStart">🌙 Đi ngủ</button></div>`;
}
function vSleep() {
  const L = [...S.sleep].sort((a, b) => b.wake - a.wake), last = L[0], goal = slGoal(), st = sleepStats(14), hr = new Date().getHours();
  const defBed = last ? tmStr(last.bed) : S.profile.bedTarget || '23:00', defWake = hr < 12 ? nowT() : last ? tmStr(last.wake) : '06:30';
  const top = S.sleepNow ? `<div class="banner"><b>🌙 Đang ngủ từ ${tmStr(S.sleepNow.bed)}</b><div class="row mt"><button class="btn pri" data-a="sleepWake">☀️ Thức dậy</button><button class="btn" data-a="sleepCancel">Huỷ</button></div></div>` : `<button class="btn pri block" data-a="sleepStart">🌙 Đi ngủ bây giờ</button>`;
  const kp = st.n ? `<div class="grid2"><div class="stat"><b>${durStr(st.avg)}</b><span>Ngủ TB/đêm (mục tiêu ${durStr(goal)})</span></div><div class="stat"><b>${hmStr(st.bed)}</b><span>Giờ đi ngủ TB</span></div><div class="stat"><b>${hmStr(st.wake)}</b><span>Giờ dậy TB</span></div><div class="stat"><b>±${Math.round(st.sdBed)}′</b><span>Độ lệch giờ ngủ</span></div></div>` : '<div class="empty">Chưa có dữ liệu. Ghi đêm đầu tiên ở khung bên dưới.</div>';
  const days = Array.from({ length: 14 }, (_, i) => Date.now() - (13 - i) * DAY), bars = days.map(t => { const e = S.sleep.find(x => x.d === dk(t)); return { label: fmtD(t), v: e ? round(slDur(e), 1) : 0, cur: !!e && slDur(e) >= goal - 0.25 }; });
  const bedPts = st.L.map(x => ({ x: fmtD(x.wake), y: round(shiftBed(slMin(x.bed)) / 60 + 18, 2) }));
  const ins = sleepInsights(14).map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '💡' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('');
  const links = st.n >= 3 ? sleepLinks().map(x => `<div class="ins ${x.lvl}"><b>${{ warn: '⚠️', good: '✅', info: '🔎' }[x.lvl]} ${esc(x.title)}</b><div class="sub">${esc(x.body)}</div></div>`).join('') : '';
  const hist = L.slice(0, 14).map(x => `<div class="item"><div class="sp"><b>${fmtD(x.wake)} · ${durStr(slDur(x))}</b> ${x.q ? QI[x.q - 1] : ''}<div class="sub">${tmStr(x.bed)} → ${tmStr(x.wake)}</div></div><button class="x" data-a="sleepDel" data-id="${x.id}" aria-label="Xoá">✕</button></div>`).join('');
  return `${head('Giấc ngủ', '#/')}<a class="btn block" href="#/subs">☕🍺 Ghi caffeine và rượu bia</a><div class="mt">${top}</div>
  <h2>Tổng quan 14 ngày</h2>${kp}
  ${st.n ? `<h2>Thời lượng ngủ (giờ)</h2><div class="card">${barChart(bars, 'g')}<div class="sub">Cột nổi bật là đêm đạt mục tiêu ${durStr(goal)}.</div></div>` : ''}
  ${bedPts.length >= 2 ? `<h2>Xu hướng giờ đi ngủ</h2><div class="card">${lineChart(bedPts)}<div class="sub">Số liệu là giờ trong ngày, trên 24 nghĩa là sau nửa đêm (ví dụ 24,5 là 00:30).</div></div>` : ''}
  <h2>Nhận định</h2>${ins}${links ? `<h2>Mối liên hệ với tập và ăn</h2>${links}` : ''}
  <h2>Ghi giấc ngủ</h2><div class="card"><label>Ngày thức dậy</label><input id="sl-date" type="date" value="${dk()}" max="${dk()}">
  <div class="grid2"><div><label>Đi ngủ lúc</label><input id="sl-bed" type="time" value="${defBed}"></div><div><label>Thức dậy lúc</label><input id="sl-wake" type="time" value="${defWake}"></div></div>
  <label>Chất lượng giấc ngủ</label><select id="sl-q"><option value="0">Chưa đánh giá</option>${QT.map((t, i) => `<option value="${i + 1}" ${i === 2 ? 'selected' : ''}>${QI[i]} ${t}</option>`).join('')}</select><button class="btn pri block mt" data-a="sleepAdd">Lưu giấc ngủ</button><div class="sub mt">Ghi lại cùng một ngày sẽ thay bản cũ.</div></div>
  <h2>Lịch sử</h2><div class="card">${hist || '<div class="empty">Chưa có đêm nào.</div>'}</div>
  <h2>Mục tiêu</h2><div class="card"><div class="grid2"><div><label>Mục tiêu ngủ (giờ/đêm)</label><input data-in="sl" data-f="sleepGoal" inputmode="decimal" value="${goal}"></div><div><label>Giờ đi ngủ mục tiêu</label><input data-in="sl" data-f="bedTarget" type="time" value="${esc(S.profile.bedTarget || '23:00')}"></div></div><button class="btn block mt" data-a="sleepIcs">📅 Thêm nhắc chuẩn bị đi ngủ vào lịch (30 phút trước)</button></div>
  <div class="sub mt">Người trưởng thành thường cần khoảng 7–9 giờ. Nếu bạn ngáy to, ngưng thở khi ngủ, hoặc buồn ngủ nhiều ban ngày dù ngủ đủ, hãy đi khám. Thông tin chỉ mang tính tham khảo.</div>`;
}

/* ---------- Hồ sơ sức khoẻ ---------- */
const mkOf = k => MARKERS.find(m => m.k === k);
const rangeOf = m => { const o = (S.profile.sex === 'f' && MARKER_F[m.k]) || {}; return { lo: o.lo !== undefined ? o.lo : m.lo, hi: o.hi !== undefined ? o.hi : m.hi, opt: m.opt }; };
const mVisible = m => !MARKER_ONLY[m.k] || MARKER_ONLY[m.k] === (S.profile.sex === 'f' ? 'f' : 'm');
const hStatus = (m, v) => { const r = rangeOf(m); return r.lo != null && v < r.lo ? 'L' : r.hi != null && v > r.hi ? 'H' : r.opt != null && v > r.opt ? 'N' : 'ok'; };
function hLatest(k) {
  const rs = S.health.records.filter(r => r.v && r.v[k] != null).sort((a, b) => b.date - a.date);
  return rs.length ? { v: rs[0].v[k], date: rs[0].date, rid: rs[0].id, prev: rs[1] ? { v: rs[1].v[k], date: rs[1].date } : null } : null;
}
const hFlags = () => MARKERS.map(m => { const l = hLatest(m.k); return l ? { m, l, st: hStatus(m, l.v) } : null; }).filter(x => x && x.st !== 'ok');
const fattyLiver = () => S.health.imaging.some(i => /gan nhiễm mỡ/i.test((i.conclusion || '') + ' ' + (i.title || '')));
const uricHigh = () => { const l = hLatest('uric'); return !!l && l.v > rangeOf(mkOf('uric')).hi; };
const refTxt = m => { const r = rangeOf(m); return r.lo != null && r.hi != null ? `${r.lo}–${r.hi}` : r.hi != null ? `≤ ${r.hi}` : `≥ ${r.lo}`; };
const stInfo = { H: ['Cao', 'warn'], L: ['Thấp', 'warn'], N: ['Hơi cao', 'info'], ok: ['Bình thường', 'good'] };
function healthHint() {
  const p = [];
  if (uricHigh()) p.push('Acid uric đang cao: uống đủ nước trước, trong và sau tập; tránh tập đến kiệt sức.');
  if (fattyLiver()) p.push('Gan nhiễm mỡ: ưu tiên tập đều đặn, kết hợp cardio vừa sức.');
  S.health.notes.slice(0, 3).forEach(n => p.push('Bác sĩ dặn: ' + n.text));
  return p.length ? `<div class="hint">🩺 ${p.map(esc).join('<br>🩺 ')}</div>` : '';
}
function healthCard() {
  const H = S.health; if (!H.records.length && !H.imaging.length) return '';
  const fl = hFlags(), chips = fl.map(x => `<span class="chip ${stInfo[x.st][1]}">${esc(x.m.n)} ${round(x.l.v, 2)} ${esc(x.m.u)} · ${stInfo[x.st][0]}</span>`).join(' ') + (fattyLiver() ? ' <span class="chip warn">Gan nhiễm mỡ</span>' : '');
  const rc = H.recheck ? Math.ceil((new Date(H.recheck + 'T12:00').getTime() - Date.now()) / DAY) : null;
  return `<h2>Sức khoẻ</h2><a class="card" href="#/health" style="display:block"><div class="sub">Theo hồ sơ khám gần nhất</div><div class="mt">${chips || '<span class="chip good">Các chỉ số trong giới hạn</span>'}</div>${rc !== null && rc <= 14 ? `<div class="hint">📅 ${rc < 0 ? 'Đã quá hạn tái khám ' + (-rc) + ' ngày' : 'Tái khám sau ' + rc + ' ngày'}</div>` : ''}<div class="sub mt">Chạm để xem gợi ý cho tập và ăn.</div></a>`;
}
let docs = [];
async function loadDocs() {
  const box = $('#docs'); if (!box) return;
  try { docs = ((await idbDo('readonly', s => s.getAll())) || []).filter(p => p.kind === 'doc').sort((a, b) => b.date - a.date); } catch (e) { box.innerHTML = '<div class="empty">Trình duyệt này không cho lưu tài liệu.</div>'; return; }
  docs.forEach(p => p.url = URL.createObjectURL(p.blob));
  box.innerHTML = docs.length ? docs.map(p => `<div class="item"><div class="sp"><b>${esc(p.label)}</b><div class="sub">${fmtD(p.date)} · ${p.blob.type === 'application/pdf' ? 'PDF' : 'Ảnh'}</div></div><button class="btn sm" data-a="docView" data-id="${p.id}">Xem</button><button class="x" data-a="docDel" data-id="${p.id}" aria-label="Xoá">✕</button></div>`).join('') : '<div class="empty">Chưa có tài liệu nào.</div>';
}
function vHealth() {
  const H = S.health, fl = hFlags(), uric = uricHigh(), fat = fattyLiver(), w = lastWeight();
  const lastDate = H.records.length ? Math.max(...H.records.map(r => r.date)) : 0;
  const vsc = latestBc('visc'), ul = hLatest('uric'), tgl = hLatest('tg'), alt = hLatest('alt'), ast = hLatest('ast'), ggt = hLatest('ggt');
  const advice = [];
  if (uric) advice.push(`<div class="ins warn"><b>⚠️ Acid uric cao: ${round(ul.v, 2)} mg/dL (≈ ${Math.round(ul.v * 59.48)} µmol/L, ngưỡng ${refTxt(mkOf('uric'))})</b>
    <ul class="sub" style="margin:6px 0 0;padding-left:18px"><li><b>Uống nước:</b> khoảng 2–2,5 lít/ngày, chia đều, nhất là quanh buổi tập (trừ khi bác sĩ hạn chế).</li>
    <li><b>Hạn chế:</b> bia, rượu; nước ngọt, nước mía, nước ép nhiều đường; nội tạng, hải sản (tôm, cua, sò, mực), cá cơm, cá mòi; nước hầm xương và lẩu đậm; thịt đỏ nhiều.</li>
    <li><b>Ưu tiên:</b> rau, sữa và sữa chua ít béo, trứng, đậu hũ, ngũ cốc nguyên hạt; thịt gà hoặc heo nạc với lượng vừa.</li>
    <li><b>Nước ép:</b> chọn loại nhiều rau (dưa leo, cần tây, bí đao), ít trái cây ngọt, không đường, không mật ong; cherry và vitamin C có một ít bằng chứng hỗ trợ nhưng không thay thế điều trị. Nước ép cam, táo, dứa, mía nhiều fructose có thể làm acid uric tăng, nên uống ít.</li>
    <li><b>Giảm cân từ từ:</b> nhịn ăn hoặc giảm cân quá nhanh có thể làm acid uric tăng tạm thời.</li>
    <li><b>Khi tập:</b> tránh để mất nước, không tập đến kiệt sức. Nếu khớp đột ngột sưng, đỏ, nóng, đau (nghi cơn gout), nghỉ tập khớp đó và đi khám.</li>
    <li><b>Theo dõi:</b> hỏi bác sĩ về thời điểm xét nghiệm lại và có cần dùng thuốc hay không.</li></ul></div>`);
  if (fat) advice.push(`<div class="ins warn"><b>⚠️ Gan nhiễm mỡ độ I (siêu âm)</b>
    <ul class="sub" style="margin:6px 0 0;padding-left:18px"><li><b>Cân nặng:</b> giảm khoảng 5–10% (${round(w * .05, 1)}–${round(w * .1, 1)} kg từ ${round(w, 1)} kg) trong vài tháng thường cải thiện rõ. Ăn đúng và tập đều là hướng chính.</li>
    ${vsc ? `<li><b>Mỡ nội tạng (từ cân):</b> hiện ${vsc.v}${classify('visc', vsc.v) ? ' (' + classify('visc', vsc.v).label.toLowerCase() + ')' : ''}. Đây là chỉ số nên theo dõi cùng gan nhiễm mỡ; xem mục Cơ thể.</li>` : ''}
    <li><b>Ăn:</b> giảm đường, nước ngọt, bánh kẹo, đồ chiên rán; hạn chế rượu bia, tốt nhất là tránh.</li>
    <li><b>Tập:</b> kết hợp tạ và cardio vừa sức, tổng khoảng 150 phút/tuần trở lên đều có lợi.</li>
    <li><b>Men gan hiện tại:</b> ${[alt && `ALT ${round(alt.v, 1)}`, ast && `AST ${round(ast.v, 1)}`, ggt && `GGT ${round(ggt.v, 1)}`].filter(Boolean).join(', ') || 'chưa có dữ liệu'}${alt && ast && ggt ? ' (đều trong giới hạn theo phiếu).' : '.'}</li>
    <li><b>Theo dõi:</b> tái khám siêu âm và men gan theo hẹn của bác sĩ.</li></ul></div>`);
  if (tgl && hStatus(mkOf('tg'), tgl.v) === 'N') advice.push(`<div class="ins"><b>💡 Triglyceride ${round(tgl.v, 2)} mmol/L</b><div class="sub">Nằm trong giới hạn của phiếu nhưng cao hơn mức lý tưởng thường dùng (dưới 1,7). Giảm đường, rượu bia, đồ chiên và tăng cardio sẽ giúp, đặc biệt khi có gan nhiễm mỡ.</div></div>`);
  const others = fl.filter(x => !['uric'].includes(x.m.k) && !(x.m.k === 'tg' && x.st === 'N'));
  others.forEach(x => advice.push(`<div class="ins warn"><b>⚠️ ${esc(x.m.n)} ${round(x.l.v, 2)} ${esc(x.m.u)} (${stInfo[x.st][0].toLowerCase()}, tham chiếu ${refTxt(x.m)})</b><div class="sub">Hãy trao đổi với bác sĩ về chỉ số này.</div></div>`));
  const groups = [...new Set(MARKERS.map(m => m.g))];
  const table = groups.map(g => {
    const rows = MARKERS.filter(m => m.g === g && hLatest(m.k)).map(m => {
      const l = hLatest(m.k), st = hStatus(m, l.v), [tx, cl] = stInfo[st];
      return `<div class="item" style="padding:9px 0"><div class="sp"><b>${esc(m.n)}</b><div class="sub">Tham chiếu ${refTxt(m)} ${esc(m.u)} · ${fmtD(l.date)}${l.prev ? ` · trước: ${round(l.prev.v, 2)} (${fmtD(l.prev.date)})` : ''}</div></div><div style="text-align:right"><b>${round(l.v, 2)}</b> <span class="sub">${esc(m.u)}</span><div><span class="chip ${cl}">${tx}</span></div></div><button class="x" data-a="hDel" data-k="${m.k}" data-r="${l.rid}" aria-label="Xoá">✕</button></div>`;
    }).join('');
    return rows ? `<h2>${g}</h2><div class="card" style="padding:4px 16px">${rows}</div>` : '';
  }).join('');
  const withHist = MARKERS.filter(m => S.health.records.filter(r => r.v && r.v[m.k] != null).length >= 2);
  const hm = window.__hm && withHist.find(m => m.k === window.__hm) ? window.__hm : (withHist[0] && withHist[0].k);
  const trend = withHist.length ? `<h2>Xu hướng theo thời gian</h2><div class="card"><select data-in="hMarker">${withHist.map(m => `<option value="${m.k}" ${m.k === hm ? 'selected' : ''}>${esc(m.n)}</option>`).join('')}</select><div class="mt">${lineChart(S.health.records.filter(r => r.v && r.v[hm] != null).sort((a, b) => a.date - b.date).map(r => ({ x: fmtD(r.date), y: r.v[hm] })))}</div></div>` : '';
  const img = [...H.imaging].sort((a, b) => b.date - a.date).map(i => `<div class="item"><div class="sp"><b>${esc(i.title)}</b> <span class="sub">${fmtD(i.date)}</span><div class="sub">${esc(i.conclusion)}</div></div><button class="x" data-a="iDel" data-id="${i.id}" aria-label="Xoá">✕</button></div>`).join('');
  const notes = H.notes.map(n => `<div class="item"><div class="sp">${esc(n.text)}<div class="sub">${fmtD(n.date)}</div></div><button class="x" data-a="nDel" data-id="${n.id}" aria-label="Xoá">✕</button></div>`).join('');
  const opts = groups.map(g => `<optgroup label="${g}">${MARKERS.filter(m => m.g === g && mVisible(m)).map(m => `<option value="${m.k}">${esc(m.n)} (${esc(m.u)})</option>`).join('')}</optgroup>`).join('');
  return `${head('Sức khoẻ', '#/profile')}<a class="btn block" href="#/doctor">📄 Báo cáo gửi bác sĩ</a><div class="sub mt">${lastDate ? 'Đợt khám gần nhất: ' + new Date(lastDate).toLocaleDateString('vi-VN') : 'Chưa có dữ liệu. Nhập từ file hoặc thêm từng chỉ số bên dưới.'}</div>
  ${advice.length ? `<h2>Cần chú ý và gợi ý cho tập, ăn</h2>${advice.join('')}` : H.records.length ? '<div class="ins good"><b>✅ Các chỉ số đang trong giới hạn</b></div>' : ''}
  ${table}${trend}
  <h2>Siêu âm, kết quả khác</h2><div class="card">${img || '<div class="empty">Chưa có kết quả nào.</div>'}<label>Thêm kết quả</label><input id="i-title" placeholder="Tên, ví dụ: Siêu âm ổ bụng"><input id="i-date" type="date" class="mt" value="${dk()}"><input id="i-text" class="mt" placeholder="Kết luận của bác sĩ"><button class="btn block mt" data-a="iAdd">Lưu kết quả</button></div>
  <h2>Bác sĩ dặn</h2><div class="card">${notes || '<div class="empty">Chưa có dặn dò nào. Lời dặn sẽ hiện ở đầu mỗi buổi tập.</div>'}<input id="n-text" class="mt" placeholder="Ví dụ: tránh nín thở khi gắng sức"><button class="btn block mt" data-a="nAdd">Thêm lời dặn</button>
  <label>Ngày tái khám dự kiến</label><input type="date" data-in="hRecheck" value="${esc(H.recheck || '')}"></div>
  <h2>Thêm chỉ số</h2><div class="card"><label>Ngày xét nghiệm</label><input id="h-date" type="date" value="${dk()}"><label>Chỉ số</label><select id="h-m">${opts}</select><label>Giá trị</label><input id="h-v" inputmode="decimal" placeholder="Nhập số"><button class="btn pri block mt" data-a="hAdd">Lưu chỉ số</button></div>
  <h2>Tài liệu (ảnh, PDF)</h2><div class="card"><div id="docs"><div class="empty">Đang tải...</div></div><label>Thêm tài liệu</label><input id="d-title" placeholder="Tên, ví dụ: Xét nghiệm máu 21/09/2026"><label class="btn block mt" style="margin:12px 0 0">📎 Chọn ảnh hoặc PDF<input type="file" accept="image/*,application/pdf" data-in="hdoc" hidden></label><div class="sub mt">Tài liệu chỉ lưu trên máy này, không đồng bộ qua GitHub (nặng và nhạy cảm). Các chỉ số và ghi chú ở trên thì được đồng bộ.</div></div>
  <h2>Nhập từ file</h2><div class="card"><label class="btn block" style="margin:0">📥 Nhập file sức khoẻ (.json)<input type="file" accept="application/json" data-in="himport" hidden></label></div>
  <div class="sub mt">Thông tin chỉ mang tính tham khảo, không thay thế chẩn đoán hay tư vấn của bác sĩ. Khoảng tham chiếu lấy từ phiếu của phòng khám nếu có, hoặc giá trị phổ biến.</div>`;
}

/* ---------- Báo cáo tuần ---------- */
function weekHasData(ws) {
  const we = ws + 7 * DAY, inW = t => t >= ws && t < we;
  return S.sessions.some(x => inW(x.date)) || S.cardio.some(x => inW(x.date)) || S.body.some(x => inW(x.date)) || Array.from({ length: 7 }, (_, i) => dk(ws + i * DAY)).some(k => foodOf(k).length);
}
function reportBanner() {
  const last = weekStart(Date.now()) - 7 * DAY;
  if (!weekHasData(last) || (S.reportSeen || '') >= dk(last)) return '';
  return `<div class="banner row"><div class="sp"><b>📊 Báo cáo tuần ${fmtD(last)} – ${fmtD(last + 6 * DAY)} đã sẵn sàng</b><div class="sub">Tóm tắt tập, ăn uống, cơ thể và sức khoẻ.</div></div><a class="btn pri sm" href="#/report">Xem</a></div>`;
}
const pctCh = (a, b) => b > 0 ? (a >= b ? '▲ ' : '▼ ') + Math.abs(Math.round((a / b - 1) * 100)) + '%' : '';
function reportData(ws) {
  const now = Date.now(), we = ws + 7 * DAY, pws = ws - 7 * DAY, T = targets(), P = S.profile, inW = (t, a = ws, b = we) => t >= a && t < b;
  const D = { ws, we, T, P, partial: we > now };
  const ss = S.sessions.filter(x => inW(x.date)), ps = S.sessions.filter(x => inW(x.date, pws, ws)), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  D.ss = ss; D.vol = sum(ss, x => x.vol); D.pvol = sum(ps, x => x.vol); D.sets = sum(ss, x => x.exs.reduce((u, e) => u + e.sets.length, 0)); D.dur = ss.length ? sum(ss, x => x.dur) / ss.length / 60 : 0;
  const fe = ss.filter(x => x.feel); D.feel = fe.length ? sum(fe, x => x.feel) / fe.length : 0;
  D.prs = []; ss.forEach(x => x.exs.forEach(e => { const ex = exOf(e.id); if (ex.type === 'time' || D.prs.some(p => p.id === e.id)) return;
    const prior = S.sessions.filter(y => y.date < ws).flatMap(y => y.exs.filter(z => z.id === e.id).flatMap(z => z.sets)); if (!prior.length) return;
    const best = Math.max(...prior.map(z => e1rm(z.w, z.r))), cur = Math.max(...e.sets.map(z => e1rm(z.w, z.r))); if (cur > best + 0.01) D.prs.push({ id: e.id, pct: (cur / best - 1) * 100 }); }));
  const gs = {}; Object.keys(GROUPS).forEach(g => gs[g] = 0); ss.forEach(x => x.exs.forEach(e => { const g = exOf(e.id).g; if (g in gs) gs[g] += e.sets.length; }));
  D.low = ss.length >= 2 ? Object.keys(GROUPS).filter(g => gs[g] < GROUPS[g] * 0.6) : [];
  const cs = S.cardio.filter(x => inW(x.date)), pcs = S.cardio.filter(x => inW(x.date, pws, ws));
  D.km = sum(cs, x => x.km || 0); D.pkm = sum(pcs, x => x.km || 0); D.cmin = sum(cs, x => x.min); D.cn = cs.length;
  D.steps = sum(cs, stepsOf); const runs = cs.filter(x => x.type === 'run' && x.km > 0 && x.min > 0), pruns = pcs.filter(x => x.type === 'run' && x.km > 0 && x.min > 0), pkr = sum(pruns, x => x.km);
  D.runKm = sum(runs, x => x.km); D.runPace = D.runKm ? sum(runs, x => x.min) / D.runKm : 0; D.pRunPace = pkr ? sum(pruns, x => x.min) / pkr : 0; D.longRun = runs.length ? Math.max(...runs.map(x => x.km)) : 0;
  const days = Array.from({ length: 7 }, (_, i) => ws + i * DAY), pdays = days.map(t => t - 7 * DAY);
  D.days = days.map(t => { const k = dk(t); return { t, k, train: S.sessions.some(x => dk(x.date) === k), food: foodOf(k).length > 0, water: (S.water[k] || 0) > 0, weigh: S.body.some(b => dk(b.date) === k && b.weight), future: t > now, kc: foodTotal(k).k, pr: foodTotal(k).p, w: S.water[k] || 0 }; });
  const valid = D.days.filter(d => d.kc >= 800), pvalid = pdays.map(t => foodTotal(dk(t))).filter(f => f.k >= 800);
  D.logged = D.days.filter(d => d.food).length; D.valid = valid.length;
  D.ak = valid.length ? avgOf(valid.map(d => d.kc)) : 0; D.ap = valid.length ? avgOf(valid.map(d => d.pr)) : 0; D.pak = pvalid.length ? avgOf(pvalid.map(f => f.k)) : 0;
  D.kHit = valid.length ? valid.filter(d => Math.abs(d.kc - T.kcal) / T.kcal <= .1).length / valid.length : null;
  D.pHit = valid.length ? valid.filter(d => d.pr >= T.protein * .9).length / valid.length : null;
  const wd = D.days.filter(d => d.w > 0); D.aw = wd.length ? avgOf(wd.map(d => d.w)) : 0; D.wDays = wd.length;
  const ents = D.days.flatMap(d => foodOf(d.k)); D.badFoods = ents.filter(f => f.pur || f.alc);
  const bw = S.body.filter(b => b.weight && inW(b.date)).sort((a, b) => a.date - b.date), pbw = S.body.filter(b => b.weight && inW(b.date, pws, ws));
  D.bw = bw; D.wavg = bw.length ? avgOf(bw.map(b => b.weight)) : 0; D.pwavg = pbw.length ? avgOf(pbw.map(b => b.weight)) : 0;
  const bcs = S.body.filter(b => b.fat && b.weight && b.date < we).sort((a, b) => a.date - b.date); D.bcNow = bcs.length && inW(bcs[bcs.length - 1].date) ? bcs[bcs.length - 1] : null; D.bcPrev = bcs.filter(b => b.date < ws).pop() || null;
  const wa = S.body.filter(b => b.waist && b.date < we).sort((a, b) => a.date - b.date); D.waist = wa.length ? wa[wa.length - 1] : null; D.pwaist = wa.filter(b => b.date < ws).pop() || null;
  const sl = S.sleep.filter(x => inW(x.wake)), psl = S.sleep.filter(x => inW(x.wake, pws, ws));
  D.slN = sl.length; D.slAvg = sl.length ? avgOf(sl.map(slDur)) : 0; D.pSlAvg = psl.length ? avgOf(psl.map(slDur)) : 0;
  D.slBed = sl.length ? unshiftBed(avgOf(sl.map(x => shiftBed(slMin(x.bed))))) : 0; D.slWake = sl.length ? unshiftWake(avgOf(sl.map(x => shiftWake(slMin(x.wake))))) : 0; D.slSd = sl.length >= 2 ? sdOf(sl.map(x => shiftBed(slMin(x.bed)))) : 0;
  const sdy = D.days.map(d => subDay(d.k)), pdv = D.days.map(d => dayPurine(d.k)).filter((v, i) => D.days[i].food);
  D.puDays = pdv.length; D.puAvg = pdv.length ? pdv.reduce((a, b) => a + b, 0) / pdv.length : 0; D.puOver = pdv.filter(v => v > purLimit()).length;
  const mvd = D.days.filter(d => d.kc >= 800).map(d => ({ m: dayMac(d.k), kc: d.kc })); D.mac = mvd.length >= 3 ? { c: avgOf(mvd.map(x => x.m.c)), f: avgOf(mvd.map(x => x.m.f)), su: avgOf(mvd.map(x => x.m.su)), fp: avgOf(mvd.map(x => x.m.f * 9 / x.kc * 100)), suOver: mvd.filter(x => x.m.su > T.sugar).length } : null; D.cafDays = sdy.filter(x => x.caf > 0).length; D.cafAvg = D.cafDays ? sum(sdy, x => x.caf) / D.cafDays : 0; D.cafOver = sdy.filter(x => x.caf > 400).length; D.cafPm = sdy.filter(x => x.cafPm >= 50).length; D.units = sum(sdy, x => x.units); D.ethDays = sdy.filter(x => x.eth > 0 || x.drank).length;
  // điểm tuần
  const comp = [{ n: 'Tập luyện', w: 40, v: Math.min(1, ss.length / P.weeklyGoal) }];
  if (D.kHit !== null && D.valid >= 3) comp.push({ n: 'Calo đúng mục tiêu', w: 25, v: D.kHit }, { n: 'Đủ đạm', w: 20, v: D.pHit });
  if (D.wDays >= 3) comp.push({ n: 'Uống đủ nước', w: 15, v: Math.min(1, D.aw / T.water) });
  if (D.slN >= 3) comp.push({ n: 'Ngủ đủ giờ', w: 10, v: Math.min(1, D.slAvg / slGoal()) });
  D.comp = comp; D.score = comp.length >= 2 ? Math.round(sum(comp, c => c.w * c.v) / sum(comp, c => c.w) * 100) : null;
  // nổi bật, cần cải thiện, ưu tiên tuần tới
  const good = [], bad = [], next = [];
  if (ss.length >= P.weeklyGoal) good.push(`Đạt mục tiêu ${P.weeklyGoal} buổi tạ (${ss.length} buổi).`);
  if (D.prs.length) good.push(`${D.prs.length} kỷ lục sức mạnh mới: ${D.prs.slice(0, 3).map(p => exOf(p.id).name.replace(/ \(.*/, '') + ' +' + round(p.pct, 1) + '%').join(', ')}.`);
  if (D.kHit !== null && D.kHit >= .7) good.push(`Calo sát mục tiêu ở ${Math.round(D.kHit * 100)}% số ngày ghi đủ.`);
  if (D.pHit !== null && D.pHit >= .7) good.push(`Đủ đạm ở ${Math.round(D.pHit * 100)}% số ngày.`);
  if (D.pvol > 0 && D.vol > D.pvol * 1.05) good.push(`Khối lượng tạ tăng ${Math.round((D.vol / D.pvol - 1) * 100)}% so với tuần trước.`);
  if (D.bcNow && D.bcPrev) { const df = D.bcNow.fat - D.bcPrev.fat, dm = (D.bcNow.muscle || 0) && (D.bcPrev.muscle || 0) ? D.bcNow.muscle - D.bcPrev.muscle : 0;
    if (df <= -0.5 && dm > -0.5) good.push(`Mỡ cơ thể giảm ${round(-df, 1)} điểm % (còn ${D.bcNow.fat}%), cơ giữ ổn.`); else if (dm <= -1) { bad.push(`Cơ giảm ${round(-dm, 1)} kg so với lần đo trước.`); next.push('Giữ đủ đạm và tạ nặng dần, tránh ăn thiếu calo quá nhiều để không mất cơ.'); } else if (df >= 1) bad.push(`Mỡ cơ thể tăng ${round(df, 1)} điểm % so với lần đo trước.`); }
  if (D.mac) { if (D.mac.fp > 35 && fattyLiver()) { bad.push(`Chất béo chiếm khoảng ${Math.round(D.mac.fp)}% năng lượng (mốc 25–30%).`); next.push('Bớt đồ chiên, mỡ, da và nước béo; ưu tiên hấp, luộc, nướng ít dầu (gan nhiễm mỡ).'); } if (D.mac.suOver >= 3) { bad.push(`Tổng đường vượt ${T.sugar}g ở ${D.mac.suOver} ngày (TB ${Math.round(D.mac.su)}g).`); next.push('Giảm đồ uống ngọt, nước ép và bánh ngọt, ưu tiên nước lọc và trà không đường.'); } }
  if (purineOn() && D.puOver >= 2) { bad.push(`Purin ước tính vượt ${purLimit()} mg ở ${D.puOver} ngày (TB ${Math.round(D.puAvg)} mg/ngày).`); next.push('Mỗi bữa dùng mục Ăn gì tiếp? để chọn món ít purin (rau, trứng, sữa chua, cơm, đậu hũ), bớt nước lẩu, nước dùng xương và hải sản.'); }
  if ((D.units > 0 || D.ethDays > 0) && (fattyLiver() || uricHigh())) { bad.push(`Có ${D.ethDays} ngày uống rượu bia (${round(D.units, 1)} đơn vị cồn). Bạn có gan nhiễm mỡ hoặc acid uric cao nên tốt nhất tránh.`); next.push('Bỏ rượu bia tuần tới (gan nhiễm mỡ, acid uric cao); nếu khó, hãy hỏi bác sĩ.'); } else if (D.units > 14) bad.push(`Rượu bia ${round(D.units, 1)} đơn vị cồn, vượt mức tham khảo 14 đơn vị/tuần.`);
  if (D.cafOver >= 2) bad.push(`${D.cafOver} ngày caffeine vượt 400 mg (TB ${Math.round(D.cafAvg)} mg/ngày).`);
  if (D.cafPm >= 3) { bad.push(`${D.cafPm} ngày uống caffeine sau 14h, dễ làm khó ngủ.`); next.push('Dồn cà phê, trà, nước tăng lực sang trước 14h.'); }
  if (D.slN >= 3) { if (D.slAvg >= slGoal() - 0.25) good.push(`Ngủ trung bình ${durStr(D.slAvg)}/đêm, đạt mục tiêu ${durStr(slGoal())}.`); else if (D.slAvg < slGoal() - 1) { bad.push(`Ngủ trung bình chỉ ${durStr(D.slAvg)}/đêm, thiếu ${durStr(slGoal() - D.slAvg)} so với mục tiêu.`); next.push(`Đi ngủ sớm hơn khoảng ${Math.round((slGoal() - D.slAvg) * 60)} phút mỗi đêm (đặt nhắc chuẩn bị đi ngủ trong mục Giấc ngủ).`); } }
  if (D.runPace && D.pRunPace && D.runPace < D.pRunPace * 0.97) good.push(`Pace chạy nhanh hơn tuần trước ${Math.round((D.pRunPace - D.runPace) * 60)} giây/km (${fmtPace(D.runPace)}/km).`);
  if (D.pkm > 0 && D.km > D.pkm * 1.3) bad.push(`Quãng đường cardio tăng ${Math.round((D.km / D.pkm - 1) * 100)}% so với tuần trước. Nên giữ mức tăng khoảng 10% để tránh chấn thương.`);
  if (ss.length < P.weeklyGoal) { bad.push(`Mới ${ss.length}/${P.weeklyGoal} buổi tạ.`); const nx = nextRoutine(); next.push(`Tập đủ ${P.weeklyGoal} buổi${nx ? `, bắt đầu bằng buổi "${nx.name}"` : ''}. Đặt giờ cố định trong phần Nhắc lịch tập.`); }
  if (D.logged < 5 && !D.partial) { bad.push(`Chỉ ghi ăn uống ${D.logged}/7 ngày nên số liệu dinh dưỡng chưa chắc chắn.`); next.push('Ghi ăn uống đủ các ngày (kể cả cuối tuần) để phân tích chính xác hơn.'); }
  if (D.valid >= 3 && D.ap < T.protein * .9) { bad.push(`Đạm trung bình ${Math.round(D.ap)}g, thấp hơn mục tiêu ${T.protein}g.`); next.push(`Thêm khoảng ${Math.round(T.protein - D.ap)}g đạm mỗi ngày: trứng, sữa chua, ức gà, đậu hũ hoặc whey.`); }
  if (D.valid >= 3 && Math.abs(D.ak - T.kcal) / T.kcal > .1) { const df = Math.round(D.ak - T.kcal); bad.push(`Calo trung bình ${Math.round(D.ak)} kcal, ${df > 0 ? 'dư' : 'thiếu'} ${Math.abs(df)} so với mục tiêu ${T.kcal}.`); next.push(df > 0 ? `Giảm khoảng ${Math.min(Math.abs(df), 300)} kcal/ngày (bớt đồ ngọt, tinh bột tinh chế, đồ uống có đường).` : `Ăn thêm khoảng ${Math.min(Math.abs(df), 300)} kcal/ngày nếu bạn thấy mệt hoặc tụt sức.`); }
  if (uricHigh()) {
    if (D.badFoods.length) { bad.push(`${D.badFoods.length} lần ghi món/đồ uống dễ làm tăng acid uric (${[...new Set(D.badFoods.map(f => f.n.replace(/ \(.*/, '')))].slice(0, 4).join(', ')}).`); next.push('Giảm bia rượu, nước ngọt, hải sản, nội tạng, lẩu vì acid uric của bạn đang cao.'); }
    if (D.wDays < 3 || D.aw < 2000) next.push('Uống nước khoảng 2–2,5 lít/ngày và ghi nước lọc trong app (acid uric đang cao).');
  }
  if (D.bw.length === 0 && !D.partial) next.push('Cân ít nhất 2 lần mỗi tuần, cùng giờ buổi sáng.');
  if (D.low.length) next.push(`Thêm bài cho ${D.low.slice(0, 3).join(', ')} (đang dưới mức set tối thiểu).`);
  if (deloadDue()) next.push('Đã tập nhiều tuần liên tục: cân nhắc một tuần nhẹ (Hồ sơ → Tuần nhẹ).');
  if (S.health.recheck) { const rc = Math.ceil((new Date(S.health.recheck + 'T12:00').getTime() - now) / DAY); if (rc <= 14) next.push(rc < 0 ? `Đã quá hạn tái khám ${-rc} ngày, hãy đặt lịch.` : `Tái khám sau ${rc} ngày, chuẩn bị đặt lịch.`); }
  if (!next.length) next.push('Duy trì nhịp hiện tại và cố tăng nhẹ tạ ở các bài đã đạt đủ reps.');
  D.good = good; D.bad = bad; D.next = next.slice(0, 4);
  return D;
}
function reportText(D) {
  const L = [`My Gym Home · Tuần ${fmtD(D.ws)} – ${fmtD(D.we - DAY)}${D.partial ? ' (tạm tính)' : ''}`];
  if (D.score !== null) L.push(`Điểm tuần: ${D.score}/100`);
  L.push(`Tập: ${D.ss.length}/${D.P.weeklyGoal} buổi, ${D.sets} set, tổng tạ ${round(D.vol / 1000, 1)} tấn${D.pvol ? ' (' + pctCh(D.vol, D.pvol) + ' so với tuần trước)' : ''}${D.prs.length ? ', ' + D.prs.length + ' kỷ lục' : ''}`);
  if (D.cn) L.push(`Cardio: ${D.cn} buổi, ${round(D.km, 1)} km, ${Math.round(D.cmin)} phút${D.steps ? ', ~' + D.steps.toLocaleString('vi-VN') + ' bước' : ''}${D.runPace ? ', pace chạy ' + fmtPace(D.runPace) + '/km' : ''}`);
  if (D.valid) L.push(`Ăn uống: trung bình ${Math.round(D.ak)} kcal (mục tiêu ${D.T.kcal}), đạm ${Math.round(D.ap)}g (mục tiêu ${D.T.protein}g), ghi ${D.logged}/7 ngày`);
  if (D.cafDays || D.units) L.push(`Caffeine TB ${Math.round(D.cafAvg)} mg/ngày${D.units ? ', rượu bia ' + round(D.units, 1) + ' đơn vị cồn' : ''}`);
  if (D.slN) L.push(`Giấc ngủ: ${durStr(D.slAvg)}/đêm (mục tiêu ${durStr(slGoal())}), đi ngủ TB ${hmStr(D.slBed)}, ${D.slN}/7 đêm có ghi`);
  if (D.bw.length) L.push(`Cân nặng: trung bình ${round(D.wavg, 1)} kg${D.pwavg ? ' (' + (D.wavg - D.pwavg >= 0 ? '+' : '') + round(D.wavg - D.pwavg, 1) + ' kg so với tuần trước)' : ''}`);
  L.push('Ưu tiên tuần tới:'); D.next.forEach((n, i) => L.push(`${i + 1}. ${n}`));
  return L.join('\n');
}
function vReport(key) {
  const cur = weekStart(Date.now()); let ws = key ? weekStart(new Date(key + 'T12:00').getTime()) : (weekHasData(cur - 7 * DAY) ? cur - 7 * DAY : cur);
  if (ws > cur) ws = cur; const D = reportData(ws); window.__rep = D;
  if (!D.partial && (S.reportSeen || '') < dk(ws)) { S.reportSeen = dk(ws); save(); }
  const st = D.score === null ? ['', 'Chưa đủ dữ liệu'] : D.score >= 80 ? ['', 'Rất tốt'] : D.score >= 60 ? ['', 'Tốt'] : D.score >= 40 ? ['', 'Trung bình'] : ['', 'Cần cải thiện'];
  const nav = `<div class="row"><a class="btn sm" href="#/report/${dk(ws - 7 * DAY)}">‹</a><div class="sp" style="text-align:center"><b>${fmtD(ws)} – ${fmtD(ws + 6 * DAY)}</b><div class="sub">${D.partial ? 'Tuần đang diễn ra (tạm tính)' : ws === cur - 7 * DAY ? 'Tuần vừa rồi' : 'Tuần đã qua'}</div></div>${ws < cur ? `<a class="btn sm" href="#/report/${dk(ws + 7 * DAY)}">›</a>` : '<span style="width:42px"></span>'}</div>`;
  if (!weekHasData(ws)) return `${head('Báo cáo tuần', '#/progress')}${nav}<div class="empty mt">Tuần này chưa có dữ liệu để tổng hợp.</div>`;
  const score = D.score === null ? `<div class="sub">Cần thêm dữ liệu (ít nhất 3 ngày ghi ăn đủ bữa) để chấm điểm.</div>` : `<div class="row"><b style="font-size:42px;letter-spacing:-.03em">${D.score}</b><span class="sub">/ 100 · ${st[1]}</span></div>${D.comp.map(c => `<div class="mt"><div class="row sub"><span class="sp">${c.n}</span><b>${Math.round(c.v * 100)}%</b></div><div class="bar"><i style="width:${Math.round(c.v * 100)}%"></i></div></div>`).join('')}`;
  const rhythm = `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center">${D.days.map((d, i) => `<div style="opacity:${d.future ? .35 : 1}"><div class="sub">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i]}</div><div>${d.train ? '🏋️' : '·'}</div><div>${d.food ? '🍚' : '·'}</div><div>${d.water ? '💧' : '·'}</div><div>${d.weigh ? '⚖️' : '·'}</div></div>`).join('')}</div><div class="sub mt">🏋️ tập · 🍚 ghi ăn · 💧 ghi nước · ⚖️ cân</div>`;
  const stat = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  const train = `<div class="grid2">${stat(D.ss.length + '/' + D.P.weeklyGoal, 'Buổi tạ')}${stat(round(D.vol / 1000, 1) + 't', 'Tổng tạ ' + (D.pvol ? pctCh(D.vol, D.pvol) : ''))}${stat(D.sets, 'Tổng số set')}${stat(D.ss.length ? Math.round(D.dur) + ' phút' : '—', 'Thời lượng TB')}</div>
    <div class="sub mt">${D.feel ? 'Cảm giác TB: ' + ['😫', '😐', '🙂', '💪'][Math.max(0, Math.min(3, Math.round(D.feel) - 1))] + ' · ' : ''}${D.cn ? `Cardio: ${D.cn} buổi, ${round(D.km, 1)} km, ${Math.round(D.cmin)} phút ${D.pkm ? pctCh(D.km, D.pkm) : ''}${D.steps ? ' · ~' + D.steps.toLocaleString('vi-VN') + ' bước' : ''}${D.runPace ? ' · pace chạy ' + fmtPace(D.runPace) + '/km' + (D.pRunPace ? (D.runPace <= D.pRunPace ? ' (nhanh hơn tuần trước)' : ' (chậm hơn tuần trước)') : '') : ''}${D.longRun ? ' · chạy dài nhất ' + round(D.longRun, 1) + ' km' : ''}` : 'Chưa ghi cardio'}</div>
    ${D.prs.length ? `<div class="hint">🏆 Kỷ lục: ${D.prs.map(p => esc(exOf(p.id).name.replace(/ \(.*/, '')) + ' +' + round(p.pct, 1) + '%').join(', ')}</div>` : ''}`;
  const food = D.valid ? `<div class="grid2">${stat(Math.round(D.ak), 'kcal TB/ngày (mục tiêu ' + D.T.kcal + ')')}${stat(Math.round(D.ap) + 'g', 'Đạm TB (mục tiêu ' + D.T.protein + 'g)')}${stat(D.logged + '/7', 'Ngày có ghi ăn')}${stat(D.wDays ? Math.round(D.aw) + ' ml' : '—', 'Nước TB/ngày')}</div>${barChart(D.days.map((d, i) => ({ label: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i], v: Math.round(d.kc), cur: d.kc > 0 && Math.abs(d.kc - D.T.kcal) / D.T.kcal <= .1 })))}<div class="sub">Cột nổi bật là ngày nằm trong ±10% mục tiêu ${D.T.kcal} kcal.${D.pak ? ' Tuần trước trung bình ' + Math.round(D.pak) + ' kcal.' : ''}</div>${D.mac ? `<div class="sub mt">Trung bình mỗi ngày: tinh bột ${Math.round(D.mac.c)}g · béo ${Math.round(D.mac.f)}g (${Math.round(D.mac.fp)}% năng lượng) · đường ${Math.round(D.mac.su)}g. Số ước tính.</div>` : ''}` : `<div class="empty">Chưa đủ dữ liệu ăn uống (cần ít nhất 3 ngày ghi từ 800 kcal).</div>`;
  const body = D.bw.length ? `<div class="grid2">${stat(round(D.wavg, 1) + ' kg', 'Cân TB tuần (' + D.bw.length + ' lần cân)')}${stat(D.pwavg ? (D.wavg - D.pwavg >= 0 ? '+' : '') + round(D.wavg - D.pwavg, 1) + ' kg' : '—', 'So với tuần trước')}</div>${D.waist ? `<div class="sub mt">Vòng eo gần nhất: ${D.waist.waist} cm${D.pwaist ? ' (' + (D.waist.waist - D.pwaist.waist >= 0 ? '+' : '') + round(D.waist.waist - D.pwaist.waist, 1) + ' cm so với trước đó)' : ''}</div>` : ''}` : '<div class="empty">Tuần này chưa cân. Nên cân 2–3 lần/tuần, cùng giờ buổi sáng.</div>';
  const fl = hFlags(), hl = [];
  fl.forEach(x => hl.push(`${x.m.n} ${round(x.l.v, 2)} ${x.m.u} (${stInfo[x.st][0].toLowerCase()})`)); if (fattyLiver()) hl.push('Gan nhiễm mỡ độ I (siêu âm)');
  const health = S.health.records.length || S.health.imaging.length ? `${hl.length ? `<div>${hl.map(h => `<span class="chip warn">${esc(h)}</span>`).join(' ')}</div>` : '<span class="chip good">Chỉ số trong giới hạn</span>'}
    ${uricHigh() ? `<div class="sub mt">Acid uric cao: tuần này ${D.badFoods.length ? D.badFoods.length + ' lần ghi món/đồ uống cần hạn chế' : 'không ghi món cần hạn chế'}; nước ${D.wDays ? 'TB ' + Math.round(D.aw) + ' ml/ngày' : 'chưa ghi'} (mục tiêu 2000–2500 ml).</div>` : ''}${fattyLiver() ? `<div class="sub">Gan nhiễm mỡ: cân nặng tuần này ${D.bw.length ? 'TB ' + round(D.wavg, 1) + ' kg' : 'chưa ghi'}. Mục tiêu giảm 5–10% cân nặng.</div>` : ''}${purineOn() && D.puDays ? `<div class="sub mt">🧪 Purin ước tính TB ${Math.round(D.puAvg)} mg/ngày (mức tham khảo ${purLimit()} mg), vượt ${D.puOver} ngày.</div>` : ''}<a class="btn sm mt" href="#/health">Xem hồ sơ sức khoẻ</a>` : '<div class="sub">Chưa có hồ sơ sức khoẻ. <a href="#/health" style="text-decoration:underline">Thêm tại đây</a>.</div>';
  const bcCard = D.bcNow ? `<div class="grid2 mt">${stat(D.bcNow.fat + '%', 'Mỡ cơ thể' + (D.bcPrev ? ' (' + (D.bcNow.fat - D.bcPrev.fat >= 0 ? '+' : '') + round(D.bcNow.fat - D.bcPrev.fat, 1) + ')' : ''))}${stat(D.bcNow.muscle ? D.bcNow.muscle + ' kg' : '—', 'Cơ bắp' + (D.bcPrev && D.bcPrev.muscle && D.bcNow.muscle ? ' (' + (D.bcNow.muscle - D.bcPrev.muscle >= 0 ? '+' : '') + round(D.bcNow.muscle - D.bcPrev.muscle, 1) + ')' : ''))}${stat(D.bcNow.water ? D.bcNow.water + '%' : '—', 'Lượng nước')}${stat(D.bcNow.visc || '—', 'Mỡ nội tạng')}</div>` : '';
  const sleepB = D.slN ? `<div class="grid2">${stat(durStr(D.slAvg), 'Ngủ TB (mục tiêu ' + durStr(slGoal()) + ')')}${stat(D.slN + '/7', 'Đêm có ghi')}${stat(hmStr(D.slBed), 'Giờ đi ngủ TB')}${stat(hmStr(D.slWake), 'Giờ dậy TB')}</div><div class="sub mt">${D.pSlAvg ? 'Tuần trước ' + durStr(D.pSlAvg) + ' (' + (D.slAvg >= D.pSlAvg ? '▲ ' : '▼ ') + durStr(Math.abs(D.slAvg - D.pSlAvg)) + '). ' : ''}Độ lệch giờ đi ngủ ±${Math.round(D.slSd)} phút.</div><a class="btn sm mt" href="#/sleep">Xem phân tích giấc ngủ</a>` : '<div class="empty">Chưa ghi giấc ngủ tuần này. <a href="#/sleep" style="text-decoration:underline">Ghi ngay</a>.</div>';
  const insl = (arr, lvl, ic) => arr.map(t => `<div class="ins ${lvl}"><div class="sub">${ic} ${esc(t)}</div></div>`).join('');
  return `${head('Báo cáo tuần', '#/progress')}${nav}
  <div class="card"><div class="sub">Điểm tuần</div>${score}</div>
  <h2>Nhịp trong tuần</h2><div class="card">${rhythm}</div>
  ${D.good.length || D.bad.length ? `<h2>Nhận định</h2>${insl(D.good, 'good', '✅')}${insl(D.bad, 'warn', '⚠️')}` : ''}
  <h2>Tập luyện</h2><div class="card">${train}</div>
  <h2>Ăn uống</h2><div class="card">${food}</div>
  <h2>Cơ thể</h2><div class="card">${body}${bcCard}</div>
  <h2>Giấc ngủ</h2><div class="card">${sleepB}</div>
  <h2>Caffeine và rượu bia</h2><div class="card">${D.cafDays || D.units ? `<div class="grid2">${stat(D.cafDays ? Math.round(D.cafAvg) + ' mg' : '—', 'Caffeine TB/ngày có uống')}${stat(D.cafPm + '', 'Ngày caffeine sau 14h')}${stat(round(D.units, 1) + '', 'Đơn vị cồn tuần này')}${stat(D.ethDays + '', 'Ngày uống rượu bia')}</div>` : '<div class="empty">Chưa ghi caffeine hoặc rượu bia tuần này.</div>'}<a class="btn sm mt" href="#/subs">Xem chi tiết</a></div>
  <h2>Sức khoẻ</h2><div class="card">${health}</div>
  <h2>Ưu tiên cho tuần tới</h2>${D.next.map((n, i) => `<div class="ins"><b>${i + 1}.</b> <span class="sub">${esc(n)}</span></div>`).join('')}
  <div class="grid2 mt noprint"><button class="btn" data-a="repCopy">📋 Sao chép tóm tắt</button><button class="btn" data-a="repShare">📤 Chia sẻ</button><button class="btn" data-a="repPrint">🖨️ In / lưu PDF</button><button class="btn" data-a="repIcs">📅 Nhắc xem báo cáo</button></div>
  <div class="sub mt">Báo cáo tự tổng hợp từ dữ liệu bạn ghi. Bản sao chép và chia sẻ không gồm thông tin sức khoẻ. Ngày ghi ăn dưới 800 kcal không được tính.</div>`;
}

/* ---------- Thư viện bài ---------- */
function vExercises() {
  const groups = {}; allEx().forEach(e => (groups[e.g] = groups[e.g] || []).push(e));
  return `${head('Thư viện bài tập', '#/train')}${Object.entries(groups).map(([g, l]) => `<h2>${esc(g)}</h2><div class="card">${l.map(e => `<div class="item">${e.img ? `<img src="${e.img}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:10px" loading="lazy">` : ''}<div class="sp"><b>${esc(e.name)}</b><div class="sub">${esc(e.cue || '')}</div></div><a class="btn sm" href="${e.vids ? SPRING_VID + '&t=' + e.vids[0][1] + 's' : ytUrl(e.name)}" target="_blank" rel="noopener" aria-label="Xem video hướng dẫn">▶️</a><span class="chip">${e.min}–${e.max}</span></div>`).join('')}</div>`).join('')}
  <h2>Thêm bài riêng</h2><div class="card"><label>Tên bài</label><input id="x-n"><label>Nhóm cơ</label><input id="x-g" placeholder="vd Ngực"><label>Loại</label><select id="x-t"><option value="machine">Có tạ (kg)</option><option value="bw">Tạ cơ thể</option><option value="time">Tính giây</option></select><button class="btn pri block mt" data-a="addEx2">Thêm</button></div>`;
}

/* ---------- Hồ sơ ---------- */
function vProfile() {
  const p = S.profile, t = targets(), hasDemo = S.sessions.some(s => s.demo);
  const f = (lb, path, extra = '') => `<div><label>${lb}</label><input data-in="pf" data-f="${path}" inputmode="decimal" value="${esc(p[path] || '')}" ${extra}></div>`;
  return `${head('Hồ sơ & mục tiêu')}<a class="btn block" href="#/health">🩺 Hồ sơ sức khoẻ (khám, xét nghiệm)</a><a class="btn block mt" href="#/doctor">📄 Báo cáo gửi bác sĩ</a><a class="btn block mt" href="#/club">🏆 Cộng đồng & thành tích</a><a class="btn block mt" href="#/about">ℹ️ Giới thiệu, điều khoản, quyền riêng tư</a><a class="btn block mt" href="#/gout">🦶 Gút và acid uric</a><a class="btn block mt" href="#/track">💊 Thuốc và rượu bia theo ngày</a>${lockCard()}<div class="card"><label>Tên</label><input data-in="pf" data-f="name" data-s="1" value="${esc(p.name)}">
  <div class="grid2"><div><label>Giới tính</label><select data-in="pf" data-f="sex" data-s="1"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Nam</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Nữ</option></select></div>${f('Tuổi', 'age')}</div>
  <div class="grid3">${f('Cao (cm)', 'height')}${f('Nặng (kg)', 'weight')}${f('Mục tiêu (kg)', 'goalWeight')}</div>
  <label>Mục tiêu chính</label><select data-in="pf" data-f="goal" data-s="1"><option value="recomp" ${p.goal === 'recomp' ? 'selected' : ''}>Giảm mỡ và tăng cơ (recomp)</option><option value="giam-mo" ${p.goal === 'giam-mo' ? 'selected' : ''}>Giảm mỡ</option><option value="tang-co" ${p.goal === 'tang-co' ? 'selected' : ''}>Tăng cơ</option></select>
  <label>Mức vận động hằng ngày</label><select data-in="pf" data-f="activity"><option value="1.2" ${p.activity == 1.2 ? 'selected' : ''}>Ít (ngồi nhiều)</option><option value="1.375" ${p.activity == 1.375 ? 'selected' : ''}>Nhẹ (tập 1–3 buổi/tuần)</option><option value="1.55" ${p.activity == 1.55 ? 'selected' : ''}>Vừa (3–5 buổi/tuần)</option><option value="1.725" ${p.activity == 1.725 ? 'selected' : ''}>Cao (tập mỗi ngày)</option></select>
  <div class="grid2">${f('Mục tiêu buổi tạ/tuần', 'weeklyGoal')}${f('Nghỉ giữa set (giây)', 'rest')}</div></div>
  <h2>Mục tiêu hằng ngày (tự tính)</h2><div class="grid2"><div class="stat"><b id="tg-k">${t.kcal}</b><span>kcal/ngày (TDEE <span id="tg-t">${t.tdee}</span>)</span></div><div class="stat"><b id="tg-p">${t.protein}g</b><span>đạm/ngày</span></div></div>
  ${(() => { const t = targets(), sb = latestBc('bmr'); return sb ? `<label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-size:14px;color:var(--ink)"><input type="checkbox" style="width:auto" data-in="scaleBmr" ${p.useScaleBmr ? 'checked' : ''}> Dùng BMR từ cân (${Math.round(sb.v)} kcal) thay cho công thức (${formulaBmr()} kcal)</label>` : ''; })()}<div class="sub mt">Công thức Mifflin-St Jeor, chỉ mang tính tham khảo. Điều chỉnh theo cân nặng thực tế sau 2–3 tuần.</div>
  <h2>Thói quen ăn uống</h2><div class="card"><label style="display:flex;gap:10px;align-items:center;margin:0;font-size:15px;color:var(--ink)"><input type="checkbox" style="width:auto" data-in="noSugar" ${p.noSugar ? 'checked' : ''}> Tôi hầu như không uống đường</label><div class="sub mt">Khi bật, nhóm Đồ uống xếp loại không đường lên đầu, và app nhắc khi bạn chọn đồ uống thường có đường thêm.</div>
  <label style="display:flex;gap:10px;align-items:center;margin-top:14px;font-size:15px;color:var(--ink)"><input type="checkbox" style="width:auto" data-in="purOn" ${purineOn() ? 'checked' : ''}> Theo dõi purin (acid uric)</label><label>Mức purin tối đa mỗi ngày (mg, tham khảo)</label><input data-in="purLim" inputmode="decimal" value="${purLimit()}"><div class="sub mt">Tự bật khi hồ sơ sức khoẻ có acid uric cao. Mức 400 mg/ngày là mốc tham khảo thường dùng, bác sĩ có thể khuyên khác.</div></div>
  <h2>Dụng cụ tạ đơn</h2><div class="card"><div class="grid2"><div><label>Các mức tạ mỗi quả (kg đĩa)</label><input data-in="eq" data-f="dbOpts" value="${esc((S.equip.dbOpts || []).join(', '))}" placeholder="5, 10, 15"></div><div><label>Trọng lượng đòn mỗi quả (kg)</label><input data-in="eq" data-f="dbBar" inputmode="decimal" value="${S.equip.dbBar || 0}"></div></div>
  <div class="sub mt">Ví dụ bộ của bạn: 15 kg và 5 kg đĩa (chưa tính đòn). Gộp 20 kg đĩa rồi chia đều thành 2 quả 10 kg để tập hai tay cân bằng. Nhập khối lượng đòn nếu muốn app tính đúng tổng tạ nâng. Mức tạ kế tiếp trong danh sách là mức app gợi ý khi bạn đạt đủ reps.</div></div>
  <h2>Giao diện</h2><div class="card"><label>Màu chủ đạo</label><div class="sw">${ACCENTS.map(a => `<button class="${p.accent === a[0] ? 'on' : ''}" style="background:${a[0]}" data-a="accent" data-c="${a[0]}" aria-label="${a[2]}"></button>`).join('')}</div>
  <label>Chế độ</label><div class="days">${[['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']].map(m => `<button class="btn ${p.mode === m[0] ? 'on' : ''}" data-a="mode" data-m="${m[0]}">${m[1]}</button>`).join('')}</div></div>
  <h2>Nhắc lịch tập</h2><div class="card"><div class="row"><span class="sp">Bật nhắc tập</span><button class="btn sm ${S.remind.on ? 'pri' : ''}" data-a="rmToggle">${S.remind.on ? 'Đang bật' : 'Đang tắt'}</button></div>
  <label>Ngày tập dự kiến</label><div class="days">${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((n, i) => `<button class="btn ${S.remind.days.includes(i) ? 'on' : ''}" data-a="rmDay" data-d="${i}">${n}</button>`).join('')}</div>
  <label>Giờ nhắc</label><input type="time" data-in="rmTime" value="${esc(S.remind.time)}">
  <button class="btn block mt" data-a="ics">📅 Thêm vào lịch điện thoại (nhắc đáng tin cậy)</button>
  <div class="sub mt">Web app không thể tự nhắc khi đã đóng hẳn. Cách chắc chắn nhất là thêm vào lịch (nút trên, lịch sẽ báo trước 10 phút). Khi app đang mở, app cũng gửi thông báo nếu bạn cho phép.</div></div>
  <h2>Tuần nhẹ (deload)</h2><div class="card">${deloadActive() ? `<b>🌿 Đang trong tuần nhẹ</b><div class="sub">Tạ giảm ~10%, bớt 1 set. Tự kết thúc sau 7 ngày.</div><button class="btn block mt" data-a="dlStop">Kết thúc sớm</button>` : `<div>Đã tập <b>${trainingWeeks()}</b> tuần từ lần nghỉ nhẹ gần nhất.${deloadDue() ? ' <span class="chip">Nên nghỉ nhẹ</span>' : ''}</div><div class="sub">Cứ vài tuần tập nặng nên có một tuần giảm tải để cơ, khớp và thần kinh phục hồi.</div><button class="btn pri block mt" data-a="dlStart">Bắt đầu tuần nhẹ</button>`}
  <label>Gợi ý sau mỗi (tuần)</label><input inputmode="numeric" data-in="dlEvery" value="${S.deload.every}"></div>
  <h2>Đồng bộ giữa các máy</h2>${syncCard()}
  <h2>Dữ liệu</h2><div class="card"><button class="btn block" data-a="export">Xuất sao lưu (JSON)</button><button class="btn block mt" data-a="csv">Xuất bảng tính (CSV, mở bằng Excel)</button><label class="btn block mt" style="margin:12px 0 0">Nhập sao lưu<input type="file" accept="application/json" data-in="import" hidden></label>
  <button class="btn block mt" data-a="demo">${hasDemo ? 'Xoá dữ liệu demo' : 'Nạp dữ liệu demo để xem thử'}</button><button class="btn block danger mt" data-a="wipe">Xoá toàn bộ dữ liệu</button></div>
  <div class="sub mt">Mọi dữ liệu nằm trên điện thoại của bạn, không gửi đi đâu. Hãy xuất sao lưu thỉnh thoảng.</div>`;
}
function demoData() {
  const now = Date.now(), r = ['push', 'pull', 'legs'];
  for (let i = 0; i < 9; i++) {
    const rt = S.routines.find(x => x.id === r[i % 3]); if (!rt) continue; const date = now - (27 - i * 3) * DAY;
    const exs = rt.ex.map(e => { const ex = exOf(e.id); const w = ex.type === 'machine' ? 20 + i * 1.25 : 0; return { id: e.id, sets: Array.from({ length: e.sets }, () => ({ w, r: ex.type === 'time' ? 40 + i * 2 : ex.min + (i % 4) })) }; });
    S.sessions.push({ id: uid(), demo: 1, date, routineId: rt.id, name: rt.name, dur: 3000, exs, vol: exs.reduce((t, e) => t + e.sets.reduce((u, s) => u + s.w * s.r, 0), 0) });
  }
  for (let i = 0; i < 6; i++) S.cardio.push({ id: uid(), demo: 1, date: now - (26 - i * 4) * DAY, type: 'run', km: 2 + i * .5, min: 14 + i * 4 });
  for (let i = 0; i < 8; i++) S.body.push({ id: uid(), demo: 1, date: now - (28 - i * 4) * DAY, weight: round(72 - i * .4, 1), waist: round(84 - i * .5, 1) });
  S.sessions.sort((a, b) => a.date - b.date);
}

/* ---------- Router ---------- */
function render() {
  const route = location.hash.slice(1) || '/', [, a, b] = route.split('/');
  if (!S.onboarded && a !== 'welcome') { location.replace('#/welcome'); return; }
  if (S.onboarded && a === 'welcome') { location.replace('#/'); return; }
  let html;
  switch (a || '') {
    case '': html = vHome(); break; case 'train': html = vTrain(); break; case 'workout': html = vWorkout(); break;
    case 'routine': html = vRoutine(b); break; case 'cardio': html = vCardio(); break; case 'body': html = vBody(); break;
    case 'food': html = vFood(); break; case 'progress': html = vProgress(); break; case 'exercises': html = vExercises(); break;
    case 'profile': html = vProfile(); break; case 'health': html = vHealth(); break; case 'sleep': html = vSleep(); break; case 'welcome': html = vWelcome(); break; case 'next': html = vNext(); break; case 'interval': html = vInterval(); break; case 'c25k': html = vC25k(); break; case 'program': html = vProgram(); break; case 'adapt': html = vAdapt(); break; case 'window': html = vWindow(); break; case 'doctor': html = vDoctor(); break; case 'subs': html = vSubs(); break; case 'track': html = vTrack(); break; case 'gout': html = vGout(); break; case 'club': html = vClub(b); break; case 'weather': html = vWeather(); break; case 'radar': html = vRadar(); break; case 'about': html = vAbout(b); break; case 'tools': html = vTools(); break; case 'form': html = vForm(); break; case 'belly': html = vBelly(); break; case 'scan': html = vScan(); break; case 'report': html = vReport(b); break; default: html = vHome();
  }
  if (html !== '') { $('#app').innerHTML = html; window.scrollTo(0, 0); if (a === 'body') loadPhotos(); if (a === 'health') loadDocs(); if (a === 'radar') radarInit(); if (a === 'form') fmAfter(); }
  drawNav(route); trkTick();
}
window.addEventListener('hashchange', render);

/* ---------- Sự kiện ---------- */
const rerender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
const curRoutine = () => S.routines.find(x => x.id === (location.hash.split('/')[2]));
const A = {
  ...CA, ...HA, ...XA, ...VA, ...FA, ...BA,
  exVid(el) { const cur = (S.exVid || {})[el.dataset.id] || '', v = prompt('Dán link video hướng dẫn (YouTube, TikTok, Drive...). Để trống để xoá.', cur); if (v === null) return; const u = v.trim(); if (u && !/^https?:\/\//i.test(u)) return toast('Link phải bắt đầu bằng http hoặc https'); S.exVid = S.exVid || {}; if (u) S.exVid[el.dataset.id] = u; else delete S.exVid[el.dataset.id]; save(); rerender(); },
  aiSaveKey() { const k = $('#ai-key').value.trim(); AI.p = $('#ai-p').value; AI.model = $('#ai-model').value.trim(); if (k) AI.key = k; if (!AI.key) return toast('Dán khoá API'); aiSave(); toast('Đã lưu'); rerender(); },
  aiClear() { if (!confirm('Xoá khoá API khỏi máy này?')) return; AI.key = ''; aiSave(); scan.res = null; rerender(); },
  async scanGo() { if (!scan.img || scan.busy) return; scan.busy = true; scan.err = ''; scan.res = null; scan.picked = ''; rerender(); try { scan.res = await aiScanCall(); if (scan.picked) toast('Đã dùng mô hình ' + scan.picked + ' vì mô hình chính đang bận'); } catch (e) { scan.err = aiErr(e); } scan.busy = false; rerender(); },
  async aiAuto() { if (!AI.key) return toast('Dán khoá API trước'); try { const m = await aiPickModel(); AI.model = m; aiSave(); toast('Đã chọn mô hình ' + m); rerender(); } catch (e) { toast(aiErr(e)); } },
  scanAdd() {
    const its = (scan.res ? scan.res.items : []).filter(x => x.on); if (!its.length) return toast('Chọn ít nhất một món'); const t = ($('#sc-t').value || nowT()), day = dk(), l = (S.food[day] = S.food[day] || []);
    its.forEach(x => { let n = x.name + ' (ảnh AI)', i = 2; while (foodPool().some(f => f.n.toLowerCase() === n.toLowerCase())) n = x.name + ' (ảnh AI ' + i++ + ')'; const g = Math.max(1, Math.round(x.g)), k = Math.round(x.k), p = round(x.p, 1);
      S.customFoods.push({ n, k, p, g, pu: Math.round(x.pu), c: round(x.c, 1), f: round(x.f, 1), su: round(x.su, 1) }); l.push({ n, k, p, t, q: 1, sg: g, gr: g }); });
    save(); scan.img = null; scan.res = null; scan.note = ''; foodDay = day; toast('Đã thêm ' + its.length + ' món'); location.hash = '#/food'; rerender();
  },
  gtAdd() { const date = $('#gt-date').value, pain = Math.round(num($('#gt-pain').value)); if (!date) return toast('Chọn ngày'); if (pain < 1 || pain > 10) return toast('Mức đau từ 1 đến 10'); goutFix().flares.push({ id: uid(), date, joint: $('#gt-joint').value, pain, days: Math.max(0, Math.round(num($('#gt-days').value))), note: $('#gt-note').value.trim() }); save(); toast('Đã lưu cơn gút'); rerender(); },
  gtEnd() { const F = flareState(); if (!F || !F.acute) return; if (!confirm('Khớp đã hết sưng, nóng, đau? App sẽ chuyển sang giai đoạn tập lại từ từ trong 7 ngày.')) return; const t = dk(); goutFix().flares.forEach(f => { if (F.ids.includes(f.id)) { f.end = t; f.days = Math.max(1, Math.round((kDate(t) - kDate(f.date)) / DAY)); } }); save(); toast('Đã ghi nhận hết cơn gút'); rerender(); },
  gtDel(el) { if (!confirm('Xoá cơn gút này?')) return; const G = goutFix(); G.flares = G.flares.filter(f => f.id !== el.dataset.id); save(); rerender(); },
  tkSel(el) { tkD = el.dataset.d; rerender(); },
  tkYear(el) { const [y, m] = tkM.split('-').map(Number), ny = y + (+el.dataset.v); if (ny > +dk().slice(0, 4)) return; let nm = ny + '-' + String(m).padStart(2, '0'); if (nm > dk().slice(0, 7)) nm = dk().slice(0, 7); tkM = nm; tkD = nm === dk().slice(0, 7) ? dk() : nm + '-01'; rerender(); },
  tkXlsx() { const y = +tkM.slice(0, 4), a = document.createElement('a'); a.href = URL.createObjectURL(tkXlsx(y)); a.download = 'theo-doi-thuoc-ruou-bia-' + y + '.xlsx'; a.click(); toast('Đã xuất file Excel năm ' + y); },
  tkMonth(el) { const [y, m] = tkM.split('-').map(Number), d = new Date(y, m - 1 + (+el.dataset.v), 1), nm = dk(d.getTime()).slice(0, 7); if (nm > dk().slice(0, 7)) return; tkM = nm; tkD = nm === dk().slice(0, 7) ? dk() : nm + '-01'; rerender(); },
  tkCk(el) { trkEdit(tkD, d => { d.ck[el.dataset.id] = d.ck[el.dataset.id] ? 0 : 1; }); rerender(); },
  tkCkH(el) { trkEdit(dk(), d => { d.ck[el.dataset.id] = d.ck[el.dataset.id] ? 0 : 1; }); rerender(); },
  tkAl(el) { trkEdit(tkD, d => { d.al[el.dataset.id] = Math.max(0, (d.al[el.dataset.id] || 0) + (+el.dataset.v)); if (!d.al[el.dataset.id]) delete d.al[el.dataset.id]; }); rerender(); },
  tkDrank() { trkEdit(tkD, d => { d.drank = d.drank ? 0 : 1; }); rerender(); },
  tkX() { const ml = num($('#tk-xml').value), abv = num($('#tk-xabv').value); if (ml <= 0 || abv <= 0 || abv > 100) return toast('Nhập thể tích (ml) và độ cồn (%)'); trkEdit(tkD, d => d.x.push({ n: $('#tk-xn').value.trim() || 'Rượu bia khác', ml, abv, q: 1 })); rerender(); },
  tkXdel(el) { trkEdit(tkD, d => d.x.splice(+el.dataset.i, 1)); rerender(); },
  tkAdd() { const n = $('#tk-new').value.trim(); if (!n) return toast('Nhập tên'); const T = trkFix(); T.items.push({ id: 'c' + uid(), n, t: $('#tk-type').value }); save(); rerender(); },
  stkOpen(el) { const i = trkFix().items.find(x => x.id === el.dataset.id); if (!i) return; const s = stkLeft(i); modal(`<h3>📦 ${esc(i.n)}</h3><div class="grid2"><div><label>Số viên đang có</label><input id="stk-q" inputmode="decimal" value="${s ? s.left : ''}" placeholder="vd 30"></div><div><label>Viên mỗi lần dùng</label><input id="stk-p" inputmode="decimal" value="${i.stk ? i.stk.per : 1}"></div></div><div class="sub mt">Đếm số viên còn lại lúc này rồi nhập. Từ giờ, mỗi ngày bạn đánh dấu đã uống, app tự trừ. Còn đủ 7 lần trở xuống, trang chủ sẽ nhắc.</div><button class="btn pri block mt" data-a="stkSave" data-id="${i.id}">Lưu</button>${i.stk ? `<button class="btn danger block" data-a="stkOff" data-id="${i.id}">Ngừng theo dõi số viên</button>` : ''}<button class="btn ghost block" data-a="closeModal">Đóng</button>`); },
  stkSave(el) { const i = trkFix().items.find(x => x.id === el.dataset.id), v = $('#stk-q').value.trim(), q = num(v), per = num($('#stk-p').value); if (!i) return; if (v === '' || !(q >= 0) || q > 9999) return toast('Nhập số viên đang có'); if (!(per > 0) || per > 50) return toast('Viên mỗi lần phải lớn hơn 0'); const d = dk(); i.stk = { q, d, per, c0: stkUsed(i, d) }; save(); closeModal(); toast('Đã lưu số viên'); rerender(); },
  stkOff(el) { const i = trkFix().items.find(x => x.id === el.dataset.id); if (i) delete i.stk; save(); closeModal(); rerender(); },
  tkRm(el) { const T = trkFix(), i = T.items.find(x => x.id === el.dataset.id); if (!i || !confirm('Bỏ "' + i.n + '" khỏi danh sách? Các ngày đã ghi vẫn giữ trong file xuất.')) return; T.items = T.items.filter(x => x !== i); save(); rerender(); },
  async lkEnable() { const a = $('#lk-n1').value, b = $('#lk-n2').value; if (a.length < 4) return toast('Mật khẩu từ 4 ký tự'); if (a !== b) return toast('Hai lần nhập chưa giống nhau'); if (!(window.crypto && crypto.subtle)) return toast('Trình duyệt không hỗ trợ'); const salt = crypto.getRandomValues(new Uint8Array(16)), it = 150000; LK = { s: b64(salt), it, h: await lkHash(a, salt, it), tmo: 1, bio: null }; lkSave(); toast('Đã bật khoá'); rerender(); },
  async lkUnlock() {
    const i = $('#lk-pw'), msg = $('#lk-msg'); if (!i || !LK) return; const wait = lkUntil - Date.now(); if (wait > 0) { msg.textContent = 'Thử sai nhiều lần, đợi ' + Math.ceil(wait / 1000) + ' giây.'; return; }
    if (await lkCheck(i.value)) { lkOpen(); rerender(); return; }
    lkFail++; i.value = ''; if (lkFail >= 5) { lkUntil = Date.now() + 30000 * Math.pow(2, Math.min(lkFail - 5, 5)); msg.textContent = 'Sai mật khẩu ' + lkFail + ' lần. Đợi ' + Math.ceil((lkUntil - Date.now()) / 1000) + ' giây.'; } else msg.textContent = 'Sai mật khẩu (' + lkFail + '/5)';
  },
  async lkBio() { try { if (await lkBioGet()) { lkOpen(); rerender(); } } catch (e) { const m = $('#lk-msg'); if (m) m.textContent = 'Chưa xác thực được vân tay. Hãy nhập mật khẩu.'; } },
  lkNow() { lockShow(false); },
  async lkGLink() { const cid = ($('#lk-gcid').value || '').trim(); if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(cid)) return toast('Client ID phải có đuôi .apps.googleusercontent.com'); try { const em = await gmailAuth(cid); LK.gcid = cid; LK.gmail = em; lkSave(); toast('Đã liên kết ' + em); rerender(); } catch (e) { toast(gErr(e)); } },
  async lkGUnlink() { if (!(await lkCheck($('#lk-cur').value))) return toast('Nhập mật khẩu hiện tại để huỷ liên kết'); delete LK.gmail; lkSave(); toast('Đã huỷ liên kết Gmail'); rerender(); },
  async lkGRecover() {
    if (!LK || !LK.gmail || !LK.gcid) return; const m = $('#lk-msg'); m.textContent = 'Đang mở đăng nhập Google...';
    try { const em = await gmailAuth(LK.gcid); if (em !== LK.gmail) { m.textContent = 'Tài khoản ' + em + ' không phải Gmail đã liên kết.'; return; } lkRecOk = true;
      $('.lkbox').innerHTML = `<div class="lkic">📧</div><h1>Đặt mật khẩu mới</h1><div class="sub">Đã xác minh ${esc(em)}. Dữ liệu của bạn được giữ nguyên.</div><input id="lk-r1" type="password" autocomplete="new-password" placeholder="Mật khẩu mới (từ 4 ký tự)"><input id="lk-r2" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới"><div class="sub" id="lk-msg" style="min-height:18px"></div><button class="btn pri block" data-a="lkGReset">Lưu và mở khoá</button>`;
    } catch (e) { m.textContent = gErr(e); }
  },
  async lkGReset() { if (!lkRecOk) return; const a = $('#lk-r1').value, b = $('#lk-r2').value, m = $('#lk-msg'); if (a.length < 4) { m.textContent = 'Mật khẩu từ 4 ký tự'; return; } if (a !== b) { m.textContent = 'Hai lần nhập chưa giống nhau'; return; } const salt = crypto.getRandomValues(new Uint8Array(16)); LK.s = b64(salt); LK.h = await lkHash(a, salt, LK.it); lkSave(); lkRecOk = false; lkOpen(); toast('Đã đặt mật khẩu mới'); rerender(); },
  async lkBioOn() { try { await lkBioReg(); toast('Đã bật mở bằng vân tay'); rerender(); } catch (e) { toast(e && e.message === 'nosensor' ? 'Máy chưa cài khoá màn hình hoặc vân tay' : 'Không bật được vân tay'); } },
  lkBioOff() { LK.bio = null; lkSave(); toast('Đã tắt vân tay'); rerender(); },
  async lkChange() { const c = $('#lk-cur').value, a = $('#lk-n1').value, b = $('#lk-n2').value; if (!(await lkCheck(c))) return toast('Mật khẩu hiện tại sai'); if (a.length < 4) return toast('Mật khẩu mới từ 4 ký tự'); if (a !== b) return toast('Hai lần nhập chưa giống nhau'); const salt = crypto.getRandomValues(new Uint8Array(16)); LK.s = b64(salt); LK.h = await lkHash(a, salt, LK.it); lkSave(); toast('Đã đổi mật khẩu'); rerender(); },
  async lkOff() { if (!(await lkCheck($('#lk-cur').value))) return toast('Nhập mật khẩu hiện tại để tắt khoá'); LK = null; lkSave(); toast('Đã tắt khoá'); rerender(); },
  lkForgot() {
    if (!confirm('Cách này XOÁ toàn bộ dữ liệu My Gym Home trên máy này (kể cả mã đồng bộ và ảnh tiến độ). Bạn chỉ lấy lại được nếu đã có file sao lưu hoặc dữ liệu đồng bộ GitHub. Tiếp tục?')) return;
    if ((prompt('Gõ XOA để xác nhận xoá dữ liệu trên máy này') || '').trim().toUpperCase() !== 'XOA') return;
    try { localStorage.removeItem(KEY); localStorage.removeItem(SK); localStorage.removeItem(LKEY); indexedDB.deleteDatabase('fittrack-photos'); } catch (e) {} location.reload();
  },
  start: el => startRoutine(el.dataset.id),
  exCol(el) { const e = S.active.exs[+el.dataset.i]; e.col = e.col ? 0 : 1; save(); rerender(); },
  mvEx(el) { const l = S.active.exs, i = +el.dataset.i, j = i + (+el.dataset.v); if (!l[j]) return; [l[i], l[j]] = [l[j], l[i]]; if (TMR) TMR.i = TMR.i === i ? j : TMR.i === j ? i : TMR.i; save(); rerender(); wxShow(j); },
  swapEx(el) {
    const i = +el.dataset.i, e = S.active.exs[i], ex = exOf(e.id), F = S.active.backfill ? null : flareState(), used = new Set(S.active.exs.map(x => x.id)), all = allEx().filter(x => x.g === ex.g && !used.has(x.id)), ok = all.filter(x => !riskEx(x, F));
    const cnt = {}; S.sessions.forEach(s => s.exs.forEach(x => { cnt[x.id] = (cnt[x.id] || 0) + 1; })); ok.sort((a, b) => (cnt[b.id] || 0) - (cnt[a.id] || 0) || (b.type === ex.type) - (a.type === ex.type));
    const hid = all.length - ok.length, dn = e.sets.filter(x => x.done).length;
    modal(`<div class="row"><h3 class="sp">🔄 Đổi bài</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="sub">Thay “${esc(ex.name)}” bằng bài khác cùng nhóm ${esc(ex.g)}. Chỉ đổi trong buổi này, buổi mẫu giữ nguyên.${dn ? ` ${dn} set đã xong vẫn được giữ.` : ''}</div>${hid ? `<div class="ins warn"><b>Đã ẩn ${hid} bài dồn lực lên khớp đang cần nghỉ</b>${ok.length ? '' : '<div class="sub">Cả nhóm này đều dồn lực lên khớp đó. Hôm nay nên bỏ nhóm này.</div>'}</div>` : ''}<button class="btn block mt" data-a="swapAny" data-i="${i}">🔍 Tìm trong tất cả các bài</button>${ok.map(x => `<div class="item" data-a="swapGo" data-i="${i}" data-id="${x.id}" style="cursor:pointer"><div class="sp"><b>${esc(x.name)}</b><div class="sub">${{ machine: 'Máy, tạ đòn', db: 'Tạ đơn', bw: 'Không tạ', time: 'Tính giây' }[x.type] || ''}${cnt[x.id] ? ' · đã tập ' + cnt[x.id] + ' buổi' : ''}</div></div><span class="chip">Chọn</span></div>`).join('')}`);
  },
  swapAny(el) { const i = +el.dataset.i; openPicker(id => swapTo(i, id)); },
  swapGo(el) { swapTo(+el.dataset.i, el.dataset.id); },
  tmGo(el) { const i = +el.dataset.i, j = +el.dataset.j, st = S.active.exs[i].sets[j]; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } TMR = { i, j, t0: Date.now(), target: num(st.r) || 0, warned: 0 }; rerender(); window.scrollTo(0, 0); },
  tmStop() { if (!TMR) return; const el = Math.max(1, Math.round((Date.now() - TMR.t0) / 1000)), st = S.active.exs[TMR.i].sets[TMR.j]; st.r = el; st.done = true; const ex = exOf(S.active.exs[TMR.i].id); const ti = TMR.i; TMR = null; const c = wxFold(ti, true); save(); startRest(S.profile.rest + (ex.big ? 30 : 0)); rerender(); if (c) wxShow(ti); },
  tmCancel() { TMR = null; rerender(); },
  chk(el) { const i = +el.dataset.i, e = S.active.exs[i], s = e.sets[+el.dataset.j], ex = exOf(e.id); s.done = !s.done; const c = s.done && wxFold(i, ex.type === 'time' || num(s.rpe) > 0); save();
    if (s.done) startRest(S.profile.rest + (ex.big ? 30 : 0)); rerender(); if (c) wxShow(i); },
  dbw(el) { S.active.exs[+el.dataset.i].sets.forEach(s => { if (!s.done) s.w = +el.dataset.v; }); save(); rerender(); },
  addSet(el) { const e = S.active.exs[+el.dataset.i], l = e.sets[e.sets.length - 1] || { w: 0, r: 10 }; e.sets.push({ w: l.w, r: l.r, done: false }); delete e.col; save(); rerender(); },
  rmSet(el) { const e = S.active.exs[+el.dataset.i]; const i = +el.dataset.i, j = +el.dataset.j; e.sets.splice(j, 1); if (TMR && TMR.i === i) { if (TMR.j === j) TMR = null; else if (TMR.j > j) TMR.j--; } save(); rerender(); },
  rmEx(el) { if (confirm('Bỏ bài này khỏi buổi tập?')) { const i = +el.dataset.i; S.active.exs.splice(i, 1); if (TMR) { if (TMR.i === i) TMR = null; else if (TMR.i > i) TMR.i--; } save(); rerender(); } },
  addEx: () => openPicker(id => { S.active.exs.push(buildEx(id)); save(); closeModal(); rerender(); }),
  finish: finishWorkout,
  feel(el) { const v = +el.dataset.v; S.active.feel = S.active.feel === v ? 0 : v; save(); rerender(); },
  cancel() { if (confirm('Huỷ buổi tập? Dữ liệu buổi này sẽ mất.')) { S.active = null; save(); stopRest(); location.hash = '#/'; } },
  closeDone() { closeModal(); location.hash = '#/'; },
  closeModal,
  restAdd() { if (rest) { rest.end += 15000; tickRest(); } }, restStop: stopRest,
  micFill(el) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast('Trình duyệt chưa hỗ trợ nhận giọng nói. Hãy dùng nút micro trên bàn phím.');
    if (micRec) { try { micRec.stop(); } catch (e) { } return; }
    const inp = document.getElementById(el.dataset.t), btn = el; if (!inp) return;
    const r = micRec = new SR(); r.lang = 'vi-VN'; r.interimResults = true; r.maxAlternatives = 1; let tx = '';
    btn.textContent = '🔴'; toast('Đang nghe, hãy nói tên món/bài...');
    const put = v => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); };
    r.onresult = ev => { tx = ''; for (let i = 0; i < ev.results.length; i++) tx += ev.results[i][0].transcript; put(tx.replace(/[.,!?]+$/, '')); };
    r.onerror = ev => { toast(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'Chưa được cho phép dùng micro. Hãy bật quyền micro cho trang này.' : ev.error === 'no-speech' ? 'Không nghe thấy gì, thử lại nhé.' : 'Không nhận dạng được giọng nói.'); };
    r.onend = () => { micRec = null; btn.textContent = '🎤'; };
    try { r.start(); } catch (e) { micRec = null; btn.textContent = '🎤'; toast('Không bật được micro'); }
  },
  histPick(el) { histDay = el.dataset.d || ''; rerender(); },
  copyDay(el) {
    const d = el.dataset.d, ss = S.sessions.filter(x => dk(x.date) === d).sort((x, y) => x.date - y.date); if (!ss.length) return;
    if (S.active && !confirm('Bạn đang có một buổi tập chưa xong. Bỏ buổi đó và bắt đầu buổi mới?')) { location.hash = '#/workout'; return; }
    const t = new Date(d + 'T12:00:00');
    S.active = { routineId: ss.length === 1 ? ss[0].routineId : 'copyday', name: 'Giáo án như ' + t.getDate() + '/' + (t.getMonth() + 1), start: Date.now(), exs: ss.flatMap(x => x.exs.map(e => ({ id: e.id, hint: 'Chép từ ' + t.getDate() + '/' + (t.getMonth() + 1) + ': giữ nguyên hoặc tăng nhẹ nếu thấy nhẹ.', sets: e.sets.map(u => ({ w: u.w, r: u.r, done: false })) }))) };
    save(); toast('Đã chép ' + S.active.exs.length + ' bài'); location.hash = '#/workout';
  },
  copySession(el) {
    const x = S.sessions.find(y => y.id === el.dataset.id); if (!x) return;
    if (S.active && !confirm('Bạn đang có một buổi tập chưa xong. Bỏ buổi đó và bắt đầu buổi mới?')) { location.hash = '#/workout'; return; }
    S.active = { routineId: x.routineId, name: x.name, start: Date.now(), exs: x.exs.map(e => ({ id: e.id, hint: 'Chép từ buổi ' + fmtD(x.date) + ': giữ nguyên hoặc tăng nhẹ nếu thấy nhẹ.', sets: e.sets.map(t => ({ w: t.w, r: t.r, done: false })) })) };
    save(); toast('Đã chép buổi ' + fmtD(x.date)); location.hash = '#/workout';
  },
  bfOpen() {
    const d = new Date(Date.now() - 864e5); d.setHours(18, 0, 0, 0);
    const opts = [...S.routines.map(r => `<option value="r:${r.id}">Buổi mẫu: ${esc(r.name)}</option>`), ...[...S.sessions].sort((a, b) => b.date - a.date).slice(0, 12).map(x => `<option value="s:${x.id}">Chép: ${esc(x.name)} (${fmtD(x.date)})</option>`)].join('');
    modal(`<div class="row"><h3 class="sp">Thêm buổi đã tập</h3><button class="btn sm" data-a="closeModal">Đóng</button></div>
    <div class="sub">Nhập bù buổi tập các ngày trước vào lịch sử.</div>
    <label>Ngày giờ bắt đầu</label><input id="bf-d" type="datetime-local" value="${dtl(d.getTime())}" max="${dtl(Date.now())}">
    <label>Tên buổi</label><input id="bf-n" value="Buổi đã tập">
    <label>Thời lượng (phút)</label><input id="bf-m" type="number" inputmode="numeric" value="60">
    <label>Lấy danh sách bài từ</label><select id="bf-s"><option value="">Trống (tự thêm bài)</option>${opts}</select>
    <button class="btn pri block mt" data-a="bfGo">Tạo và nhập set</button>`);
  },
  bfGo() {
    const t = new Date($('#bf-d').value).getTime(); if (!t || t > Date.now() + 60000) return toast('Chọn ngày giờ hợp lệ');
    if (S.active && !confirm('Bạn đang có một buổi tập chưa xong. Bỏ buổi đó?')) return;
    let exs = [], rid = 'backfill', name = ($('#bf-n').value || 'Buổi đã tập').trim(); const v = $('#bf-s').value;
    if (v.startsWith('r:')) { const r = S.routines.find(y => y.id === v.slice(2)); if (r) { exs = r.ex.map(e => buildEx(e.id, e.sets)); rid = r.id; if (name === 'Buổi đã tập') name = r.name; } }
    else if (v.startsWith('s:')) { const x = S.sessions.find(y => y.id === v.slice(2)); if (x) { exs = x.exs.map(e => ({ id: e.id, hint: '', sets: e.sets.map(u => ({ w: u.w, r: u.r, done: false })) })); rid = x.routineId; if (name === 'Buổi đã tập') name = x.name; } }
    S.active = { routineId: rid, name, start: t, dur: Math.max(1, num($('#bf-m').value) || 60) * 60, backfill: 1, exs };
    save(); closeModal(); toast('Nhập set đã làm rồi bấm Hoàn thành'); location.hash = '#/workout';
  },
  quickEx(el) {
    const id = el.dataset.id;
    if (S.active) { S.active.exs.push(buildEx(id)); save(); toast('Đã thêm vào buổi đang tập'); location.hash = '#/workout'; return; }
    S.active = { routineId: 'quick', name: 'Tập nhanh: ' + exOf(id).name.replace(/ \(.*/, ''), start: Date.now(), exs: [buildEx(id)] }; save(); location.hash = '#/workout';
  },
  ytEx(el) { window.open(ytUrl(exOf(el.dataset.id).name), '_blank', 'noopener'); },
  pick(el) { pickCb && pickCb(el.dataset.id); },
  delSession(el) { if (confirm('Xoá buổi tập này?')) { S.sessions = S.sessions.filter(s => s.id !== el.dataset.id); save(); rerender(); } },
  setsInc(el) { curRoutine().ex[+el.dataset.i].sets++; save(); rerender(); },
  setsDec(el) { const e = curRoutine().ex[+el.dataset.i]; e.sets = Math.max(1, e.sets - 1); save(); rerender(); },
  rtUp(el) { const r = curRoutine().ex, i = +el.dataset.i; if (i > 0) { [r[i - 1], r[i]] = [r[i], r[i - 1]]; save(); rerender(); } },
  rtRm(el) { curRoutine().ex.splice(+el.dataset.i, 1); save(); rerender(); },
  rtAdd: () => openPicker(id => { curRoutine().ex.push({ id, sets: 3 }); save(); closeModal(); rerender(); }),
  rtDel() { if (confirm('Xoá buổi tập này?')) { S.routines = S.routines.filter(r => r.id !== curRoutine().id); save(); location.hash = '#/train'; } },
  addCardio() {
    const km = num($('#c-km').value), min = num($('#c-min').value); if (!min) return toast('Nhập thời gian (phút)');
    S.cardio.push({ id: uid(), date: Date.now(), type: $('#c-type').value, km, min }); save(); toast('Đã lưu'); rerender();
  },
  delCardio(el) { S.cardio = S.cardio.filter(c => c.id !== el.dataset.id); try { idbDo('readwrite', s => s.delete('route-' + el.dataset.id)); } catch (e) {} save(); rerender(); },
  async trkStart() {
    if (!navigator.geolocation) return toast('Trình duyệt này không hỗ trợ GPS');
    TR = { type: $('#trk-type').value, start: Date.now(), points: [], dist: 0, pausedMs: 0, status: 'tracking', gap: false }; trkSave(true); trkWatch(); wlOn(); lastTouch = Date.now(); rerender();
  },
  trkPause() { TR.status = 'paused'; TR.pauseStart = Date.now(); stopWatch(); wlOff(); trkSave(true); rerender(); },
  trkResume() { const n = Date.now(); TR.pausedMs = (TR.pausedMs || 0) + (TR.status === 'paused' ? n - TR.pauseStart : n - (TR.seen || n)); TR.status = 'tracking'; TR.gap = true; delete TR.pauseStart; trkWatch(); wlOn(); lastTouch = n; trkSave(true); rerender(); },
  trkDiscard() { if (!confirm('Bỏ buổi này? Dữ liệu sẽ mất.')) return; stopWatch(); wlOff(); hideDim(); trkClear(); rerender(); },
  async trkFinish() {
    if (!confirm('Kết thúc và lưu buổi này?')) return; const st = trkStats(), type = TR.type, start = TR.start, pts = TR.points, gaps = TR.interrupted; stopWatch(); wlOff(); hideDim();
    const km = round(st.km, 2), min = Math.max(1, Math.round(st.el / 60)); trkClear();
    if (km < 0.05) { toast('Quãng đường quá ngắn (dưới 50 m), đã bỏ buổi này'); return rerender(); }
    const id = uid(), route = routeOf(pts); S.cardio.push({ id, date: start, type, km, min, steps: st.steps, src: 'gps', ...(route.length > 1 ? { route: 1 } : {}), ...(gaps ? { gaps: 1 } : {}) }); save();
    if (route.length > 1) { try { await idbDo('readwrite', s => s.put({ id: 'route-' + id, kind: 'route', date: start, pts: route })); } catch (e) {} }
    toast(`Đã lưu ${km} km · ${fmtPace(min / km)}/km`); rerender();
  },
  dimNow: showDim,
  async routeView(el) { try { const r = await idbDo('readonly', s => s.get('route-' + el.dataset.id)); const c = S.cardio.find(x => x.id === el.dataset.id); modal(`<div class="row"><b class="sp">Lộ trình ${c ? fmtD(c.date) : ''}</b><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="mt">${r && r.pts ? routeSvg(r.pts) : '<div class="empty">Không có lộ trình trên máy này (lộ trình không đồng bộ giữa các máy).</div>'}</div><div class="sub mt">🟢 điểm xuất phát · 🔴 điểm kết thúc. Lộ trình chỉ lưu trên máy ghi.</div>`); } catch (e) { toast('Không đọc được lộ trình'); } },
  async impDo() {
    const sel = IMP.filter(a => a.on && !a.bad); let n = 0;
    for (const a of sel) { const id = uid(), min = Math.max(1, Math.round(a.min)), km = round(a.km, 2); S.cardio.push({ id, date: a.start, type: a.type, km, min, steps: strideOf(a.type) ? Math.round(km * 1000 / strideOf(a.type)) : 0, src: 'file', ...(a.hr ? { hr: Math.round(a.hr) } : {}), ...(a.route.length > 1 ? { route: 1 } : {}) }); n++;
      if (a.route.length > 1) { try { await idbDo('readwrite', s => s.put({ id: 'route-' + id, kind: 'route', date: a.start, pts: a.route })); } catch (e) {} } }
    S.cardio.sort((a, b) => a.date - b.date); save(); closeModal(); toast(n ? `Đã nhập ${n} buổi` : 'Chưa chọn buổi nào'); rerender();
  },
  addBody() {
    const weight = num($('#b-w').value), waist = num($('#b-waist').value), rec = { id: uid(), date: Date.now(), weight, waist };
    const dv = $('#b-date').value, t = dv ? new Date(dv).getTime() : Date.now(); if (t && t <= Date.now() + 60000) rec.date = t;
    for (const [k, n, u, lo, hi] of BC_FIELDS) { const raw = $('#b-' + k).value; if (!raw.trim()) continue; const v = num(raw); if (v < lo || v > hi) return toast(`${n} ngoài khoảng hợp lý (${lo}–${hi})`); rec[k] = v; }
    if (!weight && !waist && !hasBc(rec)) return toast('Nhập ít nhất một số đo');
    S.body.push(rec); S.body.sort((a, b) => a.date - b.date); if (weight && S.body.filter(b => b.weight).pop() === rec) S.profile.weight = weight; save(); toast('Đã lưu'); rerender();
  },
  bandEdit() {
    modal(`<div class="row"><h3 class="sp">Ngưỡng phân loại</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="sub">Nhập các mốc trên thanh màu trong Zepp Life, cách nhau dấu phẩy. Ví dụ mỡ cơ thể: 12, 18, 23, 28.</div>${Object.entries(BAND_DEF).map(([k, d]) => `<label>${esc(d.n)} (${d.labels.length - 1} mốc: ${d.labels.join(' | ')})</label><input id="bd-${k}" value="${(bandEdges(k) || []).join(', ')}" placeholder="chưa có">`).join('')}<label>BMR chuẩn theo Zepp (kcal, tuỳ chọn)</label><input id="bd-bmrStd" inputmode="decimal" value="${(S.bands && S.bands.bmrStd) || ''}"><button class="btn pri block mt" data-a="bandSave">Lưu ngưỡng</button><button class="btn ghost block" data-a="bandReset">Về mặc định</button>`);
  },
  bandSave() {
    const nb = {}; for (const [k, d] of Object.entries(BAND_DEF)) { const raw = $('#bd-' + k).value.trim(); if (!raw) continue; const a = raw.split(/[,;\s]+/).map(Number).filter(x => x > 0); if (a.length !== d.labels.length - 1 || a.some((x, i) => i && x <= a[i - 1])) return toast(`${d.n}: cần đúng ${d.labels.length - 1} mốc tăng dần`); nb[k] = a; }
    const sd = num($('#bd-bmrStd').value); if (sd > 0) nb.bmrStd = sd; S.bands = nb; save(); closeModal(); toast('Đã lưu ngưỡng'); rerender();
  },
  bandReset() { S.bands = {}; save(); closeModal(); rerender(); },
  delBody(el) { S.body = S.body.filter(b => b.id !== el.dataset.id); save(); rerender(); },
  addFood(el) {
    openFood(el.dataset.n);
  },
  cat(el) { foodCat = el.dataset.c; foodCap = 60; rerender(); },
  foodMore() { foodCap += 120; $('#flist').innerHTML = foodButtons(); },
  ownFood() { const n = $('#f-n'); n.value = foodQ.trim(); n.scrollIntoView({ block: 'center' }); $('#f-k').focus(); },
  async aiAsk() {
    const q = foodQ.trim().slice(0, 120); if (!q || aiAskBusy) return;
    if (!AI.key) return modal(`<h3>Cần khoá API để dùng AI</h3><div class="sub">Cài một lần khoảng 3 phút, Google Gemini có hạn mức miễn phí. Sau đó gõ tên món nào chưa có, AI sẽ ước tính calo, đạm, purin cho bạn.</div><a class="btn pri block mt" href="#/scan" data-a="closeModal">Mở phần cài đặt</a><button class="btn ghost block" data-a="closeModal">Để sau</button>`);
    aiAskBusy = true; const day = foodDay; modal(`<h3>${esc(q)}</h3><div class="sub" id="aq-wait">⏳ AI đang ước tính (tối đa 45 giây)...</div><button class="btn ghost block mt" data-a="closeModal">Huỷ</button>`);
    const open = () => !!$('#aq-wait');
    try {
      const r = await aiScanCall({ prompt: aiAskPrompt(q) }), x = r.items[0]; if (!open()) return;
      if (!x || !x.k && !x.g) { modal(`<h3>AI không nhận ra món này</h3><div class="sub">Thử ghi rõ hơn, ví dụ “canh chua cá lóc 1 tô”, hoặc tự nhập số liệu.</div><button class="btn pri block mt" data-a="closeModal">Đóng</button>`); return; }
      const fld = (id, l, v, d = 1) => `<div><label>${l}</label><input id="aq-${id}" inputmode="decimal" value="${round(v, d)}"></div>`;
      modal(`<h3>🤖 Kết quả ước tính</h3><label>Tên món</label><input id="aq-n" value="${esc(q)}"><div class="grid3">${fld('g', 'Gam (ml)', x.g, 0)}${fld('k', 'kcal', x.k, 0)}${fld('p', 'Đạm (g)', x.p)}</div><div class="grid3">${fld('c', 'Bột (g)', x.c)}${fld('f', 'Béo (g)', x.f)}${fld('su', 'Đường (g)', x.su)}</div><div class="grid2">${fld('pu', 'Purin (mg)', x.pu, 0)}<div><label>Giờ ăn</label><input id="aq-t" type="time" value="${nowT()}"></div></div><div class="sub mt">Độ tin cậy: ${x.conf}.${r.note ? ' ' + esc(r.note) : ''} Số do AI ước tính, hãy sửa nếu thấy không hợp lý. Không tính cồn: rượu bia nên ghi ở mục Thuốc và rượu bia.</div><button class="btn pri block mt" data-a="aqSave" data-day="${day}" data-eat="1">Lưu và thêm vào ${dayLabel(day).toLowerCase()}</button><button class="btn block" data-a="aqSave" data-day="${day}">Chỉ lưu vào Món của tôi</button><button class="btn ghost block" data-a="closeModal">Bỏ</button>`);
    } catch (e) { if (open()) modal(`<h3>Chưa ước tính được</h3><div class="ins warn"><b>${esc(e && e.message === 'parse' ? 'AI trả về kết quả khó đọc. Hãy thử lại.' : aiErr(e))}</b></div><button class="btn pri block mt" data-a="aiAsk">Thử lại</button><button class="btn ghost block" data-a="closeModal">Đóng</button>`); }
    finally { aiAskBusy = false; const l = $('#flist'); if (l) l.innerHTML = foodButtons(); }
  },
  aqSave(el) {
    const v = id => Math.max(0, num($('#aq-' + id).value) || 0), b = $('#aq-n').value.trim().slice(0, 80), k = Math.round(v('k')), p = round(v('p'), 1), g = Math.round(v('g')); if (!b || !k) return toast('Cần tên món và kcal');
    let n = b, i = 2; while (foodPool().some(f => f.n.toLowerCase() === n.toLowerCase())) n = b + ' (' + i++ + ')';
    const t = $('#aq-t').value || nowT(); S.customFoods.push({ n, k, p, ...(g ? { g } : {}), pu: Math.round(v('pu')), c: round(v('c'), 1), f: round(v('f'), 1), su: round(v('su'), 1) });
    if (el.dataset.eat) (S.food[el.dataset.day] = S.food[el.dataset.day] || []).push({ n, k, p, t, q: 1, ...(g ? { sg: g, gr: g } : {}) });
    foodQ = ''; save(); closeModal(); toast(el.dataset.eat ? 'Đã thêm ' + n : 'Đã lưu vào Món của tôi'); rerender();
  },
  foodAdd() {
    const f = foodSel, gi = $('#fm-g'); let q = gi ? num(gi.value) / f.g : num($('#fm-q').value); if (!f || q <= 0) return toast('Nhập số lượng');
    if (f.w) { waterAdd(Math.round(q * f.g), $('#fm-t').value || nowT()); save(); closeModal(); toast('Đã cộng ' + Math.round(q * f.g) + ' ml nước'); rerender(); return; }
    const l = (S.food[foodDay] = S.food[foodDay] || []), t = $('#fm-t').value || nowT(), ex = l.find(x => x.n === f.n && !!x.sg === !!f.g && x.t === t);
    if (ex) { ex.q = round(ex.q + q, 3); if (ex.sg) ex.gr = round(ex.q * ex.sg); } else l.push({ n: f.n, k: f.k, p: f.p, t, ...(f.pur ? { pur: 1 } : {}), ...(f.alc ? { alc: 1 } : {}), q: round(q, 4), ...(f.g ? { sg: f.g, gr: round(q * f.g), ...(f.ml ? { ml: 1 } : {}) } : {}) });
    (S.lastQty = S.lastQty || {})[f.n] = { q: round(q, 4) }; save(); closeModal(); toast('Đã thêm'); rerender();
  },
  addCustomFood() {
    const n = $('#f-n').value.trim(), k = num($('#f-k').value), p = num($('#f-p').value); if (!n || !k) return toast('Nhập tên và kcal');
    if (foodPool().some(x => x.n.toLowerCase() === n.toLowerCase())) return toast('Món này đã có'); const g = num($('#f-g').value), pu = num($('#f-pu').value); S.customFoods.push({ n, k, p, ...(g ? { g } : {}), ...(pu ? { pu } : {}) }); (S.food[foodDay] = S.food[foodDay] || []).push({ n, k, p, t: nowT(), q: 1, ...(g ? { sg: g, gr: g } : {}) }); save(); rerender();
  },
  delCustomFood(el) { S.customFoods.splice(+el.dataset.i, 1); save(); rerender(); },
  qty(el) { const f = foodOf(foodDay)[+el.dataset.i], dir = +el.dataset.v > 0 ? 1 : -1; if (f.sg) { f.gr = Math.max(10, (f.gr || round(f.q * f.sg)) + dir * 10); f.q = f.gr / f.sg; } else f.q = Math.max(.5, f.q + dir * .5); save(); rerender(); },
  delFood(el) { foodOf(foodDay).splice(+el.dataset.i, 1); save(); rerender(); },
  water(el) {
    const v = +el.dataset.v;
    if (v > 0) waterAdd(v, nowT());
    else { const l = S.waterLog[foodDay] || []; if (l.length) { const w = l.pop(); S.water[foodDay] = Math.max(0, (S.water[foodDay] || 0) - w.ml); } else S.water[foodDay] = Math.max(0, (S.water[foodDay] || 0) + v); }
    save(); rerender();
  },
  waterDel(el) { const l = S.waterLog[foodDay] || [], i = l.findIndex(w => w.id === el.dataset.id); if (i < 0) return; S.water[foodDay] = Math.max(0, (S.water[foodDay] || 0) - l[i].ml); l.splice(i, 1); save(); rerender(); },
  dayPrev() { foodDay = dk(new Date(foodDay + 'T12:00').getTime() - DAY); rerender(); },
  dayNext() { if (foodDay < dk()) { foodDay = dk(new Date(foodDay + 'T12:00').getTime() + DAY); rerender(); } },
  addEx2() {
    const n = $('#x-n').value.trim(); if (!n) return toast('Nhập tên bài');
    const nm = t => fold(t).trim(), same = allEx().find(e => nm(e.name) === nm(n) || nm(e.name.replace(/ \(.*/, '')) === nm(n)); if (same && !confirm(`App đã có bài “${same.name}” (${same.g}). Tạo thêm sẽ bị trùng và lịch sử tách làm hai. Vẫn tạo?`)) return;
    const type = $('#x-t').value; S.customEx.push({ id: 'c-' + uid(), name: n, g: $('#x-g').value.trim() || 'Khác', type, min: type === 'time' ? 30 : 8, max: type === 'time' ? 90 : 12, cue: 'Bài tự thêm.' }); save(); rerender();
  },
  export() {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'my-gym-home-' + dk() + '.json'; a.click(); S.bkAt = Date.now(); save(); toast('Đã xuất file sao lưu'); rerender();
  },
  bkLater() { S.bkSnooze = Date.now(); save(); rerender(); },
  demo() {
    if (S.sessions.some(s => s.demo)) { ['sessions', 'cardio', 'body'].forEach(k => S[k] = S[k].filter(x => !x.demo)); } else demoData();
    save(); rerender();
  },
  accent(el) { S.profile.accent = el.dataset.c; save(); applyTheme(); rerender(); },
  mode(el) { S.profile.mode = el.dataset.m; save(); applyTheme(); rerender(); },
  rmDay(el) { const d = +el.dataset.d, l = S.remind.days; S.remind.days = l.includes(d) ? l.filter(x => x !== d) : [...l, d].sort(); save(); rerender(); },
  async rmToggle() {
    S.remind.on = !S.remind.on;
    if (S.remind.on && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
    save(); schedNotif(); rerender();
  },
  ics() {
    const R = S.remind; if (!R.days.length) return toast('Chọn ít nhất một ngày');
    const [hh, mm] = R.time.split(':'), N = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], now = new Date();
    const ev = R.days.map(d => { const t = new Date(now); t.setDate(t.getDate() + (d - t.getDay() + 7) % 7);
      const ds = t.getFullYear() + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0') + 'T' + hh.padStart(2, '0') + mm.padStart(2, '0') + '00';
      return ['BEGIN:VEVENT', 'UID:fittrack-' + d + '@local', 'DTSTAMP:' + ds, 'DTSTART:' + ds, 'DURATION:PT1H', 'RRULE:FREQ=WEEKLY;BYDAY=' + N[d], 'SUMMARY:Đến giờ tập My Gym Home 💪', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Đến giờ tập', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//My Gym Home//VI\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR'], { type: 'text/calendar' })); a.download = 'fittrack-lich-tap.ics'; a.click();
  },
  dlStart() { S.deload.on = true; S.deload.start = Date.now(); save(); toast('Bắt đầu tuần nhẹ'); rerender(); },
  dlStop() { S.deload.on = false; S.deload.last = Date.now(); save(); rerender(); },
  photoView(el) {
    const p = photos.find(x => x.id === el.dataset.id); if (!p) return;
    modal(`<div class="row"><b class="sp">${fmtD(p.date)} · ${esc(p.label)}</b><button class="btn sm" data-a="closeModal">Đóng</button></div><img src="${p.url}" alt="" style="width:100%;border-radius:14px;margin-top:10px"><button class="btn danger block mt" data-a="photoDel" data-id="${p.id}">Xoá ảnh này</button>`);
  },
  async photoDel(el) { if (!confirm('Xoá ảnh này?')) return; await idbDo('readwrite', s => s.delete(el.dataset.id)); closeModal(); loadPhotos(); },
  photoCmp() {
    const last = photos[photos.length - 1], l = photos.filter(p => p.label === last.label); if (l.length < 2) return toast('Cần ít nhất 2 ảnh cùng góc "' + last.label + '"');
    const a = l[0], b = l[l.length - 1];
    modal(`<div class="row"><b class="sp">Góc: ${esc(last.label)}</b><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="grid2 mt">${[a, b].map((p, i) => `<div><img src="${p.url}" alt="" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px"><div class="sub" style="text-align:center">${i ? 'Mới nhất' : 'Đầu tiên'} · ${fmtD(p.date)}</div></div>`).join('')}</div><div class="sub mt">Cách nhau ${Math.round((b.date - a.date) / DAY)} ngày.</div>`);
  },
  async syConnect() {
    const t = $('#sy-token').value.trim(); if (!t) return toast('Dán mã truy cập vào ô trên');
    SY = { token: t, gname: (($('#sy-name') || {}).value || '').trim() || undefined }; saveSY(); SY.msg = 'Đang kết nối...'; rerender(); await syncNow(true); rerender();
  },
  async syNow() { await syncNow(true); rerender(); },
  syOff() { if (confirm('Ngắt đồng bộ trên máy này? Dữ liệu trên máy vẫn giữ nguyên.')) { SY = {}; saveSY(); rerender(); } },
  hAdd() {
    const k = $('#h-m').value, v = num($('#h-v').value), dstr = $('#h-date').value; if (!v) return toast('Nhập giá trị');
    const t = new Date((dstr || dk()) + 'T12:00:00').getTime(), H = S.health; let r = H.records.find(x => dk(x.date) === dk(t));
    if (!r) { r = { id: uid(), date: t, v: {} }; H.records.push(r); } r.v[k] = v; save(); toast('Đã lưu'); rerender();
  },
  hDel(el) { const r = S.health.records.find(x => x.id === el.dataset.r); if (!r || !confirm('Xoá chỉ số này?')) return; delete r.v[el.dataset.k]; if (!Object.keys(r.v).length) S.health.records = S.health.records.filter(x => x !== r); save(); rerender(); },
  iAdd() {
    const title = $('#i-title').value.trim(), text = $('#i-text').value.trim(); if (!title || !text) return toast('Nhập tên và kết luận');
    S.health.imaging.push({ id: uid(), date: new Date(($('#i-date').value || dk()) + 'T12:00:00').getTime(), title, conclusion: text }); save(); rerender();
  },
  iDel(el) { S.health.imaging = S.health.imaging.filter(i => i.id !== el.dataset.id); save(); rerender(); },
  nAdd() { const t = $('#n-text').value.trim(); if (!t) return toast('Nhập lời dặn'); S.health.notes.push({ id: uid(), date: Date.now(), text: t }); save(); rerender(); },
  nDel(el) { S.health.notes = S.health.notes.filter(n => n.id !== el.dataset.id); save(); rerender(); },
  docView(el) {
    const p = docs.find(x => x.id === el.dataset.id); if (!p) return;
    modal(`<div class="row"><b class="sp">${esc(p.label)}</b><button class="btn sm" data-a="closeModal">Đóng</button></div>${p.blob.type === 'application/pdf' ? `<a class="btn pri block mt" href="${p.url}" target="_blank" rel="noopener">Mở PDF</a>` : `<img src="${p.url}" alt="" style="width:100%;border-radius:12px;margin-top:10px">`}`);
  },
  async docDel(el) { if (!confirm('Xoá tài liệu này?')) return; await idbDo('readwrite', s => s.delete(el.dataset.id)); loadDocs(); },
  async repCopy() { const t = reportText(window.__rep); try { await navigator.clipboard.writeText(t); toast('Đã sao chép tóm tắt'); } catch (e) { prompt('Sao chép nội dung dưới đây:', t); } },
  async repShare() { const t = reportText(window.__rep); if (navigator.share) { try { await navigator.share({ title: 'Báo cáo tuần My Gym Home', text: t }); } catch (e) {} } else A.repCopy(); },
  repPrint() { window.print(); },
  repIcs() {
    const n = new Date(); n.setDate(n.getDate() + (8 - n.getDay()) % 7 || 7); const ds = n.getFullYear() + String(n.getMonth() + 1).padStart(2, '0') + String(n.getDate()).padStart(2, '0') + 'T080000';
    const ev = ['BEGIN:VEVENT', 'UID:fittrack-report@local', 'DTSTAMP:' + ds, 'DTSTART:' + ds, 'DURATION:PT15M', 'RRULE:FREQ=WEEKLY;BYDAY=MO', 'SUMMARY:Xem báo cáo tuần My Gym Home 📊', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Báo cáo tuần đã sẵn sàng', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//My Gym Home//VI\r\n' + ev + '\r\nEND:VCALENDAR'], { type: 'text/calendar' })); a.download = 'fittrack-bao-cao-tuan.ics'; a.click();
  },
  subCaf() { const mg = num($('#sc-mg').value); if (mg <= 0) return toast('Nhập lượng caffeine (mg)'); (S.food[dk()] = S.food[dk()] || []).push({ n: ($('#sc-name').value || '').trim() || 'Caffeine (nhập tay)', k: 0, p: 0, q: 1, t: $('#sc-t').value || nowT(), caf: mg }); save(); toast('Đã lưu ' + Math.round(mg) + ' mg caffeine'); rerender(); },
  subAlc() { const ml = num($('#sa-ml').value), abv = num($('#sa-abv').value); if (ml <= 0 || abv <= 0) return toast('Nhập thể tích và nồng độ'); const eth = ml * abv / 100 * 0.789; (S.food[dk()] = S.food[dk()] || []).push({ n: ($('#sa-name').value || '').trim() || 'Rượu bia (nhập tay)', k: Math.round(eth * 7), p: 0, q: 1, t: $('#sa-t').value || nowT(), eth: round(eth, 1), alc: 1 }); save(); toast('Đã lưu ' + round(eth / 10, 1) + ' đơn vị cồn'); rerender(); },
  sleepStart() { S.sleepNow = { bed: Date.now() }; save(); toast('Chúc bạn ngủ ngon 🌙'); rerender(); },
  sleepCancel() { if (!S.sleepNow) return; if (Date.now() - S.sleepNow.bed > 120000 && !confirm('Huỷ việc đi ngủ lúc ' + tmStr(S.sleepNow.bed) + '?')) return; S.sleepNow = null; save(); toast('Đã huỷ'); rerender(); },
  sleepWake() {
    const b = S.sleepNow ? tmStr(S.sleepNow.bed) : S.profile.bedTarget || '23:00';
    modal(`<div class="row"><h3 class="sp">Chào buổi sáng ☀️</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="grid2"><div><label>Đi ngủ lúc</label><input id="sw-bed" type="time" value="${b}"></div><div><label>Thức dậy lúc</label><input id="sw-wake" type="time" value="${nowT()}"></div></div><label>Chất lượng giấc ngủ</label><select id="sw-q"><option value="0">Chưa đánh giá</option>${QT.map((t, i) => `<option value="${i + 1}" ${i === 2 ? 'selected' : ''}>${QI[i]} ${t}</option>`).join('')}</select><button class="btn pri block mt" data-a="sleepFinish">Lưu giấc ngủ</button>`);
  },
  sleepFinish() { const e = mkSleep(dk(), $('#sw-bed').value, $('#sw-wake').value, +$('#sw-q').value); if (!e) return toast('Giờ không hợp lệ (ngủ từ 1 đến 16 giờ)'); putSleep(e); S.sleepNow = null; save(); closeModal(); toast('Đã lưu: ' + durStr(slDur(e))); rerender(); },
  sleepAdd() { const e = mkSleep($('#sl-date').value || dk(), $('#sl-bed').value, $('#sl-wake').value, +$('#sl-q').value); if (!e) return toast('Giờ không hợp lệ (ngủ từ 1 đến 16 giờ)'); putSleep(e); save(); toast('Đã lưu: ' + durStr(slDur(e))); rerender(); },
  sleepDel(el) { S.sleep = S.sleep.filter(x => x.id !== el.dataset.id); save(); rerender(); },
  sleepIcs() {
    const [h, m] = (S.profile.bedTarget || '23:00').split(':').map(Number), t = new Date(); t.setHours(h, m - 30, 0, 0); const ds = t.getFullYear() + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0') + 'T' + String(t.getHours()).padStart(2, '0') + String(t.getMinutes()).padStart(2, '0') + '00';
    const ev = ['BEGIN:VEVENT', 'UID:fittrack-sleep@local', 'DTSTAMP:' + ds, 'DTSTART:' + ds, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:Chuẩn bị đi ngủ 🌙', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Tắt màn hình, chuẩn bị đi ngủ', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//My Gym Home//VI\r\n' + ev + '\r\nEND:VCALENDAR'], { type: 'text/calendar' })); a.download = 'fittrack-nhac-ngu.ics'; a.click();
  },
  wlDone() {
    const w = WL; if (!w) return; if (!w.name.trim()) return toast('Nhập tên của bạn'); if (!(w.age > 0 && w.height > 0 && w.weight > 0)) return toast('Nhập tuổi, chiều cao và cân nặng');
    S.profile = { ...S.profile, name: w.name.trim(), sex: w.sex, age: w.age, height: w.height, weight: w.weight, goalWeight: w.goalWeight || 0, goal: w.goal, activity: w.activity, weeklyGoal: Math.max(1, Math.round(w.weeklyGoal) || 3), noSugar: w.noSugar };
    S.routines = []; (w.packs.length ? w.packs : ['weights']).forEach(addPack); S.seeded = ['home', 'arms']; S.syncName = 'FitTrack VN sync - ' + w.name.trim();
    S.body.push({ id: uid(), date: Date.now(), weight: w.weight }); S.onboarded = true; WL = null; save(); location.hash = '#/'; toast('Chào ' + S.profile.name + '! Chúc bạn tập vui');
  },
  packOpen() { modal(`<div class="row"><h3 class="sp">Chương trình mẫu</h3><button class="btn sm" data-a="closeModal">Đóng</button></div>${PACKS.map(p => { const have = p.routines.filter(r => S.routines.some(x => x.id === r.id)).length; return `<div class="item"><div class="sp"><b>${p.icon} ${esc(p.name)}</b><div class="sub">${esc(p.desc)}</div><div class="sub">${have}/${p.routines.length} buổi đã có</div></div>${have === p.routines.length ? '<span class="chip good">Đã thêm</span>' : `<button class="btn pri sm" data-a="packAdd" data-id="${p.id}">Thêm</button>`}</div>`; }).join('')}`); },
  packAdd(el) { const n = addPack(el.dataset.id); save(); closeModal(); toast(n ? `Đã thêm ${n} buổi tập` : 'Đã có sẵn'); rerender(); },
  favTog(el) { const n = el.dataset.n, a = S.favs || (S.favs = []), i = a.indexOf(n); if (i >= 0) a.splice(i, 1); else a.push(n); save(); el.classList.toggle('pri'); },
  copyOpen() { cpSrc = dk(Date.now() - DAY); modal(copyHtml(cpSrc)); },
  copyDo() {
    const src = foodOf(cpSrc), picks = [...document.querySelectorAll('[data-cp]:checked')].map(x => src[+x.dataset.cp]).filter(Boolean); if (!picks.length) return toast('Chọn ít nhất một món');
    const l = (S.food[foodDay] = S.food[foodDay] || []); picks.forEach(e => l.push(JSON.parse(JSON.stringify(e)))); save(); closeModal(); toast('Đã chép ' + picks.length + ' món'); rerender();
  },
  tplOpen() { modal(tplHtml()); },
  tplSave() { const td = foodOf(foodDay), picks = [...document.querySelectorAll('[data-tp]:checked')].map(x => td[+x.dataset.tp]).filter(Boolean), name = ($('#tp-name').value || '').trim(); if (!picks.length) return toast('Chọn ít nhất một món'); if (!name) return toast('Đặt tên cho mẫu');
    (S.meals = S.meals || []).push({ id: uid(), name, items: picks.map(e => { const c = JSON.parse(JSON.stringify(e)); delete c.t; return c; }) }); save(); modal(tplHtml()); toast('Đã lưu mẫu'); },
  tplAdd(el) { const m = (S.meals || []).find(x => x.id === el.dataset.id); if (!m) return; const l = (S.food[foodDay] = S.food[foodDay] || []); m.items.forEach(e => l.push({ ...JSON.parse(JSON.stringify(e)), t: nowT() })); save(); closeModal(); toast('Đã thêm ' + m.items.length + ' món'); rerender(); },
  tplDel(el) { if (!confirm('Xoá mẫu này?')) return; S.meals = (S.meals || []).filter(x => x.id !== el.dataset.id); save(); modal(tplHtml()); },
  rbOpen() { RB = { name: '', servings: 1, items: [] }; modal(rbHtml()); },
  rbAdd(el) { const f = FMAP().get(el.dataset.n); if (!f || !RB) return; RB.items.push({ n: f.n, g: f.g || 100 }); modal(rbHtml()); },
  rbDel(el) { RB.items.splice(+el.dataset.i, 1); modal(rbHtml()); },
  rbSave() {
    const name = (RB.name || '').trim(), s = Math.max(1, RB.servings || 1); if (!name) return toast('Đặt tên cho món'); if (!RB.items.length) return toast('Thêm ít nhất một nguyên liệu');
    const t = rbTotals(), full = name + ' (1 phần)'; if (foodPool().some(x => x.n.toLowerCase() === full.toLowerCase())) return toast('Đã có món tên này');
    S.customFoods.push({ n: full, k: Math.round(t.k / s), p: round(t.p / s, 1), g: Math.max(1, Math.round(t.g / s)), pu: Math.round(t.pu / s), c: round(t.c / s, 1), f: round(t.f / s, 1), su: round(t.su / s, 1), ...(t.caf ? { caf: Math.round(t.caf / s) } : {}), ...(t.eth ? { eth: round(t.eth / s, 1), alc: 1 } : {}), recipe: RB.items });
    save(); closeModal(); toast('Đã lưu món: ' + full); RB = null; rerender();
  },
  nxMeal(el) { NX.meal = el.dataset.m; rerender(); },
  nxTog(el) { const k = el.dataset.k, cur = k === 'purine' ? (NX.purine === null ? purineOn() : NX.purine) : k === 'fry' ? (NX.fry === null ? fattyLiver() : NX.fry) : (NX.sugar === null ? !!S.profile.noSugar : NX.sugar); NX[k] = !cur; rerender(); },
  nxBoth(el) { const l = (S.food[dk()] = S.food[dk()] || []); [el.dataset.a1, el.dataset.b1].forEach(n => { const f = FMAP().get(n); if (!f) return; l.push({ n: f.n, k: f.k, p: f.p, t: nowT(), q: 1, ...(f.g ? { sg: f.g, gr: f.g, ...(f.ml ? { ml: 1 } : {}) } : {}) }); (S.lastQty = S.lastQty || {})[f.n] = { q: 1 }; }); save(); toast('Đã thêm cả hai'); rerender(); },
  setsWk(el) { SETW = +el.dataset.v; rerender(); },
  sqGo() { const C = S.c25k; const sg = c25kSegs(C.idx); if (!sg) return; sqStart(`Tuần ${Math.floor(C.idx / 3) + 1} · Buổi ${C.idx % 3 + 1}`, sg, { idx: C.idx }); rerender(); },
  sqPause() { if (!SQ) return; if (SQ.paused) { SQ.end = Date.now() + SQ.left * 1000; SQ.paused = false; } else { SQ.left = Math.max(1, Math.ceil((SQ.end - Date.now()) / 1000)); SQ.paused = true; } rerender(); },
  sqStop() { if (!confirm('Dừng buổi chạy này?')) return; sqEnd(); SQ = null; rerender(); },
  sqDiscard() { SQ = null; rerender(); },
  sqSave() { const m = SQ.meta, km = Math.max(0, num($('#sq-km') && $('#sq-km').value)), mins = Math.max(1, Math.round(SQ.segs.reduce((a, x) => a + x.s, 0) / 60)), st = strideOf('run');
    S.cardio.push({ id: uid(), date: SQ.start, type: 'run', km: round(km, 2), min: mins, steps: st ? Math.round(km * 1000 / st) : 0, src: 'c25k' }); S.cardio.sort((a, b) => a.date - b.date);
    S.c25k.log.push({ idx: m.idx, date: SQ.start }); S.c25k.idx = Math.max(S.c25k.idx, m.idx + 1); SQ = null; save(); toast('Đã lưu buổi chạy'); rerender(); },
  c25kBack() { S.c25k.idx = Math.max(0, S.c25k.idx - 1); save(); rerender(); },
  c25kSkip() { S.c25k.idx = Math.min(C25K_WEEKS.length * 3, S.c25k.idx + 1); save(); rerender(); },
  c25kReset() { if (confirm('Đặt lại chương trình về tuần 1?')) { S.c25k = { idx: 0, log: [] }; save(); rerender(); } },
  progStart(el) { const d = PROGRAMS.find(p => p.id === el.dataset.id); if (!d) return; d.packs.forEach(addPack); const t = new Date(); t.setHours(0, 0, 0, 0); S.program = { id: d.id, start: t.getTime() }; save(); toast('Đã bắt đầu ' + d.name); rerender(); },
  progEnd() { if (confirm('Dừng chương trình này?')) { S.program = null; save(); rerender(); } },
  ivStart() { IV.done = false; ivStart(); rerender(); },
  ivStop() { ivStop(); rerender(); },
  ivPre(el) { const p = IVP[+el.dataset.i]; IV.work = p[1]; IV.rest = p[2]; IV.rounds = p[3]; rerender(); },
  ivSave() { const min = Math.max(1, Math.round(ivTotal() / 60)); S.cardio.push({ id: uid(), date: IV.start || Date.now(), type: IV.type, km: 0, min, steps: 0, src: 'interval' }); S.cardio.sort((a, b) => a.date - b.date); save(); ivStop(); toast('Đã lưu ' + min + ' phút cardio'); location.hash = '#/train'; },
  adaptApply() { const a = adaptive(); if (!a.ok) return; S.profile.kcalTarget = a.target; S.profile.adaptOn = true; (S.adapt = S.adapt || []).push({ date: Date.now(), cur: a.cur, target: a.target, tdee: Math.round(a.tdee), applied: true }); save(); toast('Đã áp dụng ' + a.target + ' kcal/ngày'); location.hash = '#/food'; },
  adaptKeep() { const a = adaptive(); if (!a.ok) return; (S.adapt = S.adapt || []).push({ date: Date.now(), cur: a.cur, target: a.cur, tdee: Math.round(a.tdee), applied: false }); save(); toast('Giữ nguyên mục tiêu'); rerender(); },
  adaptOff() { S.profile.adaptOn = false; save(); toast('Đã quay về mục tiêu theo công thức'); rerender(); },
  drPrint() { window.print(); },
  async drCopy() { const t = drText(drData(DR.weeks)); try { await navigator.clipboard.writeText(t); toast('Đã sao chép bản tóm tắt'); } catch (e) { prompt('Sao chép nội dung dưới đây:', t); } },
  wipe() { if (confirm('Xoá TOÀN BỘ dữ liệu? Không thể hoàn tác.' + (SY.token ? ' Dữ liệu đồng bộ trên GitHub cũng sẽ bị xoá.' : '')) && confirm('Chắc chắn chứ?')) { S = defaults(); save(); applyTheme(); stopRest(); try { idbDo('readwrite', s => s.clear()); } catch (e) {} rerender(); } },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || !A[el.dataset.a]) return;
  if (el.tagName === 'BUTTON' && el.disabled) return; A[el.dataset.a](el, e);
});
function onInput(e, committed) {
  const el = e.target, k = el.dataset.in; if (!k) return;
  if (committed && (k === 'fq' || k === 'pq' || k === 'tq' || k === 'beerq' || k === 'rbq')) return; // tránh vẽ lại danh sách giữa lúc đang chạm
  if (k === 'clf') { clInput(el, committed); return; }
  if (k === 'rdSlide') { A.radarSlide(el); return; }
  if (k === 'note') { S.active.note = el.value; save(); }
  else if (k === 'ws') { const s = S.active.exs[+el.dataset.i].sets[+el.dataset.j]; s[el.dataset.f] = el.value; const i = +el.dataset.i, c = committed && el.dataset.f === 'rpe' && num(s.rpe) > 0 && s.done && wxFold(i, true); save(); if (c) { rerender(); wxShow(i); } }
  else if (k === 'wl') {
    const f = el.dataset.f; if (!WL) return; WL[f] = el.type === 'checkbox' ? el.checked : el.dataset.s ? el.value : num(el.value);
    if (committed && f === 'sex' && !WL.touched) { WL.packs = wlDefaultPacks(WL.sex); rerender(); }
  }
  else if (committed && k === 'wlpack') { if (!WL) return; WL.touched = true; WL.packs = el.checked ? [...new Set([...WL.packs, el.dataset.id])] : WL.packs.filter(x => x !== el.dataset.id); }
  else if (k === 'cpday') { cpSrc = el.value; $('#cp-list').innerHTML = cpItems(cpSrc); }
  else if (k === 'rbname') { if (RB) RB.name = el.value; }
  else if (k === 'rbserv') { if (RB) { RB.servings = Math.max(1, num(el.value) || 1); const e = $('#rb-sum'); if (e) e.innerHTML = rbSum(); } }
  else if (k === 'rbg') { if (RB) { RB.items[+el.dataset.i].g = Math.max(0, num(el.value)); const e = $('#rb-sum'); if (e) e.innerHTML = rbSum(); } }
  else if (k === 'rbq') { const e = $('#rb-res'); if (e) e.innerHTML = rbRes(el.value.trim()); }
  else if (committed && k === 'ivw') { IV.work = Math.max(5, Math.min(300, Math.round(num(el.value)) || 30)); rerender(); }
  else if (committed && k === 'ivr') { IV.rest = Math.max(0, Math.min(300, Math.round(num(el.value)))); rerender(); }
  else if (committed && k === 'ivn') { IV.rounds = Math.max(1, Math.min(50, Math.round(num(el.value)) || 8)); rerender(); }
  else if (committed && k === 'ivtype') { IV.type = el.value; }
  else if (committed && k === 'lmb') { S.profile.lastMealBy = el.value || '20:00'; save(); rerender(); }
  else if (committed && k === 'drchk') { DR[el.dataset.k] = el.checked; rerender(); }
  else if (committed && k === 'drweeks') { DR.weeks = +el.value; rerender(); }
  else if (k === 'drnotes') { S.doctorNotes = el.value; save(); }
  else if (committed && k === 'purOn') { S.profile.purineOn = el.checked; save(); }
  else if (committed && k === 'purLim') { S.profile.purineLimit = Math.max(100, Math.min(1500, num(el.value) || 400)); save(); }
  else if (k === 'fm') fmUpdate(el.dataset.f);
  else if (k === 'rt') { curRoutine()[el.dataset.f] = el.value; save(); }
  else if (k === 'pq') { pickQ = el.value; $('#plist').innerHTML = pickList(pickQ.trim() ? exSearch(pickQ) : allEx()); }
  else if (committed && k === 'hday') { histDay = el.value || ''; rerender(); }
  else if (k === 'tq') { trainQ = el.value; $('#tlist').innerHTML = trainSearch(); }
  else if (k === 'fq') { foodQ = el.value; foodCap = 60; $('#flist').innerHTML = foodButtons(); }
  else if (committed && k === 'pf') { const f = el.dataset.f; S.profile[f] = el.dataset.s ? el.value : num(el.value); S.profile.weight = S.profile.weight || 70; save(); const t = targets(); if ($('#tg-k')) { $('#tg-k').textContent = t.kcal; $('#tg-t').textContent = t.tdee; $('#tg-p').textContent = t.protein + 'g'; } }
  else if (committed && k === 'photo') {
    const fl = el.files[0]; if (!fl) return; const label = $('#ph-label').value;
    shrink(fl).then(blob => idbDo('readwrite', s => s.put({ id: uid(), date: Date.now(), label, blob }))).then(() => { toast('Đã lưu ảnh'); loadPhotos(); }).catch(() => toast('Không lưu được ảnh'));
  }
  else if (committed && k === 'eq') { if (el.dataset.f === 'dbOpts') { const l = String(el.value).split(/[,;\s]+/).map(Number).filter(x => x > 0); if (l.length) S.equip.dbOpts = [...new Set(l)].sort((a, b) => a - b); } else S.equip.dbBar = Math.max(0, num(el.value)); save(); }
  else if (committed && k === 'stime') { const x = S.sessions.find(y => y.id === el.dataset.id), v = new Date(el.value).getTime(); if (x && v && v <= Date.now() + 60000) { x.date = v; S.sessions.sort((a, b) => a.date - b.date); save(); rerender(); } }
  else if (committed && k === 'wtime') { const w = (S.waterLog[foodDay] || []).find(x => x.id === el.dataset.id); if (w && el.value) { w.t = el.value; save(); } }
  else if (committed && k === 'wstart') { const v = new Date(el.value).getTime(); if (v && v <= Date.now() + 60000 && S.active) { S.active.start = v; save(); } }
  else if (committed && k === 'ftime') { const f = foodOf(foodDay)[+el.dataset.i]; if (f && el.value) { f.t = el.value; save(); } }
  else if (k === 'beerq') { const q = el.value.trim(), all = foodPool().filter(f => f.beer), list = q ? all.filter(f => hitQ(f.n, q)) : all.slice(0, 12); $('#beer-list').innerHTML = subChips(list) || '<span class="sub">Không thấy loại này. Dùng mục Ghi tay bên dưới.</span>'; const m = $('#beer-more'); if (m) m.textContent = q ? `${list.length} kết quả` : `Gõ tên để tìm trong ${all.length} loại bia.`; }
  else if (committed && k === 'noSugar') { S.profile.noSugar = el.checked; save(); }
  else if (committed && k === 'dimAuto') { try { localStorage.setItem('mgh-dim', el.checked ? '1' : '0'); } catch (e) {} }
  else if (committed && k === 'impck') { IMP[+el.dataset.i].on = el.checked; }
  else if (committed && k === 'imptype') { IMP[+el.dataset.i].type = el.value; }
  else if (committed && k === 'gpx') {
    const fls = [...el.files]; if (!fls.length) return; IMP = [];
    Promise.all(fls.map(async f => { try { return parseActivities(await f.text(), f.name); } catch (e) { toast('Không đọc được ' + f.name + ' (cần GPX hoặc TCX)'); return []; } })).then(r => {
      IMP = r.flat().map(a => ({ ...a, bad: !a.start || a.km < 0.05 || a.min <= 0, dup: !!a.start && S.cardio.some(c => Math.abs(c.date - a.start) < 120000) })); IMP.forEach(a => a.on = !a.bad && !a.dup); impModal();
    });
  }
  else if (committed && k === 'sl') { if (el.dataset.f === 'sleepGoal') S.profile.sleepGoal = Math.min(12, Math.max(4, num(el.value) || 7.5)); else S.profile.bedTarget = el.value || '23:00'; save(); }
  else if (committed && k === 'bcMetric') { window.__bm = el.value; rerender(); }
  else if (committed && k === 'scaleBmr') { S.profile.useScaleBmr = el.checked; save(); rerender(); }
  else if (committed && k === 'hMarker') { window.__hm = el.value; rerender(); }
  else if (committed && k === 'hRecheck') { S.health.recheck = el.value; save(); }
  else if (committed && k === 'hdoc') {
    const fl = el.files[0]; if (!fl) return; const label = ($('#d-title').value || '').trim() || fl.name;
    (fl.type === 'application/pdf' ? Promise.resolve(fl) : shrink(fl, 1800)).then(blob => idbDo('readwrite', s => s.put({ id: uid(), date: Date.now(), label, kind: 'doc', blob }))).then(() => { toast('Đã lưu tài liệu'); loadDocs(); }).catch(() => toast('Không lưu được tài liệu'));
  }
  else if (committed && k === 'himport') {
    const fl = el.files[0]; if (!fl) return; const r = new FileReader();
    r.onload = () => { try {
      const d = JSON.parse(r.result), h = d.health || d, H = S.health; let n = 0;
      (h.records || []).forEach(x => { const t = typeof x.date === 'number' ? x.date : new Date(x.date + 'T12:00:00').getTime(); let rec = H.records.find(y => dk(y.date) === dk(t)); if (!rec) { rec = { id: uid(), date: t, v: {} }; H.records.push(rec); } Object.assign(rec.v, x.v); n++; });
      (h.imaging || []).forEach(x => { const t = typeof x.date === 'number' ? x.date : new Date(x.date + 'T12:00:00').getTime(); if (!H.imaging.some(y => dk(y.date) === dk(t) && y.title === x.title)) H.imaging.push({ id: uid(), date: t, title: x.title, conclusion: x.conclusion }); });
      (h.notes || []).forEach(x => { if (!H.notes.some(y => y.text === x.text)) H.notes.push({ id: uid(), date: Date.now(), text: x.text }); });
      (d.body || h.body || []).forEach(x => { const t = typeof x.date === 'number' ? x.date : new Date(x.date).getTime(); if (!(t > 0)) return; let rec = S.body.find(y => Math.abs(y.date - t) < 36e5); if (!rec) { rec = { id: uid(), date: t }; S.body.push(rec); } ['weight', 'waist', ...BC_FIELDS.map(f => f[0])].forEach(f => { if (x[f] > 0) rec[f] = x[f]; }); n++; });
      const tk = d.trk; if (tk && typeof tk === 'object') { const T = trkFix(); (tk.items || []).forEach(i => { if (i && i.id && !T.items.some(x => x.id === i.id)) T.items.push(i); }); Object.entries(tk.days || {}).forEach(([k, v]) => { const e = T.days[k] || (T.days[k] = { ck: {}, al: {}, x: [], note: '' }); e.ck = e.ck || {}; e.al = e.al || {}; e.x = e.x || []; Object.entries(v.ck || {}).forEach(([a, b]) => { if (b) e.ck[a] = 1; }); Object.entries(v.al || {}).forEach(([a, b]) => { if (b > (e.al[a] || 0)) e.al[a] = b; }); if (v.drank) e.drank = 1; if (v.note && !e.note) e.note = v.note; n++; }); }
      S.body.sort((a, b) => a.date - b.date); const lw = S.body.filter(b => b.weight).pop(); if (lw) S.profile.weight = lw.weight;
      if (h.recheck) H.recheck = h.recheck; save(); toast('Đã nhập dữ liệu'); rerender();
    } catch (e) { toast('File không hợp lệ'); } }; r.readAsText(fl);
  }
  else if (committed && k === 'scanImg') { const fl = el.files[0]; if (!fl) return; aiImg(fl).then(u => { scan.img = u; scan.res = null; scan.err = ''; rerender(); }).catch(() => { scan.err = 'Không đọc được ảnh này.'; rerender(); }); }
  else if (committed && k === 'scanRef') { scan.ref = el.value; }
  else if (k === 'scanNote') { scan.note = el.value; }
  else if (committed && k === 'scanOn') { scan.res.items[+el.dataset.i].on = el.checked; rerender(); }
  else if (committed && k === 'scanN') { scan.res.items[+el.dataset.i].name = el.value.trim() || 'Món ăn'; }
  else if (committed && k === 'scanG') { const it = scan.res.items[+el.dataset.i], g = Math.max(1, num(el.value)), r = g / it.g; ['k', 'p', 'c', 'f', 'su', 'pu'].forEach(f => { it[f] *= r; }); it.g = g; rerender(); }
  else if (committed && k === 'scanK') { scan.res.items[+el.dataset.i].k = Math.max(0, num(el.value)); rerender(); }
  else if (k === 'tkNote') { trkEdit(tkD, d => { d.note = el.value.trim(); }); }
  else if (committed && k === 'lkTmo') { LK.tmo = +el.value; lkSave(); toast('Đã lưu'); }
  else if (committed && k === 'rmTime') { if (el.value) { S.remind.time = el.value; save(); schedNotif(); } }
  else if (committed && k === 'dlEvery') { S.deload.every = Math.max(2, Math.round(num(el.value)) || 6); save(); rerender(); }
  else if (committed && k === 'progEx') { progEx = el.value; rerender(); }
  else if (committed && k === 'import') {
    const fl = el.files[0]; if (!fl) return; const r = new FileReader();
    r.onload = () => { try { const d = JSON.parse(r.result); if (!d.profile || !d.sessions) throw 0; S = { ...defaults(), ...d, health: { ...defaults().health, ...d.health }, seeded: d.seeded || [], onboarded: d.onboarded !== false }; migrate(); save(); applyTheme(); toast('Đã nhập dữ liệu'); rerender(); } catch (x) { toast('File không hợp lệ'); } }; r.readAsText(fl);
  }
}
document.addEventListener('input', e => onInput(e, false));
document.addEventListener('change', e => onInput(e, true));

/* ---------- Đồng bộ qua GitHub Gist riêng tư ---------- */
const SK = 'mgh-sync-v1', GFILE = 'fittrack-data.json', GDESC = 'FitTrack VN sync';
const gdesc = () => (SY && SY.gname) || S.syncName || GDESC;
let SY = (() => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch (e) { return {}; } })();
const saveSY = () => { try { localStorage.setItem(SK, JSON.stringify({ token: SY.token, gistId: SY.gistId, last: SY.last, gname: SY.gname })); } catch (e) {} };
let syncing = false, pushT = null;
function schedPush() { if (!SY.token) return; clearTimeout(pushT); pushT = setTimeout(() => syncNow(false), 4000); }
const GH = async (path, opt = {}) => {
  const r = await fetch('https://api.github.com' + path, { ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + SY.token, 'Content-Type': 'application/json' } });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return r.json();
};
const payload = () => JSON.stringify({ ...S, active: null });
async function syncNow(manual) {
  if (!SY.token || syncing) return; syncing = true;
  try {
    if (!SY.gistId) {
      const list = await GH('/gists?per_page=100'); const g = list.find(x => x.description === gdesc() && x.files && x.files[GFILE]);
      if (g) SY.gistId = g.id; else { const c = await GH('/gists', { method: 'POST', body: JSON.stringify({ description: gdesc(), public: false, files: { [GFILE]: { content: payload() } } }) }); SY.gistId = c.id; SY.last = Date.now(); SY.msg = 'Đã tạo kho đồng bộ và tải dữ liệu lên'; saveSY(); return; }
      saveSY();
    }
    const g = await GH('/gists/' + SY.gistId), f = g.files && g.files[GFILE]; let remote = null;
    if (f) remote = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
    const ru = remote ? remote.updated || 0 : 0, lu = S.updated || 0; let pull = false, push = false;
    if (remote && !SY.last) { // lần đầu kết nối máy này mà đã có dữ liệu trên GitHub
      if (confirm('Đã có dữ liệu trên GitHub (cập nhật ' + new Date(ru).toLocaleString('vi-VN') + ').\n\nOK = tải về máy này (ghi đè dữ liệu trên máy)\nHuỷ = ghi đè GitHub bằng dữ liệu trên máy này')) pull = true; else push = true;
    } else if (remote && ru > lu) {
      if (lu > (SY.last || 0) && !confirm('Cả hai máy đều có thay đổi mới.\n\nOK = dùng dữ liệu từ GitHub (bỏ thay đổi trên máy này)\nHuỷ = giữ dữ liệu máy này và ghi đè GitHub')) push = true; else pull = true;
    } else if (!remote || lu > ru) push = true;
    if (pull) {
      const act = S.active; S = { ...defaults(), ...remote, profile: { ...defaults().profile, ...remote.profile }, remind: { ...defaults().remind, ...remote.remind }, deload: { ...defaults().deload, ...remote.deload }, health: { ...defaults().health, ...remote.health }, seeded: remote.seeded || [], onboarded: remote.onboarded !== false, active: act }; migrate();
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} applyTheme(); SY.msg = 'Đã tải dữ liệu mới từ GitHub';
      if (!/^#\/(workout|routine)/.test(location.hash) && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) render();
    } else if (push) {
      await GH('/gists/' + SY.gistId, { method: 'PATCH', body: JSON.stringify({ files: { [GFILE]: { content: payload() } } }) }); SY.msg = 'Đã đẩy dữ liệu lên GitHub';
    } else SY.msg = 'Đã đồng bộ, không có thay đổi';
    SY.last = Date.now(); saveSY();
  } catch (e) {
    SY.msg = e.status === 401 ? 'Mã truy cập sai hoặc hết hạn, hãy tạo mã mới.' : e.status === 403 || e.status === 404 ? 'Mã không có quyền gist hoặc kho đồng bộ đã bị xoá.' : 'Chưa đồng bộ được (có thể đang offline). Sẽ thử lại.';
    if (e.status === 404) { SY.gistId = undefined; saveSY(); }
  } finally { syncing = false; const el = $('#sy-status'); if (el) el.textContent = syMsg(); }
}
const syMsg = () => (SY.msg || '') + (SY.last ? ' · lần cuối ' + new Date(SY.last).toLocaleString('vi-VN') : '');
function syncCard() {
  if (SY.token) return `<div class="card"><div class="row"><b class="sp">🟢 Đã bật đồng bộ</b></div><div class="sub">Kho: ${esc(gdesc())}</div><div class="sub" id="sy-status">${esc(syMsg())}</div>
  <div class="grid2 mt"><button class="btn pri" data-a="syNow">Đồng bộ ngay</button><button class="btn danger" data-a="syOff">Ngắt kết nối</button></div>
  <div class="sub mt">Dữ liệu được lưu trong một Gist riêng tư của tài khoản GitHub của bạn. Ảnh tiến độ không được đồng bộ. Trên máy khác, dán cùng mã này để kết nối.</div></div>`;
  return `<div class="card"><div class="sub">Dùng chung dữ liệu giữa máy tính và điện thoại, miễn phí, lưu trong tài khoản GitHub của bạn.</div>
  <ol class="sub" style="padding-left:18px"><li>Mở <a href="https://github.com/settings/tokens/new?scopes=gist&description=FitTrack%20VN%20sync" target="_blank" rel="noopener" style="text-decoration:underline">trang tạo mã truy cập</a>, đăng nhập GitHub.</li><li>Giữ nguyên quyền <b>gist</b>, chọn hạn dùng (nên "No expiration"), kéo xuống bấm <b>Generate token</b>.</li><li>Sao chép mã (bắt đầu bằng <code>ghp_</code>) và dán vào ô dưới.</li></ol>
  <label>Tên kho đồng bộ (mỗi người dùng một tên khác nhau)</label><input id="sy-name" value="${esc(S.syncName || GDESC)}"><label>Mã truy cập</label><input id="sy-token" type="password" placeholder="Dán mã ghp_..." autocomplete="off"><button class="btn pri block mt" data-a="syConnect">Kết nối và đồng bộ</button>
  <div class="sub mt" id="sy-status">${esc(SY.msg || '')}</div><div class="sub">Mã chỉ lưu trên máy này, không bao giờ nằm trong dữ liệu đồng bộ. Đừng chia sẻ mã cho người khác.</div></div>`;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(false); });
window.addEventListener('online', () => syncNow(false));
setTimeout(() => syncNow(false), 800);

let notifT = null;
function schedNotif() {
  clearTimeout(notifT); const R = S.remind; if (!R.on || !('Notification' in window) || Notification.permission !== 'granted') return;
  const n = new Date(); if (!R.days.includes(n.getDay())) return; const [h, m] = R.time.split(':'), at = new Date(n); at.setHours(+h, +m, 0, 0);
  const ms = at - n; if (ms <= 0 || ms > 2147e3) return;
  notifT = setTimeout(async () => { if (S.sessions.some(s => dk(s.date) === dk())) return;
    try { const reg = await navigator.serviceWorker.getRegistration(); const o = { body: 'Đến giờ tập rồi! Mở My Gym Home để bắt đầu.', icon: 'icons/icon-192.png' }; reg ? reg.showNotification('FitTrack', o) : new Notification('FitTrack', o); } catch (e) {} }, ms);
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
/* ---------- Khoá ứng dụng (mật khẩu, vân tay) ---------- */
const LKEY = 'mgh-lock-v1';
let LK = (() => { try { return JSON.parse(localStorage.getItem(LKEY)) || null; } catch (e) { return null; } })(), lkHidden = 0, lkFail = 0, lkUntil = 0;
const lkSave = () => { try { if (LK) localStorage.setItem(LKEY, JSON.stringify(LK)); else localStorage.removeItem(LKEY); } catch (e) {} };
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function lkHash(pw, salt, it) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, k, 256)); }
const lkCheck = async pw => !!LK && (await lkHash(pw, unb64(LK.s), LK.it)) === LK.h;
const lkBioOk = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
async function lkBioReg() {
  if (!lkBioOk() || !(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) throw new Error('nosensor');
  const c = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'My Gym Home' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'fittrack', displayName: 'My Gym Home' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000, attestation: 'none' } });
  LK.bio = b64(c.rawId); lkSave();
}
async function lkBioGet() {
  const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(LK.bio), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  return !!a;
}
let lkRecOk = false;
const gisLoad = () => new Promise((res, rej) => { if (window.google && google.accounts && google.accounts.oauth2) return res(); const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = () => res(); sc.onerror = () => rej(new Error('offline')); document.head.appendChild(sc); });
async function gmailAuth(cid) {
  await gisLoad();
  const tok = await new Promise((res, rej) => { const c = google.accounts.oauth2.initTokenClient({ client_id: cid, scope: 'openid email', prompt: 'select_account', callback: r => r && r.access_token ? res(r.access_token) : rej(new Error((r && r.error) || 'denied')), error_callback: e => rej(new Error((e && e.type) || 'closed')) }); c.requestAccessToken(); });
  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + tok } }); if (!r.ok) throw new Error('userinfo');
  const u = await r.json(); if (!u.email || u.email_verified === false) throw new Error('noemail'); return String(u.email).toLowerCase();
}
const gErr = e => { const m = e && e.message; return m === 'offline' ? 'Cần có mạng để dùng Google' : m === 'popup_closed' || m === 'closed' || m === 'denied' || m === 'access_denied' ? 'Đã huỷ đăng nhập Google' : m === 'noemail' ? 'Tài khoản Google chưa xác minh email' : 'Không xác thực được với Google. Kiểm tra Client ID và địa chỉ web đã khai báo.'; };
function lockShow(auto = true) {
  if (!LK) return; let el = $('#lock'); if (!el) { el = document.createElement('div'); el.id = 'lock'; document.body.appendChild(el); }
  const bio = !!LK.bio && lkBioOk();
  el.innerHTML = `<div class="lkbox"><div class="lkic">🔒</div><h1>My Gym Home</h1><div class="sub">Nhập mật khẩu để mở ứng dụng</div>
  <input id="lk-pw" type="password" autocomplete="current-password" placeholder="Mật khẩu"><div class="sub" id="lk-msg" style="min-height:18px"></div>
  <button class="btn pri block" data-a="lkUnlock">Mở khoá</button>${bio ? '<button class="btn block mt" data-a="lkBio">🖐️ Mở bằng vân tay hoặc khuôn mặt</button>' : ''}
  ${LK.gmail && LK.gcid ? '<button class="btn block mt" data-a="lkGRecover">📧 Khôi phục bằng Gmail</button>' : ''}
  <button class="lkforgot" data-a="lkForgot">Quên mật khẩu? Xoá dữ liệu để đặt lại</button></div>`;
  document.body.classList.add('locked'); setTimeout(() => { const i = $('#lk-pw'); if (i && !bio) i.focus(); }, 50);
  if (bio && auto) setTimeout(() => { lkBioGet().then(ok => ok && lkOpen()).catch(() => {}); }, 250);
}
function lkOpen() { const el = $('#lock'); if (el) el.remove(); document.body.classList.remove('locked'); lkFail = 0; lkUntil = 0; lkHidden = 0; }
const lkIsLocked = () => document.body.classList.contains('locked');
function lkBoot() { if (LK) lockShow(); }
document.addEventListener('visibilitychange', () => {
  if (!LK) return;
  if (document.hidden) { if (!lkIsLocked()) lkHidden = Date.now(); }
  else if (lkHidden && !lkIsLocked() && Date.now() - lkHidden >= (LK.tmo || 0) * 60000) lockShow();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'lk-pw') A.lkUnlock(); });
function lockCard() {
  if (!LK) return `<h2>🔒 Khoá ứng dụng</h2><div class="card"><div class="sub">Đặt mật khẩu để người khác cầm máy không mở được dữ liệu sức khoẻ của bạn. Sau khi bật, có thể thêm mở bằng vân tay hoặc khuôn mặt.</div>
  <label>Mật khẩu (từ 4 ký tự)</label><input id="lk-n1" type="password" autocomplete="new-password"><label>Nhập lại mật khẩu</label><input id="lk-n2" type="password" autocomplete="new-password"><button class="btn pri block mt" data-a="lkEnable">Bật khoá</button>
  <div class="sub mt">Hãy nhớ mật khẩu. Sau khi bật, nên liên kết Gmail để đặt lại mật khẩu khi quên mà không mất dữ liệu.</div></div>`;
  const tm = [[0, 'Ngay khi rời app'], [1, 'Sau 1 phút'], [5, 'Sau 5 phút'], [15, 'Sau 15 phút'], [60, 'Sau 1 giờ']];
  return `<h2>🔒 Khoá ứng dụng</h2><div class="card"><div class="row"><b class="sp">🟢 Đang bật mật khẩu${LK.bio ? ' và vân tay' : ''}</b><button class="btn sm" data-a="lkNow">Khoá ngay</button></div>
  <label>Tự khoá khi rời app</label><select data-in="lkTmo">${tm.map(x => `<option value="${x[0]}" ${(LK.tmo || 0) === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select>
  ${lkBioOk() ? `<button class="btn block mt" data-a="${LK.bio ? 'lkBioOff' : 'lkBioOn'}">${LK.bio ? '🖐️ Tắt mở bằng vân tay' : '🖐️ Bật mở bằng vân tay hoặc khuôn mặt'}</button>` : '<div class="sub mt">Trình duyệt này chưa hỗ trợ vân tay cho web app.</div>'}
  <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><b>📧 Khôi phục bằng Gmail</b>
  ${LK.gmail ? `<div class="sub">Đã liên kết: <b>${esc(LK.gmail)}</b>. Khi quên mật khẩu, bấm "Khôi phục bằng Gmail" ở màn hình khoá, đăng nhập đúng tài khoản này để đặt mật khẩu mới, không mất dữ liệu.</div><button class="btn block mt" data-a="lkGUnlink">Huỷ liên kết Gmail (nhập mật khẩu hiện tại bên dưới)</button>` : `<div class="sub">Liên kết tài khoản Google của bạn để đặt lại mật khẩu mà không mất dữ liệu. Cần Client ID Google (miễn phí, tạo một lần).</div><label>Google Client ID</label><input id="lk-gcid" value="${esc(LK.gcid || '')}" placeholder="xxxx.apps.googleusercontent.com" autocapitalize="off"><button class="btn block mt" data-a="lkGLink">Liên kết Gmail</button>
  <details class="mt"><summary class="sub">Cách lấy Client ID (làm một lần trên máy tính)</summary><ol class="sub" style="padding-left:18px"><li>Mở console.cloud.google.com, tạo một project mới.</li><li>Vào APIs &amp; Services → OAuth consent screen: chọn External, điền tên app và email của bạn, ở mục Test users thêm Gmail của bạn.</li><li>Vào Credentials → Create credentials → OAuth client ID → Web application.</li><li>Ở Authorized JavaScript origins thêm <b>${esc(location.origin)}</b> (không có dấu / ở cuối).</li><li>Bấm Create, sao chép Client ID (đuôi .apps.googleusercontent.com) và dán vào ô trên.</li></ol></details>`}
  <hr style="border:0;border-top:1px solid var(--line);margin:14px 0"><label>Mật khẩu hiện tại</label><input id="lk-cur" type="password" autocomplete="current-password"><label>Mật khẩu mới (để đổi)</label><input id="lk-n1" type="password" autocomplete="new-password"><label>Nhập lại mật khẩu mới</label><input id="lk-n2" type="password" autocomplete="new-password">
  <div class="grid2 mt"><button class="btn" data-a="lkChange">Đổi mật khẩu</button><button class="btn danger" data-a="lkOff">Tắt khoá</button></div>
  <div class="sub mt">Khoá này chặn người khác mở app trên máy của bạn. Dữ liệu vẫn nằm trong bộ nhớ trình duyệt, không được mã hoá, nên đừng coi nó như két sắt. Vân tay chỉ là cách mở nhanh, kiểm tra bằng cảm biến của điện thoại.</div></div>`;
}
lkBoot(); applyTheme(); schedNotif(); render(); clBoot();
