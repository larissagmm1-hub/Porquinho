/* Porquinho — controle financeiro pessoal
   Todos os dados ficam salvos no próprio aparelho (localStorage). */
'use strict';

const KEY = 'porquinho.v1';
// HOSTED = aberto como artefato no claude.ai: dados salvos na conta (db), sem service worker
const HOSTED = typeof window.claude === 'object' && window.claude !== null && typeof window.claude.use === 'function';
const START = '2027-01';
const PAL = ['#ff6da2', '#738fbd', '#cc8eb1', '#7fc8b0', '#f6a86b', '#bbaee3', '#97cbfb', '#db88a4', '#f2c14e', '#a8c3d4', '#e86f9a', '#5c7fb5'];
const NOCAT = { id: null, name: 'Sem categoria', emoji: '🏷️', color: '#d7cfdc' };
const PAYS = { pix: 'PIX', debito: 'Débito', credito: 'Crédito' };
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MON3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEK = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const EMOJIS = ['🏷️', '🍽️', '🍔', '🛵', '☕', '🛒', '👗', '👠', '💄', '💅', '💇‍♀️', '🎁', '💘', '💊', '🩺', '🚗', '🚌', '✈️', '🏖️', '📚', '🩻', '🎬', '🎉', '🍹', '🏋️‍♀️', '🐶', '🏠', '📱', '☁️', '🎮', '🌸', '✨'];
const GUESS = [
  [/roupa|look|vestu/, '👗'], [/sapato|tenis|tênis/, '👠'], [/presente|gift/, '🎁'], [/farm[aá]c|rem[eé]dio/, '💊'],
  [/sa[uú]de|m[eé]dic|consulta/, '🩺'], [/beleza|make|maquia|skin/, '💄'], [/unha|manicure/, '💅'], [/cabel|sal[aã]o/, '💇‍♀️'],
  [/viag|passagem|hotel/, '✈️'], [/delivery|ifood|rappi/, '🛵'], [/almo|janta|comida|restaur|alimenta/, '🍽️'],
  [/lanche|burger|hamb/, '🍔'], [/caf[eé]/, '☕'], [/mercado|supermerc/, '🛒'], [/uber|99|transporte|carro|gasolina|[ôo]nibus/, '🚗'],
  [/estud|livro|faculdade|curso|xerox|apostila/, '📚'], [/cinema|filme|streaming/, '🎬'], [/festa|role|rolê|balada/, '🎉'],
  [/bar|drink|bebida/, '🍹'], [/academia|treino|gym/, '🏋️‍♀️'], [/pet|cachorro|gato/, '🐶'], [/casa/, '🏠'],
  [/celular|apple|icloud|assinatura/, '☁️'], [/jogo|game/, '🎮'], [/hugo|namor|amor|date/, '💘'], [/lazer/, '🌸']
];

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
function todayISO() {
  try { const t = localStorage.getItem('porquinho.debugToday'); if (t) return t; } catch (_) { }
  const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const ymOf = iso => iso.slice(0, 7);
const dayOf = iso => Number(iso.slice(8, 10));
function addMonths(ym, n) { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${pad(m)}`; }
const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const dateIn = (ym, day) => `${ym}-${pad(Math.min(day, daysIn(ym)))}`;
const fmtDate = iso => iso ? iso.split('-').reverse().join('/') : '';
const fmtShort = iso => `${pad(dayOf(iso))}/${iso.slice(5, 7)}`;
const monthLabel = ym => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const monthShort = ym => { const [y, m] = ym.split('-').map(Number); return `${MON3[m - 1]}/${String(y).slice(2)}`; };
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brlPlain = c => (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function parseMoney(str) {
  let s = String(str || '').replace(/[R$\s]/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  if (!isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
function dayLabel(iso) {
  const t = todayISO();
  const y = new Date(t + 'T12:00'); y.setDate(y.getDate() - 1);
  const yi = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`;
  const d = new Date(iso + 'T12:00');
  const base = `${WEEK[d.getDay()]}, ${dayOf(iso)} de ${MONTHS[d.getMonth()]}`;
  if (iso === t) return 'Hoje · ' + base;
  if (iso === yi) return 'Ontem · ' + base;
  return base;
}

/* ---------- estado ---------- */
let S = null;
const DEFAULT_INST = [{ id: 'itau', name: 'Banco Itaú', emoji: '🧡', color: '#ff8a3d' }, { id: 'xp', name: 'XP Investimentos', emoji: '🖤', color: '#5c4a6b' }];
function defaultState(name, initial) {
  return {
    v: 1,
    settings: { name: name || '', startMonth: START, initialBalance: initial || 0, closingDay: 9, dueDay: 17, lastPay: 'pix', lastBackup: null, hideBalance: false, notif: null, createdAt: todayISO() },
    categories: [],
    transactions: [],
    recurring: [
      { id: 'mesada', kind: 'income', name: 'Mesada', emoji: '💖', amount: 35000, day: 15, mode: 'confirm', payment: null, categoryId: null, active: true, startMonth: START, skipped: [] },
      { id: 'icloud', kind: 'expense', name: 'iCloud+', emoji: '☁️', amount: 3300, day: 14, mode: 'auto', payment: 'credito', categoryId: null, active: true, startMonth: START, skipped: [] }
    ],
    invoices: {},
    investments: [], institutions: DEFAULT_INST.map(x => ({ ...x })), portfolio: {}
  };
}
// garante os campos novos em dados antigos (sem apagar nada)
function ensureShape(st) {
  if (!st) return st;
  st.investments = Array.isArray(st.investments) ? st.investments : [];
  st.institutions = Array.isArray(st.institutions) && st.institutions.length ? st.institutions : DEFAULT_INST.map(x => ({ ...x }));
  st.portfolio = st.portfolio && typeof st.portfolio === 'object' ? st.portfolio : {};
  return st;
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return ensureShape(s); } catch (_) { } return null; }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { if (!HOSTED) toast('Não consegui salvar 😢 Faça um backup.'); }
  if (HOSTED) scheduleFlush();
}
const cat = id => S.categories.find(c => c.id === id) || NOCAT;
const recById = id => S.recurring.find(r => r.id === id);
// gasto fixo sem categoria aparece nos gráficos com o próprio nome (ex.: ☁️ iCloud+)
function catKey(k) {
  if (k === '_none') return NOCAT;
  if (k.startsWith('rec:')) { const r = recById(k.slice(4)); return r ? { id: k, name: r.name, emoji: r.emoji || '🔁', color: '#bbaee3' } : NOCAT; }
  return cat(k);
}

/* ---------- recorrências ---------- */
function runRecurring() {
  const today = todayISO(); const cur = ymOf(today); let changed = false;
  for (const r of S.recurring) {
    if (!r.active || r.mode !== 'auto') continue;
    for (let m = r.startMonth; m <= cur; m = addMonths(m, 1)) {
      if ((r.skipped || []).includes(m)) continue;
      const d = dateIn(m, r.day);
      if (d > today) continue;
      if (S.transactions.some(t => t.recurringId === r.id && t.recurringMonth === m)) continue;
      // já lançado à mão? (mesmo valor e nome parecido no mesmo mês) -> só vincula, não duplica
      const type = r.kind === 'income' ? 'income' : 'expense';
      const manual = S.transactions.find(t => !t.recurringId && t.type === type && ymOf(t.date) === m && t.amount === r.amount &&
        (norm(t.description).includes(norm(r.name)) || norm(r.name).includes(norm(t.description))));
      if (manual) { manual.recurringId = r.id; manual.recurringMonth = m; manual.fixed = true; changed = true; continue; }
      S.transactions.push({
        id: `rec-${r.id}-${m}`, type, amount: r.amount, date: d, description: r.name, categoryId: r.categoryId || null,
        payment: type === 'expense' ? (r.payment || 'pix') : null, status: 'pago', fixed: true,
        recurringId: r.id, recurringMonth: m, auto: true, createdAt: today
      });
      changed = true;
    }
  }
  if (changed) save();
}
// recorrências "com confirmação" ainda não confirmadas no mês m
function predicted(m) {
  return S.recurring.filter(r => r.active && r.mode === 'confirm' && m >= r.startMonth && !(r.skipped || []).includes(m) &&
    !S.transactions.some(t => t.recurringId === r.id && t.recurringMonth === m))
    .map(r => ({ r, m, date: dateIn(m, r.day) }));
}
// gastos automáticos que ainda vão cair neste mês
function upcomingAuto(m) {
  const today = todayISO();
  return S.recurring.filter(r => r.active && r.mode === 'auto' && r.kind === 'expense' && m >= r.startMonth && !(r.skipped || []).includes(m) &&
    dateIn(m, r.day) > today && !S.transactions.some(t => t.recurringId === r.id && t.recurringMonth === m))
    .map(r => ({ r, m, date: dateIn(m, r.day) }));
}

/* ---------- cálculos ---------- */
// parcela de compra parcelada com data no futuro: ainda não saiu do saldo (fica como comprometida)
const isFutureParcel = t => !!t.inst && t.date > todayISO();
const realized = t => t.status !== 'pendente' && !isFutureParcel(t);
function balance() {
  let b = S.settings.initialBalance || 0;
  for (const t of S.transactions) if (realized(t)) b += t.type === 'income' ? t.amount : -t.amount;
  for (const i of S.investments) b -= i.amount; // dinheiro transferido para investimento sai do saldo
  return b;
}
function committed() {
  const cur = ymOf(todayISO());
  let c = 0;
  for (const t of S.transactions) if (t.type === 'expense' && (t.status === 'pendente' || isFutureParcel(t))) c += t.amount;
  for (const p of predicted(cur)) if (p.r.kind === 'expense') c += p.r.amount;
  for (const p of upcomingAuto(cur)) c += p.r.amount;
  return c;
}
function monthStats(m) {
  const start = m + '-01';
  let opening = S.settings.initialBalance || 0;
  const st = { m, inc: 0, exp: 0, pend: 0, inv: 0, fixed: 0, variable: 0, byCat: {}, txs: [], opening: 0, closing: 0, result: 0 };
  for (const t of S.transactions) {
    if (t.date < start) { if (realized(t)) opening += t.type === 'income' ? t.amount : -t.amount; continue; }
    if (ymOf(t.date) !== m) continue;
    st.txs.push(t);
    if (t.type === 'income') { if (realized(t)) st.inc += t.amount; continue; }
    if (!realized(t)) { st.pend += t.amount; continue; }
    st.exp += t.amount;
    if (t.fixed) st.fixed += t.amount; else st.variable += t.amount;
    const k = t.categoryId || (t.recurringId ? 'rec:' + t.recurringId : '_none');
    st.byCat[k] = (st.byCat[k] || 0) + t.amount;
  }
  st.inv = 0;
  for (const i of S.investments) { if (i.date < start) opening -= i.amount; else if (ymOf(i.date) === m) st.inv += i.amount; }
  // resultado = entradas − consumo; o investido é mostrado à parte e sai do saldo final
  st.opening = opening; st.result = st.inc - st.exp; st.closing = opening + st.result - st.inv;
  st.cats = Object.entries(st.byCat).map(([k, v]) => ({ c: catKey(k), v })).sort((a, b) => b.v - a.v);
  return st;
}
function monthRange() {
  const cur = ymOf(todayISO());
  let min = START, max = cur > START ? cur : START;
  for (const t of S.transactions) { const m = ymOf(t.date); if (m < min) min = m; if (m > max) max = m; }
  for (const i of S.investments) { const m = ymOf(i.date); if (m < min) min = m; if (m > max) max = m; }
  if (cur < min) min = cur;
  const out = []; for (let m = min; m <= max; m = addMonths(m, 1)) out.push(m);
  return out;
}

/* ---------- fatura ---------- */
// compras até o dia do fechamento (9) entram na fatura do mês; a partir do dia 10, na do mês seguinte
function invoiceKeyFor(dateISO) { return dayOf(dateISO) <= S.settings.closingDay ? ymOf(dateISO) : addMonths(ymOf(dateISO), 1); }
// fatura de um lançamento: a escolhida à mão (ou da parcela) ou a calculada pela data
const txInvoice = t => t.invoice || invoiceKeyFor(t.date);
const monthCap = ym => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1][0].toUpperCase() + MONTHS[m - 1].slice(1)}/${y}`; };
function addMonthsDate(iso, n) { return dateIn(addMonths(ymOf(iso), n), dayOf(iso)); }
function splitEqual(total, n) { const base = Math.floor(total / n); const rest = total - base * n; return Array.from({ length: n }, (_, i) => base + (i === 0 ? rest : 0)); }
const groupTxs = g => S.transactions.filter(t => t.inst && t.inst.g === g).sort((a, b) => a.inst.n - b.inst.n);
function lastInvoiceKey() { let k = invoiceKeyFor(todayISO()); for (const t of S.transactions) if (t.type === 'expense' && t.payment === 'credito') { const x = txInvoice(t); if (x > k) k = x; } return k; }
function invoice(key) {
  const purchases = S.transactions.filter(t => t.type === 'expense' && t.payment === 'credito' && txInvoice(t) === key)
    .sort((a, b) => b.date.localeCompare(a.date));
  const sum = purchases.reduce((s, t) => s + t.amount, 0);
  const info = S.invoices[key] || {};
  const closeDate = dateIn(key, S.settings.closingDay);
  const dueDate = dateIn(key, S.settings.dueDay);
  const startDate = dateIn(addMonths(key, -1), S.settings.closingDay + 1);
  const today = todayISO();
  let status;
  if (info.paid) status = 'paga';
  else if (today < startDate) status = 'futura';
  else if (today <= closeDate) status = 'aberta';
  else if (today <= dueDate) status = 'fechada';
  else status = 'atrasada';
  const informed = info.informed ?? null;
  const diff = informed == null ? null : informed - sum;
  return { key, purchases, sum, informed, diff, paid: !!info.paid, paidAt: info.paidAt || null, closeDate, dueDate, startDate, status };
}
function invoiceBadge(inv) {
  return { paga: '<span class="badge ok">Paga ✓</span>', aberta: '<span class="badge soft">Aberta</span>', fechada: '<span class="badge pend">Pendente</span>', futura: '<span class="badge soft">Próxima</span>', atrasada: '<span class="badge late">Atrasada</span>' }[inv.status];
}
function diffHTML(inv) {
  if (inv.informed == null) return `<div class="diff none">Informe o valor da fatura (do app do banco) para conferir com o que você registrou.</div>`;
  if (inv.diff === 0) return `<div class="diff ok">Bateu certinho! ✓ Tudo que veio na fatura está registrado.</div>`;
  if (inv.diff > 0) return `<div class="diff miss">Faltam ${brl(inv.diff)} — a fatura veio maior do que o que você registrou no crédito. Talvez alguma compra não foi lançada.</div>`;
  return `<div class="diff over">Sobram ${brl(-inv.diff)} — você registrou mais no crédito do que veio na fatura. Confira se algum gasto foi marcado como crédito por engano ou se caiu na próxima fatura.</div>`;
}

/* ---------- ícones ---------- */
const IC = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><circle cx="16.5" cy="14" r="1.3" fill="currentColor"/></svg>',
  grow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
};

/* ---------- UI base ---------- */
const UI = { ivt: { year: null }, tab: 'inicio', month: null, an: { month: null, mode: 'rs' }, lc: { month: null, type: 'all', cat: 'all', pay: 'all' }, invKey: null };

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
}
function openSheet(html, mount) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="overlay"></div><div class="sheet" role="dialog"><div class="grab"></div>${html}</div>`;
  const ov = $('.overlay', root), sh = $('.sheet', root);
  ov.onclick = closeSheet;
  $$('[data-close]', sh).forEach(b => b.onclick = closeSheet);
  requestAnimationFrame(() => { ov.classList.add('show'); sh.classList.add('show'); });
  if (mount) mount(sh);
  return sh;
}
function closeSheet() {
  const root = $('#sheet-root'); const ov = $('.overlay', root), sh = $('.sheet', root);
  if (!sh) return;
  ov.classList.remove('show'); sh.classList.remove('show');
  setTimeout(() => { if (!sh.classList.contains('show')) root.innerHTML = ''; }, 260);
}
const head = t => `<h3>${t}<button class="x" data-close aria-label="Fechar">✕</button></h3>`;

