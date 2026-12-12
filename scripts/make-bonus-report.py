"""Gera o PDF de bônus a partir de evidence.json real (dependências opcionais)."""
import json
import pathlib
import sys
import textwrap
from datetime import datetime
from zoneinfo import ZoneInfo
from xml.sax.saxutils import escape

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, Preformatted

root = pathlib.Path(__file__).resolve().parent.parent
source = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'evidence/open/evidence.json'
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'evidence/Relatorio_Bonus_K6.pdf'
d = json.loads(source.read_text())
rows = [e for e in d['endpoints'] if e['name'] in ['orders', 'products', 'search']]
assert len(d['bonusEndpoints']) >= 2, 'Execução não demonstrou o bônus'
assert d['outcome'] == 'slo_violated'
assert not any(d['quality'][k] for k in ['invalidRequestRate', 'transportErrorRate', 'contractErrorRate', 'droppedIterations'])
fmt = lambda value, n=2: f'{value:,.{n}f}'.replace(',', '_').replace('.', ',').replace('_', '.')
blue = '#173B58'
cyan = '#007F91'
red = '#B43835'
muted = '#536579'
chart = out.parent / 'metricas_bonus.png'
out.parent.mkdir(parents=True, exist_ok=True)
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 9})
fig, axes = plt.subplots(1, 2, figsize=(10, 3.1))
names = [e['name'] for e in rows]
for ax, values, limit, title, unit in [
    (axes[0], [e['averageMs'] for e in rows], 400, 'Duração média por endpoint', 'ms'),
    (axes[1], [e['applicationErrorRate'] * 100 for e in rows], 1, 'Erros da aplicação (HTTP 5xx)', '%'),
]:
    ax.bar(names, values, color=[cyan, blue, '#E19C3B'], width=0.58)
    ax.axhline(limit, color=red, linestyle='--', linewidth=1.2, label=f'SLO: {limit} {unit}')
    for i, val in enumerate(values): ax.text(i, val + max(max(values), limit) * .035, fmt(val), ha='center', fontsize=9)
    ax.set_ylim(0, max(max(values), limit) * 1.28)
    ax.set_ylabel(unit)
    ax.set_title(title, loc='left', fontsize=10, weight='bold', pad=12)
    ax.spines[['top', 'right']].set_visible(False)
    ax.spines[['left', 'bottom']].set_color('#C9D2DB')
    ax.grid(axis='y', alpha=.15)
    ax.set_axisbelow(True)
    ax.legend(frameon=False, fontsize=8, loc='upper left')
fig.tight_layout(pad=1.5)
fig.savefig(chart, dpi=180, bbox_inches='tight', facecolor='white')
plt.close(fig)

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleK6', fontName='Helvetica-Bold', fontSize=24, leading=28, textColor=colors.HexColor(blue), spaceAfter=9))
styles.add(ParagraphStyle(name='LeadK6', fontName='Helvetica', fontSize=10, leading=15, textColor=colors.HexColor(muted), spaceAfter=10))
styles.add(ParagraphStyle(name='BodyK6', fontName='Helvetica', fontSize=9.2, leading=13.3, spaceAfter=8))
styles.add(ParagraphStyle(name='H2K6', fontName='Helvetica-Bold', fontSize=13, leading=17, textColor=colors.HexColor(blue), spaceBefore=10, spaceAfter=8))
styles.add(ParagraphStyle(name='H3K6', fontName='Helvetica-Bold', fontSize=10.3, leading=14, textColor=colors.HexColor(cyan), spaceBefore=7, spaceAfter=5))
styles.add(ParagraphStyle(name='SmallK6', fontName='Helvetica', fontSize=7.6, leading=10.5, textColor=colors.HexColor(muted), spaceAfter=7))
styles.add(ParagraphStyle(name='CodeK6', fontName='Courier', fontSize=7.3, leading=10, backColor=colors.HexColor('#F1F5F8'), borderPadding=8, spaceAfter=9))
P=lambda s,style='BodyK6': Paragraph(s, styles[style])

def code(text):
    lines = []
    for line in text.splitlines():
        lines.extend(textwrap.wrap(line, width=103, replace_whitespace=False, drop_whitespace=False) or [''])
    return Preformatted('\n'.join(lines), styles['CodeK6'])

