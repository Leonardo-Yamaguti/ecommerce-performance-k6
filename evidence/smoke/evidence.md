# Evidências da execução K6

- Perfil: **smoke**; resultado: **passed**; exit code real do k6: **0**.
- Início: 2026-12-12T15:51:44.882Z; fim: 2026-12-12T15:51:56.802Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; dados em memória reiniciados antes desta execução.
- Alvo local: http://127.0.0.1:3000. Carga: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente fase load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros da aplicação | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| login | 1 | 15,44 | 15,44 | 0 | 0,00% | nenhum |
| orders | 7 | 51,80 | 52,39 | 0 | 0,00% | nenhum |
| products | 7 | 52,08 | 52,44 | 0 | 0,00% | nenhum |
| register | 1 | 14,03 | 14,03 | 0 | 0,00% | nenhum |
| search | 7 | 51,93 | 52,93 | 0 | 0,00% | nenhum |

## Validade da medição

- Requisições inválidas (4xx): 0,00%; falhas de transporte: 0,00%.
- Contratos inválidos em respostas de sucesso: 0,00%; dropped_iterations: 0.
- Checks aprovados: 52; reprovados: 0. Checks reprovados em respostas HTTP 503 representam falha observada da API.
- Nenhuma requisição negativa intencional foi enviada pelo teste de carga. 4xx e falhas de transporte são separados de 5xx.
- A média inclui todas as respostas do endpoint, inclusive 5xx. Taxa de erro = respostas 5xx / total de requests do endpoint.
- Requests de setup não entram nesta tabela. Os thresholds também avaliam as rotas de setup separadamente.
- Os resultados representam este laboratório local e este perfil; não permitem extrapolar capacidade de produção.

## Requests e exemplos reais dos pontos brutos

### login

- Request: `GET http://127.0.0.1:3000/auth/login`.
- Distribuição de HTTP status: `{"200":1}`.
```json
[
  {
    "timestamp": "2026-12-12T12:51:45.180762791-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/login",
    "status": 200,
    "durationMs": 15.442765
  }
]
```

### orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição de HTTP status: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T12:51:46.339958393-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.279666
  },
  {
    "timestamp": "2026-12-12T12:51:47.997575001-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.68603
  }
]
```

### products

- Request: `GET http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição de HTTP status: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T12:51:45.233275329-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.360418
  },
  {
    "timestamp": "2026-12-12T12:51:46.892392147-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.711257
  }
]
```

### register

- Request: `GET http://127.0.0.1:3000/auth/register`.
- Distribuição de HTTP status: `{"201":1}`.
```json
[
  {
    "timestamp": "2026-12-12T12:51:45.165184281-03:00",
    "method": "POST",
    "url": "http://127.0.0.1:3000/auth/register",
    "status": 201,
    "durationMs": 14.031026
  }
]
```

### search

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição de HTTP status: `{"200":7}`.
```json
[
  {
    "timestamp": "2026-12-12T12:51:45.786743942-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.008639
  },
  {
    "timestamp": "2026-12-12T12:51:47.444555507-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.403674
  }
]
```

## Conclusão e reprodução

Endpoints com pelo menos 100 amostras e SLO violado: **nenhum**.
Os SLOs exigidos são média <= 400 ms e erros da aplicação <= 1%. O p95 é informação complementar e não substitui a média.
Reproduza com `npm ci` e `npm run perf:smoke` (Node 22+ e k6 1.6.1 instalado).
Arquivos desta execução: dashboard.html (web dashboard nativo), summary.json, metrics.json.gz (pontos brutos), k6.log, api.log, run.json e evidence.json.
Os erros da API são probabilísticos; valores exatos variam. Exit code 99 significa thresholds violados e é preservado, sem apagar requests ou desativar SLOs.