function render() {
  if (!S) { renderOnboarding(); return; }
  runRecurring();
  $('#tabbar').style.display = '';
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === UI.tab));
  const v = $('#view');
  v.innerHTML = ({ inicio: viewInicio, lancamentos: viewLanc, analise: viewAnalise, investir: viewInvest, contas: viewContas })[UI.tab]();
  window.scrollTo(0, 0);
}
function go(tab) { UI.tab = tab; render(); }

function monthPicker(cur, act) {
  const range = monthRange();
  const i = range.indexOf(cur);
  return `<div class="month-pick"><button data-act="${act}" data-d="-1" ${i <= 0 ? 'disabled style="opacity:.3"' : ''} aria-label="Mês anterior">‹</button>
    <b>${monthLabel(cur)}</b><button data-act="${act}" data-d="1" ${i >= range.length - 1 ? 'disabled style="opacity:.3"' : ''} aria-label="Próximo mês">›</button></div>`;
}
function shiftMonth(cur, d) { const r = monthRange(); const i = Math.max(0, Math.min(r.length - 1, r.indexOf(cur) + d)); return r[i] || cur; }

function money(c, hide) {
  if (hide) return '<span>R$ ••••</span>';
  const s = brlPlain(Math.abs(c)); const [i, d] = s.split(',');
  return `${c < 0 ? '−' : ''}R$ ${i}<span class="cents">,${d}</span>`;
}

function txRow(t) {
  const isIn = t.type === 'income';
  const c = isIn ? null : cat(t.categoryId);
  const r = t.recurringId ? recById(t.recurringId) : null;
  const emoji = isIn ? (r ? r.emoji : '💰') : (t.categoryId ? c.emoji : (r ? r.emoji : c.emoji));
  const bg = isIn ? '#e2f5ee' : (t.categoryId ? c.color + '26' : '#f1ecf4');
  const tags = [];
  if (isIn) tags.push(r ? 'Mensal' : 'Entrada extra');
  else {
    tags.push(esc(!t.categoryId && r ? 'Gasto fixo' : c.name));
    if (t.inst) tags.push(`<span class="tag cred">Parcela ${t.inst.n}/${t.inst.of}</span>`);
    if (t.payment === 'credito') tags.push(`<span class="tag cred">Crédito · fatura ${monthShort(txInvoice(t))}</span>`);
    else if (t.payment) tags.push(`<span class="tag">${PAYS[t.payment]}</span>`);
    if (t.fixed && !(r && !t.categoryId)) tags.push('<span class="tag">Fixo</span>');
    if (t.status === 'pendente') tags.push('<span class="tag pend">Pendente</span>');
    if (isFutureParcel(t)) tags.push('<span class="tag pend">Futura</span>');
    if (t.inst) tags.push(`de ${brl(t.inst.total)} · compra ${fmtShort(t.inst.buy)}`);
  }
  return `<button class="tx" data-act="editTx" data-id="${t.id}">
    <div class="ic" style="background:${bg}">${emoji}</div>
    <div class="mid"><b>${esc(t.description || (isIn ? 'Entrada' : c.name))}</b><small>${tags.join(' · ')}</small></div>
    <div class="amt ${isIn ? 'in' : 'out'}">${isIn ? '+' : '−'} ${brl(t.amount)}<small>${fmtShort(t.date)}</small></div></button>`;
}

