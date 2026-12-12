// Cada bloco de cinco iterações mantém o mix 40/40/20. A persona muda
// por bloco, permitindo usar todas as linhas em produtos e buscas.
export function selectOpenWorkload(iteration, personaCount) {
  if (!Number.isInteger(iteration) || iteration < 0 || !Number.isInteger(personaCount) || personaCount < 1) {
    throw new Error('Índice de iteração ou quantidade de personas inválidos');
  }
  const slot = iteration % 5;
  return {
    endpoint: slot < 2 ? 'products' : slot < 4 ? 'search' : 'orders',
    personaIndex: Math.floor(iteration / 5) % personaCount,
  };
}
