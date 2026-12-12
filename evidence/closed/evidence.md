# Evidências da execução K6

- Perfil: **closed**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T18:14:46.981Z; fim: 2026-12-12T18:15:43.659Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; base em memória nova antes deste perfil.
- Alvo local: http://127.0.0.1:3000. Configuração: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente phase=load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| POST /auth/login | 8 | 14,44 | 15,45 | 0 | 0,00% | nenhum |
| GET /orders | 179 | 51,32 | 53,10 | 0 | 0,00% | nenhum |
| GET /products | 179 | 51,43 | 53,84 | 0 | 0,00% | nenhum |
| POST /auth/register | 8 | 15,41 | 17,49 | 0 | 0,00% | nenhum |
| GET /search/products | 179 | 51,16 | 52,10 | 0 | 0,00% | nenhum |

## Validade da medição

- 4xx: 0,00%; transporte: 0,00%; contrato: 0,00%; dropped_iterations: 0.
- Checks aprovados: 1112; reprovados: 0. HTTP 503 reprova os checks de sucesso.
- As requisições usam dados válidos. Respostas 4xx e falhas de transporte são classificadas separadamente dos erros da aplicação.
- Média = soma de durações / requests. Erros = respostas HTTP 5xx / requests do endpoint, incluindo todas as respostas e excluindo setup.
- Contagens, médias e erros são recalculados por streaming e conferidos com os agregados nativos. O p95 vem do resumo nativo por endpoint/phase=load; não se armazena uma lista com todas as durações.
- Métricas obrigatórias ausentes, amostras incompletas ou divergências interrompem a análise.
- Estes resultados representam o laboratório e o perfil executado; não estimam capacidade de produção.

## Requests e exemplos reais dos pontos brutos

### POST /auth/login

- Request: `POST http://127.0.0.1:3000/auth/login`.
- Distribuição HTTP: `{"200":8}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:50.601121833-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 15.588697
  },
  {
    "timestamp": "2026-12-12T15:14:53.927569401-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.295627
  }
]
```

### GET /orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição HTTP: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:51.7596454-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.192602
  },
  {
    "timestamp": "2026-12-12T15:14:53.420104756-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.542534
  }
]
```

### GET /products

- Request: `GET http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:50.653620965-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.30524
  },
  {
    "timestamp": "2026-12-12T15:14:52.314888797-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.940472
  }
]
```

### POST /auth/register

- Request: `POST http://127.0.0.1:3000/auth/register`.
- Distribuição HTTP: `{"201":8}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:50.583864527-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 17.701297
  },
  {
    "timestamp": "2026-12-12T15:14:53.912913871-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 14.544864
  }
]
```

### GET /search/products

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T15:14:51.206369815-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.696515
  },
  {
    "timestamp": "2026-12-12T15:14:52.867515821-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.24516
  }
]
```

## Conclusão e reprodução

Endpoints válidos com >=100 amostras e SLO violado: **nenhum**.
SLOs avaliados: média <=400 ms e erros da aplicação <=1%. p95 é complementar.
Execute `npm ci` e `npm run perf:closed`, com Node 22+ e k6 1.6.1.
Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.
O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.
