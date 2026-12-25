const loc = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['', ''], minus: '−'});
const f2 = loc.format(',.2f'), f1 = loc.format(',.1f'), f0 = loc.format(',.0f'), fs = loc.format('+,.0f');
const TAHUN = [2020, 2021, 2022, 2023, 2024, 2025], BATAS = 5;
const pick = {daerah: null, ubah: -7};
document.querySelectorAll('.pjw').forEach((e) => { e.style.setProperty('--mr', dash.colors[0]); });

function rows(id) { const g = dash.data(id); return g.status === 'ok' && g.data ? g.data : null; }
// Kosongkan gambar; kalau data gagal, tulis di tempatnya.
function start(el, ...ids) {
  const bad = ids.some((i) => dash.data(i).status === 'error');
  el.replaceChildren();
  if (bad) { el.textContent = 'Datanya gagal dimuat.'; return null; }
  const got = ids.map(rows);
  return got.every((g) => g && g.length) ? got : null;
}
function canvas(el, h, label) {
  const w = Math.max(240, el.clientWidth);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('height', h).attr('role', 'img').attr('aria-label', label);
  const tip = d3.select(el).append('div').attr('class', 'pj-tip').style('display', 'none');
  const show = (ev, text) => {
    tip.style('display', 'block').text(text);
    const b = el.getBoundingClientRect(), t = tip.node(), x = ev.clientX - b.left, y = ev.clientY - b.top;
    tip.style('left', Math.max(0, Math.min(x + 14, b.width - t.offsetWidth)) + 'px').style('top', Math.max(0, y - t.offsetHeight - 12) + 'px');
  };
  return {svg, w, show, hide: () => tip.style('display', 'none')};
}
function textWidth(svg, words, cls) {
  const t = svg.append('text').attr('class', cls || null); let m = 0;
  words.forEach((s) => { t.text(s); m = Math.max(m, t.node().getComputedTextLength()); });
  t.remove(); return Math.ceil(m);
}
function yGrid(svg, y, x0, x1, n) {
  y.ticks(n).forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', x0).attr('x2', x1).attr('y1', y(v)).attr('y2', y(v));
    svg.append('text').attr('x', x0 - 8).attr('y', y(v)).attr('dy', '.32em').attr('text-anchor', 'end').text(f0(v));
  });
}
dash.draw('n', (el) => {
  const r = rows(el.dataset.source); let row = null;
  if (r) row = el.dataset.where ? r.find((d) => { const [k, v] = el.dataset.where.split('='); return String(d[k]) === v; }) : r[+el.dataset.row || 0];
  const v = row ? row[el.dataset.field] : null;
  el.textContent = v == null ? '—' : (el.dataset.f === 's' ? fs : el.dataset.f === '0' ? f0 : el.dataset.f === '1' ? f1 : f2)(v);
});

function region() {
  if (pick.daerah) return pick.daerah;
  const r = rows('prediksi');
  return r && r.length ? [...r].sort((a, b) => b.tebak - a.tebak)[0].daerah : null;
}
function setRegion(d) { pick.daerah = d; ['pilihDaerah', 'kipas', 'kipasTeks', 'peluang'].forEach((n) => dash.draw(n)); }
dash.draw('pilihDaerah', (sel) => {
  sel.replaceChildren(...(rows('prediksi') || []).map((r) => new Option(r.daerah, r.daerah)));
  sel.value = region() || '';
  sel.onchange = () => setRegion(sel.value);
});

