(() => {
  'use strict';

  // ---- Edit this list to add or rename categories ----
  const CATEGORIES = [
    { name: 'Hostel',    color: '#3b6fb6' },
    { name: 'Academics', color: '#7a4fd1' },
    { name: 'Outing',    color: '#e07a1f' },
    { name: 'Clothes',   color: '#d6457a' },
    { name: 'Food',      color: '#2e9b5f' },
    { name: 'Travel',    color: '#0e8fa3' },
    { name: 'Other',     color: '#7b8494' }
  ];

  const KEY = 'et_expenses_v2';
  const BUDGET_KEY = 'et_budget_v2';
  const $ = (id) => document.getElementById(id);
  const colorOf = (name) => (CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1]).color;
  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Local dates (not toISOString, which can shift the day in India's timezone)
  const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => dateStr(new Date());
  const thisMonth = () => today().slice(0, 7);
  const prettyDay = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };
  const prettyMonth = (s) => {
    const [y, m] = s.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  };

  // ---- Storage ----
  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) return JSON.parse(saved);
      // Migrate entries from the old version of this app (they had no dates)
      const old = JSON.parse(localStorage.getItem('expenses') || '[]');
      return old.map((o) => normalize({ date: today(), category: o.category, amount: o.amount, note: '' })).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
  let expenses = load();
  let budget = parseFloat(localStorage.getItem(BUDGET_KEY)) || 0;
  const view = { month: thisMonth(), cat: 'All', q: '' };
  let editingId = null;

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(expenses));
      localStorage.setItem(BUDGET_KEY, String(budget));
    } catch (e) {
      toast('Could not save. Is browser storage blocked?');
    }
  }

  // ---- Helpers ----
  function toDateStr(v) {
    if (v instanceof Date) {
      const d = new Date(v.getTime() + 12 * 3600 * 1000); // avoids Excel timezone off-by-one
      return dateStr(d);
    }
    const s = String(v || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); // dd/mm/yyyy
    return m ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : null;
  }
  function normalize(r) {
    const date = toDateStr(r.date);
    const amount = parseFloat(r.amount);
    if (!date || !(amount > 0)) return null;
    const found = CATEGORIES.find((c) => c.name.toLowerCase() === String(r.category || '').trim().toLowerCase());
    return { id: uid(), date, category: found ? found.name : 'Other', amount, note: String(r.note || '').trim().slice(0, 80) };
  }
  const sum = (list) => list.reduce((t, e) => t + e.amount, 0);
  const inMonth = (e) => !view.month || e.date.startsWith(view.month);
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---- Render ----
  function render() {
    const monthItems = expenses.filter(inMonth);
    const total = sum(monthItems);

    $('monthPicker').value = view.month;
    $('periodLabel').textContent = view.month ? `Spent in ${prettyMonth(view.month)}` : 'Spent, all time';
    $('total').textContent = money(total);
    $('statCount').textContent = monthItems.length;

    // average per day
    let avg = '–';
    if (view.month && monthItems.length) {
      const [y, m] = view.month.split('-').map(Number);
      const isNow = view.month === thisMonth();
      const days = isNow ? new Date().getDate() : new Date(y, m, 0).getDate();
      avg = '₹' + money(Math.round(total / days));
    }
    $('statAvg').textContent = avg;

    // category totals
    const byCat = CATEGORIES.map((c) => ({ ...c, total: sum(monthItems.filter((e) => e.category === c.name)) }));
    const top = [...byCat].sort((a, b) => b.total - a.total)[0];
    $('statTop').textContent = top && top.total > 0 ? top.name : '–';

    if (total) {
      let acc = 0;
      const stops = byCat.filter((c) => c.total > 0).map((c) => {
        const from = acc;
        acc += (c.total / total) * 100;
        return `${c.color} ${from}% ${acc}%`;
      });
      $('donut').style.background = `conic-gradient(${stops.join(',')})`;
      $('donut').hidden = false;
    } else {
      $('donut').hidden = true;
    }
    $('breakdown').innerHTML = byCat
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total)
      .map((c) => `<li><span class="dot" style="background:${c.color}"></span><span>${esc(c.name)}</span><span class="amt">₹${money(c.total)}</span><span class="pct">${Math.round((c.total / total) * 100)}%</span></li>`)
      .join('');

    // budget
    const meter = $('meter');
    if (view.month && budget > 0) {
      meter.hidden = false;
      meter.classList.toggle('over', total > budget);
      $('meterFill').style.width = Math.min(100, (total / budget) * 100) + '%';
      $('budgetText').textContent = total > budget
        ? `₹${money(total - budget)} over your budget`
        : `₹${money(budget - total)} left of ₹${money(budget)}`;
    } else {
      meter.hidden = true;
      $('budgetText').textContent = view.month ? '' : 'Pick a month to see your budget.';
    }
    if (document.activeElement !== $('budget')) $('budget').value = budget || '';
    $('budget').disabled = !view.month;


    // Monthly spending trend and actionable insights
    const selectedMonth = view.month || thisMonth();
    const [trendYear, trendMonth] = selectedMonth.split('-').map(Number);
    const monthTotals = Array.from({length:6},(_,i)=>{
      const d=new Date(trendYear,trendMonth-1-(5-i),1);
      const key=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
      return {key,label:d.toLocaleDateString('en-IN',{month:'short'}),total:sum(expenses.filter(e=>e.date.startsWith(key)))};
    });
    const maxMonth=Math.max(1,...monthTotals.map(m=>m.total));
    $('monthChart').innerHTML=monthTotals.map(m=>{
      const height=m.total?Math.max(4,m.total/maxMonth*100):3;
      return `<div class="month-bar-wrap"><span class="month-bar-value">${m.total?'₹'+money(m.total):'—'}</span><div class="month-bar${m.key===selectedMonth?' current':''}" style="height:${height}%"></div><span class="month-bar-label">${m.label}</span></div>`;
    }).join('');
    $('trendMeta').textContent=`Six months up to ${prettyMonth(selectedMonth)}`;
    const prev=monthTotals[4].total, current=sum(expenses.filter(e=>e.date.startsWith(selectedMonth)));
    const comparison=prev===0?(current?'New spending':'No previous-month data'):(current-prev>0?'+':'')+Math.round((current-prev)/prev*100)+'% vs last month';
    const daily={}; expenses.filter(e=>e.date.startsWith(selectedMonth)).forEach(e=>daily[e.date]=(daily[e.date]||0)+e.amount);
    const biggest=Object.entries(daily).sort((a,b)=>b[1]-a[1])[0];
    const daysInMonth=new Date(trendYear,trendMonth,0).getDate();
    const daysLeft=selectedMonth===thisMonth()?Math.max(1,daysInMonth-new Date().getDate()+1):1;
    const dailyLimit=budget>current?(budget-current)/daysLeft:0;
    $('trendInsights').innerHTML=`
      <div class="trend-insight"><b>${esc(comparison)}</b><span>Compared with previous month</span></div>
      <div class="trend-insight"><b>${biggest?'₹'+money(biggest[1]):'—'}</b><span>Highest-spend day${biggest?' · '+prettyDay(biggest[0]):''}</span></div>
      <div class="trend-insight"><b>${view.month&&budget>current?'₹'+money(dailyLimit):'—'}</b><span>Suggested daily limit to stay in budget</span></div>`;
    // Year-wise totals and month-by-month breakdown
    const availableYears = [...new Set([String(new Date().getFullYear()), ...expenses.map(e => e.date.slice(0,4))])].sort().reverse();
    const yearPicker = $('yearPicker');
    const previousYear = yearPicker.value;
    yearPicker.innerHTML = availableYears.map(y => `<option value="${y}">${y}</option>`).join('');
    const selectedYear = availableYears.includes(previousYear) ? previousYear : String(new Date().getFullYear());
    yearPicker.value = selectedYear;
    const yearItems = expenses.filter(e => e.date.startsWith(selectedYear + '-'));
    const yearTotal = sum(yearItems);
    const yearByCat = CATEGORIES.map(c => ({...c,total:sum(yearItems.filter(e=>e.category===c.name))})).sort((a,b)=>b.total-a.total);
    const annualAverage = yearTotal / 12;
    $('yearSummary').innerHTML = `
      <div class="year-stat"><b>₹${money(yearTotal)}</b><span>Total spent in ${selectedYear}</span></div>
      <div class="year-stat"><b>${yearItems.length}</b><span>Total transactions</span></div>
      <div class="year-stat"><b>${yearByCat[0]&&yearByCat[0].total?'₹'+money(yearByCat[0].total):'—'}</b><span>Top category: ${yearByCat[0]&&yearByCat[0].total?esc(yearByCat[0].name):'—'}</span></div>`;
    const annualMonths = Array.from({length:12},(_,i)=>{
      const key=selectedYear+'-'+pad(i+1);
      return {label:new Date(Number(selectedYear),i,1).toLocaleDateString('en-IN',{month:'short'}),total:sum(yearItems.filter(e=>e.date.startsWith(key)))};
    });
    const maxAnnualMonth=Math.max(1,...annualMonths.map(m=>m.total));
    $('yearChart').innerHTML=annualMonths.map(m=>{
      const height=m.total?Math.max(4,m.total/maxAnnualMonth*100):3;
      return `<div class="year-month"><span class="year-month-value">${m.total?'₹'+money(m.total):'—'}</span><div class="year-month-bar" style="height:${height}%"></div><span class="year-month-label">${m.label}</span></div>`;
    }).join('');



    // Monday-to-Sunday weekly spending breakdown
    const weekPicker = $('weekPicker');
    if (!weekPicker.value) weekPicker.value = today();
    const chosen = new Date(weekPicker.value + 'T12:00:00');
    const monday = new Date(chosen);
    monday.setDate(chosen.getDate() - ((chosen.getDay() + 6) % 7));
    const weekDays = Array.from({length:7},(_,i)=>{
      const d=new Date(monday); d.setDate(monday.getDate()+i);
      const key=dateStr(d);
      return {key,label:d.toLocaleDateString('en-IN',{weekday:'short'}),total:sum(expenses.filter(e=>e.date===key))};
    });
    const sunday = weekDays[6].key;
    const weekTotal = sum(weekDays);
    const prevStart = new Date(monday); prevStart.setDate(monday.getDate()-7);
    const prevKeys = Array.from({length:7},(_,i)=>{const d=new Date(prevStart);d.setDate(prevStart.getDate()+i);return dateStr(d);});
    const previousWeekTotal = sum(expenses.filter(e=>prevKeys.includes(e.date)));
    const weekChange = previousWeekTotal ? ((weekTotal-previousWeekTotal)/previousWeekTotal)*100 : null;
    $('weekRange').textContent = `${prettyDay(weekDays[0].key)} – ${prettyDay(sunday)}`;
    $('weekSummary').innerHTML = `
      <div class="week-stat"><b>₹${money(weekTotal)}</b><span>Total this week</span></div>
      <div class="week-stat"><b>${weekDays.filter(d=>d.total>0).length}/7</b><span>Days with spending</span></div>
      <div class="week-stat"><b>${weekChange===null?'—':(weekChange>0?'+':'')+Math.round(weekChange)+'%'}</b><span>Vs previous week</span></div>`;
    const maxWeek = Math.max(1,...weekDays.map(d=>d.total));
    $('weekChart').innerHTML = weekDays.map(d=>{
      const height=d.total?Math.max(3,d.total/maxWeek*100):0;
      return `<div class="week-day"><span class="week-value">${d.total?'₹'+money(d.total):'—'}</span><div class="week-track"><div class="week-bar" style="height:${height}%"></div></div><span class="week-label">${d.label}</span></div>`;
    }).join('');

    // chips
    $('chips').innerHTML = ['All', ...CATEGORIES.map((c) => c.name)]
      .map((n) => `<button type="button" class="chip" data-cat="${esc(n)}" aria-pressed="${view.cat === n}">${esc(n)}</button>`)
      .join('');

    // list grouped by day
    const q = view.q.trim().toLowerCase();
    const shown = monthItems.filter((e) =>
      (view.cat === 'All' || e.category === view.cat) &&
      (!q || [e.note, e.category, String(e.amount), e.date, prettyDay(e.date)].join(' ').toLowerCase().includes(q)));
    $('listMeta').textContent = shown.length ? `${shown.length} entries · ₹${money(sum(shown))}` : '';
    if (!shown.length) {
      $('list').innerHTML = `<p class="empty">${expenses.length ? 'No expenses match this view.' : 'No expenses yet. Add your first one on the left.'}</p>`;
      return;
    }
    const days = {};
    shown.forEach((e) => (days[e.date] = days[e.date] || []).push(e));
    $('list').innerHTML = Object.keys(days).sort().reverse().map((d) => `
      <div class="day">
        <div class="day-head"><span>${prettyDay(d)}</span><span class="amt">₹${money(sum(days[d]))}</span></div>
        ${days[d].map((e) => `
          <div class="row">
            <span class="dot" style="background:${colorOf(e.category)}"></span>
            <span class="what"><b>${esc(e.category)}</b>${e.note ? `<small>${esc(e.note)}</small>` : ''}</span>
            <span class="amt">₹${money(e.amount)}</span>
            <span class="acts">
              <button type="button" data-act="edit" data-id="${e.id}">Edit</button>
              <button type="button" data-act="del" data-id="${e.id}">Delete</button>
            </span>
          </div>`).join('')}
      </div>`).join('');
  }

  // ---- Form ----
  function resetForm() {
    editingId = null;
    $('expenseForm').reset();
    $('date').value = today();
    $('saveBtn').textContent = 'Add expense';
    $('cancelEdit').hidden = true;
    $('formTitle').textContent = 'Add expense';
  }
  $('category').innerHTML = CATEGORIES.map((c) => `<option>${esc(c.name)}</option>`).join('');

  $('expenseForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const item = normalize({ date: $('date').value, category: $('category').value, amount: $('amount').value, note: $('note').value });
    if (!item) { toast('Please enter a valid date and amount.'); return; }
    if (editingId) {
      const i = expenses.findIndex((e) => e.id === editingId);
      if (i > -1) expenses[i] = { ...item, id: editingId };
      toast('Expense updated');
    } else {
      expenses.push(item);
      toast('Expense added');
    }
    if (view.month && !item.date.startsWith(view.month)) view.month = item.date.slice(0, 7); // jump to the month you just added to
    save();
    resetForm();
    render();
  });
  $('cancelEdit').addEventListener('click', resetForm);

  $('list').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    const e = expenses.find((x) => x.id === btn.dataset.id);
    if (!e) return;
    if (btn.dataset.act === 'del') {
      if (confirm(`Delete ₹${money(e.amount)} (${e.category}) on ${prettyDay(e.date)}?`)) {
        expenses = expenses.filter((x) => x.id !== e.id);
        save(); render(); toast('Deleted');
      }
    } else {
      editingId = e.id;
      $('date').value = e.date; $('category').value = e.category; $('amount').value = e.amount; $('note').value = e.note;
      $('saveBtn').textContent = 'Save changes';
      $('cancelEdit').hidden = false;
      $('formTitle').textContent = 'Edit expense';
      $('amount').focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // ---- Filters / month ----
  $('chips').addEventListener('click', (ev) => {
    const b = ev.target.closest('.chip');
    if (b) { view.cat = b.dataset.cat; render(); }
  });
  $('search').addEventListener('input', (ev) => { view.q = ev.target.value; render(); });
  $('monthPicker').addEventListener('change', (ev) => { view.month = ev.target.value; render(); });
  $('yearPicker').addEventListener('change', () => render());
  $('weekPicker').addEventListener('change', () => render());
  $('allTime').addEventListener('click', () => { view.month = ''; render(); });
  function shiftMonth(delta) {
    const [y, m] = (view.month || thisMonth()).split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    view.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    render();
  }
  $('prevMonth').addEventListener('click', () => shiftMonth(-1));
  $('nextMonth').addEventListener('click', () => shiftMonth(1));
  $('budget').addEventListener('input', (ev) => { budget = Math.max(0, parseFloat(ev.target.value) || 0); save(); render(); });

  // ---- Export ----
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const sortedAsc = () => [...expenses].sort((a, b) => a.date.localeCompare(b.date));

  $('exportXlsx').addEventListener('click', () => {
    if (!expenses.length) { toast('Nothing to export yet.'); return; }
    if (typeof XLSX === 'undefined') { toast('Excel library did not load. Check your internet and refresh.'); return; }

    const rows = sortedAsc().map((e) => ({ Date: e.date, Category: e.category, Note: e.note, 'Amount (₹)': e.amount }));
    const wsAll = XLSX.utils.json_to_sheet(rows, { header: ['Date', 'Category', 'Note', 'Amount (₹)'] });
    wsAll['!cols'] = [{ wch: 12 }, { wch: 14 }, { wch: 36 }, { wch: 14 }];

    const catRows = CATEGORIES.map((c) => {
      const list = expenses.filter((e) => e.category === c.name);
      return { Category: c.name, Entries: list.length, 'Total (₹)': sum(list) };
    });
    catRows.push({ Category: 'TOTAL', Entries: expenses.length, 'Total (₹)': sum(expenses) });
    const wsCat = XLSX.utils.json_to_sheet(catRows);
    wsCat['!cols'] = [{ wch: 14 }, { wch: 10 }, { wch: 14 }];

    const months = [...new Set(expenses.map((e) => e.date.slice(0, 7)))].sort();
    const monthRows = months.map((m) => {
      const row = { Month: m };
      CATEGORIES.forEach((c) => { row[c.name] = sum(expenses.filter((e) => e.date.startsWith(m) && e.category === c.name)); });
      row['Total (₹)'] = sum(expenses.filter((e) => e.date.startsWith(m)));
      return row;
    });
    const wsMonth = XLSX.utils.json_to_sheet(monthRows);
    wsMonth['!cols'] = [{ wch: 10 }, ...CATEGORIES.map(() => ({ wch: 11 })), { wch: 12 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsAll, 'Expenses');
    XLSX.utils.book_append_sheet(wb, wsCat, 'By Category');
    XLSX.utils.book_append_sheet(wb, wsMonth, 'By Month');
    XLSX.writeFile(wb, `expenses-${today()}.xlsx`);
    toast('Excel file downloaded');
  });

  $('exportPdf').addEventListener('click', () => {
    if (!expenses.length) { toast('Nothing to put in a report yet.'); return; }
    toast('In the print window, choose "Save as PDF"');
    setTimeout(() => window.print(), 600);
  });

  $('exportJson').addEventListener('click', () => {
    if (!expenses.length) { toast('Nothing to back up yet.'); return; }
    download(new Blob([JSON.stringify({ expenses, budget }, null, 2)], { type: 'application/json' }), `expenses-backup-${today()}.json`);
  });

  // ---- Import ----
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async (ev) => {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try {
      let incoming = [];
      if (file.name.toLowerCase().endsWith('.json')) {
        const data = JSON.parse(await file.text());
        incoming = (Array.isArray(data) ? data : data.expenses || []).map(normalize);
        if (data.budget && !budget) budget = Number(data.budget) || 0;
      } else {
        if (typeof XLSX === 'undefined') { toast('Excel library did not load. Refresh and try again.'); return; }
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
        const ws = wb.Sheets['Expenses'] || wb.Sheets[wb.SheetNames[0]];
        incoming = XLSX.utils.sheet_to_json(ws, { defval: '' }).map((r) =>
          normalize({ date: r.Date, category: r.Category, note: r.Note, amount: r['Amount (₹)'] !== undefined ? r['Amount (₹)'] : r.Amount }));
      }
      incoming = incoming.filter(Boolean);
      const keyOf = (e) => [e.date, e.category, e.amount, e.note].join('|');
      const have = new Set(expenses.map(keyOf));
      const fresh = incoming.filter((e) => !have.has(keyOf(e)));
      expenses = expenses.concat(fresh);
      save(); render();
      toast(`Imported ${fresh.length} new, skipped ${incoming.length - fresh.length} duplicates`);
    } catch (e) {
      toast('Could not read that file.');
    }
  });

  $('clearAll').addEventListener('click', () => {
    if (!expenses.length) return;
    if (confirm('Delete ALL expenses? Export to Excel first if you want a copy. This cannot be undone.')) {
      expenses = [];
      save(); render(); toast('All data cleared');
    }
  });

  resetForm();
  render();
})();
