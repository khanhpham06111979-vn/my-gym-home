/* ---------- Widget trang chủ: đồng hồ, âm lịch, sự kiện, thời tiết và bản đồ Việt Nam ---------- */
// Nạp trước app.js. Chỉ khai báo hàm; mọi hàm dùng biến toàn cục của app.js tại thời điểm gọi.
// Thời tiết: Open-Meteo (miễn phí, không cần khoá). Chỉ gửi toạ độ các thành phố, không gửi dữ liệu cá nhân.
const WXK = 'mgh-wx-v1', pad2 = n => String(n).padStart(2, '0');
const WX_CITIES = [['dbp', 'Điện Biên', 'Tây Bắc', 21.39, 103.02, 'r'], ['ls', 'Lạng Sơn', 'Đông Bắc', 21.85, 106.76, 'r'], ['hn', 'Hà Nội', 'Đồng bằng Bắc Bộ', 21.03, 105.85, 'l'], ['hp', 'Hải Phòng', 'Đồng bằng Bắc Bộ', 20.84, 106.69, 'r'],
['vinh', 'Vinh', 'Bắc Trung Bộ', 18.68, 105.68, 'l'], ['hue', 'Huế', 'Bắc Trung Bộ', 16.46, 107.59, 'l'], ['dn', 'Đà Nẵng', 'Nam Trung Bộ', 16.05, 108.2, 'r'], ['qn', 'Quy Nhơn', 'Nam Trung Bộ', 13.78, 109.22, 'r'], ['nt', 'Nha Trang', 'Nam Trung Bộ', 12.24, 109.2, 'r'],
['bmt', 'Buôn Ma Thuột', 'Tây Nguyên', 12.67, 108.04, 'l'], ['hcm', 'TP.HCM', 'Đông Nam Bộ', 10.82, 106.63, 'l'], ['ct', 'Cần Thơ', 'Tây Nam Bộ', 10.03, 105.78, 'l'], ['cm', 'Cà Mau', 'Tây Nam Bộ', 9.18, 105.15, 'l']]
  .map(a => ({ id: a[0], n: a[1], r: a[2], la: a[3], lo: a[4], s: a[5] }));
let WXP = { city: 'hp', clock: 'dg', layer: 't', data: null, ts: 0, me: null, loading: false, err: '', tryTs: 0 };
try { const o = JSON.parse(localStorage.getItem(WXK) || '{}'); WXP = { ...WXP, city: o.city || 'hp', clock: o.clock || 'dg', layer: o.layer || 't', data: o.data || null, ts: o.ts || 0, me: o.me || null }; } catch (e) { }
const wxSave = () => { try { localStorage.setItem(WXK, JSON.stringify({ city: WXP.city, clock: WXP.clock, layer: WXP.layer, data: WXP.data, ts: WXP.ts, me: WXP.me })); } catch (e) { } };
const wxCities = () => WXP.me ? [...WX_CITIES, { id: 'me', n: 'Vị trí của tôi', r: 'Theo GPS', la: WXP.me.la, lo: WXP.me.lo, s: 'r' }] : WX_CITIES;
const wxCity = () => wxCities().find(c => c.id === WXP.city) || WX_CITIES[3];
const wxRe = () => { const r = location.hash.slice(1) || '/'; if (r === '/' || r.startsWith('/weather')) rerender(); };

