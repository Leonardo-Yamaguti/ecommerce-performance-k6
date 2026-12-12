import { Counter, Rate, Trend } from 'k6/metrics';

export const applicationErrors = new Rate('application_errors');
export const invalidRequests = new Rate('invalid_requests');
export const transportErrors = new Rate('transport_errors');
export const contractErrors = new Rate('contract_errors');
export const usersRegistered = new Counter('users_registered');
export const journeysCompleted = new Counter('journeys_completed');
export const journeyDuration = new Trend('journey_duration', true);

export function thresholds(config) {
  const result = {
    // Falhas do gerador ou pré-condições inválidas nunca contam como bônus.
    invalid_requests: ['rate==0'], transport_errors: ['rate==0'], contract_errors: ['rate==0'],
    'checks{phase:setup}': ['rate==1'],
  };
  const phases = {
    setup: ['status', 'login', 'auth_me'],
    load: ['products', 'search', 'orders', ...(config.profile === 'open' ? [] : ['register', 'login'])],
  };
  for (const [phase, endpoints] of Object.entries(phases)) {
    for (const endpoint of endpoints) {
      const tags = `endpoint:${endpoint},phase:${phase}`;
      result[`http_req_duration{${tags}}`] = [`avg<=${config.sloDuration}`];
      result[`application_errors{${tags}}`] = [`rate<=${config.sloErrors}`];
      result[`http_reqs{${tags}}`] = [config.profile === 'open' && phase === 'load' ? 'count>=100' : 'count>0'];
    }
  }
  if (config.profile === 'open') {
    result.dropped_iterations = ['count==0'];
  } else {
    result.users_registered = ['count>0'];
    result.journeys_completed = ['count>0'];
    result.checks = ['rate==1'];
  }
  return result;
}
