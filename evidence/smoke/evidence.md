# Evidências da execução K6

- Perfil: **smoke**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T18:14:35.152Z; fim: 2026-12-12T18:14:46.958Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; base em memória nova antes deste perfil.
- Alvo local: http://127.0.0.1:3000. Configuração: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente phase=load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| POST /auth/login | 1 | 14,63 | 14,63 | 0 | 0,00% | nenhum |
| GET /orders | 7 | 52,16 | 53,64 | 0 | 0,00% | nenhum |
| GET /products | 7 | 51,71 | 52,82 | 0 | 0,00% | nenhum |
| POST /auth/register | 1 | 13,99 | 13,99 | 0 | 0,00% | nenhum |
| GET /search/products | 7 | 51,87 | 53,46 | 0 | 0,00% | nenhum |

## Validade da medição

- 4xx: 0,00%; transporte: 0,00%; contrato: 0,00%; dropped_iterations: 0.
- Checks aprovados: 52; reprovados: 0. HTTP 503 reprova os checks de sucesso.
- As requisições usam dados válidos. Respostas 4xx e falhas de transporte são classificadas separadamente dos erros da aplicação.
- Média = soma de durações / requests. Erros = respostas HTTP 5xx / requests do endpoint, incluindo todas as respostas e excluindo setup.
- Contagens, médias e erros são recalculados por streaming e conferidos com os agregados nativos. O p95 vem do resumo nativo por endpoint/phase=load; não se armazena uma lista com todas as durações.
- Métricas obrigatórias ausentes, amostras incompletas ou divergências interrompem a análise.
- Estes resultados representam o laboratório e o perfil executado; não estimam capacidade de produção.

## Requests e exemplos reais dos pontos brutos

### POST /auth/login

- Request: `POST http://127.0.0.1:3000/auth/login`.
- Distribuição HTTP: `{"200":1}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:35.329551456-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.633939
  }
]
```

### GET /orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição HTTP: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:36.488913397-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.173368
  },
  {
    "timestamp": "2026-12-12T15:14:38.146259826-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.71435
  }
]
```

### GET /products

- Request: `GET http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:35.381606085-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.875809
  },
  {
    "timestamp": "2026-12-12T15:14:37.041199486-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 50.825313
  }
]
```

### POST /auth/register

- Request: `POST http://127.0.0.1:3000/auth/register`.
- Distribuição HTTP: `{"201":1}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:35.314742403-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 13.993307
  }
]
```

### GET /search/products

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:35.935454617-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 53.30764
  },
  {
    "timestamp": "2026-12-12T15:14:37.593051687-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.259487
  }
]
```

## Conclusão e reprodução

Endpoints válidos com >=100 amostras e SLO violado: **nenhum**.
SLOs avaliados: média <=400 ms e erros da aplicação <=1%. p95 é complementar.
Execute `npm ci` e `npm run perf:smoke`, com Node 22+ e k6 1.6.1.
Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.
O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.