/* --- Âm lịch (thuật toán Hồ Ngọc Đức, múi giờ +7) --- */
function lnJd(dd, mm, yy) { const a = Math.floor((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3; let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045; if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083; return jd; }
function lnNewMoon(k, tz) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180; let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3; Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3, Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3, F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M); C1 -= 0.4068 * Math.sin(Mpr * dr) - 0.0161 * Math.sin(dr * 2 * Mpr); C1 -= 0.0004 * Math.sin(dr * 3 * Mpr); C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr)); C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) - 0.0004 * Math.sin(dr * (2 * F + M)); C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) + 0.0006 * Math.sin(dr * (2 * F + Mpr)); C1 += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2; return Math.floor(Jd1 + C1 - dt + 0.5 + tz / 24);
}
function lnSun(jdn, tz) { const T = (jdn - 2451545.5 - tz / 24) / 36525, T2 = T * T, dr = Math.PI / 180, M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2; let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M); DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M); let L = (L0 + DL) * dr; L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2)); return Math.floor(L / Math.PI * 6); }
function lnM11(yy, tz) { const off = lnJd(31, 12, yy) - 2415021, k = Math.floor(off / 29.530588853); let nm = lnNewMoon(k, tz); if (lnSun(nm, tz) >= 9) nm = lnNewMoon(k - 1, tz); return nm; }
function lnLeap(a11, tz) { const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5); let last = 0, i = 1, arc = lnSun(lnNewMoon(k + i, tz), tz); do { last = arc; i++; arc = lnSun(lnNewMoon(k + i, tz), tz); } while (arc !== last && i < 14); return i - 1; }
function solar2lunar(dd, mm, yy) {
  const tz = 7, dn = lnJd(dd, mm, yy), k = Math.floor((dn - 2415021.076998695) / 29.530588853); let ms = lnNewMoon(k + 1, tz); if (ms > dn) ms = lnNewMoon(k, tz);
  let a11 = lnM11(yy, tz), b11 = a11, ly; if (a11 >= ms) { ly = yy; a11 = lnM11(yy - 1, tz); } else { ly = yy + 1; b11 = lnM11(yy + 1, tz); }
  const ld = dn - ms + 1, diff = Math.floor((ms - a11) / 29); let leap = 0, lm = diff + 11; if (b11 - a11 > 365) { const lo = lnLeap(a11, tz); if (diff >= lo) { lm = diff + 10; if (diff === lo) leap = 1; } }
  if (lm > 12) lm -= 12; if (lm >= 11 && diff < 4) ly -= 1; return { d: ld, m: lm, y: ly, leap };
}
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'], CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const canChi = y => CAN[(y + 6) % 10] + ' ' + CHI[(y + 8) % 12];
const dayCC = d => { const jd = lnJd(d.getDate(), d.getMonth() + 1, d.getFullYear()); return { can: (jd + 9) % 10, chi: (jd + 1) % 12 }; };
const HD = [[0, 1, 3, 6, 8, 9], [2, 3, 5, 8, 10, 11], [0, 1, 4, 5, 7, 10], [0, 2, 3, 6, 7, 9], [2, 4, 5, 8, 9, 11], [1, 4, 6, 7, 10, 11]];
const gioStr = h => { const s = (h * 2 + 23) % 24; return CHI[h] + ' ' + s + '–' + (s + 2) % 24; };
const hourChi = h => Math.floor(((h + 1) % 24) / 2);
const monthCC = l => ({ can: (((l.y + 6) % 10) * 2 + l.m + 1) % 10, chi: (l.m + 1) % 12 });
const lnCache = {}; const lunarOf = d => { const k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); return lnCache[k] || (lnCache[k] = solar2lunar(d.getDate(), d.getMonth() + 1, d.getFullYear())); };
const HUB_SOLAR = [[1, 1, 'Tết Dương lịch'], [14, 2, 'Valentine'], [8, 3, 'Quốc tế Phụ nữ'], [30, 4, 'Giải phóng miền Nam'], [1, 5, 'Quốc tế Lao động'], [1, 6, 'Quốc tế Thiếu nhi'], [27, 7, 'Thương binh liệt sĩ'], [2, 9, 'Quốc khánh'], [20, 10, 'Phụ nữ Việt Nam'], [20, 11, 'Nhà giáo Việt Nam'], [22, 12, 'Thành lập Quân đội ND'], [24, 12, 'Đêm Giáng sinh'], [25, 12, 'Lễ Giáng sinh']];
const HUB_LUNAR = { '1/1': 'Tết Nguyên Đán', '15/1': 'Rằm tháng Giêng', '10/3': 'Giỗ Tổ Hùng Vương', '15/4': 'Lễ Phật Đản', '5/5': 'Tết Đoan Ngọ', '15/7': 'Vu Lan', '15/8': 'Tết Trung Thu', '23/12': 'Ông Táo chầu trời' };
function hubEvents(n = 3) {
  const out = [], base = new Date(); base.setHours(12, 0, 0, 0);
  for (let i = 0; i < 400 && out.length < n; i++) {
    const d = new Date(base); d.setDate(d.getDate() + i); const dd = d.getDate(), mm = d.getMonth() + 1, ds = pad2(dd) + '/' + pad2(mm);
    HUB_SOLAR.forEach(e => { if (e[0] === dd && e[1] === mm) out.push({ n: e[2], ds, days: i, lunar: false }); });
    const l = lunarOf(d); if (!l.leap) { const nm = HUB_LUNAR[l.d + '/' + l.m] || (l.d === 1 ? 'Mùng 1 tháng ' + l.m : l.d === 15 ? 'Rằm tháng ' + l.m : ''); if (nm) out.push({ n: nm, ds, days: i, lunar: true, al: l.d + '/' + l.m }); }
  }
  return out.slice(0, n);
}
const hubWd = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/* --- Biểu tượng thời tiết (SVG) và mô tả --- */
const WX_DESC = c => c === 0 ? 'Trời quang' : c === 1 ? 'Ít mây' : c === 2 ? 'Có mây' : c === 3 ? 'Nhiều mây' : c === 45 || c === 48 ? 'Sương mù' : c >= 51 && c <= 55 ? 'Mưa phùn' : c === 56 || c === 57 ? 'Mưa phùn lạnh' : c === 61 ? 'Mưa nhỏ' : c === 63 ? 'Mưa vừa' : c === 65 ? 'Mưa to' : c === 66 || c === 67 ? 'Mưa lạnh' : c >= 71 && c <= 77 ? 'Tuyết' : c === 80 ? 'Mưa rào nhẹ' : c === 81 ? 'Mưa rào' : c === 82 ? 'Mưa rào lớn' : c === 85 || c === 86 ? 'Mưa tuyết' : c === 95 ? 'Dông' : c >= 96 ? 'Dông, mưa đá' : '–';
function wxIco(c, day = 1, s = 28) {
  const sun = '<circle cx="12" cy="12" r="4" fill="#FBBF24" stroke="#F59E0B"/><path stroke="#F59E0B" d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  const moon = '<path fill="#E2E8F0" stroke="#CBD5E1" d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>';
  const cloud = (f = '#F1F5F9', st = '#94A3B8') => `<path fill="${f}" stroke="${st}" d="M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 10.5 4.25 4.25 0 0 1 17.5 19z"/>`;
  const rain = n => Array.from({ length: n }, (_, i) => `<path stroke="#38BDF8" d="M${8 + i * 4} 20.5l-1 2.2"/>`).join('');
  let g;
  if (c === 0) g = day ? sun : moon;
  else if (c === 1 || c === 2) g = (day ? '<g transform="translate(-3.5 -3.5) scale(.62)">' + sun + '</g>' : '<g transform="translate(-2 -3) scale(.7)">' + moon + '</g>') + '<g transform="translate(1.5 1.5) scale(.88)">' + cloud() + '</g>';
  else if (c === 3) g = cloud('#CBD5E1', '#64748B');
  else if (c === 45 || c === 48) g = '<path stroke="#94A3B8" d="M4 9h16M3 13h18M5 17h14"/>';
  else if (c >= 95) g = cloud('#CBD5E1', '#64748B') + '<path fill="#FBBF24" stroke="#F59E0B" d="M12.5 14l-3 4.5h3l-1 3.5 4-5h-3z"/>';
  else if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) g = cloud('#E2E8F0', '#64748B') + rain(c >= 63 || c >= 81 ? 3 : 2);
  else if (c >= 71) g = cloud('#E2E8F0', '#64748B') + '<path stroke="#7DD3FC" d="M9 21h.01M13 22h.01M17 21h.01"/>';
  else g = cloud();
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${g}</svg>`;
}
const wxCol = t => { const k = Math.max(0, Math.min(1, (t - 14) / 24)); return `hsl(${Math.round(215 - k * 215)} 85% ${52 - k * 6}%)`; };
const r0 = v => Number.isFinite(v) ? Math.round(v) : '–';
const cloudCol = k => { const x = Math.max(0, Math.min(1, (Number.isFinite(k) ? k : 50) / 100)); return `hsl(${Math.round(45 + x * 170)} ${Math.round(95 - x * 80)}% ${Math.round(55 - x * 8)}%)`; };
const rainCol = p => { const x = Math.max(0, Math.min(1, (Number.isFinite(p) ? p : 0) / 100)); return `hsl(${Math.round(200 + x * 40)} ${Math.round(25 + x * 60)}% ${Math.round(72 - x * 32)}%)`; };
const WX_LAY = {
  t: { n: 'Nhiệt độ', f: d => ({ txt: r0(d.t) + '°', col: wxCol(d.t) }), leg: [[15, 21, 26, 31, 37].map(wxCol), '15°', '38°C'] },
  c: { n: 'Mây', f: d => ({ txt: Number.isFinite(d.k) ? r0(d.k) + '%' : '–', col: cloudCol(d.k) }), leg: [[0, 25, 50, 75, 100].map(cloudCol), 'Quang', 'Kín mây'] },
  r: { n: 'Mưa', f: d => { const p = (d.d && d.d[0] || {}).p; return { txt: Number.isFinite(p) ? r0(p) + '%' : '–', col: rainCol(p) }; }, leg: [[0, 25, 50, 75, 100].map(rainCol), 'Khô', 'Khả năng mưa cao'] }
};
const wxLayerTabs = () => `<div class="tabs" style="margin:0 0 10px">${Object.keys(WX_LAY).map(k => `<button class="btn sm ${(WXP.layer || 't') === k ? 'on' : ''}" data-a="wxLayer" data-l="${k}">${WX_LAY[k].n}</button>`).join('')}</div>`;

/* --- Tải dữ liệu thời tiết --- */
async function wxFetch(force) {
  const fresh = WXP.data && Date.now() - WXP.ts < 18e5;
  if (WXP.loading || (!force && (fresh || Date.now() - WXP.tryTs < 6e4)) || navigator.onLine === false) return;
  WXP.loading = true; WXP.err = ''; WXP.tryTs = Date.now();
  const L = wxCities();
  try {
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + L.map(c => c.la).join(',') + '&longitude=' + L.map(c => c.lo).join(',') + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,cloud_cover,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=Asia%2FBangkok&forecast_days=4&wind_speed_unit=kmh';
    const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); let j = await r.json(); if (!Array.isArray(j)) j = [j]; const d = {};
    L.forEach((c, i) => { const x = j[i]; if (!x || !x.current) return; const dl = x.daily || {}; d[c.id] = { t: x.current.temperature_2m, f: x.current.apparent_temperature, h: x.current.relative_humidity_2m, w: x.current.wind_speed_10m, c: x.current.weather_code, day: x.current.is_day, k: x.current.cloud_cover, pr: x.current.precipitation, d: (dl.time || []).map((tm, k) => ({ tm, c: dl.weather_code[k], hi: dl.temperature_2m_max[k], lo: dl.temperature_2m_min[k], p: dl.precipitation_probability_max[k], uv: dl.uv_index_max[k] })) }; });
    if (!Object.keys(d).length) throw new Error('empty'); WXP.data = d; WXP.ts = Date.now(); wxSave();
  } catch (e) { WXP.err = 'Không tải được thời tiết. Cần có mạng.'; }
  WXP.loading = false; wxRe();
}
function wxAdvice(w) {
  if (!w) return null; const d0 = (w.d || [])[0] || {}, f = Number.isFinite(w.f) ? w.f : w.t, uv = d0.uv || 0, pop = d0.p || 0, rainy = (w.c >= 51 && w.c <= 67) || (w.c >= 80 && w.c <= 99) || pop >= 70;
  const uric = typeof uricHigh === 'function' && uricHigh() ? ' Uống đủ nước giúp thải acid uric.' : '';
  if (w.c >= 95) return ['bad', 'Có dông, nên tập trong nhà.'];
  if (f >= 38 || uv >= 11) return ['bad', 'Nắng nóng gay gắt, nên tập trong nhà.' + uric];
  if (rainy) return ['warn', 'Có mưa, nên tập trong nhà hoặc đi bộ nhẹ khi tạnh.'];
  if (!w.day && f >= 34) return ['warn', 'Tối vẫn nóng: tập nhẹ, mang nước, nghỉ giữa các hiệp.' + uric];
  if (w.day && (f >= 34 || uv >= 8)) return ['warn', 'Nóng hoặc UV cao: tập sáng sớm hoặc chiều tối, mang nước.' + uric];
  if (f <= 15) return ['warn', 'Trời lạnh, khởi động kỹ trước khi tập.'];
  return ['good', 'Thời tiết tốt để chạy bộ, đi bộ ngoài trời.'];
}

/* --- Bản đồ Việt Nam (đường viền vẽ tay, chỉ mang tính minh hoạ) --- */
const VN_OUT = [[22.40, 102.15], [22.75, 102.45], [22.80, 102.95], [22.50, 103.30], [22.75, 103.55], [22.60, 104.0], [22.85, 104.35], [23.10, 104.8], [23.35, 105.3], [23.20, 105.7], [23.05, 106.15], [22.90, 106.60], [22.65, 106.75], [22.50, 106.65], [22.15, 106.70], [21.95, 106.95], [21.95, 107.45], [21.70, 107.70], [21.55, 107.97], [21.45, 108.05],
[21.30, 107.60], [21.05, 107.30], [20.85, 106.95], [20.70, 106.78], [20.50, 106.60], [20.25, 106.55], [20.00, 106.20], [19.80, 105.90], [19.40, 105.88], [19.10, 105.75], [18.75, 105.70], [18.40, 105.85], [18.05, 106.20], [17.70, 106.45], [17.40, 106.75], [17.00, 107.15], [16.70, 107.40], [16.40, 107.85], [16.10, 108.25], [15.80, 108.40], [15.40, 108.80], [15.00, 108.90], [14.60, 109.05], [14.10, 109.20], [13.60, 109.30], [13.00, 109.38], [12.50, 109.25], [12.00, 109.22], [11.60, 109.10], [11.30, 108.90], [11.00, 108.40], [10.80, 108.00], [10.55, 107.60], [10.35, 107.10], [10.40, 106.85], [10.25, 106.70], [10.00, 106.55], [9.75, 106.40], [9.50, 106.25], [9.25, 106.05], [9.05, 105.75], [8.75, 105.30], [8.60, 104.95], [8.65, 104.80], [8.95, 104.80], [9.30, 104.85], [9.65, 104.95], [10.00, 104.90], [10.30, 104.75], [10.45, 104.50],
[10.75, 104.80], [11.05, 105.05], [11.40, 105.40], [11.70, 105.90], [11.95, 106.40], [12.20, 106.85], [12.45, 107.30], [12.70, 107.55], [13.30, 107.55], [13.85, 107.45], [14.40, 107.60], [14.70, 107.40], [15.15, 107.45], [15.60, 107.30], [16.00, 107.20], [16.30, 106.75], [16.60, 106.40], [17.05, 105.85], [17.50, 105.60], [17.90, 105.40], [18.30, 105.05], [18.70, 104.80], [19.10, 104.40], [19.50, 104.10], [19.95, 104.30], [20.25, 104.05], [20.60, 103.70], [20.95, 103.40], [21.30, 103.00], [21.60, 102.60], [21.95, 102.20]];
const HOANG_SA = [[16.55, 112.3], [16.45, 111.8], [16.65, 112.0], [16.2, 111.6], [16.0, 112.4], [15.85, 111.7], [16.4, 112.7], [16.1, 112.2]], TRUONG_SA = [[8.65, 111.9], [9.2, 112.9], [10.4, 114.3], [9.8, 114.0], [8.9, 112.3], [10.2, 113.4], [11.4, 114.5], [9.0, 113.6], [7.9, 112.8], [10.7, 114.0], [8.4, 113.2], [9.5, 113.2]];
const MAP_W = 360, MAP_K = MAP_W / 13.4, mapX = lo => +((lo - 101.8) * MAP_K).toFixed(1), mapY = la => +((23.7 - la) * MAP_K).toFixed(1), MAP_H = Math.round((23.7 - 6.6) * MAP_K);
function wxMap() {
  const D = WXP.data || {}, sel = WXP.city, LY = WX_LAY[WXP.layer] || WX_LAY.t, cs = WX_CITIES.filter(c => D[c.id]).sort((a, b) => b.la - a.la);
  const grad = cs.length ? `<linearGradient id="wxg" x1="0" x2="0" gradientUnits="userSpaceOnUse" y1="${mapY(23.4)}" y2="${mapY(8.6)}">${cs.map(c => `<stop offset="${Math.max(0, Math.min(1, (23.4 - c.la) / 14.8)).toFixed(3)}" stop-color="${LY.f(D[c.id]).col}"/>`).join('')}</linearGradient>` : '';
  const land = 'M' + VN_OUT.map(p => mapX(p[1]) + ',' + mapY(p[0])).join('L') + 'Z';
  const isl = (a, r) => a.map(p => `<circle cx="${mapX(p[1])}" cy="${mapY(p[0])}" r="${r}" fill="#E2E8F0" opacity=".9"/>`).join('');
  const pill = c => {
    const d = D[c.id], v = LY.f(d), x = mapX(c.lo), y = mapY(c.la), on = c.id === sel, txt = (on ? c.n + ' ' : '') + v.txt, w = Math.round(txt.length * 6.4 + 14), px = c.s === 'r' ? x + 7 : x - 7 - w;
    return `<g data-a="wxPick" data-c="${c.id}" role="button" tabindex="0" aria-label="${esc(c.n)} ${esc(LY.n)} ${esc(v.txt)}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="16" fill="transparent"/><circle cx="${x}" cy="${y}" r="${on ? 5.5 : 4.2}" fill="${v.col}" stroke="#fff" stroke-width="1.6"/><rect x="${px}" y="${y - 9}" width="${w}" height="18" rx="9" fill="#fff" stroke="${v.col}" ${on ? 'style="stroke:var(--acc)"' : ''} stroke-width="${on ? 2.6 : 1.4}"/><text x="${px + w / 2}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">${esc(txt)}</text></g>`;
  };
  return `<svg class="wxmap" viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="Bản đồ nhiệt độ Việt Nam theo khu vực"><defs>${grad}<linearGradient id="wxo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B3A66"/><stop offset="1" stop-color="#14527F"/></linearGradient></defs>
  <rect width="${MAP_W}" height="${MAP_H}" rx="18" fill="url(#wxo)"/><path d="${land}" fill="${cs.length ? 'url(#wxg)' : '#64748B'}" fill-opacity=".92" stroke="#E2E8F0" stroke-width="1.4" stroke-linejoin="round"/>
  ${isl(HOANG_SA, 1.5)}${isl(TRUONG_SA, 1.5)}<text x="${mapX(112.0)}" y="${mapY(17.25)}" text-anchor="middle" font-size="9" fill="#E2E8F0" font-weight="600">Quần đảo Hoàng Sa</text><text x="${mapX(113.2)}" y="${mapY(11.9)}" text-anchor="middle" font-size="9" fill="#E2E8F0" font-weight="600">Quần đảo Trường Sa</text><text x="${mapX(112.0)}" y="${mapY(17.25) + 10}" text-anchor="middle" font-size="8" fill="#CBD5E1">(Việt Nam)</text><text x="${mapX(113.2)}" y="${mapY(11.9) + 10}" text-anchor="middle" font-size="8" fill="#CBD5E1">(Việt Nam)</text>
  <text x="${mapX(109.9)}" y="${mapY(19.6)}" font-size="9" fill="#93C5FD" opacity=".9">Biển Đông</text>${cs.map(pill).join('')}
  <g transform="translate(14 ${MAP_H - 30})"><rect width="92" height="8" rx="4" fill="url(#wxl)"/><text y="20" font-size="9" fill="#CBD5E1">${LY.leg[1]}</text><text x="92" y="20" text-anchor="${LY.leg[2].length > 6 ? 'start' : 'end'}" font-size="9" fill="#CBD5E1">${LY.leg[2]}</text></g><defs><linearGradient id="wxl">${LY.leg[0].map((cl, i) => `<stop offset="${i / 4}" stop-color="${cl}"/>`).join('')}</linearGradient></defs></svg>`;
}
const wxChips = () => `<div class="wxchips">${WX_CITIES.concat(WXP.me ? wxCities().slice(-1) : []).map(c => { const d = (WXP.data || {})[c.id]; return `<button class="wxchip ${c.id === WXP.city ? 'on' : ''}" data-a="wxPick" data-c="${c.id}">${d ? wxIco(d.c, d.day, 22) : ''}<span><b>${esc(c.n)}</b><em>${d ? r0(d.t) + '°' : '–'}</em></span></button>`; }).join('')}</div>`;
function wxStatus() { return WXP.loading && !WXP.data ? '<div class="sub" style="padding:10px 2px">Đang tải thời tiết...</div>' : WXP.err ? `<div class="sub" style="padding:10px 2px">${esc(WXP.err)}${WXP.data ? ' Đang hiển thị dữ liệu lúc ' + pad2(new Date(WXP.ts).getHours()) + ':' + pad2(new Date(WXP.ts).getMinutes()) + '.' : ''} <button class="btn sm" data-a="wxRefresh">Thử lại</button></div>` : ''; }
function wxMapCard() { wxFetch(); return `<div class="card wxcard">${WXP.data ? wxLayerTabs() : ''}${WXP.data ? wxMap() : `<div class="wxmap wxskel" aria-hidden="true"></div>`}${wxStatus()}${WXP.data ? wxChips() : ''}<div class="grid2 mt"><a class="btn" href="#/weather">Dự báo 4 ngày</a><a class="btn pri" href="#/radar">Radar mưa</a></div></div>`; }

