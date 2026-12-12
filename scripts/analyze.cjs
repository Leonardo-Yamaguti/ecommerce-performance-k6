const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const readline = require('node:readline');

function classify(exitCode, failedThresholds) {
  if (exitCode === 0 && failedThresholds.length === 0) return 'passed';
  const sloOnly = failedThresholds.length > 0 && failedThresholds.every(t =>
    t.metric.startsWith('http_req_duration{endpoint:') || t.metric.startsWith('application_errors{endpoint:'));
  return exitCode === 99 && sloOnly ? 'slo_violated' : 'test_failed';
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position), upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

async function analyze(directory, metadata) {
  const summary = JSON.parse(fs.readFileSync(path.join(directory, 'summary.json'), 'utf8'));
  const failedThresholds = [];
  for (const [metric, data] of Object.entries(summary.metrics)) {
    for (const [rule, result] of Object.entries(data.thresholds || {})) {
      if (!result.ok) failedThresholds.push({ metric, rule });
    }
  }
  const byEndpoint = {};
  const lines = readline.createInterface({ input: fs.createReadStream(path.join(directory, 'metrics.json.gz')).pipe(zlib.createGunzip()), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    const point = JSON.parse(line);
    if (point.type !== 'Point' || point.metric !== 'http_req_duration' || point.data.tags.phase !== 'load') continue;
    const { value, tags, time } = point.data;
    const entry = byEndpoint[tags.endpoint] ||= { samples: [], statuses: {}, examples: [], errorExamples: [], urls: new Set() };
    entry.samples.push(value);
    entry.statuses[tags.status] = (entry.statuses[tags.status] || 0) + 1;
    // k6 normaliza a tag url quando name é definido; preserve a URL completa
    // na tag customizada request_url, incluindo os parâmetros usados.
    const requestUrl = tags.request_url;
    if (!requestUrl?.startsWith(metadata.baseUrl + '/')) throw new Error('Request sem URL completa nos pontos brutos');
    entry.urls.add(requestUrl);
    const sample = { timestamp: time, method: tags.method, url: requestUrl, status: Number(tags.status), durationMs: value };
    if (!entry.worstExample || value > entry.worstExample.durationMs) entry.worstExample = sample;
    if (entry.examples.length < 2) entry.examples.push(sample);
    if (Number(tags.status) >= 500 && entry.errorExamples.length < 3) entry.errorExamples.push(sample);
  }
  const endpoints = Object.entries(byEndpoint).map(([name, data]) => {
    const sorted = data.samples.sort((a, b) => a - b);
    const count = sorted.length;
    const serverErrors = Object.entries(data.statuses).reduce((sum, [status, n]) => sum + (Number(status) >= 500 && Number(status) <= 599 ? n : 0), 0);
    const averageMs = sorted.reduce((a, b) => a + b, 0) / count;
    const applicationErrorRate = serverErrors / count;
    return {
      name, count, averageMs, p95Ms: percentile(sorted, 0.95), minMs: sorted[0], maxMs: sorted.at(-1),
      serverErrors, applicationErrorRate, statuses: data.statuses,
      violatesLatency: averageMs > metadata.settings.sloAvgMs,
      violatesErrorRate: applicationErrorRate > metadata.settings.sloErrorRate,
      urls: [...data.urls], examples: data.examples, errorExamples: data.errorExamples, worstExample: data.worstExample,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
  for (const endpoint of endpoints.filter(e => ['products', 'search', 'orders'].includes(e.name))) {
    const nativeAverage = summary.metrics[`http_req_duration{endpoint:${endpoint.name}}`]?.values.avg;
    const nativeErrorRate = summary.metrics[`application_errors{endpoint:${endpoint.name}}`]?.values.rate;
    if (!Number.isFinite(nativeAverage) || Math.abs(nativeAverage - endpoint.averageMs) > 0.01 ||
        !Number.isFinite(nativeErrorRate) || Math.abs(nativeErrorRate - endpoint.applicationErrorRate) > 0.000001) {
      throw new Error(`Métricas brutas divergem do resumo nativo: ${endpoint.name}`);
    }
  }
  const quality = {
    invalidRequestRate: summary.metrics.invalid_requests?.values.rate || 0,
    transportErrorRate: summary.metrics.transport_errors?.values.rate || 0,
    contractErrorRate: summary.metrics.contract_errors?.values.rate || 0,
    droppedIterations: summary.metrics.dropped_iterations?.values.count || 0,
    checksPassed: summary.metrics.checks?.values.passes || 0,
    checksFailed: summary.metrics.checks?.values.fails || 0,
  };
  let outcome = classify(metadata.k6ExitCode, failedThresholds);
  if (!endpoints.length || quality.invalidRequestRate || quality.transportErrorRate || quality.contractErrorRate || quality.droppedIterations) outcome = 'test_failed';
  const findings = endpoints.filter(e => e.count >= 100 && (e.violatesLatency || e.violatesErrorRate));
  const evidence = { ...metadata, outcome, quality, endpoints, failedThresholds, bonusEndpoints: findings.map(e => e.name) };
  fs.writeFileSync(path.join(directory, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  const f = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const markdown = [
    '# Evidências da execução K6', '',
    `- Perfil: **${metadata.profile}**; resultado: **${outcome}**; exit code real do k6: **${metadata.k6ExitCode}**.`,
    `- Início: ${metadata.startedAt}; fim: ${metadata.finishedAt} (UTC).`,
    `- Ferramentas: ${metadata.k6Version}; Node ${metadata.nodeVersion}; ${metadata.platform}.`,
    `- API: ${metadata.apiCommit}, código original preservado; dados em memória reiniciados antes desta execução.`,
    `- Alvo local: ${metadata.baseUrl}. Carga: ${JSON.stringify(metadata.settings)}.`, '',
    '## Métricas por endpoint (somente fase load)', '',
    '| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros da aplicação | SLO violado |',
    '|---|---:|---:|---:|---:|---:|---|',
    ...endpoints.map(e => `| ${e.name} | ${e.count} | ${f(e.averageMs)} | ${f(e.p95Ms)} | ${e.serverErrors} | ${f(e.applicationErrorRate * 100)}% | ${[e.violatesLatency ? 'média > limite' : '', e.violatesErrorRate ? 'erros > limite' : ''].filter(Boolean).join('; ') || 'nenhum'} |`), '',
    '## Validade da medição', '',
    `- Requisições inválidas (4xx): ${f(quality.invalidRequestRate * 100)}%; falhas de transporte: ${f(quality.transportErrorRate * 100)}%.`,
    `- Contratos inválidos em respostas de sucesso: ${f(quality.contractErrorRate * 100)}%; dropped_iterations: ${quality.droppedIterations}.`,
    `- Checks aprovados: ${quality.checksPassed}; reprovados: ${quality.checksFailed}. Checks reprovados em respostas HTTP 503 representam falha observada da API.`,
    '- Nenhuma requisição negativa intencional foi enviada pelo teste de carga. 4xx e falhas de transporte são separados de 5xx.',
    '- A média inclui todas as respostas do endpoint, inclusive 5xx. Taxa de erro = respostas 5xx / total de requests do endpoint.',
    '- Requests de setup não entram nesta tabela. Os thresholds também avaliam as rotas de setup separadamente.',
    '- Os resultados representam este laboratório local e este perfil; não permitem extrapolar capacidade de produção.', '',
    '## Requests e exemplos reais dos pontos brutos', '',
    ...endpoints.flatMap(e => [
      `### ${e.name}`, '',
      ...e.urls.map(url => `- Request: \`GET ${url}\`${e.name === 'orders' ? ' com Authorization: Bearer <token retornado por POST /auth/login>.' : '.'}`),
      `- Distribuição de HTTP status: \`${JSON.stringify(e.statuses)}\`.`,
      '```json', JSON.stringify([...e.examples, ...e.errorExamples], null, 2), '```', '',
    ]),
    '## Conclusão e reprodução', '',
    `Endpoints com pelo menos 100 amostras e SLO violado: **${findings.map(e => e.name).join(', ') || 'nenhum'}**.`,
    'Os SLOs exigidos são média <= 400 ms e erros da aplicação <= 1%. O p95 é informação complementar e não substitui a média.',
    `Reproduza com \`npm ci\` e \`npm run perf:${metadata.profile}\` (Node 22+ e k6 1.6.1 instalado).`,
    'Arquivos desta execução: dashboard.html (web dashboard nativo), summary.json, metrics.json.gz (pontos brutos), k6.log, api.log, run.json e evidence.json.',
    'Os erros da API são probabilísticos; valores exatos variam. Exit code 99 significa thresholds violados e é preservado, sem apagar requests ou desativar SLOs.', '',
  ].join('\n');
  fs.writeFileSync(path.join(directory, 'evidence.md'), markdown);
  return evidence;
}

module.exports = { analyze, classify, percentile };
