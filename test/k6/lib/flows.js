import { sleep } from 'k6';
import exec from 'k6/execution';
import { config } from './config.js';
import { personas, personaForIteration, queryFor } from './data.js';
import { selectOpenWorkload } from './workload.mjs';
import { registerAndLogin } from './auth.js';
import { request, validPage, validOrders } from './client.js';
import { journeyDuration, journeysCompleted } from './metrics.js';

let userToken; // estado isolado por VU: não há carrinho/conta compartilhada mutável

export function closedJourney(data) {
  const started = Date.now();
  const persona = personaForIteration();
  if (!userToken) userToken = registerAndLogin(data.runId, persona);
  const products = request('GET', `/products?${queryFor(persona)}`, 'products', 200, validPage);
  sleep(config.thinkTime);
  const search = request('GET', `/search/products?${queryFor(persona, true)}`, 'search', 200, validPage);
  sleep(config.thinkTime);
  const orders = request('GET', '/orders', 'orders', 200, validOrders, { token: userToken });
  if (products.ok && search.ok && orders.ok) journeysCompleted.add(1);
  journeyDuration.add(Date.now() - started);
  sleep(config.thinkTime);
}

// Modelo aberto: exatamente UMA request por iteração. 90 it/s = 90 req/s oferecidas.
// O executor controla a cadência; não há sleep artificial neste fluxo.
export function openRequest(data) {
  const selection = selectOpenWorkload(exec.scenario.iterationInTest, personas.length);
  const persona = personas[selection.personaIndex];
  if (selection.endpoint === 'products') return request('GET', `/products?${queryFor(persona)}`, 'products', 200, validPage);
  if (selection.endpoint === 'search') return request('GET', `/search/products?${queryFor(persona, true)}`, 'search', 200, validPage);
  return request('GET', '/orders', 'orders', 200, validOrders, { token: data.token });
}
