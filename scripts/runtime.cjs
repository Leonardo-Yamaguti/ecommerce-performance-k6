function assertK6Version(output, expected) {
  const actual = output.match(/\bk6 v(\d+\.\d+\.\d+(?:[-+][^\s]+)?)(?=\s|$)/)?.[1];
  if (actual !== expected) {
    throw new Error(`Versão do k6 incompatível: encontrada ${actual || 'desconhecida'}; instale ${expected} ou ajuste K6_BIN.`);
  }
  return actual;
}

module.exports = { assertK6Version };