/* ---------- gráficos ---------- */
function donut(items, total, size = 150, label = 'gastos') {
  const r = 56, C = 2 * Math.PI * r; let off = 0;
  const segs = total > 0 ? items.map(it => {
    const len = it.v / total * C; const gap = items.length > 1 ? Math.min(3, len * .3) : 0;
    const s = `<circle r="${r}" cx="75" cy="75" fill="none" stroke="${it.c.color}" stroke-width="20" stroke-linecap="butt"
      stroke-dasharray="${Math.max(0, len - gap)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)"/>`;
    off += len; return s;
  }).join('') : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 150 150" class="chart-svg">
    <circle r="${r}" cx="75" cy="75" fill="none" stroke="#f3edf5" stroke-width="20"/>${segs}
    <text x="75" y="72" text-anchor="middle" font-size="16" font-weight="800" fill="#3b2a44">${brl(total).replace(/ /g, ' ')}</text>
    <text x="75" y="91" text-anchor="middle" font-size="11" fill="#8a7d93">${label}</text></svg>`;
}
function catBars(items, total, mode) {
  if (!items.length) return '';
  const max = items[0].v;
  return `<div class="bars">${items.map(it => {
    const pct = total ? Math.round(it.v / total * 1000) / 10 : 0;
    const val = mode === 'pct' ? `${pct.toLocaleString('pt-BR')}%` : brl(it.v);
    const sub = mode === 'pct' ? brl(it.v) : `${pct.toLocaleString('pt-BR')}%`;
    return `<div class="bar"><div class="h"><span>${it.c.emoji} ${esc(it.c.name)}</span><b>${val} <small style="color:#a397ab;font-weight:600">· ${sub}</small></b></div>
      <div class="track"><div class="fill" style="width:${Math.max(3, it.v / max * 100)}%;background:${it.c.color}"></div></div></div>`;
  }).join('')}</div>`;
}
function ioChart(st) {
  const max = Math.max(st.inc, st.exp, 1);
  return `<div class="io">
    <div class="r"><div class="k">Entradas</div><div class="t"><div style="width:${st.inc / max * 100}%;background:linear-gradient(90deg,#97cbfb,#738fbd)"></div></div><div class="v" style="color:#5c7fb5">${brl(st.inc)}</div></div>
    <div class="r"><div class="k">Despesas</div><div class="t"><div style="width:${st.exp / max * 100}%;background:linear-gradient(90deg,#ffc2d9,#ff6da2)"></div></div><div class="v" style="color:#e8528b">${brl(st.exp)}</div></div>
  </div>`;
}
function resultCard(st) {
  const r = st.result;
  const invLine = st.inv ? `<div class="t" style="margin-top:3px">📈 ${brl(st.inv)} foram para investimentos</div>` : '';
  if (st.inc === 0 && st.exp === 0 && !st.inv) return `<div class="result zero"><div class="emo">🐷</div><div><div class="t">Resultado de ${monthLabel(st.m)}</div><div class="v">Nada registrado ainda</div></div></div>`;
  if (r > 0) return `<div class="result good"><div class="emo">💚</div><div><div class="t">Resultado de ${monthLabel(st.m)}</div><div class="v">Você economizou ${brl(r)}</div>${invLine}</div></div>`;
  if (r < 0) return `<div class="result bad"><div class="emo">🩷</div><div><div class="t">Resultado de ${monthLabel(st.m)}</div><div class="v">Ficou negativa em ${brl(-r)}</div>${invLine}</div></div>`;
  return `<div class="result zero"><div class="emo">⚪</div><div><div class="t">Resultado de ${monthLabel(st.m)}</div><div class="v">Zero a zero — não sobrou dinheiro</div>${invLine}</div></div>`;
}
function evolution(months) {
  const data = months.map(m => monthStats(m));
  const W = Math.max(320, data.length * 64), H = 190, top = 18, bottom = 30, h = H - top - bottom;
  const max = Math.max(1, ...data.map(d => Math.max(d.inc, d.exp)));
  const cols = data.map((d, i) => {
    const x = i * 64 + 14;
    const hi = d.inc / max * h, he = d.exp / max * h;
    const dot = d.inc || d.exp ? `<text x="${x + 18}" y="${top + h - Math.max(hi, he) - 6}" text-anchor="middle" font-size="11" font-weight="800" fill="${d.result >= 0 ? '#3fa98a' : '#d94f7c'}">${d.result >= 0 ? '▲' : '▼'}</text>` : '';
    return `<rect x="${x}" y="${top + h - hi}" width="16" height="${hi}" rx="6" fill="#97cbfb"/>
      <rect x="${x + 20}" y="${top + h - he}" width="16" height="${he}" rx="6" fill="#ff8fb8"/>${dot}
      <text x="${x + 18}" y="${H - 10}" text-anchor="middle" font-size="11.5" fill="#8a7d93">${monthShort(d.m)}</text>`;
  }).join('');
  const svg = `<div style="overflow-x:auto;margin:0 -6px"><svg class="chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <line x1="0" x2="${W}" y1="${top + h}" y2="${top + h}" stroke="#efe8f1"/>${cols}</svg></div>
    <div class="lg"><span><i class="dot" style="background:#97cbfb"></i> Entradas</span><span><i class="dot" style="background:#ff8fb8"></i> Despesas</span><span style="color:#3fa98a">▲ economizou</span><span style="color:#d94f7c">▼ negativo</span></div>`;
  const rows = data.slice().reverse().map(d => `<div class="lrow" style="cursor:default">
    <div class="tx2"><b style="text-transform:capitalize">${monthLabel(d.m)}</b><small>Recebi ${brl(d.inc)} · Gastei ${brl(d.exp)}</small></div>
    ${d.inc || d.exp ? `<span class="badge ${d.result > 0 ? 'ok' : d.result < 0 ? 'late' : 'soft'}">${d.result > 0 ? '+' + brl(d.result) : d.result < 0 ? '−' + brl(-d.result) : 'zero a zero'}</span>` : '<span class="badge soft">—</span>'}</div>`).join('');
  return svg + rows;
}

/* ---------- telas ---------- */
function renderOnboarding() {
  $('#tabbar').style.display = 'none';
  $('#view').innerHTML = `<div class="onb">
    <img src="icons/icon-512.png" alt="">
    <h1>Porquinho</h1>
    <p>Seu controle financeiro, simples e fofo. 🐷✨<br>Vamos começar?</p>
    <div class="card" style="text-align:left;margin-top:22px">
      <div class="field" style="margin-top:0"><label>Como posso te chamar?</label><input class="inp" id="ob-name" placeholder="Seu nome ou apelido" autocomplete="given-name"></div>
      <div class="field"><label>Quanto você tem na conta para começar? (opcional)</label><input class="inp" id="ob-bal" inputmode="decimal" placeholder="R$ 0,00"></div>
      <p class="note" style="margin:14px 2px 0">Já deixei configurado: 💖 mesada de R$ 350,00 todo dia 15, ☁️ iCloud+ de R$ 33,00 no crédito todo dia 14 e 💳 a fatura que vence dia 17 (fecha dia 9). O controle começa em janeiro de 2027 — tudo isso dá para mudar depois em <b>Contas</b>.</p>
      <button class="btn block" id="ob-go" style="margin-top:18px">Começar ✨</button>
    </div></div>`;
  $('#ob-go').onclick = () => {
    const bal = parseMoney($('#ob-bal').value) || 0;
    S = defaultState($('#ob-name').value.trim(), bal);
    save(); askPersist(); render();
  };
}

function viewInicio() {
  const today = todayISO(); const cur = ymOf(today);
  const st = monthStats(cur);
  const bal = balance(), com = committed(), hide = S.settings.hideBalance;
  const d = new Date(today + 'T12:00');
  const name = S.settings.name ? `Oi, ${esc(S.settings.name)}!` : 'Oi! 🐷';
  // lembretes
  const rems = [];
  if (cur < START) rems.push(`<div class="rem"><div class="ic" style="background:#eef0f7">🗓️</div><div class="rtx"><b>O controle começa em janeiro/2027</b><small>Mesada e iCloud+ passam a contar a partir de lá.</small></div></div>`);
  for (const p of predicted(cur)) {
    const isIn = p.r.kind === 'income'; const late = p.date <= today;
    rems.push(`<div class="rem"><div class="ic" style="background:${isIn ? '#e8f1fb' : '#fde6ee'}">${p.r.emoji || '📌'}</div>
      <div class="rtx"><b>${esc(p.r.name)} · ${brl(p.r.amount)}</b><small>${isIn ? 'Prevista' : 'Prevista'} para ${fmtDate(p.date)}${late ? ' — já chegou o dia' : ''}</small></div>
      <button class="btn small" data-act="confirmRec" data-id="${p.r.id}" data-m="${cur}">${isIn ? 'Recebi' : 'Paguei'}</button></div>`);
  }
  for (const r of S.recurring.filter(r => r.active && r.mode === 'confirm' && cur >= r.startMonth)) {
    const t = S.transactions.find(t => t.recurringId === r.id && t.recurringMonth === cur);
    if (t) rems.push(`<div class="rem"><div class="ic" style="background:#e2f5ee">${r.emoji || '✅'}</div><div class="rtx"><b>${esc(r.name)}</b><small>${r.kind === 'income' ? 'Recebida' : 'Paga'} em ${fmtDate(t.date)} · ${brl(t.amount)}</small></div><span class="badge ok">✓</span></div>`);
  }
  if (cur >= START || S.transactions.some(t => t.payment === 'credito')) {
    const inv = invoice(cur);
    const sub = inv.paid ? `Paga${inv.paidAt ? ' em ' + fmtDate(inv.paidAt) : ''}` :
      inv.status === 'atrasada' ? `Venceu em ${fmtDate(inv.dueDate)} — marque quando pagar` : `Vence ${fmtDate(inv.dueDate)} · registrado ${brl(inv.sum)}${inv.informed != null ? ' · fatura ' + brl(inv.informed) : ''}`;
    rems.push(`<div class="rem" data-act="openInvoice" data-key="${cur}" style="cursor:pointer"><div class="ic" style="background:#e8eefa">💳</div>
      <div class="rtx"><b>Conferir e pagar fatura do cartão</b><small>${sub}</small></div>${invoiceBadge(inv)}</div>`);
  }
  for (const p of upcomingAuto(cur)) rems.push(`<div class="rem"><div class="ic" style="background:#f1ecf4">${p.r.emoji || '🔁'}</div><div class="rtx"><b>${esc(p.r.name)} · ${brl(p.r.amount)}</b><small>Lança sozinho em ${fmtDate(p.date)}${p.r.payment ? ' · ' + PAYS[p.r.payment] : ''}</small></div><span class="badge soft">Fixo</span></div>`);
  const lb = S.settings.lastBackup;
  if (!HOSTED && S.transactions.length >= 5 && (!lb || (new Date(today) - new Date(lb)) / 864e5 > 30))
    rems.push(`<div class="rem" data-act="openBackup" style="cursor:pointer"><div class="ic" style="background:#fdf1dc">💾</div><div class="rtx"><b>Hora do backup mensal</b><small>${lb ? 'Último em ' + fmtDate(lb) : 'Você ainda não fez nenhum'} — leva 5 segundos</small></div><span class="chev" style="color:#a397ab">›</span></div>`);

  const recent = S.transactions.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  return `
  <div class="top"><div class="hello"><small>${(WEEK[d.getDay()][0].toUpperCase() + WEEK[d.getDay()].slice(1))}, ${d.getDate()} de ${MONTHS[d.getMonth()]}</small><h1>${name}</h1></div>
    <button class="avatar" data-act="tab" data-tab="contas" aria-label="Contas"><img src="icons/icon-192.png" alt=""></button></div>
  <div class="dash"><div class="col">
  <div class="balance">
    <div class="lbl">Saldo disponível <button class="eye" data-act="toggleHide" aria-label="Mostrar/ocultar">${hide ? '◡' : '◉'}</button></div>
    <div class="big">${money(bal, hide)}</div>
    <div class="row">
      <div class="pill"><small>Ainda posso gastar</small><b>${hide ? 'R$ ••••' : brl(bal - com)}</b></div>
      <div class="pill"><small>Já comprometido</small><b>${hide ? 'R$ ••••' : brl(com)}</b></div>
    </div>
  </div>
  ${resultCard(st)}
  <button class="invstrip" data-act="tab" data-tab="investir"><span class="ic">📈</span><span class="t"><small>Investido em ${MONTHS[Number(cur.slice(5)) - 1]}</small><b>${brl(st.inv)}</b></span><span class="t" style="text-align:right"><small>No ano de ${cur.slice(0, 4)}</small><b>${brl(investedIn(cur.slice(0, 4)))}</b></span><span class="chev">›</span></button>
  <div class="grid2" style="margin-top:12px">
    <div class="mini"><div class="lbl"><i class="dot" style="background:#738fbd"></i>Entradas do mês</div><div class="val" style="color:#5c7fb5">${brl(st.inc)}</div></div>
    <div class="mini"><div class="lbl"><i class="dot" style="background:#ff6da2"></i>Despesas do mês</div><div class="val" style="color:#e8528b">${brl(st.exp)}</div></div>
    <div class="mini"><div class="lbl">🔁 Gastos fixos</div><div class="val">${brl(st.fixed)}</div></div>
    <div class="mini"><div class="lbl">✨ Gastos variáveis</div><div class="val">${brl(st.variable)}</div></div>
  </div>
  <h2 class="sec">Lembretes</h2>
  <div class="card" style="padding:6px 16px">${rems.join('') || '<div class="empty" style="padding:16px">Nada pendente 🎀</div>'}</div>
  </div><div class="col">
  <h2 class="sec">Para onde foi o dinheiro <a data-act="tab" data-tab="analise">Ver análise</a></h2>
  <div class="card">${st.cats.length ? `<div class="donut-wrap">${donut(st.cats, st.exp, 140, 'no mês')}
    <div class="legend">${st.cats.slice(0, 5).map(it => `<div class="li"><i class="dot" style="background:${it.c.color}"></i><span class="n">${it.c.emoji} ${esc(it.c.name)}</span><b>${Math.round(it.v / st.exp * 100)}%</b></div>`).join('')}${st.cats.length > 5 ? `<div class="li" style="color:#a397ab">+ ${st.cats.length - 5} categorias</div>` : ''}</div></div>`
      : '<div class="empty"><div class="e">🌸</div>Nenhum gasto este mês ainda.<br>Toque no <b>＋</b> para registrar.</div>'}</div>
  <h2 class="sec">Últimos lançamentos <a data-act="tab" data-tab="lancamentos">Ver todos</a></h2>
  <div class="txlist">${recent.map(txRow).join('') || '<div class="card empty"><div class="e">🐷</div>Seus lançamentos aparecem aqui.</div>'}</div>
  </div></div>`;
}

function viewLanc() {
  const f = UI.lc; if (!f.month) f.month = ymOf(todayISO());
  let txs = S.transactions.filter(t => ymOf(t.date) === f.month);
  const ck = t => t.categoryId || (t.recurringId ? 'rec:' + t.recurringId : '_none');
  const usedCats = [...new Set(txs.filter(t => t.type === 'expense').map(ck))];
  if (f.type === 'out') txs = txs.filter(t => t.type === 'expense');
  if (f.type === 'in') txs = txs.filter(t => t.type === 'income');
  if (f.cat !== 'all') txs = txs.filter(t => t.type === 'expense' && ck(t) === f.cat);
  if (f.pay !== 'all') txs = txs.filter(t => t.type === 'expense' && t.payment === f.pay);
  if (f.type === 'inv') txs = [];
  const invs = (f.type === 'all' || f.type === 'inv') && f.cat === 'all' && f.pay === 'all' ? S.investments.filter(i => ymOf(i.date) === f.month).map(i => ({ ...i, _inv: true })) : [];
  const invTotal = invs.reduce((s, i) => s + i.amount, 0);
  txs = txs.concat(invs);
  txs.sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''));
  const out = txs.filter(t => !t._inv && t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const inn = txs.filter(t => !t._inv && t.type === 'income').reduce((s, t) => s + t.amount, 0);
  let lastDay = '', list = '';
  for (const t of txs) { if (t.date !== lastDay) { list += `<div class="day">${dayLabel(t.date)}</div>`; lastDay = t.date; } list += t._inv ? invRow(t) : txRow(t); }
  const chip = (k, v, label) => `<button class="chip ${f[k] === v ? 'on' : ''}" data-act="lcf" data-k="${k}" data-v="${v}">${label}</button>`;
  return `<h1 class="page-title">Lançamentos</h1>
    ${monthPicker(f.month, 'lcMonth')}
    <div class="chips">${chip('type', 'all', 'Tudo')}${chip('type', 'out', 'Saídas')}${chip('type', 'in', 'Entradas')}${chip('type', 'inv', '📈 Investimentos')}<span style="width:6px"></span>${chip('pay', 'all', 'Toda forma')}${chip('pay', 'pix', 'PIX')}${chip('pay', 'debito', 'Débito')}${chip('pay', 'credito', 'Crédito')}</div>
    ${usedCats.length ? `<div class="chips">${chip('cat', 'all', 'Todas categorias')}${usedCats.map(id => { const c = catKey(id); return chip('cat', id, `${c.emoji} ${esc(c.name)}`); }).join('')}</div>` : ''}
    <div class="grid2" style="margin:6px 0 4px"><div class="mini"><div class="lbl">Saídas</div><div class="val" style="color:#e8528b">${brl(out)}</div></div><div class="mini"><div class="lbl">Entradas</div><div class="val" style="color:#5c7fb5">${brl(inn)}</div></div></div>
    ${invTotal ? `<div class="note" style="margin:6px 4px 0">📈 Investido neste mês: <b>${brl(invTotal)}</b> (transferência, não entra nas saídas)</div>` : ''}
    <div class="txlist">${list || '<div class="card empty" style="margin-top:14px"><div class="e">🌷</div>Nenhum lançamento aqui.</div>'}</div>`;
}

function viewAnalise() {
  const a = UI.an; if (!a.month) a.month = ymOf(todayISO());
  const st = monthStats(a.month);
  const top = st.txs.filter(t => t.type === 'expense' && realized(t)).sort((x, y) => y.amount - x.amount).slice(0, 5);
  const months = monthRange().filter(m => m <= (ymOf(todayISO()) > START ? ymOf(todayISO()) : START));
  return `<h1 class="page-title">Análise</h1>
  ${monthPicker(a.month, 'anMonth')}
  ${resultCard(st)}
  <div class="an"><div>
  <h2 class="sec">Principais gastos <span class="seg" style="width:130px;padding:3px"><button class="${a.mode === 'rs' ? 'on' : ''}" data-act="anMode" data-v="rs" style="padding:5px">R$</button><button class="${a.mode === 'pct' ? 'on' : ''}" data-act="anMode" data-v="pct" style="padding:5px">%</button></span></h2>
  <div class="card">${st.cats.length ? `<div style="display:flex;justify-content:center;margin-bottom:6px">${donut(st.cats, st.exp, 170, 'gastos no mês')}</div>${catBars(st.cats, st.exp, a.mode)}` : '<div class="empty"><div class="e">🌸</div>Sem gastos neste mês.</div>'}</div>
  <h2 class="sec">Entradas x despesas</h2>
  <div class="card">${ioChart(st)}
    <div class="kv" style="margin-top:12px"><span>Diferença</span><b class="${st.result >= 0 ? 'good' : 'bad'}">${st.result >= 0 ? '+' : '−'} ${brl(Math.abs(st.result))}</b></div></div>
  </div><div>
  <h2 class="sec">Resumo do mês</h2>
  <div class="card">
    <div class="kv"><span>Saldo no início do mês</span><b>${brl(st.opening)}</b></div>
    <div class="kv"><span>Recebi</span><b class="good">+ ${brl(st.inc)}</b></div>
    <div class="kv"><span>Gastei</span><b class="bad">− ${brl(st.exp)}</b></div>
    <div class="kv"><span>· com gastos fixos</span><b>${brl(st.fixed)}</b></div>
    <div class="kv"><span>· com gastos variáveis</span><b>${brl(st.variable)}</b></div>
    ${st.inv ? `<div class="kv"><span>📈 Investi (transferência, não é gasto)</span><b style="color:#5c7fb5">− ${brl(st.inv)}</b></div>` : ''}
    ${st.pend ? `<div class="kv"><span>Previstos (pendentes e parcelas futuras)</span><b>${brl(st.pend)}</b></div>` : ''}
    <div class="kv"><span><b style="color:#3b2a44">Sobrou no fim do mês</b></span><b>${brl(st.closing)}</b></div>
  </div>
  <h2 class="sec">Maiores despesas</h2>
  <div class="txlist">${top.map(txRow).join('') || '<div class="card empty">Nada por aqui.</div>'}</div>
  </div></div>
  <h2 class="sec">Evolução mês a mês</h2>
  <div class="card">${evolution(months)}</div>
  <p class="note" style="margin:12px 4px">Os gráficos consideram só o que foi efetivamente recebido e pago. Gastos pendentes e a mesada ainda não confirmada não entram.</p>`;
}

function viewContas() {
  const cur = ymOf(todayISO());
  if (!UI.invKey) UI.invKey = cur;
  const inv = invoice(UI.invKey);
  const open = invoice(invoiceKeyFor(todayISO()));
  const fixos = S.recurring.filter(r => r.kind === 'expense');
  const mensais = S.recurring.filter(r => r.kind === 'income');
  const usage = {}; S.transactions.forEach(t => { if (t.categoryId) usage[t.categoryId] = (usage[t.categoryId] || 0) + 1; });
  const recRow = r => `<button class="lrow" data-act="editRec" data-id="${r.id}"><div class="ic" style="background:${r.kind === 'income' ? '#e8f1fb' : '#fde6ee'}">${r.emoji || '🔁'}</div>
    <div class="tx2"><b>${esc(r.name)} · ${brl(r.amount)}</b><small>Todo dia ${r.day}${r.payment ? ' · ' + PAYS[r.payment] : ''} · ${r.mode === 'auto' ? 'lança sozinho' : (r.kind === 'income' ? 'confirmo com “Recebi”' : 'confirmo com “Paguei”')}</small></div>
    ${r.active ? '' : '<span class="badge soft">Pausado</span>'}<span class="chev">›</span></button>`;
  const invList = []; for (let k = lastInvoiceKey(); k >= START && invList.length < 24; k = addMonths(k, -1)) invList.push(invoice(k));
  const nextInv = invList.filter(i => i.key > cur && !i.paid && i.sum > 0);
  const nextTotal = nextInv.reduce((a, i) => a + i.sum, 0);
  return `<h1 class="page-title">Contas</h1>
  <h2 class="sec">💳 Fatura do cartão</h2>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center"><div><b style="font-size:17px">Fatura de ${monthLabel(inv.key)}</b><br><small class="note">Compras de ${fmtShort(inv.startDate)} a ${fmtShort(inv.closeDate)} · vence ${fmtDate(inv.dueDate)}</small></div>${invoiceBadge(inv)}</div>
    <div class="inv-compare"><div class="box"><small>Você registrou</small><b>${brl(inv.sum)}</b></div><div class="box"><small>Valor da fatura</small><b>${inv.informed == null ? '—' : brl(inv.informed)}</b></div></div>
    ${diffHTML(inv)}
    <div class="row-btns" style="margin-top:12px"><button class="btn ghost" data-act="openInvoice" data-key="${inv.key}">Ver e conferir</button>
      ${inv.paid ? '<button class="btn line" data-act="invPaid" data-key="' + inv.key + '">Desmarcar paga</button>' : `<button class="btn" data-act="invPaid" data-key="${inv.key}">Marcar como paga</button>`}</div>
  </div>
  <div class="card" style="padding:6px 16px">
    ${nextInv.length ? `<div class="kv" style="padding:12px 2px"><span>Já comprometido nas próximas faturas</span><b>${brl(nextTotal)}</b></div>` : ''}
    ${invList.map(i => `<button class="lrow" data-act="openInvoice" data-key="${i.key}"><div class="tx2"><b>${monthCap(i.key)}</b><small>Vence ${fmtDate(i.dueDate)} · registrado ${brl(i.sum)}${i.informed != null ? ' · fatura ' + brl(i.informed) : ''}</small></div>${invoiceBadge(i)}<span class="chev">›</span></button>`).join('') || '<div class="empty">As faturas aparecem a partir de janeiro/2027.</div>'}
  </div>
  <h2 class="sec">🔁 Gastos fixos <a data-act="newRec" data-kind="expense">+ Novo</a></h2>
  <div class="card" style="padding:6px 16px">${fixos.map(recRow).join('') || '<div class="empty">Nenhum gasto fixo.</div>'}</div>
  <h2 class="sec">💖 Entradas mensais <a data-act="newRec" data-kind="income">+ Nova</a></h2>
  <div class="card" style="padding:6px 16px">${mensais.map(recRow).join('') || '<div class="empty">Nenhuma entrada mensal.</div>'}
    <button class="lrow" data-act="extras"><div class="ic" style="background:#e2f5ee">💰</div><div class="tx2"><b>Histórico de entradas</b><small>Mesada e entradas extras, mês a mês</small></div><span class="chev">›</span></button></div>
  <h2 class="sec">🏷️ Categorias <a data-act="newCat">+ Nova</a></h2>
  <div class="card" style="padding:6px 16px">${S.categories.slice().sort((a, b) => (usage[b.id] || 0) - (usage[a.id] || 0)).map(c => `<button class="lrow" data-act="editCat" data-id="${c.id}"><div class="ic" style="background:${c.color}26">${c.emoji}</div><div class="tx2"><b>${esc(c.name)}</b><small>${usage[c.id] || 0} lançamento${usage[c.id] === 1 ? '' : 's'}</small></div><i class="dot" style="background:${c.color};width:14px;height:14px"></i><span class="chev">›</span></button>`).join('') || '<div class="empty" style="padding:18px">Suas categorias aparecem aqui. Crie na hora de registrar um gasto, ou toque em <b>+ Nova</b>.</div>'}</div>
  <h2 class="sec">⚙️ Ajustes</h2>
  <div class="card" style="padding:6px 16px">
    <button class="lrow" data-act="openProfile"><div class="ic" style="background:#f1ecf4">🐷</div><div class="tx2"><b>Meu perfil</b><small>Nome, saldo inicial, dias da fatura</small></div><span class="chev">›</span></button>
    <button class="lrow" data-act="openNotif"><div class="ic" style="background:#fde6ee">🔔</div><div class="tx2"><b>Notificações</b><small>${HOSTED ? 'Lembretes do dia 15 e 17 no seu iPhone' : (S.settings.notif ? 'Ativadas neste iPhone' : 'Lembretes do dia 15 e do dia 17')}</small></div><span class="chev">›</span></button>
    <button class="lrow" data-act="openBackup"><div class="ic" style="background:#fdf1dc">💾</div><div class="tx2"><b>Backup dos dados</b><small>${HOSTED ? 'Exportar uma cópia dos dados' : (S.settings.lastBackup ? 'Último: ' + fmtDate(S.settings.lastBackup) : 'Nenhum backup ainda')}</small></div><span class="chev">›</span></button>
  </div>
  <p class="note" style="text-align:center;margin-top:18px" id="sync-note">${syncNote()}</p>`;
}

/* ---------- sheet: lançamento ---------- */
/* ---------- investimentos ---------- */
const instOf = id => (S.institutions || []).find(i => i.id === id) || { id, name: 'Outra instituição', emoji: '🏦', color: '#a8c3d4' };
const investedIn = year => S.investments.filter(i => i.date.startsWith(year + '-')).reduce((a, i) => a + i.amount, 0);
function invRow(i) {
  const ins = instOf(i.institution);
  return `<button class="tx" data-act="editInv" data-id="${i.id}">
    <div class="ic" style="background:${ins.color}22">${ins.emoji}</div>
    <div class="mid"><b>${esc(i.description || ins.name)}</b><small>${esc(ins.name)} · <span class="tag inv">Investimento</span></small></div>
    <div class="amt inv">→ ${brl(i.amount)}<small>${fmtShort(i.date)}</small></div></button>`;
}
function invChart(byMonth) {
  const W = 360, H = 210, top = 26, bottom = 26, left = 6, h = H - top - bottom, colW = (W - left * 2) / 12;
  const cum = []; byMonth.reduce((a, v, i) => (cum[i] = a + v), 0);
  const maxBar = Math.max(1, ...byMonth), maxCum = Math.max(1, cum[11]);
  const short = c => { const v = c / 100; return v >= 1000 ? (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'mil' : Math.round(v).toLocaleString('pt-BR'); };
  const bars = byMonth.map((v, i) => {
    const x = left + i * colW + colW * .22, w = colW * .56, bh = v / maxBar * h * .78;
    return `<rect x="${x}" y="${top + h - bh}" width="${w}" height="${Math.max(bh, v ? 3 : 0)}" rx="5" fill="url(#ig)"/>
      ${v ? `<text x="${x + w / 2}" y="${top + h - bh - 5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5c7fb5">${short(v)}</text>` : ''}
      <text x="${x + w / 2}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#8a7d93">${MON3[i][0].toUpperCase() + MON3[i].slice(1, 3)}</text>`;
  }).join('');
  const lastIdx = byMonth.reduce((a, v, i) => v ? i : a, -1);
  const pts = cum.map((c, i) => [left + i * colW + colW / 2, top + h - c / maxCum * h]).slice(0, lastIdx + 1);
  const line = pts.length > 1 ? `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#ff6da2" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` : '';
  const dots = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 4.5 : 3}" fill="#fff" stroke="#ff6da2" stroke-width="2"/>`).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" style="display:block">
    <defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97cbfb"/><stop offset="1" stop-color="#738fbd"/></linearGradient></defs>
    <line x1="0" x2="${W}" y1="${top + h}" y2="${top + h}" stroke="#efe8f1"/>${bars}${line}${dots}</svg>
    <div class="lg"><span><i class="dot" style="background:#738fbd"></i> Aporte do mês</span><span><i class="dot" style="background:#ff6da2"></i> Total acumulado no ano</span></div>`;
}
function viewInvest() {
  const cy = todayISO().slice(0, 4);
  const years = [...new Set([cy, ...S.investments.map(i => i.date.slice(0, 4))])].sort();
  if (!UI.ivt.year || !years.includes(UI.ivt.year)) UI.ivt.year = cy;
  const y = UI.ivt.year, yi = years.indexOf(y);
  const list = S.investments.filter(i => i.date.startsWith(y + '-')).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''));
  const total = list.reduce((a, i) => a + i.amount, 0);
  const byMonth = Array(12).fill(0); list.forEach(i => byMonth[Number(i.date.slice(5, 7)) - 1] += i.amount);
  const monthsWith = byMonth.filter(v => v).length;
  const instIds = [...new Set([...S.institutions.map(i => i.id), ...S.investments.map(i => i.institution)])];
  const byInst = instIds.map(id => ({ ins: instOf(id), v: list.filter(i => i.institution === id).reduce((a, i) => a + i.amount, 0) }));
  // carteira: todo o aportado (todos os anos) x valor atual informado
  const cart = instIds.map(id => {
    const ap = S.investments.filter(i => i.institution === id).reduce((a, i) => a + i.amount, 0);
    const pv = S.portfolio[id]; return { ins: instOf(id), ap, cur: pv ? pv.value : null, at: pv ? pv.at : null };
  }).filter(c => c.ap || c.cur != null);
  const apTot = cart.reduce((a, c) => a + c.ap, 0);
  const hasCur = cart.some(c => c.cur != null);
  const curTot = cart.reduce((a, c) => a + (c.cur != null ? c.cur : c.ap), 0);
  const yearsTot = years.slice().reverse().map(yy => ({ yy, v: investedIn(yy), n: S.investments.filter(i => i.date.startsWith(yy + '-')).length }));
  const isPast = y < cy;
  let lastM = '', hist = '';
  for (const i of list) { const m = ymOf(i.date); if (m !== lastM) { hist += `<div class="day">${monthLabel(m)} · ${brl(byMonth[Number(m.slice(5)) - 1])}</div>`; lastM = m; } hist += invRow(i); }
  return `<h1 class="page-title">Investimentos</h1>
  <div class="month-pick"><button data-act="invYear" data-d="-1" ${yi <= 0 ? 'disabled style="opacity:.3"' : ''} aria-label="Ano anterior">‹</button><b>${y}</b><button data-act="invYear" data-d="1" ${yi >= years.length - 1 ? 'disabled style="opacity:.3"' : ''} aria-label="Próximo ano">›</button></div>
  <div class="dash"><div class="col">
  <div class="balance invhero">
    <div class="lbl">${isPast ? `Relatório de ${y} · total investido no ano` : `Investido em ${y}`}</div>
    <div class="big">${money(total)}</div>
    <div class="row">
      <div class="pill"><small>Aportes</small><b>${list.length}</b></div>
      <div class="pill"><small>Média nos meses com aporte</small><b>${brl(monthsWith ? Math.round(total / monthsWith) : 0)}</b></div>
    </div>
  </div>
  <button class="btn block" data-act="newInv" style="margin-top:12px">＋ Adicionar investimento</button>
  <h2 class="sec">Por instituição <a data-act="manageInst">Instituições</a></h2>
  <div class="grid2">${byInst.map(b => `<div class="mini"><div class="lbl">${b.ins.emoji} ${esc(b.ins.name)}</div><div class="val">${brl(b.v)}</div></div>`).join('')}</div>
  <h2 class="sec">Evolução dos aportes em ${y}</h2>
  <div class="card">${invChart(byMonth)}</div>
  <h2 class="sec">Total por mês</h2>
  <div class="card" style="padding:6px 16px">${byMonth.map((v, i) => v ? `<div class="kv"><span>${MONTHS[i][0].toUpperCase() + MONTHS[i].slice(1)}</span><b>${brl(v)}</b></div>` : '').join('') || '<div class="empty" style="padding:16px">Nenhum aporte neste ano ainda. 🌱</div>'}
    ${monthsWith ? `<div class="kv" style="border-top:1.5px solid #efe8f1"><span><b style="color:#3b2a44">Total de ${y}</b></span><b>${brl(total)}</b></div>` : ''}</div>
  </div><div class="col">
  <h2 class="sec">💼 Minha carteira</h2>
  <div class="card">
    <div class="inv-compare" style="margin-top:0"><div class="box"><small>Total aportado (todos os anos)</small><b>${brl(apTot)}</b></div><div class="box"><small>Valor atual da carteira</small><b>${hasCur ? brl(curTot) : '—'}</b></div></div>
    ${hasCur ? `<div class="diff ${curTot >= apTot ? 'ok' : 'over'}" style="margin-bottom:6px">${curTot >= apTot ? 'Rendeu' : 'Variação de'} ${curTot >= apTot ? '+' : '−'}${brl(Math.abs(curTot - apTot))}${apTot ? ` (${((curTot - apTot) / apTot * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)` : ''}</div>` : ''}
    ${cart.map(c => `<button class="lrow" data-act="editPort" data-id="${c.ins.id}"><div class="ic" style="background:${c.ins.color}22">${c.ins.emoji}</div><div class="tx2"><b>${esc(c.ins.name)}</b><small>Aportado ${brl(c.ap)}${c.cur != null ? ` · atual ${brl(c.cur)} (${fmtDate(c.at)})` : ' · toque para informar o valor atual'}</small></div><span class="chev">›</span></button>`).join('') || '<div class="note" style="margin:4px">Quando você registrar um aporte, ele aparece aqui.</div>'}
    <p class="note" style="margin:10px 2px 0">O valor atual é opcional e serve só para acompanhar quanto seus investimentos estão rendendo. Ele não muda o saldo nem o total aportado.</p>
  </div>
  <h2 class="sec">📅 Todos os anos</h2>
  <div class="card" style="padding:6px 16px">${yearsTot.map(t => `<button class="lrow" data-act="invPick" data-y="${t.yy}"><div class="tx2"><b>${t.yy}${t.yy === cy ? ' (ano atual)' : ''}</b><small>${t.n} aporte${t.n === 1 ? '' : 's'}</small></div><b>${brl(t.v)}</b><span class="chev">›</span></button>`).join('')}</div>
  <h2 class="sec">Histórico de aportes de ${y}</h2>
  <div class="txlist">${hist || '<div class="card empty"><div class="e">🌱</div>Cada aporte que você registrar aparece aqui — até os pequenos contam!</div>'}</div>
  </div></div>
  <p class="note" style="margin:14px 4px">Investimentos são transferências: saem do saldo disponível, mas não contam como gasto nem entram nas categorias de consumo.</p>`;
}
function sheetInv(inv, presetAmount, draft) {
  const isEdit = !!inv;
  const f = inv ? { ...inv } : { amount: presetAmount || null, date: todayISO(), institution: S.settings.lastInst || (S.institutions[0] && S.institutions[0].id), description: '' };
  if (draft) Object.assign(f, draft);
  const sh = openSheet(`${head(isEdit ? 'Editar investimento' : '📈 Novo investimento')}
    <div class="amount-in"><span>R$</span><input id="iv-amt" inputmode="decimal" placeholder="0,00" value="${f.amount ? brlPlain(f.amount) : ''}" autocomplete="off"></div>
    <div class="field"><label>Onde você investiu?</label><div class="catpick" id="iv-inst"></div></div>
    <div class="field"><label>Data do investimento</label><input class="inp" type="date" id="iv-date" value="${f.date}"></div>
    <div class="field"><label>Descrição (opcional)</label><input class="inp" id="iv-desc" value="${esc(f.description || '')}" placeholder="Ex.: CDB, Tesouro Selic, reserva…"></div>
    <p class="note" style="margin:12px 4px 0">Sai do saldo disponível como transferência para investimento, sem contar como gasto.</p>
    <button class="btn block blue" id="iv-save" style="margin-top:16px">${isEdit ? 'Salvar alterações' : 'Registrar investimento'}</button>
    ${isEdit ? '<button class="btn danger block" id="iv-del" style="margin-top:10px">Excluir investimento</button>' : ''}`);
  const paint = () => { $('#iv-inst', sh).innerHTML = S.institutions.map(i => `<button class="chip cat ${f.institution === i.id ? 'on' : ''}" data-id="${i.id}">${i.emoji} ${esc(i.name)}</button>`).join('') + '<button class="chip new" data-new="1">＋ Nova</button>'; };
  $('#iv-inst', sh).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.new) { f.amount = parseMoney($('#iv-amt', sh).value); f.date = $('#iv-date', sh).value; f.description = $('#iv-desc', sh).value; const draft = { amount: f.amount, date: f.date, description: f.description }; sheetInstitution(null, id => sheetInv(inv, null, { ...draft, institution: id })); return; }
    f.institution = b.dataset.id; paint();
  };
  $('#iv-save', sh).onclick = () => {
    const v = parseMoney($('#iv-amt', sh).value); if (!v) { toast('Informe o valor investido 📈'); return; }
    if (!f.institution) { toast('Escolha a instituição'); return; }
    const data = { amount: v, date: $('#iv-date', sh).value || todayISO(), institution: f.institution, description: $('#iv-desc', sh).value.trim() };
    if (isEdit) Object.assign(S.investments.find(i => i.id === inv.id), data);
    else S.investments.push({ id: uid(), ...data, createdAt: new Date().toISOString() });
    S.settings.lastInst = f.institution;
    save(); closeSheet(); render(); toast(isEdit ? 'Investimento atualizado ✓' : `${brl(v)} investidos! 🌱`);
  };
  if (isEdit) $('#iv-del', sh).onclick = async () => {
    if (!(await ask(`Excluir este investimento de ${brl(inv.amount)}? O valor volta para o saldo disponível.`, 'Excluir'))) return;
    S.investments = S.investments.filter(i => i.id !== inv.id); save(); closeSheet(); render(); toast('Investimento excluído');
  };
  paint();
  if (!isEdit && !f.amount) setTimeout(() => $('#iv-amt', sh).focus(), 300);
}
function sheetInstitution(ins, after) {
  const isEdit = !!ins;
  const f = ins ? { ...ins } : { name: '', emoji: '🏦', color: PAL[S.institutions.length % PAL.length] };
  const sh = openSheet(`${head(isEdit ? 'Editar instituição' : 'Nova instituição')}
    <div class="field" style="margin-top:0"><label>Nome</label><input class="inp" id="in-name" value="${esc(f.name)}" placeholder="Ex.: Nubank, Inter, Tesouro Direto"></div>
    <div class="field"><label>Emoji</label><div class="emoji-grid" id="in-emo">${['🏦', '🧡', '🖤', '💜', '💚', '💛', '💙', '🌱', '🪙', '💰', '📈', '🐷', '✨', '🏛️', '💎', '🌸'].map(e => `<button data-v="${e}">${e}</button>`).join('')}</div></div>
    <div class="field"><label>Cor</label><div class="color-grid" id="in-col">${PAL.concat(['#ff8a3d', '#5c4a6b']).map(x => `<button data-v="${x}" style="background:${x}" aria-label="${x}"></button>`).join('')}</div></div>
    <button class="btn block" id="in-save" style="margin-top:18px">Salvar</button>
    ${isEdit ? '<button class="btn danger block" id="in-del" style="margin-top:10px">Excluir instituição</button>' : ''}`);
  const paint = () => { $$('#in-emo button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.emoji)); $$('#in-col button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.color)); };
  $('#in-emo', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.emoji = b.dataset.v; paint(); } };
  $('#in-col', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.color = b.dataset.v; paint(); } };
  $('#in-save', sh).onclick = () => {
    const name = $('#in-name', sh).value.trim(); if (!name) { toast('Dê um nome à instituição'); return; }
    if (S.institutions.some(x => norm(x.name) === norm(name) && (!ins || x.id !== ins.id))) { toast('Essa instituição já existe'); return; }
    let id;
    if (isEdit) { Object.assign(S.institutions.find(x => x.id === ins.id), { name, emoji: f.emoji, color: f.color }); id = ins.id; }
    else { id = uid(); S.institutions.push({ id, name, emoji: f.emoji, color: f.color }); }
    save();
    if (after) after(id); else { closeSheet(); render(); }
    toast('Instituição salva ✓');
  };
  if (isEdit) $('#in-del', sh).onclick = async () => {
    const n = S.investments.filter(i => i.institution === ins.id).length;
    if (n) { toast(`Ela tem ${n} aporte(s) registrados. Mude a instituição deles antes de excluir.`); return; }
    if (!(await ask(`Excluir “${ins.name}”?`, 'Excluir'))) return;
    S.institutions = S.institutions.filter(x => x.id !== ins.id); delete S.portfolio[ins.id]; save(); closeSheet(); render();
  };
  paint();
}
function sheetManageInst() {
  const sh = openSheet(`${head('🏦 Instituições')}
    <div class="card" style="padding:6px 16px">${S.institutions.map(i => `<button class="lrow" data-id="${i.id}"><div class="ic" style="background:${i.color}22">${i.emoji}</div><div class="tx2"><b>${esc(i.name)}</b><small>${S.investments.filter(x => x.institution === i.id).length} aporte(s)</small></div><span class="chev">›</span></button>`).join('')}</div>
    <button class="btn block" id="mi-new" style="margin-top:14px">＋ Nova instituição</button>`);
  $('.card', sh).onclick = e => { const b = e.target.closest('[data-id]'); if (b) sheetInstitution(S.institutions.find(i => i.id === b.dataset.id)); };
  $('#mi-new', sh).onclick = () => sheetInstitution(null);
}
function sheetPortfolio(id) {
  const ins = instOf(id); const pv = S.portfolio[id];
  const ap = S.investments.filter(i => i.institution === id).reduce((a, i) => a + i.amount, 0);
  const sh = openSheet(`${head(`${ins.emoji} ${esc(ins.name)}`)}
    <div class="kv"><span>Total aportado</span><b>${brl(ap)}</b></div>
    <div class="field"><label>Valor atual da carteira (do app da instituição)</label><input class="inp" id="pf-val" inputmode="decimal" placeholder="R$ 0,00" value="${pv ? brlPlain(pv.value) : ''}"></div>
    <div class="field"><label>Atualizado em</label><input class="inp" type="date" id="pf-date" value="${pv ? pv.at : todayISO()}"></div>
    <p class="note" style="margin:10px 4px 0">Só para acompanhar o rendimento: não muda seu saldo nem o total aportado. Deixe em branco para remover.</p>
    <button class="btn block blue" id="pf-save" style="margin-top:16px">Salvar</button>`);
  $('#pf-save', sh).onclick = () => {
    const v = parseMoney($('#pf-val', sh).value);
    if (v == null) delete S.portfolio[id]; else S.portfolio[id] = { value: v, at: $('#pf-date', sh).value || todayISO() };
    save(); closeSheet(); render(); toast('Carteira atualizada ✓');
  };
}

function catsByUsage() {
  const usage = {}, last = {};
  S.transactions.forEach(t => { if (t.categoryId) { usage[t.categoryId] = (usage[t.categoryId] || 0) + 1; if (!last[t.categoryId] || t.date > last[t.categoryId]) last[t.categoryId] = t.date; } });
  return S.categories.slice().sort((a, b) => (usage[b.id] || 0) - (usage[a.id] || 0) || (last[b.id] || '').localeCompare(last[a.id] || ''));
}
function guessEmoji(name) { const n = norm(name); for (const [re, e] of GUESS) if (re.test(n)) return e; return '🏷️'; }
function createCategory(name) {
  const ex = S.categories.find(c => norm(c.name) === norm(name)); if (ex) return ex;
  const c = { id: uid(), name: name.trim(), emoji: guessEmoji(name), color: PAL[S.categories.length % PAL.length] };
  S.categories.push(c); return c;
}

function sheetTx(tx, presetType) {
  const isEdit = !!tx;
  const f = tx ? { ...tx } : { type: presetType || 'expense', amount: null, date: todayISO(), description: '', categoryId: null, payment: S.settings.lastPay || 'pix', status: 'pago', fixed: false };
  // cartão: fatura escolhida à mão e compra parcelada
  f.invManual = !!(tx && tx.invoice); f.parc = false; f.n = 2; f.parts = null;
  if (tx && tx.inst) {
    const parts = groupTxs(tx.inst.g);
    Object.assign(f, { parc: true, n: parts.length, parts: parts.map(t => t.amount), amount: parts.reduce((a, t) => a + t.amount, 0), date: tx.inst.buy || parts[0].date, invoice: parts[0].invoice, invManual: true });
  }
  let newCatName = null; // categoria digitada ainda não criada
  const descs = [...new Set(S.transactions.filter(t => t.description).map(t => t.description))].slice(-200);
  const sh = openSheet(`${head(isEdit ? (tx.inst ? 'Editar compra parcelada' : 'Editar lançamento') : 'Novo lançamento')}
    <div class="seg" id="tx-type"><button data-v="expense">💸 Gasto</button><button data-v="income">💰 Entrada</button>${isEdit ? '' : '<button data-v="invest">📈 Investir</button>'}</div>
    <div class="amount-in"><span>R$</span><input id="tx-amt" inputmode="decimal" placeholder="0,00" value="${f.amount != null ? brlPlain(f.amount) : ''}" autocomplete="off"></div>
    <div class="field"><label>Descrição</label><input class="inp" id="tx-desc" list="tx-descs" placeholder="Ex.: Almoço na faculdade" value="${esc(f.description)}" autocomplete="off"><datalist id="tx-descs">${descs.map(d => `<option value="${esc(d)}">`).join('')}</datalist></div>
    <div id="exp-fields">
      <div class="field"><label>Categoria</label>
        <input class="inp" id="tx-catq" placeholder="Escreva para buscar ou criar…" autocomplete="off">
        <div class="catpick" id="tx-cats"></div></div>
      <div class="field"><label>Forma de pagamento</label><div class="pay" id="tx-pay">${Object.entries(PAYS).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div></div>
    </div>
    <div class="field"><label id="tx-datelbl">Data</label><input class="inp" type="date" id="tx-date" value="${f.date}"></div>
    <div id="cc-box">
      <div class="field"><label id="tx-invlbl">Em qual fatura deseja lançar esta compra?</label><select class="inp" id="tx-inv"></select><div class="note" id="tx-invnote" style="margin:6px 4px 0"></div></div>
      <div class="toggle-row" style="margin-top:12px"><div><span>Essa compra será parcelada?</span><small>As parcelas vão sozinhas para as próximas faturas</small></div><button class="sw" id="tx-parc" aria-label="Parcelada"></button></div>
      <div id="parc-box" class="card" style="margin-top:10px;padding:14px 16px">
        <div class="two"><div class="field" style="margin-top:0"><label>Parcelas</label><select class="inp" id="tx-n">${Array.from({ length: 23 }, (_, i) => `<option value="${i + 2}">${i + 2}x</option>`).join('')}</select></div>
          <div class="field" style="margin-top:0"><label>Valor de cada</label><div class="inp" id="tx-each" style="display:flex;align-items:center;font-weight:700"></div></div></div>
        <div id="tx-parts" style="margin-top:10px"></div>
        <div class="note" id="tx-psum" style="margin:8px 2px 0"></div>
        <button class="link" id="tx-eq" style="margin-top:8px">Dividir igualmente de novo</button>
      </div>
    </div>
    <div id="exp-more" style="margin-top:12px">
      <div class="toggle-row"><div><span>Ainda não paguei</span><small>Fica pendente e não sai do saldo</small></div><button class="sw" id="tx-pend" aria-label="Pendente"></button></div>
      <div class="toggle-row"><div><span>Gasto fixo</span><small>Separa fixos de variáveis nos relatórios</small></div><button class="sw" id="tx-fixed" aria-label="Fixo"></button></div>
    </div>
    <button class="btn block" id="tx-save" style="margin-top:18px">${isEdit ? 'Salvar alterações' : 'Salvar'}</button>
    ${isEdit ? `<button class="btn danger block" id="tx-del" style="margin-top:10px">${tx.inst ? 'Excluir compra parcelada' : 'Excluir lançamento'}</button>` : ''}`);

  const amt = $('#tx-amt', sh), desc = $('#tx-desc', sh), q = $('#tx-catq', sh);
  function paint() {
    $$('#tx-type button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.type));
    const exp = f.type === 'expense';
    $('#exp-fields', sh).style.display = exp ? '' : 'none';
    $('#exp-more', sh).style.display = exp ? '' : 'none';
    desc.placeholder = exp ? 'Ex.: Almoço na faculdade' : 'Ex.: Presente da vó';
    $$('#tx-pay button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.payment));
    $('#tx-pend', sh).classList.toggle('on', f.status === 'pendente');
    $('#tx-fixed', sh).classList.toggle('on', !!f.fixed);
    paintCard();
    paintCats();
  }
  const selInvoice = () => f.invManual && f.invoice ? f.invoice : invoiceKeyFor($('#tx-date', sh).value || todayISO());
  function paintCard() {
    const cc = f.type === 'expense' && f.payment === 'credito';
    $('#cc-box', sh).style.display = cc ? '' : 'none';
    $('#tx-datelbl', sh).textContent = cc ? 'Data da compra' : 'Data';
    if (!cc) return;
    const d = $('#tx-date', sh).value || todayISO();
    const sugg = invoiceKeyFor(d), sel = selInvoice();
    const keys = []; for (let k = addMonths(sugg, -2); k <= addMonths(sugg, 4); k = addMonths(k, 1)) keys.push(k);
    if (!keys.includes(sel)) keys.push(sel), keys.sort();
    $('#tx-inv', sh).innerHTML = keys.map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${monthCap(k)}${k === sugg ? ' (sugerida)' : ''}</option>`).join('');
    $('#tx-invlbl', sh).textContent = f.parc ? 'Em qual fatura vai a 1ª parcela?' : 'Em qual fatura deseja lançar esta compra?';
    $('#tx-invnote', sh).textContent = `Vence ${fmtDate(dateIn(sel, S.settings.dueDay))}. ` + (sel === sugg ? `Sugerida pela data: compras a partir do dia ${S.settings.closingDay + 1} vão para a fatura seguinte.` : 'Você escolheu uma fatura diferente da sugerida.') + (f.parc ? '' : ' Já sai do saldo agora.');
    $('#tx-parc', sh).classList.toggle('on', f.parc);
    $('#parc-box', sh).style.display = f.parc ? '' : 'none';
    if (!f.parc) return;
    const total = parseMoney(amt.value) || 0;
    if (!f.parts || f.parts.length !== f.n) f.parts = total ? splitEqual(total, f.n) : Array(f.n).fill(0);
    $('#tx-n', sh).value = String(f.n);
    const last = f.parts[f.parts.length - 1]; const eq = f.parts.slice(1).every(v => v === last) && Math.abs(f.parts[0] - last) < f.n;
    $('#tx-each', sh).textContent = f.parts[0] ? (eq ? brl(f.parts[f.parts.length - 1]) : 'valores diferentes') : '—';
    $('#tx-parts', sh).innerHTML = f.parts.map((v, i) => `<div class="kv" style="align-items:center;gap:10px"><span>${i + 1}/${f.n} · ${monthCap(addMonths(sel, i))}</span>
      <input class="inp" data-i="${i}" inputmode="decimal" value="${v ? brlPlain(v) : ''}" style="width:118px;min-height:40px;padding:8px 10px;text-align:right"></div>`).join('');
    const sum = f.parts.reduce((a, b) => a + b, 0);
    $('#tx-psum', sh).textContent = sum === total ? `Total: ${brl(sum)} em ${f.n} parcelas. Cada parcela sai do saldo no mês dela.` : `As parcelas somam ${brl(sum)} (valor total informado: ${brl(total)}). Ao salvar, vale a soma das parcelas.`;
  }
  function paintCats() {
    const qq = norm(q.value);
    let list = catsByUsage();
    if (qq) list = list.filter(c => norm(c.name).includes(qq));
    const exact = S.categories.some(c => norm(c.name) === qq);
    let html = list.slice(0, qq ? 30 : 14).map(c => `<button class="chip cat ${f.categoryId === c.id ? 'on' : ''}" data-id="${c.id}">${c.emoji} ${esc(c.name)}</button>`).join('');
    if (newCatName) html = `<button class="chip cat on" data-new="1">${guessEmoji(newCatName)} ${esc(newCatName)} <small>(nova)</small></button>` + html;
    if (qq && !exact && norm(newCatName) !== qq) html += `<button class="chip new" data-create="1">＋ Criar “${esc(q.value.trim())}”</button>`;
    if (!html) html = '<span class="note">Escreva o nome de uma categoria para criar a primeira ✨</span>';
    $('#tx-cats', sh).innerHTML = html;
  }
  $('#tx-type', sh).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'invest') { sheetInv(null, parseMoney(amt.value)); return; } f.type = b.dataset.v; paint(); };
  $('#tx-pay', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.payment = b.dataset.v; paint(); } };
  $('#tx-date', sh).onchange = paint;
  $('#tx-inv', sh).onchange = e => { f.invoice = e.target.value; f.invManual = e.target.value !== invoiceKeyFor($('#tx-date', sh).value || todayISO()); paintCard(); };
  $('#tx-parc', sh).onclick = () => { f.parc = !f.parc; f.parts = null; paintCard(); };
  $('#tx-n', sh).onchange = e => { f.n = Number(e.target.value); f.parts = null; paintCard(); };
  $('#tx-eq', sh).onclick = () => { f.parts = null; paintCard(); };
  amt.addEventListener('input', () => { if (f.parc) { f.parts = null; paintCard(); } });
  $('#tx-parts', sh).addEventListener('change', e => { const i = e.target.dataset.i; if (i == null) return; f.parts[+i] = parseMoney(e.target.value) || 0; paintCard(); });
  $('#tx-pend', sh).onclick = () => { f.status = f.status === 'pendente' ? 'pago' : 'pendente'; paint(); };
  $('#tx-fixed', sh).onclick = () => { f.fixed = !f.fixed; paint(); };
  q.oninput = paintCats;
  q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const v = q.value.trim(); if (v) { const ex = S.categories.find(c => norm(c.name) === norm(v)); if (ex) { f.categoryId = ex.id; newCatName = null; } else { newCatName = v; f.categoryId = null; } q.value = ''; paintCats(); } } };
  $('#tx-cats', sh).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.create) { newCatName = q.value.trim(); f.categoryId = null; q.value = ''; }
    else if (b.dataset.new) { newCatName = null; }
    else { f.categoryId = f.categoryId === b.dataset.id ? null : b.dataset.id; newCatName = null; q.value = ''; }
    paintCats();
  };
  // descrição já usada antes -> sugere a mesma categoria e forma de pagamento
  desc.onchange = () => {
    if (f.type !== 'expense' || f.categoryId || newCatName) return;
    const prev = S.transactions.slice().reverse().find(t => t.type === 'expense' && norm(t.description) === norm(desc.value));
    if (prev) { if (prev.categoryId) f.categoryId = prev.categoryId; if (prev.payment) f.payment = prev.payment; paint(); }
  };
  $('#tx-save', sh).onclick = () => {
    const v = parseMoney(amt.value);
    if (!v) { amt.focus(); toast('Informe o valor 💸'); return; }
    const date = $('#tx-date', sh).value || todayISO();
    if (f.type === 'expense' && newCatName) f.categoryId = createCategory(newCatName).id;
    const cc = f.type === 'expense' && f.payment === 'credito';
    const inv0 = cc ? selInvoice() : null;
    const wasGroup = !!(tx && tx.inst);
    if (cc && f.parc) {
      // compra parcelada: uma parcela por fatura, a partir da escolhida
      if (!f.parts || f.parts.length !== f.n) f.parts = splitEqual(v, f.n);
      if (f.parts.some(x => !x)) { toast('Preencha o valor de todas as parcelas'); return; }
      const g = wasGroup ? tx.inst.g : uid();
      const total = f.parts.reduce((a, b) => a + b, 0);
      const keep = wasGroup ? groupTxs(g)[0] : tx;
      if (isEdit) S.transactions = S.transactions.filter(t => wasGroup ? !(t.inst && t.inst.g === g) : t.id !== tx.id);
      f.parts.forEach((amount, i) => S.transactions.push({
        id: `${g}-${i + 1}`, type: 'expense', amount, date: addMonthsDate(date, i), description: desc.value.trim(),
        categoryId: f.categoryId || null, payment: 'credito', status: f.status, fixed: !!f.fixed,
        invoice: addMonths(inv0, i), inst: { g, n: i + 1, of: f.n, total, buy: date },
        createdAt: (keep && keep.createdAt) || new Date().toISOString()
      }));
      if (f.type === 'expense') S.settings.lastPay = f.payment;
      save(); closeSheet(); render();
      toast(`${f.n}x de ${brl(f.parts[f.parts.length - 1])} distribuídas nas faturas ✓`);
      return;
    }
    const base = { type: f.type, amount: v, date, description: desc.value.trim() };
    if (f.type === 'expense') Object.assign(base, { categoryId: f.categoryId || null, payment: f.payment, status: f.status, fixed: !!f.fixed, invoice: cc && inv0 !== invoiceKeyFor(date) ? inv0 : undefined, inst: undefined });
    else Object.assign(base, { categoryId: null, payment: null, status: 'pago', fixed: !!(tx && tx.recurringId), invoice: undefined, inst: undefined });
    if (isEdit && wasGroup) {
      // deixou de ser parcelada: vira uma compra só
      S.transactions = S.transactions.filter(t => !(t.inst && t.inst.g === tx.inst.g));
      S.transactions.push({ id: uid(), ...base, createdAt: new Date().toISOString() });
    } else if (isEdit) { const t = S.transactions.find(t => t.id === tx.id); Object.assign(t, base); if (!t.invoice) delete t.invoice; delete t.inst; }
    else { const t = { id: uid(), ...base, createdAt: new Date().toISOString() }; if (!t.invoice) delete t.invoice; delete t.inst; S.transactions.push(t); }
    if (f.type === 'expense') S.settings.lastPay = f.payment;
    save(); closeSheet(); render();
    toast(isEdit ? 'Alterações salvas ✓' : (f.type === 'expense' ? `Gasto de ${brl(v)} registrado ✓` : `Entrada de ${brl(v)} registrada ✓`));
  };
  if (isEdit) $('#tx-del', sh).onclick = async () => {
    if (tx.inst) {
      const n = groupTxs(tx.inst.g).length;
      if (!(await ask(`Excluir a compra parcelada inteira? As ${n} parcelas serão removidas de todas as faturas.`, 'Excluir'))) return;
      S.transactions = S.transactions.filter(x => !(x.inst && x.inst.g === tx.inst.g));
      save(); closeSheet(); render(); toast('Compra parcelada excluída'); return;
    }
    if (!(await ask('Excluir este lançamento?', 'Excluir'))) return;
    const t = S.transactions.find(x => x.id === tx.id);
    const r = t.recurringId && recById(t.recurringId);
    if (r && r.mode === 'auto') { r.skipped = r.skipped || []; if (!r.skipped.includes(t.recurringMonth)) r.skipped.push(t.recurringMonth); }
    S.transactions = S.transactions.filter(x => x.id !== tx.id);
    save(); closeSheet(); render(); toast('Lançamento excluído');
  };
  paint();
  if (!isEdit) setTimeout(() => amt.focus(), 300);
}

