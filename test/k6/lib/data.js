import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

export const personas = new SharedArray('personas de compra', function () {
  const rows = JSON.parse(open('../data/personas.json'));
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Massa de dados vazia');
  for (const row of rows) {
    if (!row.name || !row.term || !row.category || !Number.isFinite(row.minPrice) ||
        !Number.isFinite(row.maxPrice) || row.minPrice < 0 || row.maxPrice < row.minPrice) {
      throw new Error('Persona inválida');
    }
  }
  return rows;
});

export function personaForIteration() {
  return personas[exec.scenario.iterationInTest % personas.length];
}

export function uniqueUser(runId, persona) {
  return {
    name: persona.name,
    email: `k6-${runId}-${exec.vu.idInTest}-${exec.scenario.iterationInTest}@example.test`,
    password: 'K6-local-2026!',
  };
}

export function queryFor(persona, search = false) {
  const fields = {
    [search ? 'q' : 'search']: persona.term,
    category: persona.category, minPrice: persona.minPrice,
    maxPrice: persona.maxPrice, page: 1, limit: 10,
  };
  return Object.keys(fields).map(key => `${key}=${encodeURIComponent(fields[key])}`).join('&');
}
