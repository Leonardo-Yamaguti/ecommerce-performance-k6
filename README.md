# Testes de Performance com K6 - eCommerce

Projeto de testes de performance da [API de eCommerce](https://github.com/tiagotaq/ecommerce_performance_lab_api), com modelos de carga fechado e aberto. O código da API está em `src/` e os testes estão em `test/k6/`.

## Executar o projeto

Requisitos: **Node.js 22+**, npm e **Grafana k6 1.6.1**. Instale o executável correspondente ao seu sistema pela [release oficial](https://github.com/grafana/k6/releases/tag/v1.6.1) e adicione sua pasta ao PATH. No Windows, utilize `k6-v1.6.1-windows-amd64.zip`. Confirme a instalação com `k6 version`.

```bash
git clone https://github.com/Leonardo-Yamaguti/ecommerce-performance-k6.git
cd ecommerce-performance-k6
npm ci
npm test
npm run verify:api
npm run perf:smoke
npm run perf:closed
npm run perf:open
```

Para executar os três perfis em sequência, utilize `npm run perf:all`.

Os comandos `perf:*` iniciam a API local, aguardam sua disponibilidade, executam o K6 e encerram o servidor. Não execute `npm start` antes deles. Caso a porta 3000 esteja ocupada, altere `BASE_URL` no `.env` para outra porta local. A API usa dados em memória e é reiniciada entre os perfis; não exige banco de dados ou serviço externo.

## Aplicação dos conceitos exigidos

| Conceito | Local no código | Aplicação |
|---|---|---|
| Rampup e rampdown (`stages`) | [`test/k6/lib/config.js`](test/k6/lib/config.js), `scenario()` | O modelo fechado aumenta de 0 para 3 e 8 VUs, mantém o patamar e reduz a 0. O aberto aumenta de 0 para 30 e 90 iterações/s, mantém o patamar e reduz a 0. |
| Think time (`sleep`) | [`test/k6/lib/flows.js`](test/k6/lib/flows.js), `closedJourney()` | Pausas de 0,5 s entre ações da jornada, configuráveis por `THINK_TIME`. No modelo aberto, o executor controla a frequência das iterações. |
| Checks | [`test/k6/lib/client.js`](test/k6/lib/client.js), `request()` | Verificação do status HTTP esperado e do contrato JSON de produtos, pedidos, cadastro e autenticação. Respostas 503 reprovam os checks de sucesso. |
| Thresholds | [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js), `thresholds()` | Média de duração `avg<=400` ms e taxa de erros da aplicação `rate<=0.01`, por endpoint e fase. Também exige amostras em todas as rotas, zero requisições inválidas e, no aberto, zero iterações descartadas. |
| Geração dinâmica de dados únicos | [`test/k6/lib/data.js`](test/k6/lib/data.js), `uniqueUser()` | E-mail de cadastro composto pelo UUID da execução, identificador do VU e número da iteração. Cada VU do modelo fechado cadastra um usuário na primeira jornada. |
| Reaproveitamento de dados de outra request | [`test/k6/lib/auth.js`](test/k6/lib/auth.js) e [`test/k6/lib/flows.js`](test/k6/lib/flows.js) | Após o cadastro, `POST /auth/login` retorna o JWT usado como Bearer em `GET /orders`. No modelo aberto, o JWT obtido no `setup()` é reutilizado pelos VUs. |
| Variáveis de ambiente | [`.env.example`](.env.example), [`test/k6/lib/config.js`](test/k6/lib/config.js) e [`scripts/run-performance.cjs`](scripts/run-performance.cjs) | URL, credenciais, VUs, throughput, think time e SLOs são lidos de `__ENV`. O runner carrega o `.env` e transmite as variáveis ao K6. |
| SharedArray e Data Driven Test | [`test/k6/lib/data.js`](test/k6/lib/data.js) e [`test/k6/data/personas.json`](test/k6/data/personas.json) | O JSON externo é lido com `open()` no contexto de inicialização de `new SharedArray(...)`. Cinco personas fornecem nome, termo, categoria e faixa de preços às requests. |
| Função `setup()` | [`test/k6/performance.js`](test/k6/performance.js) | Verifica `/status`, autentica o administrador, valida o JWT em `/auth/me` e retorna o token e o identificador da execução aos VUs. |
| Métricas customizadas | [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js) | `Rate`: `application_errors`, `invalid_requests`, `transport_errors` e `contract_errors`. `Counter`: `users_registered` e `journeys_completed`. `Trend`: `journey_duration`. |
| Modelo fechado | [`test/k6/lib/config.js`](test/k6/lib/config.js) e `closedJourney()` em [`flows.js`](test/k6/lib/flows.js) | Executor `ramping-vus`, baseado em usuários virtuais. Cada VU conclui uma jornada e suas pausas antes de iniciar a seguinte. |
| Modelo aberto | [`test/k6/lib/config.js`](test/k6/lib/config.js), `openRequest()` em [`flows.js`](test/k6/lib/flows.js) e [`workload.mjs`](test/k6/lib/workload.mjs) | Executor `ramping-arrival-rate`, baseado em throughput. Uma request por iteração: patamar de 90 req/s, distribuído entre produtos (40%), busca (40%) e pedidos (20%). |
| Modularização | [`test/k6/performance.js`](test/k6/performance.js) e [`test/k6/lib/`](test/k6/lib/) | Entrada dos cenários separada de configuração, massa de dados, autenticação, cliente HTTP, jornadas, distribuição da carga e métricas. |

## Perfis e configuração

| Perfil | Modelo | Carga padrão | Duração da carga |
|---|---|---|---|
| `smoke` | Fechado, `constant-vus` | 1 VU | 10 s |
| `closed` | Fechado, `ramping-vus` | 0 → 3 → 8 → 8 → 0 VUs | 55 s |
| `open` | Aberto, `ramping-arrival-rate` | 0 → 30 → 90 → 90 → 0 req/s | 60 s |

Há tempo adicional de inicialização, setup e até 10 s para concluir iterações em andamento. O modelo aberto utiliza 200 VUs pré-alocados e limite de 300.

Para personalizar a execução, copie `.env.example` para `.env`. Os padrões permitem executar o projeto sem essa cópia.

| Variável | Padrão |
|---|---|
| `BASE_URL` | `http://127.0.0.1:3000` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` (laboratório) |
| `CLOSED_VUS` / `THINK_TIME` | `8` / `0.5` segundo |
| `ARRIVAL_RATE` | `90` iterações/s |
| `PREALLOCATED_VUS` / `MAX_VUS` | `200` / `300` |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` (limites do enunciado) |
| `K6_BIN` | `k6`; aceita o caminho completo do executável |

## Dashboard, resultados e bônus

Cada execução gera uma pasta em `reports/` contendo o web dashboard HTML nativo do K6 (`dashboard.html`), o resumo de thresholds (`summary.json`), os pontos brutos (`metrics.json.gz`), as métricas por endpoint (`evidence.json` e `evidence.md`), a identificação da execução (`run.json`) e os logs.

O dashboard é exportado com `K6_WEB_DASHBOARD=true` e `K6_WEB_DASHBOARD_EXPORT` e pode ser aberto no navegador. As evidências selecionadas estão em [`evidence/`](evidence/), incluindo os três perfis e o [documento do bônus](evidence/Relatorio_Bonus_K6.pdf).

Na execução aberta selecionada, foram encontrados três endpoints acima dos SLOs de média até 400 ms e erros da aplicação até 1%:

| Endpoint | Requests | Duração média | HTTP 5xx | Taxa de erros |
|---|---:|---:|---:|---:|
| `GET /products` | 1.560 | 704,38 ms | 0 | 0,00% |
| `GET /search/products` | 1.560 | 1.713,08 ms | 0 | 0,00% |
| `GET /orders` | 779 | 50,73 ms | 208 | 26,70% |

O documento apresenta as requests, os trechos de código, as métricas e as instruções para reprodução. Houve zero respostas 4xx, erros de transporte, contratos inesperados e iterações descartadas. As médias e taxas são calculadas por endpoint na fase de carga, sem incluir setup.

Smoke e modelo fechado passaram nos checks e thresholds. O modelo aberto termina com **código 99**, pois os thresholds identificam as violações de SLO da API. Esse resultado é a evidência do problema de performance. Os valores podem variar entre execuções devido ao comportamento probabilístico dos erros da API.

## GitHub Actions e entrega

O workflow de validação executa os testes funcionais, os testes do analisador, a verificação da API e o smoke a cada push ou pull request. O workflow de carga permite executar os perfis manualmente e publica os relatórios mesmo quando um SLO é violado. Não exige secrets.

Arquivos para entrega:

1. [URL do repositório](https://github.com/Leonardo-Yamaguti/ecommerce-performance-k6).
2. [Web dashboard HTML da execução aberta](evidence/open/dashboard.html).
3. [Documento PDF com as evidências do bônus](evidence/Relatorio_Bonus_K6.pdf).

A API original foi preservada; sua origem e os hashes dos arquivos estão em [`docs/api-origin.json`](docs/api-origin.json). Para executar a partir do ZIP, extraia o projeto e siga os mesmos comandos. A pasta `node_modules` não integra a entrega.
