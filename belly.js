/* Bụng phẳng: cảnh báo món ăn theo 4 nhóm (đầy hơi/muối, đường và tinh bột trắng, cortisol, ăn quá no),
   chỉ số bụng theo ngày, mục tiêu vòng eo và kế hoạch tập. Chỉ định nghĩa hàm; dùng S, foodOf, macOf... của app.js khi gọi.
   Mọi ngưỡng là mức tham khảo chung, không phải chẩn đoán hay lời khuyên y tế. */
const BL_GAS = /có gas|\bga\b|soda|coca|pepsi|7 ?up|sprite|fanta|sting|bò húc|red ?bull|nước ngọt|tonic|\bbia\b|beer|champagne|sâm panh|kẹo cao su/i;
const BL_SALT = /mì gói|mì tôm|mì ly|bim bim|snack|khô bò|khô gà|khô heo|khô mực|cá mặn|mắm|muối|đồ hộp|kim chi|dưa chua|dưa muối|cà muối|cà pháo|lạp xưởng|chà bông|ruốc|tôm khô|nem chua|xúc xích|thịt nguội|pate|pa tê|chao|tương|cá khô|khô cá|trứng vịt muối|trứng muối|hot dog|giăm bông|jambon|thịt hộp/i;
const BL_SWEET = /trà sữa|sữa đặc|nước ép đóng|sốt bbq|tương ớt ngọt|chè|bánh ngọt|kem\b|kem |sinh tố|nước mía|siro|si rô|bánh flan|rau câu|mứt|kẹo|socola|chocolate|donut|bánh quy|oreo|bánh su|cacao|nước ngọt/i;
const BL_WHITE = /bánh mì|bún|phở|hủ tiếu|\bmì\b|mì |cơm trắng|bánh canh|xôi|bánh bao|miến|bánh cuốn|bánh tráng|nui|bột lọc|bánh ướt|cháo/i;

function blFlags(f) {
  if (!f || f.w) return [];
  const n = f.n || '', L = [], per = f.g && f.g > 0 ? f.g : 100;
  if (BL_GAS.test(n) && !/không gas/i.test(n) || (f.alc && /bia|beer/i.test(n))) L.push({ k: 'gas', ic: '🎈', t: 'Có gas hoặc dễ nuốt hơi: bụng căng ngay sau khi uống. Uống chậm, không dùng ống hút.' });
  if (BL_SALT.test(n) && !/không muối|nhạt|ít muối/i.test(n)) L.push({ k: 'salt', ic: '🧂', t: 'Nhiều muối: giữ nước, bụng dưới tích nước, sáng dậy dễ sưng mặt và bụng. Uống thêm nước lọc, ăn ít lại.' });
  const su = f.su || 0;
  if (su >= 12 || (BL_SWEET.test(n) && su >= 6) || (f.ml && !f.sf && !f.alc && f.k >= 80)) L.push({ k: 'sugar', ic: '🍬', t: `Đường cao (khoảng ${Math.round(su)}g, mốc cả ngày nên dưới 25g đường thêm): đường huyết vọt, insulin tăng, cơ thể khó đốt mỡ bụng.` });
  if (BL_WHITE.test(n) && !/gạo lứt|yến mạch|rau|khoai/i.test(n) && (f.c || 0) >= 40) L.push({ k: 'white', ic: '🍚', t: 'Tinh bột trắng nhiều: ăn rau và đạm trước, tinh bột sau, và đừng ngồi lì ngay sau bữa để đường huyết lên chậm hơn.' });
  if ((f.caf || 0) >= 60) L.push({ k: 'caf', ic: '☕', t: 'Có caffeine đáng kể: tối đa 2 ly cà phê mỗi ngày và nên uống trước 14h, vì ngủ muộn cộng cà phê làm cortisol cao.' });
  if (f.alc) L.push({ k: 'alc', ic: '🍺', t: 'Rượu bia, nhất là buổi tối: làm gan bận, tăng cortisol và khó đốt mỡ bụng.' });
  if (f.k >= 800) L.push({ k: 'big', ic: '🍽', t: `Một phần đã ${f.k} kcal: dễ ăn quá no, dạ dày giãn lớn làm bụng phình. Chia nhỏ hoặc ăn một nửa.` });
  return L;
}
const blGood = f => { if (!f || f.w) return f && f.w; const q = blFlags(f).length === 0; return q && f.p >= 12 && (f.su || 0) < 8 && f.k <= 600; };
function blHint(f) {
  const L = blFlags(f); if (!L.length) return blGood(f) ? '<div class="hint">🎯 Hợp vòng bụng: ít đường, ít muối thêm, có đạm. Ăn cùng rau và ăn trước phần tinh bột.</div>' : '';
  return `<div class="hint"><b>🎯 Cảnh báo vòng bụng</b>${L.map(x => `<div class="mt">${x.ic} ${esc(x.t)}</div>`).join('')}</div>`;
}

