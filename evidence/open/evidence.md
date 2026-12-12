# Evidências da execução K6

- Perfil: **open**; resultado: **slo_violated**; exit code real do k6: **99**.
- Início: 2026-12-12T17:02:17.541Z; fim: 2026-12-12T17:03:17.772Z (UTC).
- Ferramentas: k6 v1.6.1 (commit/2ac2bb560e, go1.25.7, linux/amd64); Node v24.24.0; linux x64 / 9 CPUs / 10 GiB RAM.
- API: 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119, código original preservado; base em memória nova antes deste perfil.
- Alvo local: http://127.0.0.1:3000. Configuração: {"thinkTime":0.5,"closedVus":8,"arrivalRate":90,"preAllocatedVus":200,"maxVus":300,"sloAvgMs":400,"sloErrorRate":0.01}.

## Métricas por endpoint (somente phase=load)

| Endpoint | Amostras | Média (ms) | p95 (ms) | HTTP 5xx | Erros 5xx | SLO violado |
|---|---:|---:|---:|---:|---:|---|
| GET /orders | 779 | 50,73 | 51,49 | 208 | 26,70% | erros > limite |
| GET /products | 1560 | 704,38 | 801,25 | 0 | 0,00% | média > limite |
| GET /search/products | 1560 | 1.713,08 | 2.001,32 | 0 | 0,00% | média > limite |

## Validade da medição

- 4xx: 0,00%; transporte: 0,00%; contrato: 0,00%; dropped_iterations: 0.
- Checks aprovados: 7388; reprovados: 416. HTTP 503 reprova os checks de sucesso.
- Nenhuma request negativa intencional foi enviada. 4xx e falhas de transporte não contam para o bônus.
- Média = soma de durações / requests. Erros = respostas HTTP 5xx / requests do endpoint, incluindo todas as respostas e excluindo setup.
- Contagens, médias e erros são recalculados por streaming e conferidos com os agregados nativos. O p95 vem do resumo nativo por endpoint/phase=load; não se armazena uma lista com todas as durações.
- Métricas obrigatórias ausentes, amostras incompletas ou divergências interrompem a análise.
- Estes resultados representam o laboratório e o perfil executado; não estimam capacidade de produção.

## Requests e exemplos reais dos pontos brutos

### GET /orders

- Request: `GET http://127.0.0.1:3000/orders` com Authorization: Bearer <token retornado por POST /auth/login>.
- Distribuição HTTP: `{"200":571,"503":208}`.
```json
[
  {
    "timestamp": "2026-12-12T14:02:19.644619289-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 52.340052
  },
  {
    "timestamp": "2026-12-12T14:02:20.399372498-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 200,
    "durationMs": 51.767544
  },
  {
    "timestamp": "2026-12-12T14:02:29.142324271-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 503,
    "durationMs": 51.812091
  },
  {
    "timestamp": "2026-12-12T14:02:30.119625395-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 503,
    "durationMs": 51.03735
  },
  {
    "timestamp": "2026-12-12T14:02:31.854648505-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/orders",
    "status": 503,
    "durationMs": 51.705502
  }
]
```

### GET /products

- Request: `GET http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/products?search=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":1560}`.
```json
[
  {
    "timestamp": "2026-12-12T14:02:18.636490844-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 53.117683
  },
  {
    "timestamp": "2026-12-12T14:02:18.973202425-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/products?search=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 51.876335
  }
]
```

### GET /search/products

- Request: `GET http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Smartphone&category=Computers&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Headphone&category=Smartphones&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Gaming&category=Gaming&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Request: `GET http://127.0.0.1:3000/search/products?q=Monitor&category=Books&minPrice=0&maxPrice=10000&page=1&limit=10`.
- Distribuição HTTP: `{"200":1560}`.
```json
[
  {
    "timestamp": "2026-12-12T14:02:19.232249656-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 52.177137
  },
  {
    "timestamp": "2026-12-12T14:02:19.449821725-03:00",
    "method": "GET",
    "url": "http://127.0.0.1:3000/search/products?q=Notebook&category=Electronics&minPrice=0&maxPrice=10000&page=1&limit=10",
    "status": 200,
    "durationMs": 50.918586
  }
]
```

## Conclusão e reprodução

Endpoints válidos com >=100 amostras e SLO violado: **orders, products, search**.
SLOs do enunciado: média <=400 ms e erros da aplicação <=1%. p95 é complementar.
Execute `npm ci` e `npm run perf:open`, com Node 22+ e k6 1.6.1.
Arquivos: dashboard.html (nativo), summary.json, metrics.json.gz, evidence.json, run.json, k6.log e api.log.
O erro da API é probabilístico. Exit code 99 e thresholds reprovados são preservados.
