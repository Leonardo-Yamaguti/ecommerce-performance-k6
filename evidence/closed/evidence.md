# Evidências da execução K6

- Perfil: **closed**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T15:51:56.819Z; fim: 2026-12-12T15:52:53.361Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; dados em memória reiniciados antes desta execução.
- Alvo local: http://127.0.0.1:3000. Carga: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente fase load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros da aplicação | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| login | 8 | 16,26 | 21,78 | 0 | 0,00% | nenhum |
| orders | 179 | 51,38 | 52,64 | 0 | 0,00% | nenhum |
| products | 179 | 51,19 | 53,04 | 0 | 0,00% | nenhum |
| register | 8 | 16,35 | 21,15 | 0 | 0,00% | nenhum |
| search | 179 | 51,09 | 52,17 | 0 | 0,00% | nenhum |

## Validade da medição

- Requisições inválidas (4xx): 0,00%; falhas de transporte: 0,00%.
- Contratos inválidos em respostas de sucesso: 0,00%; dropped_iterations: 0.
- Checks aprovados: 1112; reprovados: 0. Checks reprovados em respostas HTTP 503 representam falha observada da API.
- Nenhuma requisição negativa intencional foi enviada pelo teste de carga. 4xx e falhas de transporte são separados de 5xx.
- A média inclui todas as respostas do endpoint, inclusive 5xx. Taxa de erro = respostas 5xx / total de requests do endpoint.
- Requests de setup não entram nesta tabela. Os thresholds também avaliam as rotas de setup separadamente.
- Os resultados representam este laboratório local e este perfil; não permitem extrapolar capacidade de produção.

## Requests e exemplos reais dos pontos brutos

### login

- Request: `GET http://127.0.0.1:3000/auth/login`.
- Distribuição de HTTP status: `{"200":8}`.
```json
[
  {
    "timestamp": "2026-12-12T12:52:00.336403025-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 15.367101
  },
  {
    "timestamp": "2026-12-12T12:52:03.666490278-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 14.125559
  }
]
```

### orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição de HTTP status: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T12:52:01.496200569-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.701255
  },
  {
    "timestamp": "2026-12-12T12:52:03.157298315-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.56951
  }
]
```

### products

- Request: `GET http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição de HTTP status: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T12:52:00.389084304-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.421006
  },
  {
    "timestamp": "2026-12-12T12:52:02.052415975-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 54.772083
  }
]
```

### register

- Request: `GET http://127.0.0.1:3000/auth/register`.
- Distribuição de HTTP status: `{"201":8}`.
```json
[
  {
    "timestamp": "2026-12-12T12:52:00.320697653-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 18.063017
  },
  {
    "timestamp": "2026-12-12T12:52:03.652116033-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 14.917976
  }
]
```

### search

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição de HTTP status: `{"200":179}`.
```json
[
  {
    "timestamp": "2026-12-12T12:52:00.9428718-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.276335
  },
  {
    "timestamp": "2026-12-12T12:52:02.60453253-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.57554
  }
]
```

## Conclusão e reprodução

Endpoints com pelo menos 100 amostras e SLO violado: **nenhum**.
Os SLOs exigidos são média <= 400 ms e erros da aplicação <= 1%. O p95 é informação complementar e não substitui a média.
Reproduza com `npm ci` e `npm run perf:closed` (Node 22+ e k6 1.6.1 instalado).
Arquivos desta execução: dashboard.html (web dashboard nativo), summary.json, metrics.json.gz (pontos brutos), k6.log, api.log, run.json e evidence.json.
Os erros da API são probabilísticos; valores exatos variam. Exit code 99 significa thresholds violados e é preservado, sem apagar requests ou desativar SLOs.
