// Pembantu kecil: menyimpan data, menghitung nilai turunan, dan menggambar ulang grafik.
// Datanya dari data/data.js, yang dibuat oleh scripts/model.py.
const dash = (() => {
  const calcs = {}, draws = {};
  let ready = false;
  const read = (id) => (calcs[id] ? calcs[id].fn(...calcs[id].inputs.map(read)) : window.DATA[id]);
  const run = (name) => document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
    if (!el.closest('[hidden]')) draws[name](el); // halaman yang tertutup digambar saat dibuka
  });
  const runAll = () => { if (ready) Object.keys(draws).forEach(run); };
  document.addEventListener('DOMContentLoaded', () => {
    ready = true;
    runAll();
    let width = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== width) { width = window.innerWidth; requestAnimationFrame(runAll); } });
  });
  return {
    colors: ['var(--chart-1)'],
    calc: (id, def) => { calcs[id] = def; },
    data: (id) => { const data = read(id); return {status: data == null ? 'error' : 'ok', data}; },
    draw: (name, fn) => { if (fn) draws[name] = fn; else if (ready) run(name); },
    setLink: (id) => history.replaceState(null, '', '#' + id),
    runAll
  };
})();