/* ---- Chỉ số bụng theo ngày (100 là tốt nhất) ---- */
function blDay(k) {
  const es = foodOf(k); if (!es.length) return null;
  const pool = foodPool(), get = e => pool.find(x => x.n === e.n) || e;
  let su = 0, salt = 0, gas = 0, white = 0, caf = 0, cafLate = 0, alc = 0, late = 0; const R = [], bucket = {};
  es.forEach(e => {
    const f = get(e), fl = blFlags(f), q = e.q || 1; su += macOf(e, 'su');
    if (fl.some(x => x.k === 'salt')) salt++; if (fl.some(x => x.k === 'gas')) gas++; if (fl.some(x => x.k === 'white')) white++;
    const c = cafOf(e); caf += c; if (c > 0 && e.t && hm(e.t) >= 14 * 60) cafLate += c;
    if (e.alc || ethOf(e) > 0) alc++;
    const h = e.t ? Math.floor(hm(e.t) / 90) : 99; bucket[h] = (bucket[h] || 0) + e.k * q;
    if (e.t && hm(e.t) >= 20.5 * 60 && e.k * q >= 250) late++;
  });
  const t = targets(), tot = foodTotal(k), big = Object.values(bucket).filter(v => v >= 900).length;
  let s = 100; const pen = (n, why) => { if (n > 0) { s -= n; R.push(why); } };
  pen(su > 25 ? Math.min(30, Math.round((su - 25) * 0.8)) : 0, `Đường ${Math.round(su)}g, vượt mốc 25g`);
  pen(Math.min(18, salt * 6), `${salt} món nhiều muối (giữ nước)`);
  pen(Math.min(12, gas * 6), `${gas} món có gas hoặc dễ đầy hơi`);
  pen(white >= 3 ? Math.min(10, (white - 2) * 5) : 0, `${white} món tinh bột trắng, nên giảm`);
  pen(caf > 200 ? 8 : 0, `Caffeine ${Math.round(caf)} mg (hơn 2 ly cà phê)`);
  pen(cafLate > 0 ? 5 : 0, 'Có caffeine sau 14h');
  pen(alc ? 15 : 0, 'Có rượu bia');
  pen(Math.min(16, big * 8), `${big} bữa trên 900 kcal (ăn quá no)`);
  pen(late ? 6 : 0, 'Ăn nhiều sau 20h30');
  pen(t.protein && tot.p < t.protein * 0.7 ? 6 : 0, `Đạm mới ${Math.round(tot.p)}g / ${t.protein}g (thiếu đạm khó giữ cơ bụng)`);
  s = Math.max(0, Math.round(s));
  return { s, R, su, lbl: s >= 80 ? 'Rất tốt' : s >= 60 ? 'Tạm ổn' : 'Cần chỉnh', col: s >= 80 ? '#2FA84F' : s >= 60 ? '#E0A100' : '#E5484D' };
}
function blDayCard(k) {
  const d = blDay(k); if (!d) return '';
  return `<a class="card" href="#/belly" style="display:block;text-decoration:none;color:inherit"><div class="row"><b style="font-size:24px;color:${d.col}">${d.s}</b><span class="sub">/ 100 chỉ số bụng phẳng · ${d.lbl}</span><span class="sp"></span><span class="sub">Chi tiết ›</span></div><div class="bar"><i style="width:${d.s}%;background:${d.col}"></i></div>${d.R.length ? `<div class="sub">${d.R.slice(0, 3).map(r => '⚠️ ' + esc(r)).join('<br>')}</div>` : '<div class="sub">Hôm nay chưa có điểm trừ nào. Giữ vững nhé.</div>'}</a>`;
}