/* ---------- sheet: confirmar recorrência (Recebi / Paguei) ---------- */
function sheetConfirm(r, m) {
  const isIn = r.kind === 'income';
  const sh = openSheet(`${head(`${r.emoji || ''} ${esc(r.name)} de ${monthLabel(m)}`)}
    <p class="note" style="margin:0 4px 6px">${isIn ? 'Confirme quanto caiu e quando. Só a partir daqui o valor entra no saldo.' : 'Confirme o pagamento. Só a partir daqui o valor sai do saldo.'}</p>
    <div class="amount-in"><span>R$</span><input id="c-amt" inputmode="decimal" value="${brlPlain(r.amount)}"></div>
    <div class="field"><label>Data</label><input class="inp" type="date" id="c-date" value="${todayISO()}"></div>
    <button class="btn block" id="c-ok" style="margin-top:18px">${isIn ? 'Recebi ✓' : 'Paguei ✓'}</button>
    <button class="btn ghost block" id="c-skip" style="margin-top:10px">${isIn ? 'Não vou receber este mês' : 'Não vou pagar este mês'}</button>`);
  $('#c-ok', sh).onclick = () => {
    const v = parseMoney($('#c-amt', sh).value); if (!v) { toast('Informe o valor'); return; }
    S.transactions.push({
      id: uid(), type: isIn ? 'income' : 'expense', amount: v, date: $('#c-date', sh).value || todayISO(), description: r.name,
      categoryId: isIn ? null : (r.categoryId || null), payment: isIn ? null : (r.payment || 'pix'), status: 'pago', fixed: true,
      recurringId: r.id, recurringMonth: m, createdAt: new Date().toISOString()
    });
    save(); closeSheet(); render(); toast(isIn ? `${r.name} recebida! 💖 +${brl(v)}` : `${r.name} paga ✓`);
  };
  $('#c-skip', sh).onclick = () => { r.skipped = r.skipped || []; r.skipped.push(m); save(); closeSheet(); render(); toast('Ok, pulei este mês'); };
}

