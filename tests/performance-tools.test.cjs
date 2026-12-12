const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { analyze, classify, renderStepSummary } = require('../scripts/analyze.cjs');
const { assertK6Version } = require('../scripts/runtime.cjs');

const baseUrl = 'http://127.0.0.1:3000';
const key = (metric, endpoint) => `${metric}{endpoint:${endpoint},phase:load}`;
const record = (endpoint, duration, status = 200, extra = {}) => ({ endpoint, duration, status, method: 'GET', url: `${baseUrl}/${endpoint}`, contract: 0, ...extra });
const ordinary = () => [record('products', 100), record('products', 300), record('search', 200), record('orders', 40), record('login', 10, 200, { method: 'POST', url: `${baseUrl}/auth/login` }), record('register', 20, 201, { method: 'POST', url: `${baseUrl}/auth/register` })];
const load = () => Array.from({ length: 150 }, () => [record('products', 600), record('search', 1600), record('orders', 50, 503)]).flat();

function fixture(t, records = ordinary(), profile = 'smoke') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'k6-analyzer-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const metrics = {}, points = [], grouped = new Map();
  const rates = { application_errors: 0, invalid_requests: 0, transport_errors: 0, contract_errors: 0 };
  let passes = 0, fails = 0;
  const point = (metric, value, r) => points.push({ type: 'Point', metric, data: { time: '2026-12-12T00:00:00Z', value, tags: { endpoint: r.endpoint, phase: 'load', method: r.method, request_url: r.url, status: String(r.status) } } });
  for (const r of records) {
    point('http_req_duration', r.duration, r);
    if (!grouped.has(r.endpoint)) grouped.set(r.endpoint, []);
    grouped.get(r.endpoint).push(r);
    const current = { application_errors: Number(r.status >= 500), invalid_requests: Number(r.status >= 400 && r.status < 500), transport_errors: Number(r.status === 0), contract_errors: r.contract };
    for (const [name, value] of Object.entries(current)) { rates[name] += value; point(name, value, r); }
    const success = r.status >= 200 && r.status < 300;
    for (const ok of [success, success && !r.contract]) { passes += ok ? 1 : 0; fails += ok ? 0 : 1; point('checks', Number(ok), r); }
  }
  for (const [name, positive] of Object.entries(rates)) metrics[name] = { values: { rate: positive / records.length }, ...(name !== 'application_errors' ? { thresholds: { 'rate==0': { ok: positive === 0 } } } : {}) };
  metrics.checks = { values: { passes, fails, rate: passes / (passes + fails) } };
  if (profile === 'open') metrics.dropped_iterations = { values: { count: 0 }, thresholds: { 'count==0': { ok: true } } };
  for (const [name, entries] of grouped) {
    const durations = entries.map(r => r.duration).sort((a, b) => a - b);
    const average = durations.reduce((a, b) => a + b, 0) / durations.length;
    const position = (durations.length - 1) * 0.95, lo = Math.floor(position), hi = Math.ceil(position);
    const p95 = durations[lo] + (durations[hi] - durations[lo]) * (position - lo);
    const rate = entries.filter(r => r.status >= 500).length / entries.length;
    metrics[key('http_req_duration', name)] = { values: { avg: average, 'p(95)': p95 }, thresholds: { 'avg<=400': { ok: average <= 400 } } };
    metrics[key('application_errors', name)] = { values: { rate }, thresholds: { 'rate<=0.01': { ok: rate <= 0.01 } } };
    metrics[key('http_reqs', name)] = { values: { count: entries.length }, thresholds: { 'count>0': { ok: true } } };
  }
  const metadata = { profile, baseUrl, runId: 'synthetic-unit-test', startedAt: '', finishedAt: '', k6Version: 'k6 v1.6.1', nodeVersion: process.version, platform: 'unit-test', apiCommit: 'fixture', settings: { sloAvgMs: 400, sloErrorRate: 0.01 } };
  metadata.k6ExitCode = Object.values(metrics).some(m => Object.values(m.thresholds || {}).some(x => !x.ok)) ? 99 : 0;
  const summary = { metrics };
  const save = () => {
    fs.writeFileSync(path.join(directory, 'summary.json'), JSON.stringify(summary));
    fs.writeFileSync(path.join(directory, 'metrics.json.gz'), zlib.gzipSync(points.map(p => JSON.stringify(p)).join('\n')));
  };
  save();
  return { directory, summary, points, metadata, save, analyze: () => analyze(directory, metadata) };
}

