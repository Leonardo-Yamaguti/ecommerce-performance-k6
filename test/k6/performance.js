import exec from 'k6/execution';
import { config, scenario } from './lib/config.js';
import { request } from './lib/client.js';
import { login } from './lib/auth.js';
import { thresholds } from './lib/metrics.js';
export { closedJourney, openRequest } from './lib/flows.js';

export const options = {
  scenarios: { [config.profile]: scenario() },
  thresholds: thresholds(config),
  setupTimeout: '30s',
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
  systemTags: ['status', 'method', 'name', 'url', 'scenario', 'expected_response'],
  tags: { profile: config.profile },
};

export function setup() {
  const healthy = request('GET', '/status', 'status', 200, body => body?.status === 'ok', { phase: 'setup' });
  if (!healthy.ok) exec.test.abort('API indisponível em setup()');
  const token = login(config.email, config.password, 'setup');
  const me = request('GET', '/auth/me', 'auth_me', 200,
    body => body?.user?.email === config.email, { token, phase: 'setup' });
  if (!me.ok) exec.test.abort('JWT inválido em setup()');
  return { token, runId: config.runId || `${Date.now()}-${Math.random().toString(16).slice(2)}` };
}

export function handleSummary(data) {
  const failed = [];
  for (const [name, metric] of Object.entries(data.metrics)) {
    for (const [rule, result] of Object.entries(metric.thresholds || {})) {
      if (!result.ok) failed.push(`${name}: ${rule}`);
    }
  }
  return {
    [`${config.outputDir}/summary.json`]: JSON.stringify(data, null, 2),
    stdout: `\nPerfil: ${config.profile}\nThresholds violados: ${failed.length}\n${failed.join('\n')}\nResumo JSON gravado; exportação do dashboard verificada pelo runner.\n`,
  };
}
