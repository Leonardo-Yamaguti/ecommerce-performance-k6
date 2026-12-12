# Evidências selecionadas para entrega

Execuções reais de 12/12/2026 com os arquivos de teste entregues. `selection.json` identifica os perfis; cada `run.json` contém configuração, versões e hashes dos testes.

## Arquivos de entrega

- [Documento de bônus em PDF](Relatorio_Bonus_K6.pdf)
- [Web dashboard HTML nativo do K6](open/dashboard.html) - baixe para abrir no navegador
- [Relatório detalhado das requests](open/evidence.md)
- [Métricas calculadas e exemplos](open/evidence.json)
- [Resumo nativo K6](open/summary.json)
- [Pontos brutos comprimidos](open/metrics.json.gz)

## Carga aberta

| Endpoint | Requests | Média (ms) | HTTP 5xx | Erros 5xx |
|---|---:|---:|---:|---:|
| GET /orders | 779 | 50,73 | 208 | 26,70% |
| GET /products | 1560 | 704,38 | 0 | 0,00% |
| GET /search/products | 1560 | 1713,08 | 0 | 0,00% |

Os SLOs do enunciado são média até 400 ms e erros da aplicação até 1%. Três endpoints violaram os limites. Houve zero 4xx, falhas de transporte, contratos inesperados e iterações descartadas. A reprovação (exit code 99) foi preservada.

Todas as cinco personas foram utilizadas nas consultas de produtos e buscas, mantendo o mix 40/40/20 e uma request por iteração. Contagens, médias e taxas de erro são recalculadas por streaming e conferidas no resumo nativo. O p95 é obtido do resumo nativo por endpoint e phase=load.

## Controles

Smoke e modelo fechado passaram em todos os checks e thresholds. `smoke/` e `closed/` contêm seus dashboards e métricas. Login e cadastro são POST nos testes e nos relatórios. Nenhum request inválido intencional ou retry foi utilizado na carga.

## Reproduzir

Instale Node 22+ e k6 1.6.1, execute `npm ci` e `npm run perf:all`. O runner confere a versão do k6, inicia a API local, espera disponibilidade e gera novas saídas em `reports/`.

Para regenerar o PDF desta evidência: Python 3.11+, `pip install -r scripts/requirements-report.txt` e `python scripts/make-bonus-report.py`. Python não é necessário para executar o teste K6.

As falhas 503 são probabilísticas da API original. Os números podem variar entre execuções. Os testes unitários usam fixtures sintéticos isolados; as evidências desta pasta são exclusivamente das execuções reais.