/* ---------- sheet: recorrência ---------- */
function sheetRec(r, kind) {
  const isEdit = !!r;
  const f = r ? { ...r } : { kind, name: '', emoji: kind === 'income' ? '💰' : '🔁', amount: null, day: 10, mode: kind === 'income' ? 'confirm' : 'auto', payment: kind === 'income' ? null : 'pix', categoryId: null, active: true };
  const hist = isEdit ? S.transactions.filter(t => t.recurringId === r.id).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const isIn = f.kind === 'income';
  const sh = openSheet(`${head(isEdit ? 'Editar ' + (isIn ? 'entrada mensal' : 'gasto fixo') : (isIn ? 'Nova entrada mensal' : 'Novo gasto fixo'))}
    <div class="two"><div class="field" style="margin-top:0"><label>Nome</label><input class="inp" id="r-name" value="${esc(f.name)}" placeholder="${isIn ? 'Ex.: Mesada' : 'Ex.: Spotify'}"></div>
      <div class="field" style="margin-top:0"><label>Valor</label><input class="inp" id="r-amt" inputmode="decimal" value="${f.amount != null ? brlPlain(f.amount) : ''}" placeholder="0,00"></div></div>
    <div class="two"><div class="field"><label>Todo dia</label><input class="inp" id="r-day" type="number" min="1" max="31" inputmode="numeric" value="${f.day}"></div>
      <div class="field"><label>Emoji</label><input class="inp" id="r-emo" value="${esc(f.emoji)}" maxlength="4"></div></div>
    ${isIn ? '' : `<div class="field"><label>Forma de pagamento</label><div class="pay" id="r-pay">${Object.entries(PAYS).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div></div>
      <div class="field"><label>Categoria (opcional)</label><select class="inp" id="r-cat"><option value="">Sem categoria</option>${S.categories.map(c => `<option value="${c.id}" ${c.id === f.categoryId ? 'selected' : ''}>${c.emoji} ${esc(c.name)}</option>`).join('')}</select></div>`}
    <div class="field"><label>Como lançar</label><div class="seg" id="r-mode"><button data-v="auto">Sozinho no dia</button><button data-v="confirm">Eu confirmo (${isIn ? '“Recebi”' : '“Paguei”'})</button></div></div>
    <div class="toggle-row" style="margin-top:14px"><div><span>Ativo</span><small>Desligue para pausar ou cancelar os próximos lançamentos</small></div><button class="sw" id="r-act"></button></div>
    ${isEdit ? '<p class="note" style="margin:10px 4px 0">Mudanças de valor valem para os próximos meses. Para corrigir um mês que já foi lançado, edite o lançamento no histórico abaixo.</p>' : ''}
    <button class="btn block" id="r-save" style="margin-top:16px">Salvar</button>
    ${isEdit ? `<h2 class="sec" style="font-size:16px">Histórico de ${isIn ? 'recebimentos' : 'pagamentos'}</h2><div class="txlist">${hist.map(txRow).join('') || '<div class="note" style="margin:0 4px">Nenhum lançamento ainda.</div>'}</div>
      <button class="btn danger block" id="r-del" style="margin-top:14px">Excluir ${isIn ? 'entrada mensal' : 'gasto fixo'}</button>` : ''}`);
  const paint = () => {
    $$('#r-mode button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.mode));
    $$('#r-pay button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.payment));
    $('#r-act', sh).classList.toggle('on', f.active);
  };
  $('#r-mode', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.mode = b.dataset.v; paint(); } };
  if (!isIn) $('#r-pay', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.payment = b.dataset.v; paint(); } };
  $('#r-act', sh).onclick = () => { f.active = !f.active; paint(); };
  $('.txlist', sh)?.addEventListener('click', e => { const b = e.target.closest('[data-act="editTx"]'); if (b) { e.stopPropagation(); sheetTx(S.transactions.find(t => t.id === b.dataset.id)); } });
  $('#r-save', sh).onclick = () => {
    const name = $('#r-name', sh).value.trim(); const v = parseMoney($('#r-amt', sh).value); const day = Math.max(1, Math.min(31, parseInt($('#r-day', sh).value) || 1));
    if (!name || !v) { toast('Preencha nome e valor'); return; }
    const data = { name, amount: v, day, emoji: $('#r-emo', sh).value.trim() || f.emoji, mode: f.mode, active: f.active, payment: isIn ? null : f.payment, categoryId: isIn ? null : ($('#r-cat', sh).value || null) };
    if (isEdit) {
      Object.assign(recById(r.id), data);
      // gasto fixo sem categoria recebe a categoria escolhida nos lançamentos antigos também
      if (!isIn && data.categoryId) S.transactions.forEach(t => { if (t.recurringId === r.id && !t.categoryId) t.categoryId = data.categoryId; });
    } else {
      const cur = ymOf(todayISO());
      S.recurring.push({ id: uid(), kind: f.kind, ...data, startMonth: cur > START ? cur : START, skipped: [] });
    }
    save(); closeSheet(); render(); toast('Salvo ✓');
  };
  if (isEdit) $('#r-del', sh).onclick = async () => {
    if (!(await ask(`Excluir “${r.name}”? Os lançamentos que já aconteceram continuam no histórico.`, 'Excluir'))) return;
    S.recurring = S.recurring.filter(x => x.id !== r.id); save(); closeSheet(); render();
  };
  paint();
}

/* ---------- sheet: categoria ---------- */
function sheetCat(c) {
  const isEdit = !!c;
  const f = c ? { ...c } : { name: '', emoji: '🏷️', color: PAL[S.categories.length % PAL.length] };
  const sh = openSheet(`${head(isEdit ? 'Editar categoria' : 'Nova categoria')}
    <div style="display:flex;align-items:center;gap:12px"><div id="c-prev" style="width:56px;height:56px;border-radius:18px;display:grid;place-items:center;font-size:28px;flex:none"></div>
      <input class="inp" id="c-name" value="${esc(f.name)}" placeholder="Nome da categoria"></div>
    <div class="field"><label>Emoji</label><div class="emoji-grid" id="c-emo">${EMOJIS.map(e => `<button data-v="${e}">${e}</button>`).join('')}</div></div>
    <div class="field"><label>Cor</label><div class="color-grid" id="c-col">${PAL.concat(['#ffc2d9', '#c2e1fd', '#11476c', '#9b7fd1']).map(x => `<button data-v="${x}" style="background:${x}" aria-label="${x}"></button>`).join('')}</div></div>
    <button class="btn block" id="c-save" style="margin-top:18px">Salvar</button>
    ${isEdit ? '<button class="btn danger block" id="c-del" style="margin-top:10px">Excluir categoria</button>' : ''}`);
  const paint = () => {
    $('#c-prev', sh).textContent = f.emoji; $('#c-prev', sh).style.background = f.color + '33';
    $$('#c-emo button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.emoji));
    $$('#c-col button', sh).forEach(b => b.classList.toggle('on', b.dataset.v === f.color));
  };
  $('#c-emo', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.emoji = b.dataset.v; paint(); } };
  $('#c-col', sh).onclick = e => { const b = e.target.closest('button'); if (b) { f.color = b.dataset.v; paint(); } };
  $('#c-name', sh).oninput = e => { if (!isEdit && f.emoji === '🏷️') { f.emoji = guessEmoji(e.target.value); paint(); } };
  $('#c-save', sh).onclick = () => {
    const name = $('#c-name', sh).value.trim(); if (!name) { toast('Dê um nome 🏷️'); return; }
    if (S.categories.some(x => norm(x.name) === norm(name) && (!c || x.id !== c.id))) { toast('Já existe uma categoria com esse nome'); return; }
    if (isEdit) Object.assign(S.categories.find(x => x.id === c.id), { name, emoji: f.emoji, color: f.color });
    else S.categories.push({ id: uid(), name, emoji: f.emoji, color: f.color });
    save(); closeSheet(); render(); toast('Categoria salva ✓');
  };
  if (isEdit) $('#c-del', sh).onclick = async () => {
    const n = S.transactions.filter(t => t.categoryId === c.id).length;
    if (!(await ask(n ? `Excluir “${c.name}”? ${n} lançamento(s) ficarão como “Sem categoria”.` : `Excluir “${c.name}”?`, 'Excluir'))) return;
    S.transactions.forEach(t => { if (t.categoryId === c.id) t.categoryId = null; });
    S.recurring.forEach(r => { if (r.categoryId === c.id) r.categoryId = null; });
    S.categories = S.categories.filter(x => x.id !== c.id); save(); closeSheet(); render();
  };
  paint();
}

/* ---------- sheet: fatura ---------- */
function sheetInvoice(key) {
  const inv = invoice(key);
  const sh = openSheet(`${head(`💳 Fatura de ${monthLabel(key)}`)}
    <p class="note" style="margin:-6px 4px 12px">Compras no crédito de ${fmtDate(inv.startDate)} a ${fmtDate(inv.closeDate)} · vence ${fmtDate(inv.dueDate)} ${invoiceBadge(inv)}</p>
    <div class="field" style="margin-top:0"><label>Valor total da fatura (do app do banco)</label><input class="inp" id="i-val" inputmode="decimal" placeholder="R$ 0,00" value="${inv.informed != null ? brlPlain(inv.informed) : ''}"></div>
    <div class="inv-compare"><div class="box"><small>Você registrou no crédito</small><b>${brl(inv.sum)}</b></div><div class="box"><small>Valor da fatura</small><b id="i-inf">${inv.informed == null ? '—' : brl(inv.informed)}</b></div></div>
    <div id="i-diff">${diffHTML(inv)}</div>
    <p class="note" style="margin:10px 4px 0">O valor da fatura serve só para conferir. Ele não vira despesa e não sai do saldo de novo, porque cada compra já foi descontada quando você registrou.</p>
    <div class="toggle-row" style="margin-top:14px"><div><span>Fatura paga</span><small id="i-pdate">${inv.paid ? 'Paga em ' + fmtDate(inv.paidAt) : 'Marque quando pagar'}</small></div><button class="sw ${inv.paid ? 'on' : ''}" id="i-paid"></button></div>
    <button class="btn block" id="i-save" style="margin-top:16px">Salvar</button>
    <h2 class="sec" style="font-size:16px">Compras desta fatura (${inv.purchases.length})</h2>
    <div class="txlist">${inv.purchases.map(txRow).join('') || '<div class="note" style="margin:0 4px">Nenhuma compra no crédito neste período.</div>'}</div>`);
  let paid = inv.paid;
  const inp = $('#i-val', sh);
  inp.oninput = () => {
    const v = parseMoney(inp.value); const tmp = { ...inv, informed: v, diff: v == null ? null : v - inv.sum };
    $('#i-inf', sh).textContent = v == null ? '—' : brl(v); $('#i-diff', sh).innerHTML = diffHTML(tmp);
  };
  $('#i-paid', sh).onclick = e => { paid = !paid; e.currentTarget.classList.toggle('on', paid); $('#i-pdate', sh).textContent = paid ? 'Paga hoje (' + fmtDate(todayISO()) + ')' : 'Marque quando pagar'; };
  $('.txlist', sh).addEventListener('click', e => { const b = e.target.closest('[data-act="editTx"]'); if (b) { e.stopPropagation(); sheetTx(S.transactions.find(t => t.id === b.dataset.id)); } });
  $('#i-save', sh).onclick = () => {
    const v = parseMoney(inp.value);
    const prev = S.invoices[key] || {};
    S.invoices[key] = { informed: v, paid, paidAt: paid ? (prev.paid ? prev.paidAt : todayISO()) : null };
    save(); closeSheet(); render(); toast(paid ? 'Fatura marcada como paga ✓' : 'Fatura salva ✓');
  };
}

/* ---------- sheet: perfil ---------- */
function sheetProfile() {
  const s = S.settings;
  const sh = openSheet(`${head('Meu perfil')}
    <div class="field" style="margin-top:0"><label>Como posso te chamar?</label><input class="inp" id="p-name" value="${esc(s.name)}"></div>
    <div class="field"><label>Saldo inicial (o que você tinha antes do primeiro lançamento)</label><input class="inp" id="p-bal" inputmode="decimal" value="${brlPlain(s.initialBalance || 0)}"></div>
    <div class="two"><div class="field"><label>Fatura fecha dia</label><input class="inp" id="p-close" type="number" min="1" max="28" value="${s.closingDay}"></div>
      <div class="field"><label>Fatura vence dia</label><input class="inp" id="p-due" type="number" min="1" max="31" value="${s.dueDay}"></div></div>
    <button class="btn block" id="p-save" style="margin-top:18px">Salvar</button>`);
  $('#p-save', sh).onclick = () => {
    s.name = $('#p-name', sh).value.trim();
    s.initialBalance = parseMoney($('#p-bal', sh).value) || 0;
    s.closingDay = Math.max(1, Math.min(28, parseInt($('#p-close', sh).value) || 9));
    s.dueDay = Math.max(1, Math.min(31, parseInt($('#p-due', sh).value) || 17));
    save(); closeSheet(); render(); toast('Perfil salvo ✓');
  };
}

/* ---------- histórico de entradas ---------- */
function sheetIncomes() {
  const inc = S.transactions.filter(t => t.type === 'income').sort((a, b) => b.date.localeCompare(a.date));
  let html = '', lm = '';
  for (const t of inc) { const m = ymOf(t.date); if (m !== lm) { const tot = inc.filter(x => ymOf(x.date) === m).reduce((s, x) => s + x.amount, 0); html += `<div class="day">${monthLabel(m)} · ${brl(tot)}</div>`; lm = m; } html += txRow(t); }
  const sh = openSheet(`${head('💰 Histórico de entradas')}
    <button class="btn block" id="h-new">+ Registrar entrada extra</button>
    <div class="txlist" style="margin-top:8px">${html || '<div class="empty">Nenhuma entrada ainda.</div>'}</div>`);
  $('#h-new', sh).onclick = () => sheetTx(null, 'income');
  $('.txlist', sh).addEventListener('click', e => { const b = e.target.closest('[data-act="editTx"]'); if (b) { e.stopPropagation(); sheetTx(S.transactions.find(t => t.id === b.dataset.id)); } });
}

/* ---------- backup ---------- */
function sheetBackup() {
  const sh = openSheet(`${head('💾 Backup')}
    <p class="note" style="margin:0 4px 14px">${HOSTED ? 'Seus dados já ficam salvos na sua conta do Claude e aparecem em qualquer aparelho em que você abrir o Porquinho. Aqui você pode exportar uma cópia extra, se quiser.' : 'Seus dados ficam só neste iPhone. O backup gera um arquivo com tudo. Guarde no iCloud Drive (app Arquivos) para recuperar se trocar ou formatar o celular.'}</p>
    <button class="btn block" id="b-exp">Fazer backup agora</button>
    <button class="btn ghost block" id="b-imp" style="margin-top:10px">Restaurar de um arquivo</button>
    <input type="file" id="b-file" accept=".json,application/json" style="display:none">
    <p class="note" style="margin:14px 4px 0">${S.settings.lastBackup ? 'Último backup: ' + fmtDate(S.settings.lastBackup) : 'Nenhum backup feito ainda.'}</p>`);
  $('#b-exp', sh).onclick = async () => {
    const name = `porquinho-backup-${todayISO()}.json`;
    if (HOSTED) {
      try {
        const dl = await claude.use('downloads'); if (!dl) { toast('Exportar não está disponível aqui'); return; }
        await dl.save({ filename: name, data: JSON.stringify(S, null, 1) });
        S.settings.lastBackup = todayISO(); save(); closeSheet(); render(); toast('Backup exportado ✓');
      } catch (e) { if (e && e.code !== 'declined') toast('Não deu para exportar agora'); }
      return;
    }
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    let ok = false;
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup Porquinho' }); ok = true; } }
    catch (e) { if (e.name === 'AbortError') return; }
    if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    S.settings.lastBackup = todayISO(); save(); closeSheet(); render(); toast('Backup feito ✓');
  };
  $('#b-imp', sh).onclick = () => $('#b-file', sh).click();
  $('#b-file', sh).onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !data.v || !Array.isArray(data.transactions)) throw new Error('inválido');
      if (!(await ask(`Restaurar este backup? Ele tem ${data.transactions.length} lançamentos e vai substituir os dados atuais.`, 'Restaurar'))) return;
      S = ensureShape(data); save(); closeSheet(); render(); toast('Backup restaurado ✓');
    } catch (_) { toast('Esse arquivo não é um backup do Porquinho'); }
  };
}