def table(data, widths, header=True):
    body = [[P(str(cell), 'SmallK6') for cell in row] for row in data]
    t=Table(body, colWidths=widths, hAlign='LEFT', repeatRows=1 if header else 0)
    spec=[('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),5),('LINEBELOW',(0,0),(-1,0),1,colors.HexColor(cyan))]
    if header: spec += [('BACKGROUND',(0,0),(-1,0),colors.HexColor('#DFECF3'))]
    for r in range(1,len(data)):
        if r%2: spec.append(('BACKGROUND',(0,r),(-1,r),colors.HexColor('#F5F7F9')))
    t.setStyle(TableStyle(spec))
    return t

width=A4[0]-84
story=[]
story += [P('K6 | Evidências de performance', 'TitleK6'), P('Desafio eCommerce - comprovação do bônus', 'LeadK6'), P('<b>Autor:</b> Leonardo Alan Yamaguti da Silva<br/><b>Repositório:</b> github.com/Leonardo-Yamaguti/ecommerce-performance-k6', 'SmallK6')]
start = datetime.fromisoformat(d['startedAt'].replace('Z','+00:00')).astimezone(ZoneInfo('America/Sao_Paulo'))
story += [P(f'<b>Execução real:</b> {start:%d/%m/%Y às %H:%M:%S} (São Paulo). Perfil aberto, 60 s de carga com rampup, patamar de 90 req/s e rampdown. O resultado foi <b>reprovado pelos SLOs da API</b>, com exit code real <b>{d["k6ExitCode"]}</b>.')]
story += [P('Três endpoints ultrapassaram os limites', 'H2K6')]
header=['Endpoint / método','Amostras','Média<br/>(ms)','p95<br/>(ms)','HTTP<br/>5xx','Erros<br/>5xx (%)']
values=[header]+[[f'GET /{e["name"] if e["name"]!="search" else "search/products"}',e['count'],fmt(e['averageMs']),fmt(e['p95Ms']),e['serverErrors'],fmt(e['applicationErrorRate']*100)] for e in rows]
story += [table(values,[149,63,75,75,65,width-427]),Spacer(1,10),Image(str(chart),width=width,height=width*0.31)]
story += [P('<b>Critério do enunciado:</b> duração média até 400 ms e taxa de erros da aplicação até 1%, por endpoint. Produtos e busca violaram latência; pedidos violou erros. O p95 apenas complementa a análise.')]
story += [P('Integridade da execução', 'H2K6'), P(f'<b>Zero</b> requests inválidas (4xx), falhas de transporte, contratos inesperados e iterações descartadas. Foram {d["quality"]["checksPassed"]} checks aprovados e {d["quality"]["checksFailed"]} reprovados nas respostas 503. Cada resposta 503 reprova dois checks: status esperado e contrato de sucesso.')]
story += [P('A API foi executada localmente e reiniciada antes deste perfil. A carga aberta fez uma request por iteração. Os dados de setup foram excluídos da tabela. Não houve retry, envio intencional de requisições inválidas nem redução dos limites para produzir o bônus.', 'SmallK6')]
story.append(PageBreak())
story += [P('Requests e evidências observadas', 'TitleK6'), P('As consultas são válidas; o token de pedidos vem do login real em setup().', 'LeadK6')]
for name, title in [('products','1. Catálogo de produtos'),('search','2. Busca de produtos'),('orders','3. Consulta de pedidos')]:
    e=next(x for x in rows if x['name']==name)
    sample=e['errorExamples'][0] if e['errorExamples'] else e['worstExample']
    story += [P(title,'H2K6')]
    story += [code(f'{sample["method"]} {sample["url"]}'+ ('\nAuthorization: Bearer <token retornado por POST /auth/login>' if name=='orders' else ''))]
    problem = f'Média {fmt(e["averageMs"])} ms > 400 ms.' if e['violatesLatency'] else f'{e["serverErrors"]}/{e["count"]} respostas 503 = {fmt(e["applicationErrorRate"]*100)}% > 1%.'
    story += [P(f'<b>Resultado:</b> {problem} Distribuição HTTP: {escape(json.dumps(e["statuses"]))}.')]
    story += [P(f'<b>Ponto bruto real:</b> {escape(sample["timestamp"])}; HTTP {sample["status"]}; duração {fmt(sample["durationMs"])} ms. A média acima usa todas as {e["count"]} amostras, não apenas esse exemplo.', 'SmallK6')]
story += [P('Por que não são erros causados pelo teste', 'H2K6'),P('GET /orders não exige pedido existente: uma lista vazia é resposta válida. O usuário administrador é autenticado por POST /auth/login e o JWT é validado em GET /auth/me antes da carga. Produtos e buscas usam termos/categorias existentes da massa externa. Nenhum endpoint retornou 4xx na execução.')]
story += [P('A taxa de erro considera exclusivamente status HTTP de 500 a 599. Status 0, 4xx e contratos de sucesso inválidos têm métricas próprias e invalidam a execução para a classificação automática do bônus. Falhas de setup também reprovam o teste.')]
story.append(PageBreak())
story += [P('Rastreabilidade e reprodução', 'TitleK6'), P('Código original preservado e resultados conferidos em duas fontes.', 'LeadK6')]
story += [P('Ambiente e identificação', 'H2K6'), P(f'<b>Ferramenta:</b> {escape(d["k6Version"])}<br/><b>Node:</b> {escape(d["nodeVersion"])}<br/><b>Ambiente visível:</b> {escape(d["platform"])}<br/><b>Run ID:</b> {escape(d["runId"])}<br/><b>Commit da API:</b> {escape(d["apiCommit"])}','SmallK6')]
story += [P('A origem é github.com/tiagotaq/ecommerce_performance_lab_api. O manifesto docs/api-origin.json contém os hashes SHA-256 de src/; o runner os verifica antes da carga. run.json também registra hashes dos arquivos de teste. Recursos visíveis do host não equivalem a recursos dedicados ao laboratório.')]
story += [P('Trechos dos testes usados', 'H2K6'),code("// test/k6/lib/config.js: modelo aberto\nexecutor: 'ramping-arrival-rate', startRate: 0, timeUnit: '1s'\npreAllocatedVUs: 200, maxVUs: 300\nstages: [10s -> 30, 10s -> 90, 30s -> 90, 10s -> 0]\n\n// test/k6/lib/client.js: medicao por resposta\napplicationErrors.add(response.status >= 500 && response.status <= 599, tags);\ninvalidRequests.add(response.status >= 400 && response.status <= 499, tags);\n\n// thresholds por endpoint em test/k6/lib/metrics.js\nhttp_req_duration{endpoint:products,phase:load}: avg<=400\nhttp_req_duration{endpoint:search,phase:load}: avg<=400\napplication_errors{endpoint:orders,phase:load}: rate<=0.01")]
story += [P('O trecho dos stages é uma representação compacta; o código executável completo está no repositório. A API aplica degradação conforme o tráfego global observado na janela móvel de 1 s: catálogo e busca aumentam latência acima dos patamares; pedidos passa a emitir 503 probabilísticos. Isso já existia no código fornecido, em src/utils/performance.js.', 'SmallK6')]
story.append(PageBreak())
story += [P('Reprodução e arquivos', 'TitleK6'),P('Como conferir os números', 'H2K6'),P('O analisador recalcula amostras, médias e taxas de 5xx por streaming a partir de metrics.json.gz e confere esses valores no resumo nativo. O p95 vem do summary.json filtrado por endpoint e phase=load, evitando armazenar todas as durações. Métricas ausentes ou divergentes interrompem a análise. evidence.json guarda a distribuição HTTP e exemplos reais.')]
story += [code('npm ci\nnpm test\nnpm run verify:api\nnpm run perf:all')]
story += [P('Instale Node 22+ e k6 1.6.1 antes. O runner inicia a API local, gera reports/ e encerra o servidor. O perfil aberto pode retornar 99: isso preserva a reprovação por SLO. O erro da API é aleatório; valores exatos variam entre execuções. Smoke e carga fechada de controle passaram com todos os thresholds.', 'SmallK6')]
story += [P('Arquivos de comprovação', 'H2K6'),P('evidence/open/dashboard.html: web dashboard nativo do k6.<br/>evidence/open/summary.json e metrics.json.gz: agregados e pontos brutos.<br/>evidence/open/evidence.md e evidence.json: cálculo e requests exemplificadas.<br/>evidence/open/run.json, k6.log e api.log: identificação e logs.<br/>evidence/closed/ e evidence/smoke/: execuções de controle.<br/>README.md: explicação de todos os 13 conceitos exigidos.', 'SmallK6')]
story += [P('Este resultado comprova violações no laboratório e no perfil descrito. Não permite inferir capacidade ou comportamento de uma instalação de produção.', 'SmallK6')]

def page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.HexColor(cyan))
    canvas.rect(0,A4[1]-10,A4[0],10,stroke=0,fill=1)
    canvas.setStrokeColor(colors.HexColor('#D4DEE6'))
    canvas.line(42,34,A4[0]-42,34)
    canvas.setFont('Helvetica',7)
    canvas.setFillColor(colors.HexColor(muted))
    canvas.drawString(42,22,'Leonardo Yamaguti | Desafio K6 - eCommerce')
    canvas.drawRightString(A4[0]-42,22,f'Página {doc.page}')
    canvas.restoreState()

SimpleDocTemplate(str(out),pagesize=A4,rightMargin=42,leftMargin=42,topMargin=35,bottomMargin=44,title='Evidências de performance K6 - eCommerce',author='Leonardo Alan Yamaguti da Silva').build(story,onFirstPage=page,onLaterPages=page)
print(out)
