import { generate, normalize, format, unmask, CITIES, FIELDS, TABS, LINKED } from './generators.js';
import { insertInPage } from './insert.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const HINT = 'Clique no valor para copiar. Em destaque, o dígito verificador.';
const BATCH_KEYS = ['cpf', 'rg', 'cnh', 'pis', 'cns', 'titulo', 'cnpj', 'cnpja', 'ie', 'placa', 'renavam', 'chassi', 'nome', 'email', 'cel', 'cep'];
const STORE = 'state-v1';

// O popup fecha ao clicar na página; guardar os dados mantém a mesma pessoa durante o preenchimento.
const defaults = { dark: matchMedia('(prefers-color-scheme: dark)').matches, mask: true, auto: false, uf: '', tab: 0, batchKey: 'cpf', qty: 20, format: 'Linhas', data: null };
const state = { ...defaults, ...load() };
if (!state.data || Object.keys(FIELDS).some((k) => typeof state.data[k] !== 'string')) state.data = generate(state.uf);
let query = '';
let batch = [];
let timer;

function load() { try { return JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { return {}; } }
function set(patch) { Object.assign(state, patch); localStorage.setItem(STORE, JSON.stringify(state)); render(); }
const shown = (key) => format(key, state.data[key], state.mask);

function visibleKeys() {
  const q = normalize(query.trim());
  return q ? Object.keys(FIELDS).filter((k) => normalize(`${FIELDS[k].label} ${k}`).includes(q)) : TABS[state.tab].keys;
}

function say(message, key) {
  clearTimeout(timer);
  $$('.status').forEach((el) => { el.textContent = message; });
  $$('.value').forEach((el) => {
    const copied = el.parentElement.dataset.key === key;
    el.classList.toggle('copied', copied);
    el.querySelector('use').setAttribute('href', copied ? '#i-check' : '#i-copy');
  });
  timer = setTimeout(resetStatus, 2600);
}
function resetStatus() { say(''); clearTimeout(timer); $('#home .status').textContent = HINT; }

async function copy(text, message, key) {
  try { await navigator.clipboard.writeText(text); say(message, key); } catch { say('Não foi possível copiar. Tente de novo.'); }
}

async function insert(key) {
  const { label } = FIELDS[key];
  const value = shown(key);
  let results;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    results = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: insertInPage, args: [value, FIELDS[key].mask ? unmask(value) : value] });
  } catch { return say('O Chrome não permite inserir nesta página.'); }
  const result = results.map((r) => r.result).find(Boolean);
  say({ ok: `${label} inserido na página`, readonly: 'O campo em foco é somente leitura.', mismatch: `O campo em foco não aceita ${label}.` }[result] ?? 'Clique num campo da página e tente de novo.');
}

function regenerate(key) {
  const next = generate(state.uf);
  const data = { ...state.data };
  for (const k of LINKED.find((group) => group.includes(key)) ?? [key]) data[k] = next[k];
  set({ data });
  if (state.auto) copy(shown(key), `${FIELDS[key].label} gerado e copiado`, key);
}

function renderRows() {
  const keys = visibleKeys();
  const box = $('#rows');
  // Só recria as linhas quando a lista muda, para não perder o foco do teclado.
  if (box.dataset.keys !== keys.join()) {
    box.dataset.keys = keys.join();
    box.replaceChildren(...keys.map((key) => {
      const row = $('#row').content.firstElementChild.cloneNode(true);
      row.dataset.key = key;
      row.querySelector('.label').textContent = FIELDS[key].label;
      row.querySelector('.text').classList.toggle('plain', !!FIELDS[key].text);
      row.querySelector('[data-act=insert]').setAttribute('aria-label', `Inserir ${FIELDS[key].label} no campo da página`);
      row.querySelector('[data-act=again]').setAttribute('aria-label', `Gerar outro ${FIELDS[key].label}`);
      return row;
    }));
    box.scrollTop = 0;
  }
  for (const row of box.children) {
    const { key } = row.dataset;
    const value = shown(key);
    const cut = value.length - (FIELDS[key].dv ?? 0);
    row.querySelector('.head').textContent = value.slice(0, cut);
    row.querySelector('b').textContent = value.slice(cut);
    const button = row.querySelector('.value');
    button.title = value;
    button.setAttribute('aria-label', `Copiar ${FIELDS[key].label} ${value}`);
  }
  box.hidden = !keys.length;
  $('#empty').hidden = keys.length > 0;
}

