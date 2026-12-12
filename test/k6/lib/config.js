function number(name, fallback, minimum, integer = false) {
  const value = Number(__ENV[name] === undefined ? fallback : __ENV[name]);
  if (!Number.isFinite(value) || value < minimum || (integer && !Number.isInteger(value))) {
    throw new Error(`${name} deve ser ${integer ? 'inteiro' : 'numérico'} e >= ${minimum}`);
  }
  return value;
}

const profile = __ENV.PROFILE || 'closed';
if (!['smoke', 'closed', 'open'].includes(profile)) throw new Error('PROFILE inválido');

export const config = {
  profile,
  baseUrl: (__ENV.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, ''),
  email: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  password: __ENV.ADMIN_PASSWORD || '123456',
  outputDir: __ENV.OUTPUT_DIR || 'reports',
  runId: __ENV.RUN_ID || '',
  thinkTime: number('THINK_TIME', 0.5, 0),
  closedVus: number('CLOSED_VUS', 8, 1, true),
  arrivalRate: number('ARRIVAL_RATE', 90, 1, true),
  preAllocatedVus: number('PREALLOCATED_VUS', 200, 1, true),
  maxVus: number('MAX_VUS', 300, 1, true),
  sloDuration: number('SLO_AVG_MS', 400, 1),
  sloErrors: number('SLO_ERROR_RATE', 0.01, 0),
};
if (config.maxVus < config.preAllocatedVus) throw new Error('MAX_VUS < PREALLOCATED_VUS');
if (config.sloErrors > 1) throw new Error('SLO_ERROR_RATE deve estar entre 0 e 1');

export function scenario() {
  if (profile === 'smoke') return { executor: 'constant-vus', vus: 1, duration: '10s', gracefulStop: '10s', exec: 'closedJourney' };
  if (profile === 'closed') return {
    executor: 'ramping-vus', exec: 'closedJourney', startVUs: 0,
    stages: [
      { duration: '10s', target: Math.min(3, config.closedVus) },
      { duration: '15s', target: config.closedVus },
      { duration: '20s', target: config.closedVus },
      { duration: '10s', target: 0 },
    ],
    gracefulRampDown: '10s', gracefulStop: '10s',
  };
  return {
    executor: 'ramping-arrival-rate', exec: 'openRequest', startRate: 0, timeUnit: '1s',
    preAllocatedVUs: config.preAllocatedVus, maxVUs: config.maxVus,
    stages: [
      { duration: '10s', target: Math.min(30, config.arrivalRate) },
      { duration: '10s', target: config.arrivalRate },
      { duration: '30s', target: config.arrivalRate },
      { duration: '10s', target: 0 },
    ],
    gracefulStop: '10s',
  };
}