const BL_PLAN = [
  { id: 'stomach-vacuum', name: 'Vacuum bụng, sáng khi đói', txt: '5 lần × 15 đến 20 giây', sets: 5, q: 'Vacuum bụng hóp bụng stomach vacuum' },
  { id: 'plank', name: 'Plank', txt: '3 hiệp × 30 đến 60 giây', sets: 3, q: 'Plank' },
  { id: 'dead-bug', name: 'Bọ chết (dead bug)', txt: '3 hiệp × 10', sets: 3, q: 'Dead bug bài tập bọ chết' },
  { id: 'side-plank', name: 'Plank nghiêng', txt: '2 hiệp mỗi bên × 20 đến 30 giây (ghi mỗi bên là 1)', sets: 4, q: 'Side plank plank nghiêng' },
  { id: 'bird-dog', name: 'Chó chim (bird dog)', txt: '3 hiệp × 10', sets: 3, q: 'Bird dog chó chim' },
  { id: 'leg-raise', name: 'Nâng chân nằm', txt: '3 hiệp × 10 đến 12', sets: 3, q: 'Nâng chân nằm leg raise' }];
function blStrip() {
  const lg = (S.belly && S.belly.log) || {}, ds = Array.from({ length: 7 }, (_, i) => dk(Date.now() - (6 - i) * DAY));
  return `<div class="row mt" style="gap:6px">${ds.map(d => { const l = lg[d] || {}, n = BL_PLAN.filter(p => (l[p.id] || 0) >= p.sets).length, any = BL_PLAN.some(p => l[p.id] > 0); return `<div style="flex:1;text-align:center"><div style="height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;background:${n >= 4 ? 'var(--acc)' : any ? 'var(--line)' : 'transparent'};border:1px solid var(--line)">${any ? n + '/6' : '·'}</div><div class="sub" style="font-size:11px">${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T12:00').getDay()]}</div></div>`; }).join('')}</div>`;
}

/* ---- Vòng eo ---- */
const blH = () => (S.profile && S.profile.height) || 166;
const blGoalW = () => { const g = S.belly && S.belly.goal; return g > 0 ? g : Math.min(Math.round(blH() * 0.5), (S.profile && S.profile.sex === 'f') ? 80 : 90); };
const blWaist = () => S.body.filter(b => b.waist > 0).sort((a, b) => a.date - b.date);
function blWeek() {
  const a = weekStart(Date.now()), ws = weekStats(a), now = Date.now(), days = [];
  for (let t = a; t <= now; t += DAY) days.push(dk(t));
  const lg = (S.belly && S.belly.log) || {}, ss = S.sessions.filter(x => x.date >= a && x.date < a + 7 * DAY), coreD = new Set(ss.filter(s => s.exs.some(e => (exOf(e.id) || {}).g === 'Core')).map(s => dk(s.date))); days.forEach(d => { const l = lg[d] || {}; if (Object.keys(l).filter(k => k !== 'stomach-vacuum' && l[k] > 0).length >= 2) coreD.add(d); }); const core = coreD.size;
  const chk = (S.belly && S.belly.chk) || {}, vac = new Set(days.filter(d => (chk[d] || {}).vac || ((lg[d] || {})['stomach-vacuum'] || 0) > 0)); ss.forEach(s => { if (s.exs.some(e => e.id === 'stomach-vacuum')) vac.add(dk(s.date)); });
  const sug = days.filter(d => foodOf(d).length).map(d => (blDay(d) || {}).su || 0), sugOk = sug.filter(v => v <= 25).length;
  const slp = days.filter(d => (chk[d] || {}).slp).length, wt = days.filter(d => (S.water[d] || 0) >= targets().water * 0.85).length;
  return { cardio: ws.cardioMin, str: ws.sessions, core, vac: vac.size, sugOk, sugN: sug.length, slp, wt, nd: days.length };
}
function vBelly() {
  S.belly = S.belly || {}; const wa = blWaist(), last = wa[wa.length - 1], goal = blGoalW(), h = blH(), td = dk(), chk = (S.belly.chk = S.belly.chk || {})[td] || {};
  const whtr = last ? last.waist / h : 0, st = !last ? '' : whtr < 0.5 ? ['Tốt (dưới 0,5)', '#2FA84F'] : whtr < 0.6 ? ['Tăng nguy cơ (0,5 đến 0,6)', '#E0A100'] : ['Cao (trên 0,6)', '#E5484D'];
  const first8 = wa.filter(b => b.date >= Date.now() - 56 * DAY), delta = first8.length > 1 ? round(first8[first8.length - 1].waist - first8[0].waist, 1) : null;
  const W = blWeek(), pct = (v, m) => Math.min(100, Math.round(v / m * 100)), row = (ic, t, v, m, u = '') => `<div class="mt"><div class="row"><span>${ic} ${t}</span><span class="sp"></span><b>${round(v, 0)}${u} / ${m}${u}</b></div><div class="bar"><i style="width:${pct(v, m)}%;${v >= m ? 'background:#2FA84F' : ''}"></i></div></div>`;
  const d = blDay(td), pts = wa.slice(-12).map(b => ({ x: fmtD(b.date), y: b.waist }));
  const eat = [['Đường thêm dưới 25g mỗi ngày', 'Trà sữa full đường 1 ly đã 40 đến 60g. Chọn không đường, ít đường, hoặc trà, cà phê đen.'], ['Ăn theo thứ tự: rau, đạm, rồi tinh bột', 'Đổi dần cơm trắng sang cơm gạo lứt hoặc khoai. Đường huyết lên chậm, mỡ bụng không bị khóa.'], ['Đừng ăn quá no một bữa', 'Dừng ở mức no 80%. Nhai chậm (khoảng 20 lần mỗi miếng), không dùng ống hút.'], ['Uống đủ 1,5 đến 2 lít nước lọc, rải đều', 'Không uống ừng ực trong bữa. Giảm nước có gas và đồ ăn mặn.'], ['Cà phê tối đa 2 ly, trước 14h; tối ăn nhẹ, ngủ trước 23h', 'Ngủ muộn và caffeine nhiều làm cortisol cao, mỡ tích quanh rốn.'], ['Không nhịn cả ngày rồi ăn bù buổi tối', 'Ăn kiêng cực đoan làm cơ thể stress. Riêng bạn có gút, nhịn đói dài còn dễ làm acid uric tăng.']];
  const plan = BL_PLAN, lg = (S.belly.log = S.belly.log || {})[td] || {};
  const hasR = S.routines.some(r => r.id === 'belly');
  return `${head('Bụng phẳng', '#/progress')}
  <div class="card"><div class="row"><b style="font-size:28px">${last ? last.waist + ' cm' : '—'}</b><span class="sub">vòng eo${last ? ' (' + fmtD(last.date) + ')' : ''}</span><span class="sp"></span><span class="sub">Mục tiêu ${goal} cm</span></div>
  ${last ? `<div class="bar"><i style="width:${Math.max(5, Math.min(100, goal / last.waist * 100))}%"></i></div><div class="sub">${last.waist > goal ? 'Còn ' + round(last.waist - goal, 1) + ' cm tới mục tiêu.' : 'Đã đạt mục tiêu, hãy giữ vững.'} Eo/chiều cao = <b style="color:${st[1]}">${round(whtr, 2).toString().replace('.', ',')}</b> (${st[0]}).${delta !== null ? ' 8 tuần qua: ' + (delta > 0 ? '+' : '') + delta + ' cm.' : ''}</div>${pts.length > 1 ? lineChart(pts) : ''}` : '<div class="sub">Chưa có số đo. Đo một lần mỗi tuần, cùng giờ, buổi sáng khi đói, thước ngang rốn, thở ra nhẹ.</div>'}
  <div class="grid2 mt"><div><label>Số đo mới (cm)</label><input id="bl-w" inputmode="decimal" placeholder="vd: 88"></div><div><label>Mục tiêu (cm)</label><input id="bl-g" inputmode="decimal" value="${goal}"></div></div><div class="grid2 mt"><button class="btn pri" data-a="blAddW">Lưu số đo</button><button class="btn" data-a="blSetG">Đặt mục tiêu</button></div>
  <div class="sub mt">Mục tiêu mặc định = nửa chiều cao (${h} cm → ${Math.round(h / 2)} cm), giảm thực tế khoảng 0,5 đến 1 cm mỗi tuần.</div></div>
  <h2>Chỉ số bụng hôm nay</h2>${d ? `<div class="card"><div class="row"><b style="font-size:28px;color:${d.col}">${d.s}</b><span class="sub">/ 100 · ${d.lbl}</span></div><div class="bar"><i style="width:${d.s}%;background:${d.col}"></i></div>${d.R.length ? d.R.map(r => `<div class="sub">⚠️ ${esc(r)}</div>`).join('') : '<div class="sub">Chưa có điểm trừ nào. Giữ vững nhé.</div>'}<div class="sub mt">Tính từ món đã ghi trong mục Ăn uống: đường, muối, đồ có gas, tinh bột trắng, caffeine, rượu bia, bữa quá no, ăn khuya, đạm.</div></div>` : '<div class="card"><div class="sub">Chưa ghi món nào hôm nay. Ghi bữa ăn ở mục Ăn uống để có chỉ số.</div><a class="btn block mt" href="#/food">Đi tới Ăn uống</a></div>'}
  <h2>Thói quen hôm nay</h2><div class="card"><div class="row"><button class="btn ${chk.slp ? 'pri' : ''} sp" data-a="blTog" data-k="slp">${chk.slp ? '✅' : '⬜'} Ngủ trước 23h</button></div></div>
  <h2>Mục tiêu tuần này</h2><div class="card">${row('🚶', 'Cardio nhẹ vừa (đi bộ nhanh, đạp xe)', W.cardio, 150, ' phút')}${row('🏋️', 'Buổi tập sức mạnh', W.str, 3)}${row('🎯', 'Buổi tập có core', W.core, 2)}${row('🫁', 'Ngày vacuum', W.vac, 5)}${row('🍬', 'Ngày đường dưới 25g', W.sugOk, Math.max(5, W.sugN) > 5 ? 5 : 5)}${row('💧', 'Ngày uống đủ nước', W.wt, 5)}${row('😴', 'Đêm ngủ trước 23h', W.slp, 5)}<div class="sub mt">Cardio 150 phút một tuần và tập sức mạnh giúp giảm mỡ nội tạng. Gập bụng đơn thuần không giảm mỡ bụng.</div></div>
  <h2>Tập hôm nay</h2><div class="card">${plan.map(p => { const done = lg[p.id] || 0, ok = done >= p.sets; return `<div class="item" style="align-items:center"><div class="sp"><b>${ok ? '✅ ' : ''}${p.name}</b><div class="sub">${p.txt} · <a href="${ytUrl(p.q)}" target="_blank" rel="noopener">▶️ Xem clip hướng dẫn</a></div></div><button class="btn sm" data-a="blSet" data-id="${p.id}" data-d="-1" aria-label="Bớt một">−</button><b style="min-width:46px;text-align:center">${done}/${p.sets}</b><button class="btn sm ${ok ? '' : 'pri'}" data-a="blSet" data-id="${p.id}" data-d="1" aria-label="Thêm một">+</button></div>`; }).join('')}<div class="sub mt">Bấm + sau mỗi hiệp (hoặc mỗi lần vacuum) để ghi nhận hôm nay. Bạn có thể xem lại 7 ngày gần nhất bên dưới.</div>${blStrip()}<button class="btn ${hasR ? '' : 'pri'} block mt" data-a="blRoutine">${hasR ? '▶️ Mở buổi tập Bụng phẳng' : '➕ Tạo buổi tập “Bụng phẳng”'}</button><a class="btn block mt" href="#/cardio">🚶 Ghi cardio</a>
  <div class="sub mt">Vacuum: thở ra hết, hóp bụng vào sát cột sống, giữ 15 đến 20 giây, làm lúc bụng đói. Không làm khi đang tăng huyết áp chưa kiểm soát, đang có thoát vị, đau bụng hoặc đang mang thai. Đau thì dừng.</div></div>
  <h2>Ăn thế nào cho bụng xẹp</h2><div class="card">${eat.map(e => `<div class="item"><div class="sp"><b>${esc(e[0])}</b><div class="sub">${esc(e[1])}</div></div></div>`).join('')}</div>
  <div class="ins"><b>Lưu ý trung thực</b><div class="sub">Không giảm mỡ riêng một vùng bằng bài tập bụng. Vòng eo giảm khi bạn thiếu calo nhẹ, đi bộ đều, tập sức mạnh, ngủ đủ và bớt đường, rượu bia. Vài cm giảm nhanh trong 2 tuần thường là bớt đầy hơi và giữ nước, không phải mỡ. Điểm và mốc ở đây là tham khảo, không thay lời khuyên bác sĩ, nhất là với bạn có gút và gan nhiễm mỡ.</div></div>`;
}

const BA = {
  blAddW() { const v = num($('#bl-w').value); if (!(v >= 40 && v <= 200)) return toast('Nhập số đo từ 40 đến 200 cm'); S.body.push({ id: uid(), date: Date.now(), waist: v }); save(); toast('Đã lưu'); rerender(); },
  blSetG() { const v = num($('#bl-g').value); if (!(v >= 50 && v <= 150)) return toast('Mục tiêu từ 50 đến 150 cm'); (S.belly = S.belly || {}).goal = v; save(); toast('Đã đặt mục tiêu'); rerender(); },
  blSet(el) {
    S.belly = S.belly || {}; const lg = (S.belly.log = S.belly.log || {}), d = dk(), id = el.dataset.id; lg[d] = lg[d] || {}; const v = Math.max(0, Math.min(20, (lg[d][id] || 0) + (+el.dataset.d || 0))); if (v) lg[d][id] = v; else delete lg[d][id];
    const ks = Object.keys(lg).sort(); while (ks.length > 120) delete lg[ks.shift()]; save(); rerender();
  },
  blTog(el) { S.belly = S.belly || {}; const c = (S.belly.chk = S.belly.chk || {}), d = dk(), k = el.dataset.k; c[d] = c[d] || {}; c[d][k] = c[d][k] ? 0 : 1; const ks = Object.keys(c).sort(); while (ks.length > 120) delete c[ks.shift()]; save(); rerender(); },
  blRoutine() {
    if (!S.routines.some(r => r.id === 'belly')) S.routines.push({ id: 'belly', name: 'Bụng phẳng', sub: 'Vacuum · Plank · Bọ chết · Core', ex: [{ id: 'stomach-vacuum', sets: 5 }, { id: 'plank', sets: 3 }, { id: 'dead-bug', sets: 3 }, { id: 'side-plank', sets: 2 }, { id: 'bird-dog', sets: 3 }, { id: 'leg-raise', sets: 3 }] });
    save(); toast('Đã có buổi tập Bụng phẳng'); location.hash = '#/train';
  }
};
