# Evidências da execução K6

- Perfil: **smoke**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T17:01:08.929Z; fim: 2026-12-12T17:01:20.844Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; base em memória nova antes deste perfil.
- Alvo local: http://127.0.0.1:3000. Configuração: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente phase=load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| POST /auth/login | 1 | 14,04 | 14,04 | 0 | 0,00% | nenhum |
| GET /orders | 7 | 51,78 | 52,41 | 0 | 0,00% | nenhum |
| GET /products | 7 | 51,81 | 52,84 | 0 | 0,00% | nenhum |
| POST /auth/register | 1 | 14,58 | 14,58 | 0 | 0,00% | nenhum |
| GET /search/products | 7 | 51,65 | 52,24 | 0 | 0,00% | nenhum |

## Validade da medição

- 4xx: 0,00%; transporte: 0,00%; contrato: 0,00%; dropped_iterations: 0.
- Checks aprovados: 52; reprovados: 0. HTTP 503 reprova os checks de sucesso.
- Nenhuma request negativa intencional foi enviada. 4xx e falhas de transporte não contam para o bônus.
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
    "timestamp": "2026-12-12T14:01:09.222489872-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.043774
  }
]
```

### GET /orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição HTTP: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T14:01:10.381408065-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.528559
  },
  {
    "timestamp": "2026-12-12T14:01:12.04398513-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.768443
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
    "timestamp": "2026-12-12T14:01:09.273877725-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.206409
  },
  {
    "timestamp": "2026-12-12T14:01:10.938208568-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 53.278347
  }
]
```

### POST /auth/register

- Request: `POST http://127.0.0.1:3000/auth/register`.
- Distribuição HTTP: `{"201":1}`.
```json
[
  {
    "timestamp": "2026-12-12T14:01:09.208133786-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 14.57668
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
    "timestamp": "2026-12-12T14:01:09.827420564-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.278822
  },
  {
    "timestamp": "2026-12-12T14:01:11.490943925-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.414224
  }
]
```

## Conclusão e reprodução

Endpoints válidos com >=100 amostras e SLO violado: **nenhum**.
SLOs do enunciado: média <=400 ms e erros da aplicação <=1%. p95 é complementar.
Execute `npm ci` e `npm run perf:smoke`, com Node 22+ e k6 1.6.1.
Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.
O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.
