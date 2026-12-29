// Validadores escritos à parte dos geradores e aferidos com exemplos conhecidos.
import assert from 'node:assert/strict';
import { generate, cnpjFrom, unmask, CITIES, FIELDS, TABS } from '../generators.js';

const nums = (s) => [...unmask(s)].map((c) => (c === 'X' ? 10 : Number(c)));
const dot = (d, w) => w.reduce((t, x, i) => t + x * d[i], 0);
const desc = (from, n) => Array.from({ length: n }, (_, i) => from - i);

const valid = {
  cpf: (s) => { const d = nums(s); return [9, 10].every((k) => ((dot(d, desc(k + 1, k)) * 10) % 11) % 10 === d[k]); },
  rg: (s) => dot(nums(s), [2, 3, 4, 5, 6, 7, 8, 9, 100]) % 11 === 0,
  cnh: (s) => { const d = nums(s); let a = dot(d, desc(9, 9)) % 11, less = 0; if (a > 9) { a = 0; less = 2; } let b = (dot(d, [1, 2, 3, 4, 5, 6, 7, 8, 9]) % 11) - less; if (b < 0) b += 11; if (b > 9) b = 0; return d.length === 11 && a === d[9] && b === d[10]; },
  pis: (s) => { const d = nums(s); return ((dot(d, [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) * 10) % 11) % 10 === d[10]; },
  cns: (s) => nums(s).length === 15 && dot(nums(s), desc(15, 15)) % 11 === 0,
  titulo: (s) => { const d = nums(s), sp = d[8] === 0 && (d[9] === 1 || d[9] === 2), f = (r) => (r === 10 ? 0 : r === 0 && sp ? 1 : r); return d.length === 12 && f(dot(d, [2, 3, 4, 5, 6, 7, 8, 9]) % 11) === d[10] && f((d[8] * 7 + d[9] * 8 + d[10] * 9) % 11) === d[11]; },
  cnpj: (s) => { const d = [...unmask(s)].map((c) => c.charCodeAt(0) - 48); return d.length === 14 && [12, 13].every((n) => { let w = 2, t = 0; for (let i = n - 1; i >= 0; i--) { t += d[i] * w; w = w === 9 ? 2 : w + 1; } return (t % 11 < 2 ? 0 : 11 - (t % 11)) === d[n]; }); },
  ie: (s) => { const d = nums(s); return d.length === 12 && (dot(d, [1, 3, 4, 5, 6, 7, 8, 10]) % 11) % 10 === d[8] && (dot(d, [3, 2, 10, 9, 8, 7, 6, 5, 4, 3, 2]) % 11) % 10 === d[11]; },
  renavam: (s) => { const d = nums(s), r = dot(d, [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) % 11; return d.length === 11 && (r < 2 ? 0 : 11 - r) === d[10]; },
  chassi: (s) => { const map = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9, S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 }; const r = dot([...s].map((c) => map[c] ?? Number(c)), [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]) % 11; return /^[A-HJ-NPR-Z0-9]{17}$/.test(s) && s[8] === (r === 10 ? 'X' : String(r)); },
  agencia: (s) => dot(nums(s), [5, 4, 3, 2, 1]) % 11 === 0,
  conta: (s) => dot(nums(s), desc(9, 9)) % 11 === 0,
  cartao: (s) => nums(s).reverse().reduce((t, x, i) => t + (i % 2 ? (x > 4 ? x * 2 - 9 : x * 2) : x), 0) % 10 === 0
};
valid.cnpja = valid.cnpj;

const known = { cpf: '529.982.247-25', cnh: '62472927637', titulo: '102385010671', cnpj: '11.222.333/0001-81', cnpja: '12.ABC.345/01DE-35', ie: '110.042.490.114', renavam: '00639884962', chassi: '1M8GDM9AXKP042788' };
for (const [k, v] of Object.entries(known)) assert.ok(valid[k](v), `exemplo conhecido de ${k}: ${v}`);
assert.equal(cnpjFrom('12ABC34501DE'), '12.ABC.345/01DE-35');

const shape = {
  nasc: /^\d\d\/\d\d\/\d{4}$/, email: /^[a-z]+\d+@example\.com$/, passaporte: /^[A-Z]{2}\d{6}$/, placa: /^[A-Z]{3}\d[A-J]\d\d$/, placaOld: /^[A-Z]{3}-\d{4}$/,
  cel: /^\(\d\d\) 9\d{4}-\d{4}$/, tel: /^\(\d\d\) 3\d{3}-\d{4}$/, cep: /^\d{5}-\d{3}$/, validade: /^\d\d\/\d\d$/, cvv: /^\d{3,4}$/
};
for (let i = 0; i < 20000; i++) {
  const data = generate();
  for (const k in valid) assert.ok(valid[k](data[k]), `${k}: ${data[k]}`);
  for (const k in shape) assert.match(data[k], shape[k]);
}
assert.equal(new Set(CITIES.map((c) => c[1])).size, 27);
for (const [city, uf, code, ddd] of CITIES) {
  const d = generate(uf);
  assert.equal(d.cidade, `${city}/${uf}`);
  assert.ok(d.cel.startsWith(`(${ddd})`));
  assert.equal(unmask(d.titulo).slice(8, 10), code);
}
const used = new Set(TABS.flatMap((t) => t.keys));
assert.deepEqual([...used].sort(), Object.keys(FIELDS).sort());
assert.deepEqual(Object.keys(generate()).sort(), Object.keys(FIELDS).sort());
console.log(`ok: 20.000 conjuntos, ${Object.keys(valid).length} tipos com dígito conferido, 27 estados`);
