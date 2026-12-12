# Evidências selecionadas para entrega

Estas execuções foram realizadas localmente em 12/12/2026 com a versão de teste entregue. A identificação, ambiente, carga e hashes estão em cada `run.json`; `selection.json` relaciona os perfis.

## Arquivos para anexar

- [Relatório de bônus em PDF](Relatorio_Bonus_K6.pdf)
- [Dashboard HTML nativo do perfil aberto](open/dashboard.html) (no GitHub, baixe o arquivo para abrir no navegador)
- [Evidência detalhada em Markdown](open/evidence.md)
- [Métricas e exemplos em JSON](open/evidence.json)
- [Resumo nativo K6](open/summary.json)
- [Pontos brutos comprimidos](open/metrics.json.gz)

## Resultados do perfil aberto

| Endpoint | Requests | Média (ms) | HTTP 5xx | Erros |
|---|---:|---:|---:|---:|
| GET /orders | 779 | 50,56 | 203 | 26,06% |
| GET /products | 1560 | 703,90 | 0 | 0,00% |
| GET /search/products | 1560 | 1711,71 | 0 | 0,00% |

SLOs: média até 400 ms e erros da aplicação até 1%. Três endpoints violaram os limites. Houve zero 4xx, falhas de transporte, contratos inesperados e iterações descartadas. A reprovação de SLO (exit code 99) foi mantida.

## Controles

Smoke e modelo fechado passaram em todos os checks e thresholds. Os dashboards e métricas completos estão em `smoke/` e `closed/`. A pasta `open/` contém a execução usada no PDF. Os erros 503 são da API original, sem requisições negativas ou retries no teste de carga.

## Reproduzir e regenerar

Execute `npm ci` e `npm run perf:all` na raiz com Node 22+ e k6 1.6.1. Novas execuções ficam em `reports/` e não substituem esta evidência. Para regenerar o PDF desta execução, opcionalmente use Python 3.11+, instale `scripts/requirements-report.txt` e execute `python scripts/make-bonus-report.py`.

O documento e as métricas representam este laboratório local. As taxas de erro são probabilísticas; os números exatos podem variar.
