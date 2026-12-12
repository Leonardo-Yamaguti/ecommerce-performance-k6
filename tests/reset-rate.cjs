// Isola testes funcionais rápidos: tráfego de um caso não afeta o seguinte.
// A API e os perfis de degradação NÃO são alterados pelos testes de performance.
beforeEach(() => require('../src/services/requestRateMonitor').reset());