dash.draw('peluang', (el) => {
  const g = start(el, 'prediksi'); if (!g) return;
  const d = [...g[0]].sort((a, b) => b.peluang5 - a.peluang5 || b.tebak - a.tebak).slice(0, 10), rh = 31, h = d.length * rh, now = region();
  const {svg, w, show, hide} = canvas(el, h, 'Sepuluh daerah dengan peluang terbesar pengangguran 5% ke atas di 2026');
  const mL = textWidth(svg, d.map((r) => r.daerah), 'pj-ink') + 12, mR = textWidth(svg, ['100%'], 'pj-ink') + 8, x = d3.scaleLinear([0, 100], [mL, w - mR]);
  d.forEach((r, i) => {
    const y = i * rh, on = r.daerah === now;
    svg.append('text').attr('class', on ? 'pj-ink' : null).attr('x', 0).attr('y', y + rh / 2).attr('dy', '.32em').text(r.daerah);
    svg.append('rect').attr('x', mL).attr('y', y + 8).attr('width', x(100) - mL).attr('height', rh - 16).attr('rx', 7).style('fill', 'var(--mr-pale)');
    svg.append('rect').attr('x', mL).attr('y', y + 8).attr('width', Math.max(3, x(r.peluang5) - mL)).attr('height', rh - 16).attr('rx', 7).style('fill', r.peluang5 >= 50 ? 'var(--mr)' : 'var(--mr-soft)');
    svg.append('text').attr('class', 'pj-ink').attr('x', w).attr('y', y + rh / 2).attr('dy', '.32em').attr('text-anchor', 'end').text(f0(r.peluang5) + '%');
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('fill', 'transparent').style('cursor', 'pointer')
      .on('pointermove', (ev) => show(ev, `${r.daerah}\n2025: ${f2(r.t2025)}%\nTebakan 2026: ${f2(r.tebak)}%\nPeluang 5% ke atas: ${f0(r.peluang5)}%`)).on('pointerleave', hide).on('click', () => setRegion(r.daerah));
  });
});

dash.draw('kipas', (el) => {
  const g = start(el, 'prediksi'); if (!g) return;
  const r = g[0].find((d) => d.daerah === region()); if (!r) return;
  const h = 280, {svg, w, show, hide} = canvas(el, h, `Garis pengangguran ${r.daerah} 2020 sampai 2025 dan tebakan 2026`);
  const xs = [...TAHUN, 2026], x = d3.scalePoint(xs, [44, w - 34]), y = d3.scaleLinear([0, Math.max(BATAS, r.atas, d3.max(TAHUN, (t) => r['t' + t])) * 1.08], [h - 26, 18]).nice(5);
  yGrid(svg, y, 30, w - 6, 5);
  xs.forEach((t) => svg.append('text').attr('class', t === 2026 ? 'pj-ink' : null).attr('x', x(t)).attr('y', h - 6).attr('text-anchor', 'middle').text(t));
  svg.append('path').attr('d', `M${x(2025)},${y(r.t2025)}L${x(2026)},${y(r.atas)}V${y(r.bawah)}Z`).style('fill', 'var(--mr-soft)').attr('opacity', .7);
  const pts = TAHUN.map((t) => [x(t), y(r['t' + t])]);
  svg.append('path').attr('d', d3.line()(pts)).attr('fill', 'none').style('stroke', 'var(--mr)').attr('stroke-width', 2.500);
  svg.append('path').attr('d', d3.line()([[x(2025), y(r.t2025)], [x(2026), y(r.tebak)]])).attr('fill', 'none').style('stroke', 'var(--mr)').attr('stroke-width', 2.500).attr('stroke-dasharray', '5 4');
  pts.forEach((p) => svg.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', 4.500).style('fill', 'var(--mr)').style('stroke', 'var(--color-panel)').attr('stroke-width', 2));
  svg.append('circle').attr('cx', x(2026)).attr('cy', y(r.tebak)).attr('r', 5.500).style('fill', 'var(--color-panel)').style('stroke', 'var(--mr)').attr('stroke-width', 2.500);
  svg.append('text').attr('class', 'pj-ink').attr('x', x(2020)).attr('y', pts[0][1] - 11).attr('text-anchor', 'middle').text(f2(r.t2020));
  svg.append('text').attr('class', 'pj-ink').attr('x', x(2025)).attr('y', pts[5][1] - 11).attr('text-anchor', 'middle').text(f2(r.t2025));
  svg.append('text').attr('class', 'pj-ink').attr('x', x(2026)).attr('y', y(r.bawah) + 17).attr('text-anchor', 'middle').text(f2(r.tebak));
  svg.selectAll(null).data(xs).join('rect').attr('x', (t) => x(t) - x.step() / 2).attr('y', 0).attr('width', x.step()).attr('height', h).attr('fill', 'transparent')
    .on('pointermove', (ev, t) => show(ev, t === 2026 ? `2026 (tebakan)\n${f2(r.tebak)}%\nMungkin antara ${f2(r.bawah)}% dan ${f2(r.atas)}%` : `${t}\n${f2(r['t' + t])}%`)).on('pointerleave', hide);
});
dash.draw('kipasTeks', (el) => {
  const r = (rows('prediksi') || []).find((d) => d.daerah === region());
  el.textContent = r ? `${r.daerah} ditebak ${f2(r.tebak)}% di 2026, dengan rentang ${f2(r.bawah)}% sampai ${f2(r.atas)}%.` : '—';
});

// Simulasi
function simulasi() { return (rows('prediksi') || []).map((r) => ({daerah: r.daerah, dulu: r.t2025, v: r.t2025 * (1 + pick.ubah / 100)})); }
dash.draw('simJumlah', (el) => { const s = simulasi(); el.textContent = s.length ? s.filter((r) => r.v >= BATAS).length : '—'; });
dash.draw('simPersen', (el) => { el.textContent = fs(pick.ubah) + '%'; });
dash.draw('sim', (el) => {
  const g = start(el, 'prediksi'); if (!g) return;
  const d = simulasi().sort((a, b) => a.v - b.v), h = 190, {svg, w, show, hide} = canvas(el, h, 'Sebaran 38 daerah menurut hasil simulasi, dengan batas 5%');
  const x = d3.scaleLinear([0, 7.500], [14, w - 14]), R = Math.max(5, Math.min(8, w / 90)), base = h - 34;
  d3.range(0, 8).forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 18).attr('y2', base + 10);
    svg.append('text').attr('x', x(v)).attr('y', h - 6).attr('text-anchor', 'middle').text(v + '%');
  });
  svg.append('rect').attr('x', x(BATAS)).attr('y', 18).attr('width', w - x(BATAS)).attr('height', base - 8).style('fill', 'var(--mr-pale)');
  svg.append('line').attr('x1', x(BATAS)).attr('x2', x(BATAS)).attr('y1', 14).attr('y2', base + 10).style('stroke', 'var(--mr)').attr('stroke-width', 2);
  svg.append('text').attr('class', 'pj-ink').attr('x', x(BATAS) + 6).attr('y', 12).text('Batas 5%');
  const put = [];
  d.forEach((r) => {
    const cx = x(r.v); let cy = base;
    while (put.some((p) => Math.hypot(p[0] - cx, p[1] - cy) < R * 2 + 1)) cy -= 2;
    put.push([cx, cy]);
    svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', R).style('fill', r.v >= BATAS ? 'var(--mr)' : 'var(--ui-chart-muted)').style('stroke', 'var(--color-panel)').attr('stroke-width', 1.500)
      .on('pointermove', (ev) => show(ev, `${r.daerah}\n2025: ${f2(r.dulu)}%\nSimulasi: ${f2(r.v)}%`)).on('pointerleave', hide);
  });
});
document.querySelectorAll('#geser').forEach((s) => s.addEventListener('input', () => { pick.ubah = +s.value; ['simJumlah', 'simPersen', 'sim'].forEach((n) => dash.draw(n)); }));

