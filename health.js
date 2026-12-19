const KEY = 'healthTrackerV2';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => d.toLocaleDateString('en-CA');
const shift = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return iso(d); };
const num = v => parseFloat(v) || 0;
const r1 = n => Math.round(n * 10) / 10;
const ACT = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const MET = { Walking: 3.5, Running: 9.8, Cycling: 7.5, Swimming: 6, 'Strength training': 5, Yoga: 2.5, HIIT: 8 };
const TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const FOODS = [
  ['Apple (1 medium)', 95, .5, 25, .3, 4.4], ['Banana (1 medium)', 105, 1.3, 27, .4, 3.1], ['Orange (1 medium)', 62, 1.2, 15, .2, 3.1],
  ['Chicken breast (100g)', 165, 31, 0, 3.6, 0], ['Salmon (100g)', 208, 20, 0, 13, 0], ['Beef (100g)', 250, 26, 0, 17, 0],
  ['Egg (1 large)', 78, 6.3, .6, 5.3, 0], ['Greek yogurt (170g)', 100, 17, 6, 0, 0], ['Milk (1 cup)', 149, 8, 12, 8, 0],
  ['Cheese (28g)', 113, 7, .4, 9, 0], ['Brown rice (1 cup)', 216, 5, 45, 1.8, 3.5], ['White rice (1 cup)', 205, 4.3, 45, .4, .6],
  ['Pasta (1 cup cooked)', 221, 8, 43, 1.3, 2.5], ['Oatmeal (1 cup cooked)', 166, 6, 28, 3.6, 4], ['Whole wheat bread (1 slice)', 69, 3.6, 12, 1.1, 1.9],
  ['Roti / chapati (1 medium)', 104, 3, 18, 2.5, 2.7], ['Lentils / daal (1 cup cooked)', 230, 18, 40, .8, 15.6], ['Chickpeas (1 cup cooked)', 269, 14.5, 45, 4.2, 12.5],
  ['Chicken biryani (1 cup)', 290, 14, 38, 8, 1.5], ['Chai with milk & sugar (1 cup)', 90, 3, 12, 3, 0],
  ['Broccoli (1 cup)', 55, 3.7, 11, .6, 5.1], ['Spinach (1 cup)', 7, .9, 1, .1, .7], ['Carrot (1 medium)', 25, .6, 6, .1, 1.7],
  ['Potato (1 medium)', 161, 4.3, 37, .2, 4.7], ['Avocado (1 medium)', 240, 3, 12, 22, 10], ['Almonds (28g)', 164, 6, 6, 14, 3.5],
  ['Peanut butter (2 tbsp)', 188, 8, 6, 16, 2], ['Olive oil (1 tbsp)', 119, 0, 0, 13.5, 0], ['Tuna, canned (100g)', 116, 26, 0, 1, 0]
].map(([name, calories, protein, carbs, fat, fiber]) => ({ name, calories, protein, carbs, fat, fiber }));

class HealthTracker {
  constructor() {
    this.s = { meals: [], ex: [], water: {}, weights: [], custom: [], waterGoal: 2000, theme: 'light',
      profile: { sex: 'female', activity: 'light', goalType: 'maintain' }, sel: iso(new Date()) };
    this.editing = null;
    this.load();
    this.shell();
    this.bind();
    this.paint();
  }