/* --- Thẻ widget đầu trang chủ --- */
const hubBg = h => h >= 5 && h < 11 ? 'linear-gradient(150deg,#1D4ED8,#0369A1)' : h >= 11 && h < 16 ? 'linear-gradient(150deg,#1E40AF,#0E7490)' : h >= 16 && h < 19 ? 'linear-gradient(150deg,#9A3412,#6D28D9)' : 'linear-gradient(150deg,#0F172A,#3730A3)';
function hubClock(now) {
  if (WXP.clock === 'an') {
    const ticks = Array.from({ length: 12 }, (_, i) => `<line x1="60" y1="9" x2="60" y2="${i % 3 ? 14 : 18}" stroke="#fff" stroke-opacity="${i % 3 ? .55 : .95}" stroke-width="${i % 3 ? 2 : 3}" stroke-linecap="round" transform="rotate(${i * 30} 60 60)"/>`).join('');
    return `<button class="hub-clk" data-a="hubClock" aria-label="Đồng hồ kim, bấm để đổi sang đồng hồ số"><svg id="hub-a" width="116" height="116" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#ffffff14" stroke="#ffffff55" stroke-width="2"/>${ticks}<line id="ha-h" x1="60" y1="60" x2="60" y2="34" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><line id="ha-m" x1="60" y1="60" x2="60" y2="20" stroke="#fff" stroke-width="3" stroke-linecap="round"/><line id="ha-s" x1="60" y1="68" x2="60" y2="16" style="stroke:var(--acc)" stroke-width="1.8" stroke-linecap="round"/><circle cx="60" cy="60" r="3.5" style="fill:var(--acc)"/></svg></button>`;
  }
  return `<button class="hub-clk" data-a="hubClock" aria-label="Đồng hồ số, bấm để đổi sang đồng hồ kim"><span class="hub-t" id="hub-t">${pad2(now.getHours())}:${pad2(now.getMinutes())}</span></button>`;
}
function hubCard() {
  const now = new Date(), c = wxCity(), w = (WXP.data || {})[c.id], l = lunarOf(now), ev = hubEvents(3), adv = wxAdvice(w), d0 = w && w.d && w.d[0] || {};
  wxFetch();
  const wx = w ? `<div class="hub-wx"><div class="hub-ic">${wxIco(w.c, w.day, 54)}</div><div class="sp"><div class="hub-tmp">${r0(w.t)}°<small> ${esc(WX_DESC(w.c))}</small></div><div class="hub-sm">${r0(d0.hi)}° / ${r0(d0.lo)}° · Cảm giác ${r0(w.f)}°</div></div></div>
    <div class="hub-stats"><span>Độ ẩm <b>${r0(w.h)}%</b></span><span>Gió <b>${r0(w.w)} km/h</b></span><span>Mưa <b>${r0(d0.p)}%</b></span><span>UV <b>${r0(d0.uv)}</b></span></div>${adv ? `<div class="hub-adv ${adv[0]}">${esc(adv[1])}</div>` : ''}`
    : WXP.loading ? '<div class="hub-sm" style="margin-top:12px">Đang tải thời tiết...</div>' : `<div class="hub-sm" style="margin-top:12px">${esc(WXP.err || 'Chưa có dữ liệu thời tiết.')} <button class="hub-link" data-a="wxRefresh">Tải lại</button></div>`;
  return `<section class="hub" style="background:${hubBg(now.getHours())}" aria-label="Đồng hồ, âm lịch và thời tiết">
  <div class="row"><button class="hub-city" data-a="hubCity" aria-label="Chọn khu vực thời tiết">${esc(c.n)} <span aria-hidden="true">▾</span></button><span class="sp"></span><button class="hub-mic" data-a="vcOpen" aria-label="Hỏi nhanh thời tiết bằng giọng nói"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><a class="hub-link" href="#/weather" style="margin-left:6px">Bản đồ thời tiết ›</a></div>
  <div class="hub-top">${hubClock(now)}<button class="hub-date" data-a="hubCal" aria-label="Xem lịch chi tiết hôm nay"><b id="hub-d">${hubWd[now.getDay()]}, ${now.getDate()} tháng ${now.getMonth() + 1}</b><span id="hub-l">${l.d}/${l.m}${l.leap ? ' nhuận' : ''} Âm lịch · ${canChi(l.y)}</span></button></div>
  ${hubGio(now)}${wx}
  <ul class="hub-ev">${ev.map(e => `<li><i aria-hidden="true"></i><span class="sp">${esc(e.n)}</span><em>${e.lunar ? 'ÂL ' + e.al + ' · ' : ''}${e.ds}</em><b>${e.days === 0 ? 'Hôm nay' : e.days === 1 ? 'Ngày mai' : e.days + ' ngày'}</b></li>`).join('')}${calSoon(7).slice(0, 4).map(x => `<li><i aria-hidden="true" style="background:#F5A524"></i><span class="sp">📝 ${esc(x.t)}</span><em>${x.ds}</em><b>${x.days < 2 ? inDays(x.days) : x.days + ' ngày'}</b></li>`).join('')}</ul></section>`;
}
function hubGio(now) {
  const cc = dayCC(now), hs = HD[cc.chi % 6], cur = hourChi(now.getHours()), nowH = hs.includes(cur) ? cur : null, nxt = [...hs.filter(h => h > cur), ...hs.filter(h => h <= cur)].find(h => h !== nowH);
  return `<div class="hub-gio"><span>Giờ hoàng đạo</span>${nowH !== null ? `<b class="now">${gioStr(nowH)} (đang)</b>` : ''}${nxt !== undefined ? `<b>${gioStr(nxt)}${nowH !== null ? ' (tiếp)' : ' (sắp tới)'}</b>` : ''}</div>`;
}
let hubDay = '';
setInterval(() => {
  const t = document.getElementById('hub-t'), a = document.getElementById('hub-a'); if (!t && !a) return; const n = new Date(), day = n.getFullYear() + '-' + n.getMonth() + '-' + n.getDate();
  if (hubDay && hubDay !== day) { hubDay = day; if ((location.hash.slice(1) || '/') === '/') rerender(); return; } hubDay = day;
  if (t) { const hm = pad2(n.getHours()) + ':' + pad2(n.getMinutes()); if (t.textContent !== hm) t.textContent = hm; const s = document.getElementById('hub-s'); if (s) s.textContent = pad2(n.getSeconds()); }
  if (a) { const s = n.getSeconds(), m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60, set = (id, deg) => { const e = document.getElementById(id); if (e) e.setAttribute('transform', `rotate(${deg} 60 60)`); }; set('ha-s', s * 6); set('ha-m', m * 6); set('ha-h', h * 30); }
}, 1000);