dash.draw('tabel', (el) => {
  d3.select(el).selectAll('tr').data([...(rows('prediksi') || [])].sort((a, b) => b.tebak - a.tebak)).join('tr').selectAll('td')
    .data((r) => [r.daerah, f2(r.t2025), f2(r.tebak), f2(r.bawah), f2(r.atas), f2(r.peluang5), r.kelompok]).join('td').text((v) => v);
});

// Ujian model
dash.draw('adu', (el) => {
  const g = start(el, 'uji'); if (!g) return;
  const d = [...g[0]].sort((a, b) => a.rata - b.rata), rh = 48, h = d.length * rh;
  const {svg, w, show, hide} = canvas(el, h, 'Rata-rata meleset lima model');
  const x = d3.scaleLinear([0, d3.max(d, (r) => r.rata)], [0, w - 52]);
  d.forEach((r, i) => {
    const y = i * rh;
    svg.append('text').attr('class', i ? null : 'pj-ink').attr('x', 0).attr('y', y + 14).text(r.model + (i ? '' : ' (dipakai)'));
    svg.append('rect').attr('x', 0).attr('y', y + 21).attr('width', x(r.rata)).attr('height', 16).attr('rx', 5).style('fill', i ? 'var(--ui-chart-muted)' : 'var(--mr)');
    svg.append('text').attr('class', 'pj-ink').attr('x', x(r.rata) + 8).attr('y', y + 29).attr('dy', '.32em').text(f2(r.rata));
    svg.append('rect').attr('x', 0).attr('y', y).attr('width', w).attr('height', rh).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.model}\nMeleset 2023: ${f2(r.t2023)} poin\nMeleset 2024: ${f2(r.t2024)} poin\nMeleset 2025: ${f2(r.t2025)} poin`)).on('pointerleave', hide);
  });
});
dash.draw('prov', (el) => {
  const g = start(el, 'uji_prov'); if (!g) return;
  const d = g[0], rh = 56, h = d.length * rh + 24, {svg, w, show, hide} = canvas(el, h, 'Tebakan model dan angka asli provinsi, 2023 sampai 2026');
  const gapW = textWidth(svg, ['meleset 0,00'], 'pj-ink') + 10, x = d3.scaleLinear([3, 5.500], [52, w - gapW - 8]);
  [3, 3.500, 4, 4.500, 5, 5.500].forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', h - 22);
    if (v % 1 === 0) svg.append('text').attr('x', x(v)).attr('y', h - 6).attr('text-anchor', 'middle').text(f0(v));
  });
  d.forEach((r, i) => {
    const y = i * rh + rh / 2, m = Math.abs(r.tebak - r.asli);
    svg.append('text').attr('class', 'pj-ink').attr('x', 0).attr('y', y).attr('dy', '.32em').text(r.tahun);
    svg.append('line').attr('x1', x(r.tebak)).attr('x2', x(r.asli)).attr('y1', y).attr('y2', y).style('stroke', 'var(--mr-soft)').attr('stroke-width', 5);
    svg.append('circle').attr('cx', x(r.asli)).attr('cy', y).attr('r', 9).style('fill', 'var(--color-panel)').style('stroke', 'var(--gl)').attr('stroke-width', 2.500);
    svg.append('circle').attr('cx', x(r.tebak)).attr('cy', y).attr('r', 5).style('fill', 'var(--mr)');
    svg.append('text').attr('x', w).attr('y', y).attr('dy', '.32em').attr('text-anchor', 'end').text('meleset ' + f2(m));
    svg.append('rect').attr('x', 0).attr('y', i * rh).attr('width', w).attr('height', rh).attr('fill', 'transparent')
      .on('pointermove', (ev) => show(ev, `${r.tahun}\nTebakan: ${f2(r.tebak)}%\nAsli: ${f2(r.asli)}%`)).on('pointerleave', hide);
  });
});
dash.draw('titik', (el) => {
  const g = start(el, 'uji_2025'); if (!g) return;
  const d = g[0], h = 330, {svg, w, show, hide} = canvas(el, h, 'Titik tebakan dan angka asli 38 daerah untuk 2025');
  const x = d3.scaleLinear([1, 6], [38, w - 12]), y = d3.scaleLinear([1, 6], [h - 40, 10]);
  d3.range(1, 7).forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', 38).attr('x2', w - 12).attr('y1', y(v)).attr('y2', y(v));
    svg.append('text').attr('x', 28).attr('y', y(v)).attr('dy', '.32em').attr('text-anchor', 'end').text(v);
    svg.append('text').attr('x', x(v)).attr('y', h - 22).attr('text-anchor', 'middle').text(v);
  });
  svg.append('line').attr('x1', x(1)).attr('y1', y(1)).attr('x2', x(6)).attr('y2', y(6)).style('stroke', 'var(--gl)').attr('stroke-dasharray', '4 4');
  svg.append('text').attr('x', w - 12).attr('y', h - 4).attr('text-anchor', 'end').text('Tebakan →');
  svg.append('text').attr('x', 46).attr('y', 16).text('↑ Angka asli');
  const worst = [...d].sort((a, b) => Math.abs(b.asli - b.tebak) - Math.abs(a.asli - a.tebak)).slice(0, 2).map((r) => r.daerah);
  d.forEach((r) => svg.append('circle').attr('cx', x(r.tebak)).attr('cy', y(r.asli)).attr('r', 6).style('fill', 'var(--mr)').attr('fill-opacity', .75).style('stroke', 'var(--color-panel)')
    .on('pointermove', (ev) => show(ev, `${r.daerah}\nTebakan: ${f2(r.tebak)}%\nAsli: ${f2(r.asli)}%`)).on('pointerleave', hide));
  d.filter((r) => worst.includes(r.daerah)).forEach((r) => svg.append('text').attr('class', 'pj-ink').attr('x', x(r.tebak)).attr('y', y(r.asli) - 11).attr('text-anchor', 'middle').text(r.daerah));
});

// Kelompok daerah
const GAYA = {'Masih tinggi': [d3.symbolCircle, 'var(--mr)'], 'Turunnya pelan': [d3.symbolTriangle, 'var(--gl)'], 'Sudah rendah': [d3.symbolSquare, 'var(--mr-soft)']};
dash.draw('klaster', (el) => {
  const g = start(el, 'prediksi'); if (!g) return;
  const d = g[0], h = 400, {svg, w, show, hide} = canvas(el, h, 'Daerah menurut tingkat pengangguran 2025 dan perubahannya sejak 2020, dalam tiga kelompok');
  const x = d3.scaleLinear([1, 6], [48, w - 12]), y = d3.scaleLinear([-65, 25], [h - 42, 10]);
  [-60, -40, -20, 0, 20].forEach((v) => {
    svg.append('line').attr('class', 'pj-grid').attr('x1', 48).attr('x2', w - 12).attr('y1', y(v)).attr('y2', y(v));
    svg.append('text').attr('x', 40).attr('y', y(v)).attr('dy', '.32em').attr('text-anchor', 'end').text(v ? fs(v) + '%' : '0%');
  });
  d3.range(1, 7).forEach((v) => svg.append('text').attr('x', x(v)).attr('y', h - 24).attr('text-anchor', 'middle').text(v + '%'));
  svg.append('text').attr('x', w - 12).attr('y', h - 5).attr('text-anchor', 'end').text('Tingkat pengangguran 2025 →');
  svg.append('text').attr('x', 56).attr('y', 15).text('↑ Perubahan sejak 2020');
  d.forEach((r) => svg.append('path').attr('d', d3.symbol(GAYA[r.kelompok][0], 130)()).attr('transform', `translate(${x(r.t2025)},${y(r.ubah5)})`).style('fill', GAYA[r.kelompok][1]).style('stroke', 'var(--color-panel)').attr('stroke-width', 1.500)
    .on('pointermove', (ev) => show(ev, `${r.daerah}\n${r.kelompok}\n2025: ${f2(r.t2025)}%\nSejak 2020: ${fs(r.ubah5)}%`)).on('pointerleave', hide));
  ['Kab. Sidoarjo', 'Kab. Blitar', 'Kab. Pamekasan'].forEach((n) => {
    const r = d.find((q) => q.daerah === n);
    if (r) svg.append('text').attr('class', 'pj-ink').attr('x', x(r.t2025) + (n === 'Kab. Sidoarjo' ? -12 : 12)).attr('y', y(r.ubah5)).attr('dy', '.32em').attr('text-anchor', n === 'Kab. Sidoarjo' ? 'end' : 'start').text(n);
  });
});
dash.draw('anggota', (el) => {
  const d = (rows('prediksi') || []).filter((r) => r.kelompok === el.dataset.k).sort((a, b) => b.t2025 - a.t2025);
  el.textContent = d.length ? `${d.length} daerah: ${d.map((r) => r.daerah).join(', ')}` : '—';
});

// Pindah halaman lewat menu
const pages = [...document.querySelectorAll('.pj-page')];
function open(id, link) {
  if (!pages.some((p) => p.id === id)) return;
  pages.forEach((p) => { p.hidden = p.id !== id; });
  document.querySelectorAll('.pj-nav').forEach((b) => { if (b.dataset.page === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (link) dash.setLink(id);
  dash.runAll();
}
document.querySelectorAll('.pj-nav, .pj-go').forEach((b) => b.addEventListener('click', () => open(b.dataset.page, true)));
open(location.hash.slice(1), false);
let before = null;
window.addEventListener('beforeprint', () => { before = before || pages.map((p) => p.hidden); pages.forEach((p) => { p.hidden = false; }); dash.runAll(); });
window.addEventListener('afterprint', () => { if (before) pages.forEach((p, i) => { p.hidden = before[i]; }); before = null; });
