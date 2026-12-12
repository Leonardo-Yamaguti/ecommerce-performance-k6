const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const readline = require('node:readline');

const RATE_NAMES = ['application_errors', 'invalid_requests', 'transport_errors', 'contract_errors'];
const EXAMPLE_LIMIT = 25;
const loadKey = (metric, endpoint) => `${metric}{endpoint:${endpoint},phase:load}`;

function classify(exitCode, failedThresholds) {
  if (exitCode === 0 && failedThresholds.length === 0) return 'passed';
  const sloOnly = failedThresholds.length > 0 && failedThresholds.every(t =>
    t.metric.startsWith('http_req_duration{endpoint:') || t.metric.startsWith('application_errors{endpoint:'));
  return exitCode === 99 && sloOnly ? 'slo_violated' : 'test_failed';
}

function metricNumber(summary, name, stat) {
  const value = summary.metrics?.[name]?.values?.[stat];
  if (!Number.isFinite(value) || value < 0) throw new Error(`Métrica obrigatória ausente ou inválida: ${name}.${stat}`);
  return value;
}

function approximatelyEqual(actual, expected, name, tolerance = 1e-9) {
  if (Math.abs(actual - expected) > tolerance) throw new Error(`Métricas brutas divergem do resumo nativo: ${name}`);
}

const format = value => value.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const route = endpoint => `${endpoint.requestExamples[0].method} ${new URL(endpoint.requestExamples[0].url).pathname}`;

function renderStepSummary(evidence) {
  const description = {
    passed: 'Aprovado: checks e thresholds atendidos.',
    slo_violated: 'SLOs da API reprovados: limites de duração ou erros da aplicação excedidos.',
    test_failed: 'Execução inválida ou falha funcional; diagnóstico de SLO indisponível.',
  }[evidence.outcome];
  const q = evidence.quality;
  return [
    `\n## K6 - ${evidence.profile}`, '', description,
    `Exit code real: **${evidence.k6ExitCode}**. SLOs: média <= ${evidence.settings.sloAvgMs} ms e erros 5xx <= ${format(evidence.settings.sloErrorRate * 100)}%.`, '',
    '| Endpoint | Requests | Média (ms) | p95 (ms) | Erros 5xx |',
    '|---|---:|---:|---:|---:|',
    ...evidence.endpoints.map(e => `| ${route(e)} | ${e.count} | ${format(e.averageMs)} | ${format(e.p95Ms)} | ${format(e.applicationErrorRate * 100)}% |`), '',
    `4xx: ${format(q.invalidRequestRate * 100)}%; transporte: ${format(q.transportErrorRate * 100)}%; contrato: ${format(q.contractErrorRate * 100)}%; dropped_iterations: ${q.droppedIterations}.`,
    `Checks aprovados/reprovados: ${q.checksPassed}/${q.checksFailed}. Endpoints com SLO violado e >=100 amostras válidas: ${evidence.bonusEndpoints.join(', ') || 'nenhum'}.`,
    'Médias e erros conferidos nos pontos brutos; p95 extraído do resumo nativo, somente phase=load.',
    'Artefatos da execução: dashboards HTML, resumos JSON e pontos brutos GZip.', '',
  ].join('\n');
}