/* ---------- notificações ---------- */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function enablePush() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Permissão negada. Ative em Ajustes > Notificações > Porquinho.'); return null; }
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pubRaw = await crypto.subtle.exportKey('raw', keys.publicKey);
  const privJwk = await crypto.subtle.exportKey('jwk', keys.privateKey);
  const reg = await navigator.serviceWorker.ready;
  const old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: new Uint8Array(pubRaw) });
  const cfg = { subject: location.protocol === 'https:' ? location.origin : 'mailto:porquinho@example.com', publicKey: b64u(pubRaw), privateKey: privJwk.d, subscription: sub.toJSON(), url: location.href.split('#')[0] };
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));
  S.settings.notif = { code, at: todayISO() }; save();
  return code;
}
function sheetNotif() {
  if (HOSTED) return sheetReminders();
  const n = S.settings.notif;
  let body;
  if (!pushSupported() || !isStandalone()) {
    body = `<p class="note" style="margin:0 4px 10px">Para receber notificações no iPhone, o Porquinho precisa estar na Tela de Início (iOS 16.4 ou mais recente):</p>
      <ol class="steps"><li>Abra o link do Porquinho no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (o quadrado com a seta ↑).</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra o Porquinho pelo ícone 🐷 e volte aqui.</li></ol>`;
  } else {
    body = `<p class="note" style="margin:0 4px 12px">Você vai receber: 💖 dia 15 às 9h, “Sua mesada caiu?” · 💳 dia 17 às 9h, “Conferir e pagar fatura do cartão de crédito” · 💾 dia 1, lembrete de backup.</p>
      ${n ? `<div class="diff ok" style="margin-bottom:12px">Notificações ativadas neste iPhone ✓</div>` : ''}
      <button class="btn block" id="n-on">${n ? 'Gerar novo código' : 'Ativar notificações'}</button>
      <div id="n-code" style="${n ? '' : 'display:none'}">
        <p class="note" style="margin:14px 4px 6px"><b>Último passo (só uma vez):</b> copie o código abaixo e cole no GitHub como o segredo <b>PUSH_CONFIG</b>. O passo a passo está no guia.</p>
        <code class="blk" id="n-txt">${n ? esc(n.code) : ''}</code>
        <div class="row-btns" style="margin-top:10px"><button class="btn ghost" id="n-copy">Copiar código</button><button class="btn ghost" id="n-test">Testar aqui</button></div>
      </div>`;
  }
  const sh = openSheet(`${head('🔔 Notificações')}${body}`);
  const on = $('#n-on', sh);
  if (on) on.onclick = async () => {
    on.disabled = true; on.textContent = 'Ativando…';
    try { const code = await enablePush(); if (code) { $('#n-txt', sh).textContent = code; $('#n-code', sh).style.display = ''; on.textContent = 'Gerar novo código'; toast('Notificações ativadas ✓'); } else on.textContent = 'Ativar notificações'; }
    catch (e) { toast('Não deu certo: ' + e.message); on.textContent = 'Ativar notificações'; }
    on.disabled = false;
  };
  const cp = $('#n-copy', sh);
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText($('#n-txt', sh).textContent); toast('Código copiado ✓'); } catch (_) { toast('Segure o código para copiar'); } };
  const ts = $('#n-test', sh);
  if (ts) ts.onclick = async () => { const reg = await navigator.serviceWorker.ready; reg.showNotification('Porquinho 🐷', { body: 'As notificações estão funcionando! ✨', icon: 'icons/icon-192.png' }); };
}

