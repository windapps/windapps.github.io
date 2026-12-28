(() => {
  const DAY = 86400000;
  const STORAGE_KEY = 'mileday-safak';

  const todayUtc = () => {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  };
  const formatDate = (locale, time) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(time);
  const unitFor = (locale, units, days) =>
    units[new Intl.PluralRules(locale).select(days)] || units.other;

  function nextDate({ dates, rule }, today) {
    if (dates) return dates.split(',').map((d) => Date.parse(d)).find((t) => t >= today);
    const year = new Date(today).getUTCFullYear();
    const current = Date.parse(`${year}-${rule}`);
    return current >= today ? current : Date.parse(`${year + 1}-${rule}`);
  }

  function renderCounter(el) {
    const { locale, today: todayText, past, counter } = el.dataset;
    const units = JSON.parse(el.dataset.units);
    const today = todayUtc();
    const next = nextDate(el.dataset, today);
    const days = next === undefined ? null : Math.round((next - today) / DAY);
    const unit = days === null ? past : days === 0 ? todayText : unitFor(locale, units, days);
    if (counter === 'compact') {
      el.textContent = days ? `${days} ${unit}` : unit;
      return;
    }
    el.querySelector('.counter-number').textContent = days || '';
    el.querySelector('.counter-unit').textContent = unit;
    el.querySelector('.counter-date').textContent = days === null ? '' : formatDate(locale, next);
  }

  function addMonths(time, months) {
    const date = new Date(time);
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + months);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(day, lastDay));
    return date.getTime();
  }

  function renderMilitary(form) {
    const text = JSON.parse(form.dataset.text);
    const units = JSON.parse(form.dataset.units);
    const { locale } = form.dataset;
    const result = document.getElementById('military-result');
    const [number, unit, date, progress] = ['number', 'unit', 'date', 'progress']
      .map((name) => result.querySelector(`.counter-${name}`));
    const start = Date.parse(form.elements.start.value);
    if (Number.isNaN(start)) {
      number.textContent = '';
      unit.textContent = text.empty;
      date.textContent = '';
      progress.hidden = true;
      return;
    }
    const extra = Math.max(0, Math.trunc(Number(form.elements.extra.value)) || 0);
    const end = addMonths(start, Number(form.elements.months.value)) + extra * DAY;
    const today = todayUtc();
    const days = Math.round((end - today) / DAY);
    const percent = Math.min(100, Math.max(0, Math.floor(((today - start) / (end - start)) * 100)));
    number.textContent = days > 0 ? days : '';
    unit.textContent = days > 0 ? unitFor(locale, units, days) : text.done;
    date.textContent = `${text.discharge} ${formatDate(locale, end)} · %${percent} ${text.progress}`;
    progress.hidden = false;
    progress.value = percent;
  }

  const form = document.querySelector('[data-military]');
  const render = () => {
    document.querySelectorAll('[data-counter]').forEach(renderCounter);
    if (form) renderMilitary(form);
  };

  if (form) {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      Object.entries(saved).forEach(([name, value]) => {
        if (form.elements[name]) form.elements[name].value = value;
      });
    } catch { /* depolama kapalıysa form boş açılır */ }
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('input', () => {
      renderMilitary(form);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(new FormData(form))));
      } catch { /* depolama kapalıysa kaydetmeden devam edilir */ }
    });
  }

  render();
  setInterval(render, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