function makeBatch() { batch = Array.from({ length: state.qty }, () => generate(state.uf)[state.batchKey]); }
function batchText() {
  const list = batch.map((v) => format(state.batchKey, v, state.mask));
  if (state.format === 'JSON') return JSON.stringify(list, null, 2);
  return (state.format === 'CSV' ? [state.batchKey, ...list] : list).join('\n');
}

function render() {
  document.documentElement.classList.toggle('dark', state.dark);
  $$('[role=switch]').forEach((el) => el.setAttribute('aria-checked', state[el.dataset.toggle]));
  [...$('#tabs').children].forEach((el, i) => el.setAttribute('aria-pressed', !query.trim() && i === state.tab));
  [...$('#formats').children].forEach((el) => el.setAttribute('aria-pressed', el.textContent === state.format));
  renderRows();
  $('#batch-text').textContent = batchText();
}

const button = (text, onClick) => { const b = document.createElement('button'); b.textContent = text; b.onclick = onClick; return b; };
$('#tabs').append(...TABS.map((t, i) => button(t.label, () => { query = $('#query').value = ''; set({ tab: i }); })));
$('#formats').append(...['Linhas', 'CSV', 'JSON'].map((f) => button(f, () => set({ format: f }))));
$('#batch-key').append(...BATCH_KEYS.map((k) => new Option(FIELDS[k].label, k)));
$('#uf').append(...CITIES.map((c) => new Option(c[1], c[1])));
$('#batch-key').value = state.batchKey;
$('#batch-qty').value = state.qty;
$('#uf').value = state.uf;

$$('[data-toggle]').forEach((el) => { el.onclick = () => set({ [el.dataset.toggle]: !state[el.dataset.toggle] }); });
$$('[data-go]').forEach((el) => {
  el.onclick = () => {
    $$('.screen').forEach((s) => { s.hidden = s.id !== el.dataset.go; });
    if (el.dataset.go === 'batch') { makeBatch(); render(); }
    resetStatus();
    $(`#${el.dataset.go} ${el.dataset.go === 'home' ? '#query' : 'button'}`).focus();
  };
});
$('#query').oninput = (e) => { query = e.target.value; render(); };
$('#rows').onclick = (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const { key } = e.target.closest('.row').dataset;
  if (act === 'copy') copy(shown(key), `${FIELDS[key].label} copiado`, key);
  if (act === 'insert') insert(key);
  if (act === 'again') regenerate(key);
};
$('#generate-all').onclick = () => { set({ data: generate(state.uf) }); say('Novos dados gerados em todas as abas'); };
$('#copy-json').onclick = () => {
  const keys = visibleKeys();
  if (!keys.length) return say('Nada para copiar.');
  copy(JSON.stringify(Object.fromEntries(keys.map((k) => [k, shown(k)])), null, 2), query.trim() ? 'Resultados copiados em JSON' : `${TABS[state.tab].label} copiado em JSON`);
};
$('#uf').onchange = (e) => set({ uf: e.target.value, data: generate(e.target.value) });
$('#batch-key').onchange = (e) => { state.batchKey = e.target.value; makeBatch(); set({}); };
$('#batch-qty').oninput = (e) => { state.qty = Math.min(1000, Math.max(1, parseInt(e.target.value, 10) || 1)); makeBatch(); set({}); };
$('#batch-qty').onchange = (e) => { e.target.value = state.qty; };
$('#batch-again').onclick = () => { makeBatch(); render(); };
$('#batch-copy').onclick = () => copy(batchText(), batch.length === 1 ? '1 item copiado' : `${batch.length} itens copiados`);

set({});
resetStatus();
$('#query').focus();