/* ---------- ações ---------- */
const ACT = {
  tab: d => go(d.tab),
  editTx: d => sheetTx(S.transactions.find(t => t.id === d.id)),
  confirmRec: d => sheetConfirm(recById(d.id), d.m),
  openInvoice: d => sheetInvoice(d.key),
  invPaid: d => { const p = S.invoices[d.key] || {}; p.paid = !p.paid; p.paidAt = p.paid ? todayISO() : null; S.invoices[d.key] = p; save(); render(); toast(p.paid ? 'Fatura marcada como paga ✓' : 'Fatura desmarcada'); },
  toggleHide: () => { S.settings.hideBalance = !S.settings.hideBalance; save(); render(); },
  lcMonth: d => { UI.lc.month = shiftMonth(UI.lc.month, +d.d); UI.lc.cat = 'all'; render(); },
  anMonth: d => { UI.an.month = shiftMonth(UI.an.month, +d.d); render(); },
  anMode: d => { UI.an.mode = d.v; render(); },
  lcf: d => { UI.lc[d.k] = d.v; if (d.k === 'cat' && d.v !== 'all') UI.lc.type = 'all'; render(); },
  editRec: d => sheetRec(recById(d.id)),
  newRec: d => sheetRec(null, d.kind),
  editCat: d => sheetCat(S.categories.find(c => c.id === d.id)),
  newCat: () => sheetCat(null),
  extras: () => sheetIncomes(),
  openProfile: () => sheetProfile(),
  openNotif: () => sheetNotif(),
  openBackup: () => sheetBackup(),
  newInv: () => sheetInv(null),
  editInv: d => sheetInv(S.investments.find(i => i.id === d.id)),
  invYear: d => { const cy = todayISO().slice(0, 4); const ys = [...new Set([cy, ...S.investments.map(i => i.date.slice(0, 4))])].sort(); const i = ys.indexOf(UI.ivt.year) + Number(d.d); if (ys[i]) UI.ivt.year = ys[i]; render(); },
  invPick: d => { UI.ivt.year = d.y; render(); },
  manageInst: () => sheetManageInst(),
  editPort: d => sheetPortfolio(d.id)
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.closest('.sheet .txlist')) return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el.dataset); }
});

