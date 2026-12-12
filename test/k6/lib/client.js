import http from 'k6/http';
import { check } from 'k6';
import { config } from './config.js';
import { applicationErrors, invalidRequests, transportErrors, contractErrors } from './metrics.js';

// Uma request, sem retry: erros reais não são ocultados por novas tentativas.
export function request(method, path, endpoint, expectedStatus, validBody, { token, body, phase = 'load' } = {}) {
  const tags = { endpoint, phase, name: `${method} ${path.split('?')[0]}`, request_url: `${config.baseUrl}${path}` };
  const response = http.request(method, `${config.baseUrl}${path}`, body === undefined ? null : JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    tags, timeout: '10s', redirects: 0,
    responseCallback: http.expectedStatuses(expectedStatus),
  });
  let json = null;
  try { json = response.json(); } catch (_) { /* o check abaixo registra JSON inválido */ }
  const correctStatus = response.status === expectedStatus;
  const correctContract = correctStatus && validBody(json);
  check(response, {
    [`${endpoint}: HTTP ${expectedStatus}`]: () => correctStatus,
    [`${endpoint}: contrato válido`]: () => correctContract,
  }, tags);
  applicationErrors.add(response.status >= 500 && response.status <= 599, tags);
  invalidRequests.add(response.status >= 400 && response.status <= 499, tags);
  transportErrors.add(response.status === 0, tags);
  // 5xx são falhas da aplicação; respostas não previstas (inclusive redirects)
  // e contratos inválidos são falhas funcionais do teste, nunca um falso passe.
  contractErrors.add(response.status > 0 && response.status < 500 && !correctContract, tags);
  return { response, body: json, ok: correctContract };
}

export const validPage = body => !!body && Array.isArray(body.items) && body.items.length > 0 && body.total >= body.items.length;
export const validOrders = body => !!body && Array.isArray(body.items);