  /* ---------- storage ---------- */
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d) Object.assign(this.s, d, { sel: iso(new Date()) });
      else { // migrate data from the first version
        const o = JSON.parse(localStorage.getItem('healthTrackerData') || 'null');
        if (o) {
          this.s.meals = (o.meals || []).map(m => ({ ...m, type: m.type || 'Snack' }));
          this.s.weights = (o.weightLog || []).map(w => ({ date: w.date, weight: w.weight }));
          if (o.dailyGoal && o.dailyGoal !== 2000) this.s.profile.custom = o.dailyGoal;
          this.s.water[iso(new Date())] = o.waterIntake || 0;
        }
      }
    } catch (e) { /* corrupted storage: start fresh */ }
    document.documentElement.dataset.theme = this.s.theme;
  }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); }
    catch (e) { this.toast('Could not save: storage is full or blocked', 'error'); }
  }
  toast(msg, type = '') {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast noprint ' + type; t.hidden = false;
    clearTimeout(this.tt); this.tt = setTimeout(() => t.hidden = true, 2500);
  }

  /* ---------- calculations ---------- */
  curWeight() {
    const w = [...this.s.weights].sort((a, b) => a.date < b.date ? -1 : 1);
    return w.length ? w[w.length - 1].weight : 0;
  }
  bmi() {
    const w = this.curWeight(), h = num(this.s.profile.height) / 100;
    if (!w || !h) return null;
    const v = w / (h * h);
    return { v: r1(v), label: v < 18.5 ? 'Underweight' : v < 25 ? 'Healthy range' : v < 30 ? 'Overweight' : 'Obese' };
  }
  targets() {
    const p = this.s.profile, w = this.curWeight();
    let cal = 2000, auto = false;
    if (p.age && p.height && w) { // Mifflin-St Jeor equation
      const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161);
      cal = Math.max(bmr * ACT[p.activity] + { lose: -500, maintain: 0, gain: 300 }[p.goalType], p.sex === 'male' ? 1500 : 1200);
      auto = true;
    }
    if (p.custom) cal = p.custom;
    cal = Math.round(cal);
    return { cal, auto, protein: Math.round(cal * .25 / 4), carbs: Math.round(cal * .5 / 4), fat: Math.round(cal * .25 / 9), fiber: Math.round(cal * 14 / 1000) };
  }
  day(d = this.s.sel) {
    const meals = this.s.meals.filter(m => m.date === d);
    const t = { cal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, meals };
    meals.forEach(m => { const q = m.quantity || 1; t.cal += m.calories * q; ['protein', 'carbs', 'fat', 'fiber'].forEach(k => t[k] += (m[k] || 0) * q); });
    t.burn = this.s.ex.filter(x => x.date === d).reduce((a, x) => a + x.kcal, 0);
    return t;
  }
  streak() {
    let d = iso(new Date()), n = 0;
    if (!this.s.meals.some(m => m.date === d)) d = shift(d, -1);
    while (this.s.meals.some(m => m.date === d)) { n++; d = shift(d, -1); }
    return n;
  }

  /* ---------- shell (rendered once so forms never get wiped) ---------- */
  shell() {
    $('#app').innerHTML = `<div class="wrap">
    <div class="top"><h1><i class="fas fa-heart-pulse"></i>Health & Nutrition Tracker</h1>
      <div class="nav noprint">
        <button class="icon" data-act="prev" title="Previous day"><i class="fas fa-chevron-left"></i></button>
        <input type="date" id="datePick" class="input" style="width:auto">
        <button class="icon" data-act="next" title="Next day"><i class="fas fa-chevron-right"></i></button>
        <button class="btn ghost sm" data-act="today">Today</button>
        <button class="icon" data-act="theme" title="Toggle dark mode"><i class="fas fa-circle-half-stroke"></i></button>
      </div></div>
    <div class="grid">
      <div class="col">
        <div class="card" id="summary"></div>
        <div class="card" id="macros"></div>
        <div class="card" id="water"></div>
        <div class="card" id="insights"></div>
      </div>
      <div class="col">
        <div class="card noprint"><h3><span><i class="fas fa-utensils"></i><span id="formTitle">Add food</span></span></h3>
          <div class="chips" id="recent"></div>
          <input id="foodSearch" class="input" placeholder="Search foods or your saved foods…" autocomplete="off">
          <div id="results"></div>
          <form id="mealForm" style="margin-top:12px">
            <div class="row"><div><label>Food name</label><input id="mName" class="input" required maxlength="60"></div>
              <div><label>Meal</label><select id="mType" class="input">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></div></div>
            <div class="row r3"><div><label>Calories</label><input id="mCal" type="number" min="0" step="1" class="input" required></div>
              <div><label>Servings</label><input id="mQty" type="number" min="0.1" step="0.5" value="1" class="input"></div>
              <div><label>Fiber (g)</label><input id="mFiber" type="number" min="0" step="0.1" class="input"></div></div>
            <div class="row r3"><div><label>Protein (g)</label><input id="mP" type="number" min="0" step="0.1" class="input"></div>
              <div><label>Carbs (g)</label><input id="mC" type="number" min="0" step="0.1" class="input"></div>
              <div><label>Fat (g)</label><input id="mF" type="number" min="0" step="0.1" class="input"></div></div>
            <div style="display:flex;gap:8px"><button class="btn full" id="mSubmit">Add food</button>
              <button type="button" class="btn ghost" data-act="cancel" id="mCancel" hidden>Cancel</button></div>
          </form></div>
        <div class="card"><h3><span><i class="fas fa-clipboard-list"></i>Food diary</span>
          <span class="noprint"><button class="btn ghost sm" data-act="copyYesterday">Copy yesterday</button></span></h3><div id="diary"></div></div>
      </div>
      <div class="col">
        <div class="card noprint"><h3><span><i class="fas fa-person-running"></i>Activity</span></h3>
          <form id="exForm"><div class="row r3"><div><label>Type</label><select id="eType" class="input">${Object.keys(MET).map(k => `<option>${k}</option>`).join('')}</select></div>
            <div><label>Minutes</label><input id="eMin" type="number" min="1" class="input" required></div>
            <div><label>&nbsp;</label><button class="btn full">Add</button></div></div></form>
          <div id="exList"></div></div>
        <div class="card"><h3><span><i class="fas fa-weight-scale"></i>Weight</span><span class="badge" id="bmi"></span></h3>
          <form id="wForm" class="noprint" style="display:flex;gap:8px;margin-bottom:10px"><input id="wIn" type="number" step="0.1" min="20" max="500" placeholder="Weight (kg) for selected day" class="input" required><button class="btn">Log</button></form>
          <div id="wChart"></div></div>
        <div class="card noprint"><h3><span><i class="fas fa-user-gear"></i>Profile & goals</span></h3>
          <form id="pForm"><div class="row r3"><div><label>Age</label><input id="pAge" type="number" min="14" max="100" class="input"></div>
            <div><label>Sex</label><select id="pSex" class="input"><option value="female">Female</option><option value="male">Male</option></select></div>
            <div><label>Height (cm)</label><input id="pH" type="number" min="100" max="250" class="input"></div></div>
            <div class="row"><div><label>Activity</label><select id="pAct" class="input"><option value="sedentary">Sedentary</option><option value="light">Light (1–3 days/wk)</option><option value="moderate">Moderate (3–5 days/wk)</option><option value="active">Very active</option></select></div>
              <div><label>Goal</label><select id="pGoal" class="input"><option value="lose">Lose weight</option><option value="maintain">Maintain</option><option value="gain">Gain weight</option></select></div></div>
            <div class="row"><div><label>Custom calorie goal (optional)</label><input id="pCal" type="number" min="800" class="input"></div>
              <div><label>Water goal (ml)</label><input id="pWater" type="number" min="500" step="250" class="input"></div></div>
            <button class="btn full">Save profile</button></form>
          <p class="muted" style="margin-top:8px">Estimates use the Mifflin-St Jeor formula and are not medical advice. For a specific health condition, talk to a doctor or dietitian.</p></div>
        <div class="card noprint"><h3><span><i class="fas fa-database"></i>Data</span></h3>
          <div style="display:grid;gap:8px;grid-template-columns:repeat(3,1fr)">
            <button class="btn ghost sm" data-act="export">Export</button>
            <button class="btn ghost sm" data-act="import">Import</button>
            <button class="btn ghost sm" data-act="print">Print</button></div>
          <input type="file" id="importIn" accept=".json" hidden></div>
      </div>
      <div class="card wide"><h3><span><i class="fas fa-chart-column"></i>Last 7 days</span><span class="muted">Click a bar to open that day</span></h3><div id="week"></div></div>
    </div></div>`;
  }

  /* ---------- painting ---------- */
  paint() {
    const d = this.day(), t = this.targets(), s = this.s;
    $('#datePick').value = s.sel;
    const net = d.cal - d.burn, left = t.cal - net, pct = Math.min(net / t.cal, 1), over = net > t.cal, C = 2 * Math.PI * 52;
    $('#summary').innerHTML = `<h3><span><i class="fas fa-fire"></i>Calories</span><span class="badge">${t.auto ? 'Goal from your profile' : 'Default goal'}</span></h3>
      <div class="ringbox"><svg class="ring" width="130" height="130" viewBox="0 0 130 130"><circle class="bg" cx="65" cy="65" r="52"/>
        <circle class="fg ${over ? 'over' : ''}" cx="65" cy="65" r="52" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(pct, 0))}"/></svg>
        <div><div class="big">${Math.abs(Math.round(left))}</div><div class="muted">${over ? 'kcal over goal' : 'kcal remaining'}</div></div></div>
      <div class="stats"><div><b>${t.cal}</b><span class="muted">Goal</span></div><div><b>${Math.round(d.cal)}</b><span class="muted">Eaten</span></div><div><b>${Math.round(d.burn)}</b><span class="muted">Burned</span></div></div>`;
    const mac = (n, v, g, c) => `<div class="mac"><div class="h"><span>${n}</span><b>${r1(v)} / ${g} g</b></div><div class="bar"><i style="width:${Math.min(v / g * 100, 100)}%;background:${c}"></i></div></div>`;
    $('#macros').innerHTML = `<h3><span><i class="fas fa-chart-pie"></i>Macros</span></h3>${mac('Protein', d.protein, t.protein, 'var(--red)')}${mac('Carbs', d.carbs, t.carbs, 'var(--blue)')}${mac('Fat', d.fat, t.fat, 'var(--amber)')}${mac('Fiber', d.fiber, t.fiber, 'var(--brand)')}`;
    const w = s.water[s.sel] || 0, n = Math.max(Math.ceil(s.waterGoal / 250), 1);
    $('#water').innerHTML = `<h3><span><i class="fas fa-droplet" style="color:var(--blue)"></i>Water</span><b>${w} / ${s.waterGoal} ml</b></h3>
      <div class="glasses">${Array.from({ length: n }, (_, i) => `<div class="glass ${i < w / 250 ? 'on' : ''}"></div>`).join('')}</div>
      <div class="noprint" style="display:flex;gap:8px"><button class="btn full" data-act="water+">+ 250 ml</button><button class="btn ghost" data-act="water-">−</button></div>`;
    this.paintInsights(d, t);
    this.paintDiary(d);
    $('#recent').innerHTML = [...new Map([...s.meals].reverse().map(m => [m.name, m])).values()].slice(0, 6).map(m => `<span class="chip" data-act="recent" data-name="${esc(m.name)}">${esc(m.name)}</span>`).join('');
    const ex = s.ex.filter(x => x.date === s.sel);
    $('#exList').innerHTML = ex.length ? ex.map(x => `<div class="item" style="border-color:var(--amber)"><div><div class="n">${esc(x.type)}</div><div class="m">${x.min} min · ${x.kcal} kcal</div></div><button class="icon noprint" data-act="delEx" data-id="${x.id}"><i class="fas fa-trash"></i></button></div>`).join('') : '<p class="muted">No activity logged for this day.</p>';
    const b = this.bmi(); $('#bmi').textContent = b ? `BMI ${b.v} · ${b.label}` : 'Add height to see BMI';
    this.paintWeight(); this.paintWeek(t);
    const p = s.profile;
    [['pAge', p.age], ['pSex', p.sex], ['pH', p.height], ['pAct', p.activity], ['pGoal', p.goalType], ['pCal', p.custom], ['pWater', s.waterGoal]].forEach(([id, v]) => { if (document.activeElement.id !== id) $('#' + id).value = v ?? ''; });
  }
  paintInsights(d, t) {
    const tips = [], st = this.streak(), h = new Date().getHours(), today = this.s.sel === iso(new Date());
    if (st >= 2) tips.push(`🔥 ${st}-day logging streak. Keep it going!`);
    if (!d.meals.length) tips.push('Nothing logged for this day yet. Add your first meal to get insights.');
    else {
      if (d.cal - d.burn > t.cal * 1.1) tips.push('⚠️ You are more than 10% over your calorie goal for this day.');
      if (d.protein < t.protein * .6 && (!today || h >= 15)) tips.push('Protein is on the low side. Eggs, yogurt, lentils or chicken can help.');
      if (d.fiber < t.fiber * .5 && (!today || h >= 18)) tips.push('Fiber is low. Add vegetables, fruit, oats or legumes.');
    }
    if ((this.s.water[this.s.sel] || 0) < this.s.waterGoal * .5 && (!today || h >= 14)) tips.push('💧 You are behind on water today.');
    if (!this.targets().auto) tips.push('Fill in your profile and log your weight to get a personalised calorie goal.');
    if (this.s.profile.goalType === 'lose' && this.targets().auto) tips.push('Goal includes a moderate deficit (about 500 kcal) with a safety floor. Gradual loss is easier to sustain.');
    $('#insights').innerHTML = `<h3><span><i class="fas fa-lightbulb"></i>Insights</span></h3>` + tips.map(x => `<div class="tip ${x.startsWith('⚠') ? 'warn' : ''}">${esc(x)}</div>`).join('');
  }
  paintDiary(d) {
    if (!d.meals.length) { $('#diary').innerHTML = '<p class="muted" style="text-align:center;padding:20px">No food logged for this day.</p>'; return; }
    $('#diary').innerHTML = TYPES.map(type => {
      const ms = d.meals.filter(m => m.type === type); if (!ms.length) return '';
      return `<div class="group"><div class="gh"><span>${type}</span><span>${Math.round(ms.reduce((a, m) => a + m.calories * (m.quantity || 1), 0))} kcal</span></div>` +
        ms.map(m => { const q = m.quantity || 1; return `<div class="item ${type}"><div><div class="n">${esc(m.name)}${q !== 1 ? ' × ' + q : ''}</div>
          <div class="m">${Math.round(m.calories * q)} kcal · P ${r1((m.protein || 0) * q)} · C ${r1((m.carbs || 0) * q)} · F ${r1((m.fat || 0) * q)}</div></div>
          <div class="noprint"><button class="icon" data-act="edit" data-id="${m.id}"><i class="fas fa-pen"></i></button><button class="icon" data-act="del" data-id="${m.id}"><i class="fas fa-trash"></i></button></div></div>`; }).join('') + '</div>';
    }).join('');
  }
  paintWeight() {
    const e = [...this.s.weights].sort((a, b) => a.date < b.date ? -1 : 1).slice(-14);
    if (e.length < 2) { $('#wChart').innerHTML = '<p class="muted" style="text-align:center">Log at least two weights to see your trend.</p>'; return; }
    const ws = e.map(x => x.weight), mn = Math.min(...ws) - .5, mx = Math.max(...ws) + .5, W = 300, H = 120;
    const pt = (x, i) => [10 + i * (W - 20) / (e.length - 1), 10 + (H - 30) * (1 - (x.weight - mn) / (mx - mn))];
    const pts = e.map(pt);
    $('#wChart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--violet)" stroke-width="2.5" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--violet)"/>${i === 0 || i === pts.length - 1 ? `<text x="${p[0]}" y="${p[1] - 8}" text-anchor="middle">${e[i].weight}</text>` : ''}`).join('')}
      <text x="10" y="${H - 4}">${e[0].date.slice(5)}</text><text x="${W - 10}" y="${H - 4}" text-anchor="end">${e[e.length - 1].date.slice(5)}</text></svg>
      <p class="muted">Change over this period: <b>${r1(ws[ws.length - 1] - ws[0]) > 0 ? '+' : ''}${r1(ws[ws.length - 1] - ws[0])} kg</b></p>`;
  }
  paintWeek(t) {
    const days = Array.from({ length: 7 }, (_, i) => shift(iso(new Date()), i - 6)), vals = days.map(d => this.day(d).cal), mx = Math.max(...vals, t.cal);
    $('#week').innerHTML = `<div class="week">${days.map((d, i) => `<div class="d ${d === this.s.sel ? 'sel' : ''} ${vals[i] > t.cal * 1.1 ? 'over' : ''}" data-act="goto" data-date="${d}"><b>${Math.round(vals[i]) || ''}</b><i style="height:${vals[i] / mx * 100}%"></i>${new Date(d + 'T00:00').toLocaleDateString('en-US', { weekday: 'short' })}</div>`).join('')}</div>
      <p class="muted" style="margin-top:8px">Daily goal: ${t.cal} kcal · 7-day average: ${Math.round(vals.reduce((a, b) => a + b, 0) / 7)} kcal</p>`;
  }

  /* ---------- actions ---------- */
  bind() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]'); if (!el) return;
      const a = el.dataset.act, id = Number(el.dataset.id), s = this.s;
      if (a === 'prev' || a === 'next') s.sel = shift(s.sel, a === 'next' ? 1 : -1);
      else if (a === 'today') s.sel = iso(new Date());
      else if (a === 'goto') s.sel = el.dataset.date;
      else if (a === 'theme') { s.theme = s.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = s.theme; }
      else if (a === 'water+') s.water[s.sel] = Math.min((s.water[s.sel] || 0) + 250, 6000);
      else if (a === 'water-') s.water[s.sel] = Math.max((s.water[s.sel] || 0) - 250, 0);
      else if (a === 'del') { s.meals = s.meals.filter(m => m.id !== id); this.toast('Food removed'); }
      else if (a === 'delEx') s.ex = s.ex.filter(x => x.id !== id);
      else if (a === 'edit') return this.edit(id);
      else if (a === 'cancel') return this.resetForm();
      else if (a === 'recent') return this.fill(this.findFood(el.dataset.name));
      else if (a === 'copyYesterday') {
        const y = this.s.meals.filter(m => m.date === shift(s.sel, -1));
        if (!y.length) return this.toast('Nothing logged on the previous day', 'error');
        y.forEach((m, i) => s.meals.push({ ...m, id: Date.now() + i, date: s.sel, timestamp: new Date().toISOString() }));
        this.toast(`Copied ${y.length} items`);
      }
      else if (a === 'export') return this.exportData();
      else if (a === 'import') return $('#importIn').click();
      else if (a === 'print') return window.print();
      this.save(); this.paint();
    });
    $('#datePick').addEventListener('change', e => { if (e.target.value) { this.s.sel = e.target.value; this.save(); this.paint(); } });
    $('#foodSearch').addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      const all = [...this.s.custom, ...FOODS].filter(f => q && f.name.toLowerCase().includes(q)).slice(0, 6);
      $('#results').innerHTML = all.map(f => `<div class="res" data-name="${esc(f.name)}"><span>${esc(f.name)}</span><span class="muted">${f.calories} kcal</span></div>`).join('');
    });
    $('#results').addEventListener('click', e => { const r = e.target.closest('.res'); if (r) { this.fill(this.findFood(r.dataset.name)); $('#results').innerHTML = ''; $('#foodSearch').value = ''; } });
    $('#mealForm').addEventListener('submit', e => { e.preventDefault(); this.submitMeal(); });
    $('#exForm').addEventListener('submit', e => {
      e.preventDefault(); const type = $('#eType').value, min = num($('#eMin').value), w = this.curWeight() || 70;
      this.s.ex.push({ id: Date.now(), date: this.s.sel, type, min, kcal: Math.round(MET[type] * w * min / 60) });
      $('#eMin').value = ''; this.save(); this.paint();
    });
    $('#wForm').addEventListener('submit', e => {
      e.preventDefault(); const v = num($('#wIn').value); if (v < 20 || v > 500) return this.toast('Enter a valid weight in kg', 'error');
      this.s.weights = this.s.weights.filter(w => w.date !== this.s.sel).concat({ date: this.s.sel, weight: r1(v) });
      $('#wIn').value = ''; this.save(); this.paint(); this.toast('Weight logged');
    });
    $('#pForm').addEventListener('submit', e => {
      e.preventDefault(); const p = this.s.profile;
      Object.assign(p, { age: num($('#pAge').value) || undefined, sex: $('#pSex').value, height: num($('#pH').value) || undefined, activity: $('#pAct').value, goalType: $('#pGoal').value, custom: num($('#pCal').value) || undefined });
      this.s.waterGoal = Math.max(num($('#pWater').value) || 2000, 500);
      this.save(); this.paint(); this.toast('Profile saved');
    });
    $('#importIn').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return; const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(r.result); if (!Array.isArray(d.meals)) throw 0;
          Object.assign(this.s, d, { sel: iso(new Date()) }); this.save(); this.paint(); this.toast('Data imported');
        } catch (x) { this.toast('Invalid backup file', 'error'); }
      };
      r.readAsText(f); e.target.value = '';
    });
  }
  findFood(name) { return [...this.s.custom, ...FOODS, ...this.s.meals].find(f => f.name === name); }
  fill(f) {
    if (!f) return;
    $('#mName').value = f.name; $('#mCal').value = f.calories; $('#mP').value = f.protein || ''; $('#mC').value = f.carbs || '';
    $('#mF').value = f.fat || ''; $('#mFiber').value = f.fiber || ''; $('#mQty').value = 1;
  }
  submitMeal() {
    const m = { name: $('#mName').value.trim(), type: $('#mType').value, calories: num($('#mCal').value), quantity: num($('#mQty').value) || 1,
      protein: num($('#mP').value), carbs: num($('#mC').value), fat: num($('#mF').value), fiber: num($('#mFiber').value) };
    if (!m.name || m.calories <= 0) return this.toast('Enter a name and calories', 'error');
    if (this.editing) {
      const i = this.s.meals.findIndex(x => x.id === this.editing);
      if (i > -1) this.s.meals[i] = { ...this.s.meals[i], ...m };
      this.toast('Food updated');
    } else {
      this.s.meals.push({ ...m, id: Date.now(), date: this.s.sel, timestamp: new Date().toISOString() });
      if (!this.findFood(m.name) || !FOODS.some(f => f.name === m.name)) {
        const { name, calories, protein, carbs, fat, fiber } = m;
        this.s.custom = [{ name, calories, protein, carbs, fat, fiber }, ...this.s.custom.filter(c => c.name !== name)].slice(0, 50);
      }
      this.toast('Food added');
    }
    this.resetForm(); this.save(); this.paint();
  }
  edit(id) {
    const m = this.s.meals.find(x => x.id === id); if (!m) return;
    this.editing = id; this.fill(m); $('#mType').value = m.type; $('#mQty').value = m.quantity || 1;
    $('#formTitle').textContent = 'Edit food'; $('#mSubmit').textContent = 'Update food'; $('#mCancel').hidden = false;
    $('#mealForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  resetForm() {
    this.editing = null; $('#mealForm').reset(); $('#mQty').value = 1;
    $('#formTitle').textContent = 'Add food'; $('#mSubmit').textContent = 'Add food'; $('#mCancel').hidden = true;
  }
  exportData() {
    const blob = new Blob([JSON.stringify({ ...this.s, exportDate: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `health-tracker-${iso(new Date())}.json` });
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
  }
}

new HealthTracker();