function askPersist() { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (_) { } }
function handleHash() {
  const h = location.hash.slice(1); if (!h || !S) return;
  history.replaceState(null, '', location.pathname + location.search);
  const cur = ymOf(todayISO());
  if (h === 'fatura') sheetInvoice(cur);
  else if (h === 'mesada') { const r = recById('mesada'); if (r && predicted(cur).some(p => p.r.id === 'mesada')) sheetConfirm(r, cur); }
  else if (h === 'backup') sheetBackup();
  else if (h === 'novo') sheetTx(null);
}

/* ---------- confirmação dentro do app ---------- */
function ask(msg, okLabel = 'Confirmar') {
  return new Promise(res => {
    const box = document.createElement('div');
    box.className = 'ask';
    box.innerHTML = `<div class="ask-card"><p></p><div class="row-btns"><button class="btn ghost" data-v="0">Cancelar</button><button class="btn" data-v="1"></button></div></div>`;
    box.querySelector('p').textContent = msg; box.querySelector('[data-v="1"]').textContent = okLabel;
    box.onclick = e => { const b = e.target.closest('[data-v]'); if (!b && e.target !== box) return; box.remove(); res(!!b && b.dataset.v === '1'); };
    document.body.appendChild(box);
  });
}

/* ---------- lembretes no calendário (versão claude.ai) ---------- */
function icsText() {
  const today = todayISO(); const url = location.href.split('#')[0];
  const first = (day) => { let m = ymOf(today) < START ? START : ymOf(today); if (dateIn(m, day) < today) m = addMonths(m, 1); return dateIn(m, day).replace(/-/g, ''); };
  const ev = (uidk, day, title, desc) => [
    'BEGIN:VEVENT', `UID:porquinho-${uidk}@porquinho`, `DTSTAMP:${today.replace(/-/g, '')}T120000Z`,
    `DTSTART:${first(day)}T090000`, `DTEND:${first(day)}T091500`, `RRULE:FREQ=MONTHLY;BYMONTHDAY=${day}`,
    `SUMMARY:${title}`, `DESCRIPTION:${desc}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  const mes = S.recurring.find(r => r.id === 'mesada');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Porquinho//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...ev('mesada', mes ? mes.day : 15, '💖 Porquinho: sua mesada caiu?', 'Abra o Porquinho e toque em Recebi.'),
    ...ev('fatura', S.settings.dueDay, '💳 Conferir e pagar fatura do cartão de crédito', 'Abra o Porquinho > Contas > Fatura: informe o valor\\, confira e marque como paga.'),
    'END:VCALENDAR'].join('\r\n');
}
function sheetReminders() {
  const mes = S.recurring.find(r => r.id === 'mesada');
  const sh = openSheet(`${head('🔔 Lembretes no iPhone')}
    <p class="note" style="margin:0 4px 12px">Para o iPhone te avisar mesmo com o Porquinho fechado, os lembretes ficam no Calendário do iPhone, que notifica sozinho todo mês:</p>
    <div class="card" style="padding:6px 16px;margin-bottom:12px">
      <div class="rem"><div class="ic" style="background:#e8f1fb">💖</div><div class="rtx"><b>Sua mesada caiu?</b><small>Todo dia ${mes ? mes.day : 15}, às 9h</small></div></div>
      <div class="rem"><div class="ic" style="background:#e8eefa">💳</div><div class="rtx"><b>Conferir e pagar fatura do cartão de crédito</b><small>Todo dia ${S.settings.dueDay}, às 9h</small></div></div>
    </div>
    <button class="btn block" id="rm-ics">Adicionar ao Calendário</button>
    <p class="note" style="margin:10px 4px 0">Ao tocar, salve o arquivo e abra. O iPhone mostra “Adicionar tudo”. Se não aparecer, faça à mão em 1 minuto:</p>
    <ol class="steps" style="margin-top:6px"><li>Abra o app <b>Lembretes</b> e crie “Conferir e pagar fatura do cartão de crédito”.</li><li>Toque no ⓘ, ligue <b>Data</b> (dia ${S.settings.dueDay}) e <b>Hora</b> (9:00).</li><li>Em <b>Repetir</b>, escolha <b>Mensalmente</b>.</li><li>Repita com “Minha mesada caiu?” no dia ${mes ? mes.day : 15}.</li></ol>`);
  $('#rm-ics', sh).onclick = async () => {
    try {
      const dl = await claude.use('downloads'); if (!dl) { toast('Use o passo a passo à mão abaixo'); return; }
      await dl.save({ filename: 'porquinho-lembretes.ics', data: icsText() });
      toast('Arquivo salvo, agora abra ele ✓');
    } catch (e) { if (e && e.code !== 'declined') toast('Não deu: use o passo a passo abaixo'); }
  };
}

/* ---------- sincronização com a conta (versão claude.ai) ---------- */
const SYNC_KEY = 'porquinho.synced';
const Sync = { col: null, ready: false, synced: {}, timer: null, busy: false, again: false, status: HOSTED ? 'loading' : 'local', booted: false };
try { Sync.synced = JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch (_) { }
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function groupDocs(st) {
  const docs = { meta: canon({ v: st.v, settings: st.settings, categories: st.categories, recurring: st.recurring, invoices: st.invoices, investments: st.investments || [], institutions: st.institutions || [], portfolio: st.portfolio || {} }) };
  const by = {};
  for (const t of st.transactions) (by['m-' + ymOf(t.date)] = by['m-' + ymOf(t.date)] || []).push(t);
  for (const k of Object.keys(by)) docs[k] = canon({ txs: by[k].slice().sort((a, b) => a.id < b.id ? -1 : 1) });
  return docs;
}
function stateFromServer(map) {
  const meta = map.meta;
  const st = { v: meta.v || 1, settings: meta.settings, categories: meta.categories || [], recurring: meta.recurring || [], invoices: meta.invoices || {}, investments: meta.investments || [], institutions: meta.institutions || [], portfolio: meta.portfolio || {}, transactions: [] };
  for (const [k, d] of Object.entries(map)) if (k.startsWith('m-')) st.transactions.push(...(d.txs || []));
  return ensureShape(JSON.parse(JSON.stringify(st)));
}
function persistSynced() { try { localStorage.setItem(SYNC_KEY, JSON.stringify(Sync.synced)); } catch (_) { } }
function syncNote() {
  if (!HOSTED) return 'Porquinho 🐷 · seus dados ficam só neste aparelho';
  return { ok: '☁️ Tudo salvo na sua conta', saving: '☁️ Salvando…', loading: '☁️ Conectando à sua conta…', offline: '⚠️ Sem conexão: salvo neste aparelho, sincroniza quando voltar', local: '⚠️ Salvando só neste aparelho (entre na sua conta do Claude para guardar na nuvem)', erro: '⚠️ Não consegui salvar na conta agora. Vou tentar de novo.' }[Sync.status] || '';
}
function setSync(st) { Sync.status = st; const n = document.getElementById('sync-note'); if (n) n.textContent = syncNote(); }
function scheduleFlush() { if (!Sync.ready) return; clearTimeout(Sync.timer); Sync.timer = setTimeout(flush, 500); }
async function flush() {
  if (!Sync.ready || !S) return;
  if (Sync.busy) { Sync.again = true; return; }
  Sync.busy = true; Sync.again = false;
  try {
    const docs = groupDocs(S); let wrote = false;
    for (const k of Object.keys(docs)) if (docs[k] !== Sync.synced[k]) {
      if (!wrote) { setSync('saving'); wrote = true; }
      await Sync.col.doc(k).set(JSON.parse(docs[k])); Sync.synced[k] = docs[k];
    }
    for (const k of Object.keys(Sync.synced)) if (!(k in docs)) { await Sync.col.doc(k).delete(); delete Sync.synced[k]; wrote = true; }
    persistSynced(); setSync('ok');
  } catch (e) {
    setSync('erro');
    if (e && e.code === 'quota_exceeded') toast('O espaço do Porquinho na conta encheu. Exporte um backup.');
    else setTimeout(scheduleFlush, 8000);
  } finally {
    Sync.busy = false;
    if (Sync.again) scheduleFlush();
  }
}
function bootLocal(status) {
  if (Sync.ready) return;
  setSync(status);
  if (!Sync.booted) { Sync.booted = true; if (!S) S = load(); render(); }
}
function onServer(snap) {
  const map = {}; for (const d of snap.docs) if (d.exists) map[d.id] = d.data();
  const serverDocs = map.meta ? groupDocs(stateFromServer(map)) : {};
  if (!Sync.ready) {
    // primeira resposta: junta o que veio da conta com o que foi feito neste aparelho e ainda não subiu
    if (!map.meta) { /* conta vazia: o que existir aqui sobe */ }
    else {
      const server = stateFromServer(map);
      if (S) {
        const local = groupDocs(S), base = Sync.synced;
        const changed = new Set([...Object.keys(local), ...Object.keys(base)].filter(k => local[k] !== base[k]));
        if (changed.has('meta')) Object.assign(server, { settings: S.settings, categories: S.categories, recurring: S.recurring, invoices: S.invoices, investments: S.investments, institutions: S.institutions, portfolio: S.portfolio });
        for (const k of changed) {
          if (k === 'meta') continue;
          const m = k.slice(2);
          const localIds = new Set(S.transactions.filter(t => ymOf(t.date) === m).map(t => t.id));
          const baseIds = base[k] ? JSON.parse(base[k]).txs.map(t => t.id) : [];
          const removed = new Set(baseIds.filter(id => !localIds.has(id)));
          server.transactions = server.transactions.filter(t => !(ymOf(t.date) === m && (removed.has(t.id) || localIds.has(t.id))));
          server.transactions.push(...S.transactions.filter(t => ymOf(t.date) === m));
        }
        const seen = new Set(); server.transactions = server.transactions.reverse().filter(t => seen.has(t.id) ? false : seen.add(t.id)).reverse();
      }
      S = server;
    }
    Sync.synced = serverDocs; persistSynced();
    Sync.ready = true; Sync.booted = true; setSync('ok');
    try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { }
    if (!$('#sheet-root .sheet')) render();
    if (S) scheduleFlush();
    return;
  }
  // atualizações vindas de outro aparelho
  if (snap.metadata.hasPendingWrites) return;
  const same = Object.keys(serverDocs).length === Object.keys(Sync.synced).length && Object.keys(serverDocs).every(k => serverDocs[k] === Sync.synced[k]);
  if (same || !map.meta) return;
  const local = groupDocs(S);
  const localClean = Object.keys(local).length === Object.keys(Sync.synced).length && Object.keys(local).every(k => local[k] === Sync.synced[k]);
  if (!localClean || Sync.busy) return; // a escrita daqui vence
  S = stateFromServer(map); Sync.synced = serverDocs; persistSynced();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { }
  if (!$('#sheet-root .sheet')) render();
}
async function connect() {
  const timer = setTimeout(() => bootLocal('offline'), 10000);
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = user ? await user.id() : null;
    if (!db || !id) { clearTimeout(timer); bootLocal('local'); return; }
    Sync.col = db.collection('data/users/' + id);
    Sync.col.onSnapshot(snap => {
      if (snap.metadata.fromCache) return;
      clearTimeout(timer); onServer(snap);
    }, () => { clearTimeout(timer); if (!Sync.ready) bootLocal('offline'); else setSync('erro'); });
  } catch (_) { clearTimeout(timer); bootLocal('local'); }
}

/* ---------- início ---------- */
function init() {
  // ícones da barra
  const icons = { inicio: IC.home, lancamentos: IC.list, analise: IC.chart, investir: IC.grow, contas: IC.wallet };
  $$('.tab').forEach(b => { b.querySelector('.ti').outerHTML = icons[b.dataset.tab]; b.onclick = () => go(b.dataset.tab); });
  $('#fab').innerHTML = IC.plus;
  $('#fab').onclick = () => S && sheetTx(null);
  S = load();
  if (HOSTED) {
    if (S) render(); else $('#view').innerHTML = '<div class="onb"><img src="icons/icon-512.png" alt=""><h1>Porquinho</h1><p>Abrindo seus dados… 🐷</p></div>', $('#tabbar').style.display = 'none';
    connect();
  } else render();
  handleHash();
  window.addEventListener('hashchange', handleHash);
  // ao voltar para o app (ex.: virou o dia), recalcula
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !$('#sheet-root .sheet')) render(); });
  if (!HOSTED && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  askPersist();
}
init();