async function analyze(directory, metadata) {
  const summary = JSON.parse(fs.readFileSync(path.join(directory, 'summary.json'), 'utf8'));
  if (!summary.metrics || typeof summary.metrics !== 'object') throw new Error('Resumo K6 sem métricas');
  const failedThresholds = [];
  let evaluatedThresholds = 0;
  for (const [metric, data] of Object.entries(summary.metrics)) {
    for (const [rule, result] of Object.entries(data.thresholds || {})) {
      if (typeof result.ok !== 'boolean') throw new Error(`Threshold inválido: ${metric}`);
      evaluatedThresholds++;
      if (!result.ok) failedThresholds.push({ metric, rule });
    }
  }
  if (!evaluatedThresholds) throw new Error('Resumo sem thresholds avaliados');
  // Falta de uma métrica obrigatória nunca é interpretada como zero erros.
  const quality = {
    invalidRequestRate: metricNumber(summary, 'invalid_requests', 'rate'),
    transportErrorRate: metricNumber(summary, 'transport_errors', 'rate'),
    contractErrorRate: metricNumber(summary, 'contract_errors', 'rate'),
    droppedIterations: metadata.profile === 'open' ? metricNumber(summary, 'dropped_iterations', 'count') : 0,
    checksPassed: metricNumber(summary, 'checks', 'passes'),
    checksFailed: metricNumber(summary, 'checks', 'fails'),
  };
  const byEndpoint = new Map();
  const rates = Object.fromEntries(RATE_NAMES.map(name => [name, { count: 0, positive: 0 }]));
  const checks = { count: 0, positive: 0 };
  const all = { count: 0, serverErrors: 0, clientErrors: 0, transportErrors: 0 };
  const input = fs.createReadStream(path.join(directory, 'metrics.json.gz')).pipe(zlib.createGunzip());
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  try {
    for await (const line of lines) {
      if (!line.trim()) continue;
      const point = JSON.parse(line);
      if (point.type !== 'Point') continue;
      const { value, tags, time } = point.data;
      const counter = point.metric === 'checks' ? checks : rates[point.metric];
      if (counter) {
        if (value !== 0 && value !== 1) throw new Error(`Amostra de Rate inválida: ${point.metric}`);
        counter.count++; counter.positive += value;
      }
      if (point.metric !== 'http_req_duration') continue;
      if (!Number.isFinite(value) || value < 0 || !tags || !['setup', 'load'].includes(tags.phase)) throw new Error('Ponto HTTP inválido');
      const status = Number(tags.status);
      if (!Number.isInteger(status) || status < 0 || status > 599) throw new Error('HTTP status inválido nos pontos brutos');
      all.count++;
      all.serverErrors += status >= 500 ? 1 : 0;
      all.clientErrors += status >= 400 && status < 500 ? 1 : 0;
      all.transportErrors += status === 0 ? 1 : 0;
      if (tags.phase !== 'load') continue;
      const requestUrl = tags.request_url;
      if (!requestUrl?.startsWith(metadata.baseUrl + '/') || !/^[A-Z]+$/.test(tags.method || '')) throw new Error('Request sem método/URL válidos');
      if (!byEndpoint.has(tags.endpoint)) byEndpoint.set(tags.endpoint, {
        count: 0, sum: 0, min: Infinity, max: 0, serverErrors: 0,
        statuses: {}, requests: new Map(), examples: [], errorExamples: [], examplesTruncated: false,
      });
      const entry = byEndpoint.get(tags.endpoint);
      entry.count++; entry.sum += value; entry.min = Math.min(entry.min, value); entry.max = Math.max(entry.max, value);
      entry.serverErrors += status >= 500 ? 1 : 0;
      entry.statuses[status] = (entry.statuses[status] || 0) + 1;
      const key = `${tags.method} ${requestUrl}`;
      if (!entry.requests.has(key)) {
        if (entry.requests.size < EXAMPLE_LIMIT) entry.requests.set(key, { method: tags.method, url: requestUrl });
        else entry.examplesTruncated = true;
      }
      const sample = { timestamp: time, method: tags.method, url: requestUrl, status, durationMs: value };
      if (!entry.worstExample || value > entry.worstExample.durationMs) entry.worstExample = sample;
      if (entry.examples.length < 2) entry.examples.push(sample);
      if (status >= 500 && entry.errorExamples.length < 3) entry.errorExamples.push(sample);
    }
  } finally { lines.close(); input.destroy(); }
  if (!all.count) throw new Error('Execução sem requests HTTP medidas');
  for (const name of RATE_NAMES) {
    if (rates[name].count !== all.count) throw new Error(`Amostras obrigatórias incompletas: ${name}`);
    approximatelyEqual(rates[name].positive / rates[name].count, metricNumber(summary, name, 'rate'), name);
  }
  approximatelyEqual(all.clientErrors / all.count, quality.invalidRequestRate, 'invalid_requests/status');
  approximatelyEqual(all.transportErrors / all.count, quality.transportErrorRate, 'transport_errors/status');
  approximatelyEqual(all.serverErrors / all.count, metricNumber(summary, 'application_errors', 'rate'), 'application_errors/status');
  if (checks.positive !== quality.checksPassed || checks.count - checks.positive !== quality.checksFailed) throw new Error('Checks brutos divergem do resumo nativo');
  const required = ['products', 'search', 'orders', ...(metadata.profile === 'open' ? [] : ['register', 'login'])];
  for (const name of required) if (!byEndpoint.has(name)) throw new Error(`Endpoint obrigatório sem amostras: ${name}`);
  const endpoints = [...byEndpoint.entries()].map(([name, data]) => {
    const averageMs = data.sum / data.count;
    const applicationErrorRate = data.serverErrors / data.count;
    approximatelyEqual(averageMs, metricNumber(summary, loadKey('http_req_duration', name), 'avg'), name + '/avg', 0.01);
    approximatelyEqual(applicationErrorRate, metricNumber(summary, loadKey('application_errors', name), 'rate'), name + '/errors');
    approximatelyEqual(data.count, metricNumber(summary, loadKey('http_reqs', name), 'count'), name + '/count');
    const p95Ms = metricNumber(summary, loadKey('http_req_duration', name), 'p(95)');
    if (p95Ms < data.min - 0.01 || p95Ms > data.max + 0.01) throw new Error(`p95 fora do intervalo medido: ${name}`);
    const requestExamples = [...data.requests.values()];
    return {
      name, count: data.count, averageMs, p95Ms, minMs: data.min, maxMs: data.max,
      serverErrors: data.serverErrors, applicationErrorRate, statuses: data.statuses,
      violatesLatency: averageMs > metadata.settings.sloAvgMs,
      violatesErrorRate: applicationErrorRate > metadata.settings.sloErrorRate,
      requestExamples, requestExamplesTruncated: data.examplesTruncated,
      urls: [...new Set(requestExamples.map(r => r.url))],
      examples: data.examples, errorExamples: data.errorExamples, worstExample: data.worstExample,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
  let outcome = classify(metadata.k6ExitCode, failedThresholds);
  if (quality.invalidRequestRate || quality.transportErrorRate || quality.contractErrorRate || quality.droppedIterations) outcome = 'test_failed';
  if (outcome === 'passed' && endpoints.some(e => e.violatesLatency || e.violatesErrorRate)) throw new Error('Resumo aprovado incompatível com SLOs medidos');
  const findings = outcome === 'slo_violated' ? endpoints.filter(e => e.count >= 100 && (e.violatesLatency || e.violatesErrorRate)) : [];
  const evidence = {
    ...metadata, outcome, quality, endpoints, failedThresholds, bonusEndpoints: findings.map(e => e.name),
    analysis: { durationAggregation: 'streaming; nenhuma lista de durações é armazenada', p95Source: 'summary.json, endpoint e phase=load', requestExamplesLimit: EXAMPLE_LIMIT },
  };
  const markdown = [
    '# Evidências da execução K6', '',
    `- Perfil: **${metadata.profile}**; resultado: **${outcome}**; exit code real do k6: **${metadata.k6ExitCode}**.`,
    `- Início: ${metadata.startedAt}; fim: ${metadata.finishedAt} (UTC).`,
    `- Ferramentas: ${metadata.k6Version}; Node ${metadata.nodeVersion}; ${metadata.platform}.`,
    `- API: ${metadata.apiCommit}, código original preservado; base em memória nova antes deste perfil.`,
    `- Alvo local: ${metadata.baseUrl}. Configuração: ${JSON.stringify(metadata.settings)}.`, '',
    '## Métricas por endpoint (somente phase=load)', '',
    '| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |',
    '|---|---:|---:|---:|---:|---:|---|',
    ...endpoints.map(e => `| ${route(e)} | ${e.count} | ${format(e.averageMs)} | ${format(e.p95Ms)} | ${e.serverErrors} | ${format(e.applicationErrorRate * 100)}% | ${[e.violatesLatency ? 'média > limite' : '', e.violatesErrorRate ? 'erros > limite' : ''].filter(Boolean).join('; ') || 'nenhum'} |`), '',
    '## Validade da medição', '',
    `- 4xx: ${format(quality.invalidRequestRate * 100)}%; transporte: ${format(quality.transportErrorRate * 100)}%; contrato: ${format(quality.contractErrorRate * 100)}%; dropped_iterations: ${quality.droppedIterations}.`,
    `- Checks aprovados: ${quality.checksPassed}; reprovados: ${quality.checksFailed}. HTTP 503 reprova os checks de sucesso.`,
    '- As requisições usam dados válidos. Respostas 4xx e falhas de transporte são classificadas separadamente dos erros da aplicação.',
    '- Média = soma de durações / requests. Erros = respostas HTTP 5xx / requests do endpoint, incluindo todas as respostas e excluindo setup.',
    '- Contagens, médias e erros são recalculados por streaming e conferidos com os agregados nativos. O p95 vem do resumo nativo por endpoint/phase=load; não se armazena uma lista com todas as durações.',
    '- Métricas obrigatórias ausentes, amostras incompletas ou divergências interrompem a análise.',
    '- Estes resultados representam o laboratório e o perfil executado; não estimam capacidade de produção.', '',
    '## Requests e exemplos reais dos pontos brutos', '',
    ...endpoints.flatMap(e => [
      `### ${route(e)}`, '',
      ...e.requestExamples.map(r => `- Request: \`${r.method} ${r.url}\`${e.name === 'orders' ? ' com Authorization: Bearer <token retornado por POST /auth/login>.' : '.'}`),
      ...(e.requestExamplesTruncated ? [`- Lista limitada aos primeiros ${EXAMPLE_LIMIT} exemplos distintos; métricas incluem todas as requests.`] : []),
      `- Distribuição HTTP: \`${JSON.stringify(e.statuses)}\`.`,
      '```json', JSON.stringify([...e.examples, ...e.errorExamples], null, 2), '```', '',
    ]),
    '## Conclusão e reprodução', '',
    `Endpoints válidos com >=100 amostras e SLO violado: **${findings.map(e => e.name).join(', ') || 'nenhum'}**.`,
    'SLOs avaliados: média <=400 ms e erros da aplicação <=1%. p95 é complementar.',
    `Execute \`npm ci\` e \`npm run perf:${metadata.profile}\`, com Node 22+ e k6 1.6.1.`,
    'Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.',
    'O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.', '',
  ].join('\n');
  fs.writeFileSync(path.join(directory, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  fs.writeFileSync(path.join(directory, 'evidence.md'), markdown);
  return evidence;
}

module.exports = { analyze, classify, renderStepSummary };
