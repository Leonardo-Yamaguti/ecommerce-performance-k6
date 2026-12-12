# eCommerce Performance com K6

Trabalho individual de Leonardo Alan Yamaguti da Silva. Testes de performance da [API eCommerce indicada no enunciado](https://github.com/tiagotaq/ecommerce_performance_lab_api), executada localmente, com modelos fechado e aberto, dashboard HTML nativo e evidências de violações de SLO.

A API completa está em `src/` e os testes de carga em **`test/k6/`**. O professor não precisa de uma API hospedada, banco, conta de terceiros ou segredo de GitHub. O servidor usa memória e é reiniciado pelo runner antes de cada perfil.

## Executar

Requisitos: **Node.js 22+**, npm e **Grafana k6 1.6.1** no PATH (versão fixada e usada na validação). O k6 é um executável separado; `npm ci` instala as dependências da API, não o k6.

Instalação oficial do k6: https://grafana.com/docs/k6/latest/set-up/install-k6/

No Windows, baixe e extraia `k6-v1.6.1-windows-amd64.zip` da [release oficial v1.6.1](https://github.com/grafana/k6/releases/tag/v1.6.1). Adicione a pasta que contém `k6.exe` ao PATH ou informe seu caminho em `K6_BIN` no `.env`. No Linux/macOS, use o binário correspondente dessa mesma release. Confirme `k6 version`. O runner exige exatamente a versão de `.k6-version` e interrompe antes da carga se houver divergência. Não é necessário Docker.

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

**Não inicie `npm start` antes dos comandos `perf:*`.** Eles iniciam a API, esperam `/status`, executam k6 e encerram somente os processos que criaram. Se a porta 3000 estiver ocupada, libere-a ou altere `BASE_URL` em `.env` para outra porta local. O runner não usa uma API desconhecida já em execução.

`npm run perf:all` executa smoke, fechado e aberto em sequência, cada um com API e base em memória novas. Um perfil com exit code 99 não impede a coleta do próximo perfil; o comando final mantém esse código de reprovação. Falhas de inicialização/execução interrompem a sequência.

Para explorar o Swagger sem executar carga: `npm start`, depois http://localhost:3000/api-docs. Encerre esse servidor antes de usar `perf:*`.

## Onde cada conceito foi aplicado

| Exigência | Código | Aplicação concreta |
|---|---|---|
| Rampup e rampdown (`stages`) | [`test/k6/lib/config.js`](test/k6/lib/config.js), `scenario()` | Fechado sobe de 0 para 3 e 8 VUs, mantém 8 e desce para 0. Aberto sobe de 0 para 30 e 90 iterações/s, mantém 90 e desce para 0. |
| Think time (`sleep`) | [`test/k6/lib/flows.js`](test/k6/lib/flows.js), `closedJourney()` | Pausas configuráveis de 0,5 s entre navegação, busca e consulta de pedidos; `THINK_TIME` controla o tempo. Não há sleep no fluxo aberto, cuja cadência é controlada pelo executor. |
| Checks | [`test/k6/lib/client.js`](test/k6/lib/client.js), `request()` | Verifica HTTP 200/201 e contrato JSON: página contém produtos, pedidos contêm array e cadastro/login retornam usuário/token válidos. Respostas 503 reprovam os checks e continuam registradas. |
| Thresholds | [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js), `thresholds()` | Por endpoint e fase (`setup`/`load`): `http_req_duration` com `avg<=400` e `application_errors` com `rate<=0.01`. Exige requests em todas as rotas exercitadas, nenhum 4xx, erro de transporte ou contrato inválido. Aberto também exige zero `dropped_iterations` e >=100 amostras para cada endpoint-alvo. |
| Dados dinâmicos únicos | [`test/k6/lib/data.js`](test/k6/lib/data.js), `uniqueUser()` | E-mail combina UUID da execução, `exec.vu.idInTest` e `exec.scenario.iterationInTest`. Cada VU fechado cadastra seu próprio usuário na primeira iteração; execuções e VUs não disputam e-mails. |
| Reaproveitamento de outra request | [`test/k6/lib/auth.js`](test/k6/lib/auth.js) e [`performance.js`](test/k6/performance.js) | `POST /auth/register` prepara a conta, `POST /auth/login` retorna JWT e o token é usado como Bearer em `GET /orders`. O token do login em setup também é validado em `/auth/me` e reutilizado no cenário aberto. |
| Variáveis de ambiente | [`test/k6/lib/config.js`](test/k6/lib/config.js), [`scripts/run-performance.cjs`](scripts/run-performance.cjs), [`.env.example`](.env.example) | Configuração via `__ENV`: URL, credenciais do laboratório, VUs, throughput, think time e limites. O runner carrega `.env` e transmite variáveis ao processo k6. |
| SharedArray e Data Driven | [`test/k6/lib/data.js`](test/k6/lib/data.js) e [`test/k6/data/personas.json`](test/k6/data/personas.json) | JSON externo é aberto e validado no contexto init dentro de `new SharedArray(...)`. Termo, categoria, faixa de preços e nome variam conforme a iteração. No aberto, a escolha da persona varia por bloco de cinco iterações, mantendo o mix 40/40/20 e passando todas as personas por produtos e buscas. Categorias seguem os dados reais da API, mesmo quando o nome comercial parece diferente. |
| `setup()` | [`test/k6/performance.js`](test/k6/performance.js) | Antes da carga, verifica `/status`, faz login e verifica `/auth/me`. Retorna token e identificador da execução aos VUs; indisponibilidade cancela o teste. |
| Métricas customizadas | [`test/k6/lib/metrics.js`](test/k6/lib/metrics.js) | `Rate`: `application_errors` (HTTP 5xx), `invalid_requests` (4xx), `transport_errors` e `contract_errors`. `Counter`: `users_registered` e `journeys_completed`. `Trend`: `journey_duration` em ms. |
| Modelo fechado | [`test/k6/lib/config.js`](test/k6/lib/config.js) e `closedJourney()` | Executor `ramping-vus`; cada VU só inicia a próxima jornada após concluir a anterior e seu think time. A taxa obtida depende do tempo de resposta. |
| Modelo aberto | [`test/k6/lib/config.js`](test/k6/lib/config.js) e `openRequest()` | Executor `ramping-arrival-rate`; controla chegada independentemente da duração. Uma request por iteração, logo 90 it/s = 90 req/s oferecidas no patamar, distribuídas 40% produtos, 40% busca e 20% pedidos. 200 VUs pré-alocados e máximo de 300 para absorver respostas lentas. |
| Modularização | [`test/k6/`](test/k6/) | Entrada separada de configuração, dados, autenticação, cliente HTTP, jornadas e métricas. Runner e analisador ficam em `scripts/`, sem lógica Node dentro do runtime k6. |

## Perfis e duração

| Perfil | Modelo | Carga padrão | Duração da carga |
|---|---|---|---|
| `smoke` | Fechado, `constant-vus` | 1 VU | 10 s |
| `closed` | Fechado, `ramping-vus` | 0 -> 3 -> 8 -> 8 -> 0 VUs | 10 + 15 + 20 + 10 = 55 s |
| `open` | Aberto, `ramping-arrival-rate` | 0 -> 30 -> 90 -> 90 -> 0 req/s | 10 + 10 + 30 + 10 = 60 s |

Há tempo adicional de startup, setup e até 10 s para concluir iterações já iniciadas. O limite de VUs do modelo aberto é capacidade do gerador, não uma meta de usuários simultâneos. Não envie carga a serviços de terceiros; este projeto usa o laboratório local.

O cenário fechado percorre catálogo, busca e pedidos. O aberto usa consultas válidas de leitura e não altera estoque/carrinhos compartilhados. Não é necessário chamar todos os endpoints da API para demonstrar os conceitos pedidos.

## Variáveis

Copie `.env.example` para `.env` se quiser personalizar (opcional). Esse arquivo não é versionado. As credenciais padrão são públicas e pertencem somente ao laboratório.

| Variável | Padrão | Uso |
|---|---|---|
| `BASE_URL` | `http://127.0.0.1:3000` | Endereço e porta da API local iniciada pelo runner |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@ecommerce.local` / `123456` | Login em setup |
| `CLOSED_VUS` | `8` | Patamar do modelo fechado |
| `THINK_TIME` | `0.5` | Segundos entre ações do modelo fechado |
| `ARRIVAL_RATE` | `90` | Patamar de iterações/s (uma request/iteração) do aberto |
| `PREALLOCATED_VUS` / `MAX_VUS` | `200` / `300` | Capacidade do gerador aberto |
| `SLO_AVG_MS` / `SLO_ERROR_RATE` | `400` / `0.01` | Limites do enunciado; mantenha os padrões para a entrega |
| `K6_BIN` | `k6` | Caminho do executável quando não estiver no PATH |
| `PROFILE`, `RUN_ID`, `OUTPUT_DIR` | Definidos pelo runner | Perfil, UUID e pasta exclusiva de saída |

Valores numéricos são validados. Não inclua credenciais pessoais, tokens JWT ou `.env` na entrega. O dashboard, os pontos brutos e o resumo não contêm cabeçalhos Authorization nem payloads com senhas.

## Dashboard HTML e relatórios

Cada execução cria `reports/<data-hora>_<perfil>/` com:

- `dashboard.html`: **web dashboard nativo do k6**, autocontido, exportado com `K6_WEB_DASHBOARD=true` e `K6_WEB_DASHBOARD_EXPORT`. Abra no navegador. Não é um HTML simulado pelo projeto.
- `summary.json`: agregados e resultado de todos os thresholds.
- `metrics.json.gz`: pontos brutos, timestamps, URL completa na tag `request_url`, status e tags, sem credenciais. O analisador lê por streaming e agrega contagem, soma, mínimo, máximo e erros sem guardar uma lista de durações.
- `evidence.json` e `evidence.md`: métricas por endpoint, distribuição de HTTP status, exemplos reais e classificação da execução.
- `run.json`: versão do k6/Node, ambiente, carga, horários, commit da API, hashes dos testes e exit code real.
- `k6.log` / `api.log`: logs do teste e do servidor.

`reports/latest.json` aponta para a execução mais recente. Essas saídas são ignoradas no Git para não acumular execuções. A pasta **[`evidence/`](evidence/)** contém as evidências selecionadas para entrega e sua identificação exata. Os JSON/GZip permitem conferir os números do documento de bônus. O analisador também compara médias, contagens e taxas de erros dos pontos brutos aos agregados nativos. Métricas ausentes, amostras incompletas e divergências interrompem a análise; não são tratadas como zero. Para manter a memória estável, o p95 é obtido do resumo nativo filtrado por endpoint e `phase=load`, e a lista de URLs exemplificadas é limitada a 25 por endpoint. Todas as requests continuam entrando nas métricas.

Para regenerar o PDF, opcionalmente instale Python 3.11+, `pip install -r scripts/requirements-report.txt` e execute `python scripts/make-bonus-report.py`. Essas dependências não são necessárias para executar os testes.

O dashboard agrega séries temporais da execução. Para a média por endpoint exigida no bônus, consulte `evidence.md`/`evidence.json`: as contagens, médias e taxas de erro são recalculadas a partir dos pontos brutos, incluindo respostas 5xx e excluindo requests de setup. O p95 é lido do resumo nativo da mesma fase. Os thresholds de setup e load são separados, inclusive para login.

Configurações de exportação: período de 1 s para obter gráficos mesmo em smoke; `K6_WEB_DASHBOARD_PORT=-1` evita servidor de dashboard aberto impedir o encerramento em CI.

## SLOs, erros reais e resultado esperado

O SLO é **média <= 400 ms e até 1% de erros da aplicação por endpoint**. `p95` é complementar. Médias globais não substituem métricas de cada endpoint.

- `application_errors`: respostas HTTP 5xx / requests daquele endpoint.
- `invalid_requests`: respostas 4xx / total. Devem ser zero; não são contabilizadas no bônus.
- `transport_errors`: requests com status 0. Devem ser zero e não contam como erro de aplicação.
- `contract_errors`: resposta não prevista abaixo de 500 (incluindo redirects) ou HTTP de sucesso com JSON inesperado. Deve ser zero.
- `http_req_failed`, registrado nativamente, mantém todos os status inesperados; não é desativado nem reclassificado para esconder 503.

A carga não envia payloads negativos, não repete e-mails de cadastro e usa JWT obtido de um login válido. Checks de sucesso **reprovam** nas respostas 503. Não há retry para mascarar o problema.

**Um teste pode executar corretamente e reprovar o SLO da API.** O código de saída 99 do k6 é mantido quando thresholds falham. O relatório só classifica `slo_violated` se todos os thresholds reprovados forem de duração/erro de aplicação e não houver falhas de transporte, 4xx, contrato inválido ou iterações descartadas. Outros problemas são `test_failed`.

O perfil aberto foi planejado para exercitar a degradação que já existe na API original. Não ajustamos o servidor, os SLOs ou os resultados para passar. Os valores de erro usam aleatoriedade da própria API e variam entre execuções. Os resultados do laboratório não são uma estimativa de capacidade de produção.

## Bônus: evidências

A pasta `evidence/` reúne documento e execução real do perfil aberto. A comprovação apresenta, para pelo menos dois endpoints:

1. URL/método/parametrização de requests válidas e origem do Bearer quando necessário.
2. Quantidade de amostras, duração **média**, p95 e número/percentual de 5xx.
3. Comparação direta com 400 ms e 1%, sem usar erros causados pelo teste.
4. Trechos dos testes, pontos brutos, thresholds e instruções para reprodução.

A implementação de degradação original está em `src/utils/performance.js`. O monitor considera **todas as requests recebidas na janela móvel de 1 s**; a distribuição por endpoint não torna o limite independente. O código-fonte ajuda a explicar a causa, e as métricas da execução demonstram o efeito.

## GitHub Actions

- **Validação do projeto**: a cada push/PR e manualmente, instala as dependências, confere que a API original foi preservada, roda os testes funcionais e do analisador e executa smoke real com exportação de HTML. Esse job deve passar.
- **Carga K6 e evidências de SLO**: execução manual na aba Actions, perfil `all`, `closed` ou `open`. Os thresholds permanecem ativos; uma violação de SLO reprova esse job com exit code 99. Artefatos são publicados com `if: always()` para permitir análise da reprovação. Cada perfil também adiciona uma tabela de amostras, média, p95, erros e diagnóstico ao resumo do job (`GITHUB_STEP_SUMMARY`), mantendo o exit code original.

Não há `continue-on-error`, filtros de requests falhas ou remoção de thresholds. Baixe o artefato do job para obter os relatórios daquela execução. Não há necessidade de configurar secrets.

## Organização e origem

```text
src/                         API eCommerce original
scripts/                     Runner, análise de métricas e verificação da origem
test/k6/performance.js       setup, options e entrada dos cenários
test/k6/lib/                 Configuração, dados, auth, cliente, jornadas e métricas
test/k6/data/personas.json   Massa externa compartilhada
tests/                      Testes funcionais da API e validação do analisador
docs/                       README original e manifesto SHA-256 da API
evidence/                   Evidências selecionadas para entrega
reports/                    Novas execuções, ignoradas no Git
.github/workflows/          Validação e execução de carga
```

A origem e o commit exatos estão em [`docs/api-origin.json`](docs/api-origin.json); `npm run verify:api` confere SHA-256 de todos os arquivos de `src/`. O README original está em [`docs/API-ORIGINAL.md`](docs/API-ORIGINAL.md). A API permanece inalterada, com atribuição ao projeto do professor.

Os testes do analisador verificam agregação de médias/contagens, métodos HTTP nos relatórios, bônus por 5xx, rejeição de 4xx/transporte/contratos inválidos, métricas ausentes ou divergentes, limite de exemplos e resumo do Actions. Também verificam a distribuição 40/40/20 com todas as personas e a validação da versão do K6. Os fixtures desses testes são sintéticos e identificados como unitários; os documentos de entrega usam somente as execuções reais em `evidence/`.

Os testes funcionais originais são preservados. `tests/reset-rate.cjs` apenas limpa o monitor de taxa entre casos funcionais independentes, evitando que um caso dispare a degradação do seguinte. Esse arquivo não é carregado na execução K6 e não altera os perfis de performance.

## Entrega na plataforma

1. Informe a URL https://github.com/Leonardo-Yamaguti/ecommerce-performance-k6.
2. Anexe o **HTML do dashboard** da execução identificada em `evidence/`.
3. Anexe o **documento PDF de bônus** com as evidências e métricas.
4. Se também precisar do projeto compactado, use o ZIP de entrega ou baixe o repositório. `node_modules/`, `.env`, `.git/` e execuções temporárias não integram o ZIP; o professor instala com `npm ci`.

## Referências

- API fornecida: https://github.com/tiagotaq/ecommerce_performance_lab_api
- Dashboard e exportação nativa: https://grafana.com/docs/k6/latest/results-output/web-dashboard/
- Modelos aberto/fechado: https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- SharedArray: https://grafana.com/docs/k6/latest/javascript-api/k6-data/sharedarray/
- Thresholds: https://grafana.com/docs/k6/latest/using-k6/thresholds/
- Ramping arrival rate: https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-arrival-rate/
