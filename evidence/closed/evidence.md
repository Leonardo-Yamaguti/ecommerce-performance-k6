# Evidências da execução K6

- Perfil: **closed**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T17:01:20.862Z; fim: 2026-12-12T17:02:17.512Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; base em memória nova antes deste perfil.
- Alvo local: http://127.0.0.1:3000. Configuração: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente phase=load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| POST /auth/login | 8 | 13,97 | 14,37 | 0 | 0,00% | nenhum |
| GET /orders | 179 | 51,24 | 52,03 | 0 | 0,00% | nenhum |
| GET /products | 179 | 51,28 | 52,56 | 0 | 0,00% | nenhum |
| POST /auth/register | 8 | 14,84 | 15,87 | 0 | 0,00% | nenhum |
| GET /search/products | 179 | 51,23 | 52,16 | 0 | 0,00% | nenhum |

## Validade da medição

- 4xx: 0,00%; transporte: 0,00%; contrato: 0,00%; dropped_iterations: 0.
- Checks aprovados: 1112; reprovados: 0. HTTP 503 reprova os checks de sucesso.
- Nenhuma request negativa intencional foi enviada. 4xx e falhas de transporte não contam para o bônus.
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
    "timestamp": "2026-12-12T14:01:24.477029626-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.446539
  },
  {
    "timestamp": "2026-12-12T14:01:27.81066288-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.179831
  }
]
```

### GET /orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição HTTP: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T14:01:25.63733895-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 53.080139
  },
  {
    "timestamp": "2026-12-12T14:01:27.295546775-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.422741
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
    "timestamp": "2026-12-12T14:01:24.529789737-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.500339
  },
  {
    "timestamp": "2026-12-12T14:01:26.190480356-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.677666
  }
]
```

### POST /auth/register

- Request: `POST http://127.0.0.1:3000/auth/register`.
- Distribuição HTTP: `{"201":8}`.
```json
[
  {
    "timestamp": "2026-12-12T14:01:24.462128631-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 15.466655
  },
  {
    "timestamp": "2026-12-12T14:01:27.796272581-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 15.136896
  }
]
```

### GET /search/products

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T14:01:25.083153576-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.154878
  },
  {
    "timestamp": "2026-12-12T14:01:26.74314546-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.540264
  }
]
```

## Conclusão e reprodução

Endpoints válidos com >=100 amostras e SLO violado: **nenhum**.
SLOs do enunciado: média <=400 ms e erros da aplicação <=1%. p95 é complementar.
Execute `npm ci` e `npm run perf:closed`, com Node 22+ e k6 1.6.1.
Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.
O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.