test('SLO só é classificado com exit code 99 e falhas restritas aos SLOs', () => {
  assert.equal(classify(0, []), 'passed');
  assert.equal(classify(99, [{ metric: key('http_req_duration', 'search') }]), 'slo_violated');
  assert.equal(classify(99, [{ metric: key('application_errors', 'orders') }]), 'slo_violated');
  for (const metric of ['invalid_requests', 'dropped_iterations', 'checks']) assert.equal(classify(99, [{ metric }]), 'test_failed');
  assert.equal(classify(1, [{ metric: key('http_req_duration', 'search') }]), 'test_failed');
  assert.equal(classify(99, []), 'test_failed');
});

test('agrega médias, amostras, p95 nativo e escreve POST real nos relatórios', async t => {
  const f = fixture(t), e = await f.analyze();
  assert.equal(e.outcome, 'passed');
  const products = e.endpoints.find(x => x.name === 'products');
  assert.equal(products.averageMs, 200); assert.equal(products.count, 2); assert.equal(products.p95Ms, 290);
  const md = fs.readFileSync(path.join(f.directory, 'evidence.md'), 'utf8');
  assert.match(md, /POST http:\/\/127\.0\.0\.1:3000\/auth\/login/);
  assert.match(md, /POST http:\/\/127\.0\.0\.1:3000\/auth\/register/);
  assert.doesNotMatch(md, /GET http:\/\/127\.0\.0\.1:3000\/auth\//);
});

test('identifica três endpoints com SLO violado e >=100 amostras válidas', async t => {
  const e = await fixture(t, load(), 'open').analyze();
  assert.equal(e.outcome, 'slo_violated');
  assert.deepEqual(e.bonusEndpoints, ['orders', 'products', 'search']);
  assert.equal(e.endpoints.find(x => x.name === 'orders').applicationErrorRate, 1);
});

for (const [label, status, contract] of [['4xx', 400, 1], ['transporte', 0, 0], ['contrato', 200, 1]]) {
  test(`${label} invalida o diagnóstico exclusivo de SLO`, async t => {
    const records = load(); records[0] = record('products', 600, status, { contract });
    const e = await fixture(t, records, 'open').analyze();
    assert.equal(e.outcome, 'test_failed'); assert.deepEqual(e.bonusEndpoints, []);
  });
}

test('métrica ausente é erro explícito, não zero presumido', async t => {
  const f = fixture(t); delete f.summary.metrics.invalid_requests; f.save();
  await assert.rejects(f.analyze(), /Métrica obrigatória.*invalid_requests/);
});

test('divergência entre duração bruta e média nativa interrompe a análise', async t => {
  const f = fixture(t); f.summary.metrics[key('http_req_duration', 'products')].values.avg = 201; f.save();
  await assert.rejects(f.analyze(), /divergem.*products\/avg/);
});

test('amostras de métricas customizadas incompletas interrompem a análise', async t => {
  const f = fixture(t); f.points.splice(f.points.findIndex(p => p.metric === 'contract_errors'), 1); f.save();
  await assert.rejects(f.analyze(), /Amostras obrigatórias incompletas/);
});

test('limita URLs exemplificadas mantendo todas as requests nas métricas', async t => {
  const records = ordinary();
  for (let i = 0; i < 100; i++) records.push(record('products', 200, 200, { url: `${baseUrl}/products?page=${i}` }));
  const e = await fixture(t, records).analyze(), products = e.endpoints.find(x => x.name === 'products');
  assert.equal(products.count, 102); assert.equal(products.averageMs, 200);
  assert.equal(products.requestExamples.length, 25); assert.equal(products.requestExamplesTruncated, true);
});

test('mix aberto mantém 40/40/20 e todas as personas nos endpoints', async () => {
  const { selectOpenWorkload } = await import('../test/k6/lib/workload.mjs');
  const seen = { products: new Set(), search: new Set(), orders: new Set() }, count = { products: 0, search: 0, orders: 0 };
  for (let i = 0; i < 250; i++) { const s = selectOpenWorkload(i, 5); seen[s.endpoint].add(s.personaIndex); count[s.endpoint]++; }
  assert.deepEqual(count, { products: 100, search: 100, orders: 50 });
  for (const values of Object.values(seen)) assert.equal(values.size, 5);
  assert.throws(() => selectOpenWorkload(0, 0));
});

test('runtime aceita somente a versão K6 documentada e testada', () => {
  assert.equal(assertK6Version('k6 v1.6.1 (commit/x)', '1.6.1'), '1.6.1');
  for (const output of ['k6 v1.6.10', 'k6 v1.6.1-dev', 'k6 v2.4.0', 'unknown']) assert.throws(() => assertK6Version(output, '1.6.1'));
});

test('resumo do Actions informa os SLOs reprovados e métricas por endpoint', async t => {
  const e = await fixture(t, load(), 'open').analyze(), md = renderStepSummary(e);
  assert.match(md, /SLOs da API reprovados/); assert.match(md, /GET \/products/); assert.match(md, /600,00/); assert.match(md, /\*\*99\*\*/);
});
