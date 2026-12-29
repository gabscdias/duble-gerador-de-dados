// Geradores de dados fictícios. Sem dependências e sem acesso à página.
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];
const digits = (n) => Array.from({ length: n }, () => rand(10));
const chars = (n, set) => Array.from({ length: n }, () => pick(set)).join('');
const weigh = (values, weights) => values.reduce((total, v, i) => total + v * weights[i], 0);
const pad2 = (n) => String(n).padStart(2, '0');
const date = (fromYear, years) => `${pad2(1 + rand(28))}/${pad2(1 + rand(12))}/${fromYear + rand(years)}`;
const mask = (values, pattern) => { let i = 0; return pattern.replace(/#/g, () => values[i++]); };
/** Dígito módulo 11 em que os restos 0 e 1 viram 0 (CPF, CNPJ, PIS). */
const mod11 = (sum) => (sum % 11 < 2 ? 0 : 11 - (sum % 11));
/** Dígito módulo 11 em que 10 vira X e 11 vira 0 (RG-SP, Banco do Brasil). */
const mod11X = (sum) => { const dv = 11 - (sum % 11); return dv === 10 ? 'X' : dv === 11 ? 0 : dv; };

export const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Capital, UF, código no título de eleitor, DDD e faixa de CEP (5 primeiros dígitos).
export const CITIES = [
  ['Rio Branco', 'AC', '24', 68, 69900, 69924], ['Maceió', 'AL', '17', 82, 57000, 57099], ['Manaus', 'AM', '22', 92, 69000, 69099],
  ['Macapá', 'AP', '25', 96, 68900, 68911], ['Salvador', 'BA', '05', 71, 40000, 41999], ['Fortaleza', 'CE', '07', 85, 60000, 60999],
  ['Brasília', 'DF', '20', 61, 70000, 70999], ['Vitória', 'ES', '14', 27, 29000, 29099], ['Goiânia', 'GO', '10', 62, 74000, 74899],
  ['São Luís', 'MA', '11', 98, 65000, 65099], ['Belo Horizonte', 'MG', '02', 31, 30100, 31999], ['Campo Grande', 'MS', '19', 67, 79000, 79124],
  ['Cuiabá', 'MT', '18', 65, 78000, 78099], ['Belém', 'PA', '13', 91, 66000, 66999], ['João Pessoa', 'PB', '12', 83, 58000, 58099],
  ['Recife', 'PE', '08', 81, 50000, 52999], ['Teresina', 'PI', '15', 86, 64000, 64099], ['Curitiba', 'PR', '06', 41, 80000, 82999],
  ['Rio de Janeiro', 'RJ', '03', 21, 20000, 23799], ['Natal', 'RN', '16', 84, 59000, 59139], ['Porto Velho', 'RO', '23', 69, 76800, 76834],
  ['Boa Vista', 'RR', '26', 95, 69300, 69339], ['Porto Alegre', 'RS', '04', 51, 90000, 91999], ['Florianópolis', 'SC', '09', 48, 88000, 88099],
  ['Aracaju', 'SE', '21', 79, 49000, 49098], ['São Paulo', 'SP', '01', 11, 1000, 5999], ['Palmas', 'TO', '27', 63, 77000, 77249]
];

function cpf() {
  let d;
  do d = digits(9); while (d.every((x) => x === d[0])); // sequências repetidas são rejeitadas por validadores
  d.push(mod11(weigh(d, [10, 9, 8, 7, 6, 5, 4, 3, 2])));
  d.push(mod11(weigh(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])));
  return mask(d, '###.###.###-##');
}

function rg() {
  const d = digits(8);
  return mask([...d, mod11X(weigh(d, [2, 3, 4, 5, 6, 7, 8, 9]))], '##.###.###-#');
}

function cnh() {
  // Resto 10 tem tratamento especial que varia entre validadores: sorteia de novo.
  for (;;) {
    const d = digits(9);
    const a = weigh(d, [9, 8, 7, 6, 5, 4, 3, 2, 1]) % 11;
    const b = weigh(d, [1, 2, 3, 4, 5, 6, 7, 8, 9]) % 11;
    if (a < 10 && b < 10 && !d.every((x) => x === d[0])) return d.join('') + a + b;
  }
}

function pisDigits(first) {
  const d = [first, ...digits(9)];
  return [...d, mod11(weigh(d, [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]))];
}

function cns() {
  const p = pisDigits(1 + rand(2));
  const sum = weigh(p, [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5]);
  let middle = '000';
  let dv = 11 - (sum % 11);
  if (dv === 11) dv = 0;
  if (dv === 10) { middle = '001'; dv = 11 - ((sum + 2) % 11); }
  return mask(p.join('') + middle + dv, '### #### #### ####');
}

function titulo(code) {
  // Restos 0 e 10 têm regras próprias (0 muda em SP e MG): sorteia de novo.
  for (;;) {
    const d = digits(8);
    const a = weigh(d, [2, 3, 4, 5, 6, 7, 8, 9]) % 11;
    const b = (code[0] * 7 + code[1] * 8 + a * 9) % 11;
    if (a > 0 && a < 10 && b > 0 && b < 10) return mask(d.join('') + code + a + b, '#### #### ####');
  }
}

/** Calcula os dígitos de uma base de 12 posições, numérica ou alfanumérica. */
export function cnpjFrom(base) {
  const v = [...base].map((c) => c.charCodeAt(0) - 48);
  const w = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  v.push(mod11(weigh(v, w.slice(1))));
  v.push(mod11(weigh(v, w)));
  return mask(base + v[12] + v[13], '##.###.###/####-##');
}

function ieSp() {
  const d = digits(8);
  d.push((weigh(d, [1, 3, 4, 5, 6, 7, 8, 10]) % 11) % 10, rand(10), rand(10));
  d.push((weigh(d, [3, 2, 10, 9, 8, 7, 6, 5, 4, 3, 2]) % 11) % 10);
  return mask(d, '###.###.###.###');
}

function renavam() {
  const d = digits(10);
  return [...d, ((weigh(d, [3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) * 10) % 11) % 10].join('');
}

function chassi(maker, year) {
  const set = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789'; // sem I, O e Q
  const values = '12345678 12345 7 923456789';
  const v = [...maker + chars(5, set) + '0' + 'JKLMNPRST'[year - 2018] + chars(1, set) + digits(6).join('')];
  const sum = weigh(v.map((c) => Number(c >= 'A' ? values[AZ.indexOf(c)] : c)), [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2]);
  v[8] = sum % 11 === 10 ? 'X' : sum % 11;
  return v.join('');
}

function bancoDoBrasil(n) {
  const d = digits(n);
  return `${d.join('')}-${mod11X(weigh(d, Array.from({ length: n }, (_, i) => n + 1 - i)))}`;
}

/** Gera um conjunto coerente: nome combina com e-mail, cidade com CEP e DDD, modelo com chassi. */
export function generate(uf = '') {
  const [city, state, code, ddd, cepFrom, cepTo] = pick(CITIES.filter((c) => !uf || c[1] === uf));
  const first = pick(['Ana', 'Bruno', 'Camila', 'Diego', 'Elisa', 'Felipe', 'Helena', 'João', 'Larissa', 'Marcos', 'Renata', 'Tiago']);
  const last = pick(['Almeida', 'Barbosa', 'Cardoso', 'Duarte', 'Fonseca', 'Moreira', 'Nogueira', 'Pires', 'Ramos', 'Teixeira']);
  const business = `${pick(['Aurora', 'Horizonte', 'Ipê', 'Litoral', 'Pinheiro', 'Serrana'])} ${pick(['Alimentos', 'Logística', 'Papelaria', 'Sistemas'])}`;
  const [model, maker] = pick([['VW Polo', '9BW'], ['Fiat Argo', '9BD'], ['Chevrolet Onix', '9BG']]);
  const year = 2018 + rand(9);
  // Números públicos de teste dos provedores de pagamento, nunca aleatórios.
  const [brand, card, cvvSize] = pick([['Visa', '4111 1111 1111 1111', 3], ['Visa', '4242 4242 4242 4242', 3], ['Mastercard', '5555 5555 5555 4444', 3], ['Amex', '3782 822463 10005', 4]]);
  return {
    cpf: cpf(), rg: rg(), cnh: cnh(), pis: mask(pisDigits(1), '###.#####.##-#'), cns: cns(), titulo: titulo(code),
    nome: `${first} ${last}`, email: `${normalize(first)}${rand(100)}@example.com`, nasc: date(1957, 50), passaporte: chars(2, AZ) + digits(6).join(''),
    cnpj: cnpjFrom(digits(8).join('') + '0001'), cnpja: cnpjFrom(chars(12, AZ + '0123456789')), ie: ieSp(), razao: `${business} Ltda`, fantasia: business, abertura: date(1995, 30),
    cel: `(${ddd}) 9${6 + rand(4)}${digits(3).join('')}-${digits(4).join('')}`, tel: `(${ddd}) 3${digits(3).join('')}-${digits(4).join('')}`,
    cep: `${String(cepFrom + rand(cepTo - cepFrom + 1)).padStart(5, '0')}-${digits(3).join('')}`,
    rua: `Rua ${pick(['das Acácias', 'do Comércio', 'Sete de Setembro', 'São José'])}, ${1 + rand(1999)}`, cidade: `${city}/${state}`,
    placa: chars(3, AZ) + rand(10) + chars(1, 'ABCDEFGHIJ') + pad2(rand(100)), placaOld: `${chars(3, AZ)}-${digits(4).join('')}`,
    renavam: renavam(), chassi: chassi(maker, year), modelo: model, ano: String(year),
    banco: '001 Banco do Brasil', agencia: bancoDoBrasil(4), conta: bancoDoBrasil(8),
    cartao: card, bandeira: brand, validade: `${pad2(1 + rand(12))}/${pad2((new Date().getFullYear() + 1 + rand(5)) % 100)}`, cvv: digits(cvvSize).join('')
  };
}

// dv: quantos dígitos verificadores destacar no fim. mask: tem pontuação removível. text: não usa fonte mono.
export const FIELDS = {
  cpf: { label: 'CPF', dv: 2, mask: true }, rg: { label: 'RG (SP)', dv: 1, mask: true }, cnh: { label: 'CNH', dv: 2 }, pis: { label: 'PIS', dv: 1, mask: true },
  cns: { label: 'CNS', dv: 1, mask: true }, titulo: { label: 'Título', dv: 2, mask: true }, nome: { label: 'Nome', text: true }, email: { label: 'E-mail' },
  nasc: { label: 'Nascimento' }, passaporte: { label: 'Passaporte' },
  cnpj: { label: 'CNPJ', dv: 2, mask: true }, cnpja: { label: 'CNPJ alfanum.', dv: 2, mask: true }, ie: { label: 'Insc. est. (SP)', dv: 1, mask: true },
  razao: { label: 'Razão social', text: true }, fantasia: { label: 'Fantasia', text: true }, abertura: { label: 'Abertura' },
  cel: { label: 'Celular', mask: true }, tel: { label: 'Telefone', mask: true }, cep: { label: 'CEP', mask: true }, rua: { label: 'Endereço', text: true }, cidade: { label: 'Cidade', text: true },
  placa: { label: 'Placa' }, placaOld: { label: 'Placa antiga', mask: true }, renavam: { label: 'Renavam', dv: 1 }, chassi: { label: 'Chassi' }, modelo: { label: 'Modelo', text: true }, ano: { label: 'Ano' },
  banco: { label: 'Banco', text: true }, agencia: { label: 'Agência', dv: 1, mask: true }, conta: { label: 'Conta', dv: 1, mask: true }, cartao: { label: 'Cartão', dv: 1, mask: true },
  bandeira: { label: 'Bandeira', text: true }, validade: { label: 'Validade' }, cvv: { label: 'CVV' }
};

export const TABS = [
  { label: 'Pessoa', keys: ['cpf', 'rg', 'cnh', 'pis', 'cns', 'titulo', 'nome', 'email', 'nasc', 'passaporte'] },
  { label: 'Empresa', keys: ['cnpj', 'cnpja', 'ie', 'razao', 'fantasia', 'abertura'] },
  { label: 'Contato', keys: ['cel', 'tel', 'email', 'cep', 'rua', 'cidade'] },
  { label: 'Veículo', keys: ['placa', 'placaOld', 'renavam', 'chassi', 'modelo', 'ano'] },
  { label: 'Banco', keys: ['banco', 'agencia', 'conta', 'cartao', 'bandeira', 'validade', 'cvv'] }
];

// Campos que mudam juntos para o conjunto continuar coerente.
export const LINKED = [['nome', 'email'], ['razao', 'fantasia'], ['cel', 'tel', 'cep', 'rua', 'cidade'], ['modelo', 'chassi', 'ano'], ['cartao', 'bandeira', 'validade', 'cvv']];

export const unmask = (value) => value.replace(/[^0-9A-Z]/g, '');
export const format = (key, value, masked) => (masked || !FIELDS[key].mask ? value : unmask(value));