/* --- Radar mưa và mây (Leaflet tự lưu trong vendor/, nền CARTO/OSM, radar RainViewer) --- */
const RD = { map: null, frames: [], layers: [], i: 0, timer: 0, playing: true, host: '', satLayer: null, satOn: false, err: '', st: 'load' };
function radarLoad() { return new Promise((ok, no) => { if (window.L) return ok(); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(l); const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
function radarShow(i) { if (!RD.layers.length) return; i = (i + RD.layers.length) % RD.layers.length; RD.layers.forEach((ly, k) => ly.setOpacity(k === i ? .72 : 0)); RD.i = i; const f = RD.frames[i], t = f ? new Date(f.time * 1000) : null, lb = document.getElementById('rd-t'), sl = document.getElementById('rd-s'); if (lb && t) lb.textContent = pad2(t.getHours()) + ':' + pad2(t.getMinutes()) + (i >= RD.nPast ? ' · dự báo' : ''); if (sl) sl.value = i; }
function radarUi() { const b = document.getElementById('rd-p'), s = document.getElementById('rd-sat'); if (b) b.textContent = RD.playing ? 'Tạm dừng' : 'Phát'; if (s) { s.classList.toggle('on', RD.satOn); s.hidden = !RD.satLayer; } }
async function radarInit() {
  clearInterval(RD.timer); RD.map = null; RD.layers = []; RD.frames = []; RD.satLayer = null; RD.satOn = false; const el = document.getElementById('radar-map'); if (!el) return;
  try { await radarLoad(); } catch (e) { el.innerHTML = '<div class="empty">Không tải được thư viện bản đồ.</div>'; return; }
  if (!document.getElementById('radar-map')) return;
  const map = L.map(el, { minZoom: 4, maxZoom: 9, zoomControl: true }).setView([16.2, 107.2], 5); RD.map = map;
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 9, attribution: '© OpenStreetMap · © CARTO · Radar: RainViewer' }).addTo(map);
  const pin = (la, lo, html, cls, id) => { const m = L.marker([la, lo], { icon: L.divIcon({ className: '', html: `<div class="${cls}">${html}</div>`, iconSize: [0, 0] }), keyboard: false }).addTo(map); if (id) m.on('click', () => { WXP.city = id; wxSave(); toast('Đã chọn ' + wxCity().n); }); };
  WX_CITIES.forEach(c => { const d = (WXP.data || {})[c.id]; if (d) pin(c.la, c.lo, r0(d.t) + '°', 'rdpill', c.id); });
  pin(16.5, 112.0, 'Quần đảo Hoàng Sa<br>(Việt Nam)', 'rdlbl'); pin(10.0, 113.8, 'Quần đảo Trường Sa<br>(Việt Nam)', 'rdlbl');
  try {
    const r = await fetch('https://api.rainviewer.com/public/weather-maps.json'); if (!r.ok) throw 0; const j = await r.json(); RD.host = j.host || 'https://tilecache.rainviewer.com';
    const past = ((j.radar || {}).past || []).slice(-8), now = ((j.radar || {}).nowcast || []).slice(0, 3); RD.frames = [...past, ...now]; RD.nPast = past.length;
    if (!RD.frames.length) throw 0;
    RD.layers = RD.frames.map(f => L.tileLayer(RD.host + f.path + '/256/{z}/{x}/{y}/2/1_1.png', { opacity: 0, maxNativeZoom: 7, maxZoom: 9, zIndex: 5 }).addTo(map));
    const sat = (((j.satellite || {}).infrared) || []).slice(-1)[0]; if (sat) RD.satLayer = L.tileLayer(RD.host + sat.path + '/256/{z}/{x}/{y}/0/0_0.png', { opacity: .55, maxNativeZoom: 6, maxZoom: 9, zIndex: 3 });
    const sl = document.getElementById('rd-s'); if (sl) { sl.max = RD.frames.length - 1; sl.disabled = false; } RD.st = 'ok'; radarShow(Math.max(0, RD.nPast - 1)); radarUi();
    RD.timer = setInterval(() => { if (!document.getElementById('radar-map')) return clearInterval(RD.timer); if (RD.playing) radarShow(RD.i + 1); }, 800);
  } catch (e) { RD.st = 'err'; const m = document.getElementById('rd-msg'); if (m) m.textContent = 'Không tải được dữ liệu radar. Cần có mạng, hoặc dịch vụ radar đang bận.'; }
}
function vRadar() {
  return `${head('Radar mưa và mây', '#/weather')}<div class="card wxcard"><div id="radar-map" class="radar-map" role="application" aria-label="Bản đồ radar mưa Việt Nam"></div>
  <div class="row mt"><button class="btn sm" id="rd-p" data-a="radarPlay">Tạm dừng</button><input id="rd-s" type="range" min="0" max="0" value="0" step="1" class="sp" aria-label="Thời điểm radar" disabled data-in="rdSlide"><b id="rd-t" style="min-width:92px;text-align:right">--:--</b></div>
  <div class="row mt"><button class="btn sm" id="rd-sat" data-a="radarSat" hidden>Mây vệ tinh</button><span class="sp"></span><span class="sub rdleg"><i></i> Nhẹ → Mưa to</span></div><div class="sub mt" id="rd-msg">Màu xanh là mưa nhẹ, vàng đỏ là mưa to. Phóng to bằng hai ngón tay. Radar có thể thưa ở vùng núi và ngoài khơi.</div></div>
  <div class="sub" style="text-align:center">Radar: RainViewer.com · Nền: OpenStreetMap, CARTO</div>`;
}

/* --- Trang thời tiết --- */
function vWeather() {
  wxFetch(); const c = wxCity(), w = (WXP.data || {})[c.id], adv = wxAdvice(w), wd = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T12:00:00').getDay()];
  const regions = [...new Set(WX_CITIES.map(x => x.r))];
  const cur = w ? `<div class="card"><div class="row"><div class="sp"><b style="font-size:18px">${esc(c.n)}</b><div class="sub">${esc(c.r)}</div></div>${wxIco(w.c, w.day, 56)}<div style="text-align:right"><b style="font-size:34px;letter-spacing:-.03em">${r0(w.t)}°</b><div class="sub">${esc(WX_DESC(w.c))}</div></div></div>
    <div class="grid2 mt"><div class="stat"><b>${r0(w.f)}°</b><span>Cảm giác như</span></div><div class="stat"><b>${r0(w.h)}%</b><span>Độ ẩm</span></div><div class="stat"><b>${r0(w.w)} km/h</b><span>Gió</span></div><div class="stat"><b>${r0((w.d[0] || {}).uv)}</b><span>Chỉ số UV hôm nay</span></div></div>
    ${adv ? `<div class="hub-adv wxadv ${adv[0]}">${esc(adv[1])}</div>` : ''}
    <div class="wxdays">${(w.d || []).map((x, i) => `<div><b>${i === 0 ? 'Nay' : wd(x.tm)}</b>${wxIco(x.c, 1, 30)}<span>${r0(x.hi)}°<em>${r0(x.lo)}°</em></span><small>${r0(x.p)}%</small></div>`).join('')}</div></div>` : `<div class="card">${WXP.loading ? 'Đang tải thời tiết...' : esc(WXP.err || 'Chưa có dữ liệu.')}</div>`;
  const list = regions.map(r => `<h2>${esc(r)}</h2><div class="card" style="padding:4px 16px">${WX_CITIES.filter(x => x.r === r).map(x => { const d = (WXP.data || {})[x.id]; return d ? `<button class="wxrow" data-a="wxPick" data-c="${x.id}"><span class="sp"><b>${esc(x.n)}</b><em>${esc(WX_DESC(d.c))}</em></span>${wxIco(d.c, d.day, 26)}<b class="wxt" style="color:${wxCol(d.t)}">${r0(d.t)}°</b></button>` : ''; }).join('')}</div>`).join('');
  return `${head('Thời tiết Việt Nam', '#/')}${cur}<div class="card wxcard">${WXP.data ? wxLayerTabs() : ''}${WXP.data ? wxMap() : '<div class="wxmap wxskel" aria-hidden="true"></div>'}${WXP.data ? wxChips() : ''}</div>${wxStatus()}<a class="btn pri block" href="#/radar" style="margin-bottom:10px">Radar mưa và mây trực tuyến</a>
  <div class="grid2"><button class="btn" data-a="wxRefresh">${WXP.loading ? 'Đang tải...' : 'Làm mới'}</button><button class="btn" data-a="wxLoc">Dùng vị trí của tôi</button></div>
  ${list}<div class="sub mt" style="text-align:center">Dữ liệu thời tiết: Open-Meteo.com. Bản đồ chỉ mang tính minh hoạ.${WXP.ts ? ' Cập nhật ' + pad2(new Date(WXP.ts).getHours()) + ':' + pad2(new Date(WXP.ts).getMinutes()) + '.' : ''}</div>`;
}
let CAL = null;
// Việc lặp lại: S.calRep = [{ id, t, r, d (ngày bắt đầu), done: { 'yyyy-mm-dd': 1 } }]. r: w tuần, m tháng, y năm, lm tháng âm, ly năm âm.
const REP_N = { w: 'Hằng tuần', m: 'Hằng tháng (dương)', y: 'Hằng năm (dương)', lm: 'Hằng tháng (âm lịch)', ly: 'Hằng năm (âm lịch, giỗ)' };
const kDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const lnLast = d => lunarOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)).d === 1;
function repOn(x, k) {
  if (k < x.d) return false; if (k === x.d) return true; const a = kDate(x.d), b = kDate(k);
  if (x.r === 'w') return a.getDay() === b.getDay();
  if (x.r === 'm' || x.r === 'y') { if (x.r === 'y' && a.getMonth() !== b.getMonth()) return false; const nd = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); return b.getDate() === Math.min(a.getDate(), nd); }
  const la = lunarOf(a), lb = lunarOf(b), day = lb.d === la.d || (la.d === 30 && lb.d === 29 && lnLast(b));
  return day && !lb.leap && (x.r === 'lm' || lb.m === la.m);
}
const calNotesOf = k => { try { return [...((S.calNotes && S.calNotes[k]) || []), ...(S.calRep || []).filter(x => repOn(x, k)).map(x => ({ id: x.id, t: x.t, done: !!(x.done && x.done[k]), r: x.r }))]; } catch (e) { return []; } };
const calSoon = (n, from = 0) => { const out = [], seen = new Set(), t = new Date(); for (let i = from; i <= n; i++) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i, 12), k = dk(d.getTime()); calNotesOf(k).forEach(x => { if (!x.done && !seen.has(x.id)) { seen.add(x.id); out.push({ ...x, k, days: i, ds: pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) }); } }); } return out; };
const inDays = n => n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : 'còn ' + n + ' ngày';
const calNotesHtml = k => { const l = calNotesOf(k), soon = calSoon(30, 1).slice(0, 8); return `<div class="card"><b>📝 Ghi chú, nhắc việc</b>${l.map(x => `<div class="item"><label class="sp" style="display:flex;gap:10px;align-items:center;${x.done ? 'opacity:.5;text-decoration:line-through' : ''}"><input type="checkbox" style="width:auto" ${x.done ? 'checked' : ''} data-a="calChk" data-d="${k}" data-id="${x.id}"><span>${esc(x.t)}${x.r ? `<small class="sub" style="display:block">🔁 ${REP_N[x.r]}</small>` : ''}</span></label><button class="btn sm" data-a="calIcs" data-d="${k}" data-id="${x.id}" aria-label="Đưa vào lịch điện thoại để có chuông">⏰</button><button class="x" data-a="calDel" data-d="${k}" data-id="${x.id}" aria-label="Xoá">✕</button></div>`).join('') || '<div class="sub">Chưa có ghi chú cho ngày này.</div>'}<input id="cn-t" class="mt" placeholder="Việc cần nhớ ngày này..." maxlength="120"><div class="row mt"><select id="cn-r" style="flex:1" aria-label="Lặp lại"><option value="">Không lặp lại</option>${Object.entries(REP_N).map(r => `<option value="${r[0]}">${r[1]}</option>`).join('')}</select><button class="btn pri" data-a="calAdd" data-d="${k}" style="flex:none">Thêm</button></div><div class="sub mt">App không tự kêu chuông. Muốn có chuông, bấm ⏰ để đưa việc đó vào lịch của điện thoại.</div></div>${soon.length ? `<div class="card"><b>📌 Sắp tới (30 ngày)</b>${soon.map(x => `<div class="item"><button class="sp" data-a="calGo" data-d="${x.k}" style="all:unset;cursor:pointer;flex:1">${x.r ? '🔁 ' : ''}${esc(x.t)}<small class="sub" style="display:block">${x.ds}</small></button><b>${inDays(x.days)}</b></div>`).join('')}</div>` : ''}`; };
const calEv = d => { const out = [], dd = d.getDate(), mm = d.getMonth() + 1, l = lunarOf(d); HUB_SOLAR.forEach(e => { if (e[0] === dd && e[1] === mm) out.push(e[2]); }); if (!l.leap) { const nm = HUB_LUNAR[l.d + '/' + l.m] || (l.d === 1 ? 'Mùng 1 tháng ' + l.m : l.d === 15 ? 'Rằm tháng ' + l.m : ''); if (nm) out.push(nm); } return out; };
function calDraw() {
  const { y, m } = CAL, first = new Date(y, m, 1, 12), pad = (first.getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate(), today = dk(Date.now());
  let cells = ''; for (let i = 0; i < pad; i++) cells += '<i></i>';
  for (let d = 1; d <= nd; d++) {
    const dt = new Date(y, m, d, 12), key = dk(dt.getTime()), l = lunarOf(dt), ev = calEv(dt).length, nn = calNotesOf(key).some(x => !x.done), sp = l.d === 1 || l.d === 15;
    cells += `<button class="calc ${key === today ? 'td' : ''} ${key === CAL.sel ? 'sel' : ''} ${dt.getDay() === 0 ? 'sun' : ''} ${ev ? 'ev' : ''} ${nn ? 'nt' : ''}" data-a="calDay" data-d="${key}" aria-label="${d}/${m + 1}, âm lịch ${l.d}/${l.m}"><b>${d}</b><small class="${sp ? 'sp1' : ''}">${l.d === 1 ? l.d + '/' + l.m : l.d}</small></button>`;
  }
  const [sy, sm, sd] = CAL.sel.split('-').map(Number), n = new Date(sy, sm - 1, sd, 12), l = lunarOf(n), cc = dayCC(n), mc = monthCC(l), hs = HD[cc.chi % 6], isT = CAL.sel === today, cur = hourChi(new Date().getHours()), evs = calEv(n);
  modal(`<div class="row"><h3 class="sp">Lịch tháng</h3><button class="btn sm" data-a="closeModal">Đóng</button></div>
  <div class="row mt"><button class="btn sm" data-a="calNav" data-n="-1" aria-label="Tháng trước">‹</button><b class="sp" style="text-align:center;font-size:17px">Tháng ${m + 1}/${y}</b><button class="btn sm" data-a="calNav" data-n="1" aria-label="Tháng sau">›</button></div>
  <div class="calg mt">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x, i) => `<span class="calh ${i === 6 ? 'sun' : ''}">${x}</span>`).join('')}${cells}</div>
  <div class="sub mt" style="text-align:center">Số lớn là dương lịch, số nhỏ bên dưới là ngày âm lịch (ngày 1 ghi kèm tháng).</div>
  <button class="btn sm block mt" data-a="calToday">Về hôm nay</button>
  <div class="card mt"><b style="font-size:18px">${hubWd[n.getDay()]}, ${sd}/${sm}/${sy}${isT ? ' (hôm nay)' : ''}</b><div class="sub">Âm lịch: ${l.d}/${l.m}${l.leap ? ' (nhuận)' : ''}/${l.y}</div>${evs.length ? `<div class="mt">${evs.map(e => `<span class="chip">${esc(e)}</span>`).join(' ')}</div>` : ''}
  <div class="grid2 mt"><div class="stat"><b>${CAN[cc.can]} ${CHI[cc.chi]}</b><span>Ngày</span></div><div class="stat"><b>${CAN[mc.can]} ${CHI[mc.chi]}</b><span>Tháng</span></div></div><div class="sub mt">Năm ${canChi(l.y)}</div></div>
  ${calNotesHtml(CAL.sel)}
  <div class="card"><b>Giờ hoàng đạo ${isT ? 'hôm nay' : 'ngày này'}</b><div class="hdgrid">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(h => `<div class="${hs.includes(h) ? 'hd' : ''} ${isT && h === cur ? 'cur' : ''}"><b>${CHI[h]}</b><span>${(h * 2 + 23) % 24}–${(h * 2 + 25) % 24}h</span></div>`).join('')}</div><div class="sub mt">Ô tô màu là giờ hoàng đạo theo ngày ${CHI[cc.chi]}. Thông tin mang tính tham khảo theo lịch truyền thống.</div></div>`);
}
const HA = {
  hubCal() { const n = new Date(); CAL = { y: n.getFullYear(), m: n.getMonth(), sel: dk(n.getTime()) }; calDraw(); },
  calNav(el) { const d = new Date(CAL.y, CAL.m + (+el.dataset.n), 1); CAL.y = d.getFullYear(); CAL.m = d.getMonth(); calDraw(); },
  calToday() { const n = new Date(); CAL = { y: n.getFullYear(), m: n.getMonth(), sel: dk(n.getTime()) }; calDraw(); },
  calAdd(el) { const t = ($('#cn-t').value || '').trim(), r = $('#cn-r').value, k = el.dataset.d; if (!t) return toast('Nhập nội dung ghi chú'); if (r) (S.calRep = S.calRep || []).push({ id: uid(), t, r, d: k, done: {} }); else { S.calNotes = S.calNotes || {}; (S.calNotes[k] = S.calNotes[k] || []).push({ id: uid(), t, done: false }); } save(); calDraw(); wxRe(); },
  calChk(el) { const k = el.dataset.d, id = el.dataset.id, x = ((S.calNotes || {})[k] || []).find(y => y.id === id), p = (S.calRep || []).find(y => y.id === id); if (x) x.done = !x.done; else if (p) { p.done = p.done || {}; if (p.done[k]) delete p.done[k]; else p.done[k] = 1; } else return; save(); calDraw(); wxRe(); },
  calDel(el) { const k = el.dataset.d, id = el.dataset.id, p = (S.calRep || []).find(y => y.id === id); if (p) { if (!confirm('Xoá "' + p.t + '" ở tất cả các lần lặp lại?')) return calDraw(); S.calRep = S.calRep.filter(y => y !== p); } else if (S.calNotes && S.calNotes[k]) { S.calNotes[k] = S.calNotes[k].filter(y => y.id !== id); if (!S.calNotes[k].length) delete S.calNotes[k]; } save(); calDraw(); wxRe(); },
  calGo(el) { const [y, m] = el.dataset.d.split('-').map(Number); CAL = { y, m: m - 1, sel: el.dataset.d }; calDraw(); },
  calIcs(el) {
    const k = el.dataset.d, x = calNotesOf(k).find(y => y.id === el.dataset.id); if (!x) return; const v = prompt('Giờ kêu chuông (vd 08:00)', '08:00'); if (v === null) return; const h = /^([01]?\d|2[0-3])[:h]([0-5]\d)$/.exec(v.trim()); if (!h) return toast('Giờ chưa đúng, ví dụ 08:00');
    const ks = [k], max = { m: 24, y: 10, lm: 24, ly: 10 }[x.r] || 1, rep = (S.calRep || []).find(y => y.id === x.id), d0 = kDate(k);
    if (rep && x.r !== 'w') for (let i = 1; i < 3700 && ks.length < max; i++) { const q = dk(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i, 12).getTime()); if (repOn(rep, q)) ks.push(q); }
    const tx = x.t.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/[\r\n]+/g, ' '), hh = pad2(+h[1]) + h[2] + '00', st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const ev = ks.map(q => ['BEGIN:VEVENT', 'UID:' + x.id + '-' + q + '@mygymhome', 'DTSTAMP:' + st, 'DTSTART:' + q.replace(/-/g, '') + 'T' + hh, 'DURATION:PT15M', ...(x.r === 'w' ? ['RRULE:FREQ=WEEKLY'] : []), 'SUMMARY:' + tx, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + tx, 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT'].join('\r\n')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//My Gym Home//VI\r\n' + ev + '\r\nEND:VCALENDAR\r\n'], { type: 'text/calendar' })); a.download = 'nhac-viec-' + k + '.ics'; a.click(); toast('Mở file vừa tải để thêm vào lịch điện thoại');
  },
  calDay(el) { CAL.sel = el.dataset.d; calDraw(); },
  wxLayer(el) { WXP.layer = el.dataset.l; wxSave(); rerender(); },
  radarPlay() { RD.playing = !RD.playing; radarUi(); },
  radarSat() { RD.satOn = !RD.satOn; if (RD.satLayer) { RD.satOn ? RD.satLayer.addTo(RD.map) : RD.map.removeLayer(RD.satLayer); } radarUi(); },
  radarSlide(el) { RD.playing = false; radarShow(+el.value); radarUi(); },
  wxPick(el) { WXP.city = el.dataset.c; wxSave(); rerender(); },
  wxRefresh() { WXP.tryTs = 0; wxFetch(true); },
  hubClock() { WXP.clock = WXP.clock === 'an' ? 'dg' : 'an'; wxSave(); rerender(); },
  hubCity() { modal(`<div class="row"><h3 class="sp">Chọn khu vực</h3><button class="btn sm" data-a="closeModal">Đóng</button></div><div class="mt">${wxCities().map(c => { const d = (WXP.data || {})[c.id]; return `<button class="wxrow" data-a="hubSet" data-c="${c.id}"><span class="sp"><b>${esc(c.n)}</b><em>${esc(c.r)}</em></span>${d ? wxIco(d.c, d.day, 24) + '<b class="wxt">' + r0(d.t) + '°</b>' : ''}</button>`; }).join('')}<button class="wxrow" data-a="wxLoc"><span class="sp"><b>Dùng vị trí của tôi</b><em>Cần cho phép định vị</em></span></button></div>`); },
  hubSet(el) { WXP.city = el.dataset.c; wxSave(); closeModal(); rerender(); },
  wxLoc() {
    if (!navigator.geolocation) return toast('Thiết bị không hỗ trợ định vị');
    navigator.geolocation.getCurrentPosition(p => { WXP.me = { la: +p.coords.latitude.toFixed(2), lo: +p.coords.longitude.toFixed(2) }; WXP.city = 'me'; WXP.tryTs = 0; wxSave(); closeModal(); toast('Đã lấy vị trí'); wxFetch(true); }, () => toast('Không lấy được vị trí. Hãy cho phép định vị cho trình duyệt.'), { timeout: 10000, maximumAge: 6e5 });
  }
};
