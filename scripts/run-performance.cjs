const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const { analyze, renderStepSummary } = require('./analyze.cjs');
const { assertK6Version } = require('./runtime.cjs');

const root = path.resolve(__dirname, '..');
process.chdir(root);
try { process.loadEnvFile(); } catch (error) { if (error.code !== 'ENOENT') throw error; }
require('./verify-api.cjs');

const choice = process.argv[2] || 'closed';
if (!['smoke', 'closed', 'open', 'all'].includes(choice)) throw new Error('Use smoke, closed, open ou all');
const baseUrl = new URL(process.env.BASE_URL || 'http://127.0.0.1:3000');
if (!['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname) || baseUrl.protocol !== 'http:' || baseUrl.pathname !== '/') {
  throw new Error('O runner inicia a API local; use BASE_URL=http://127.0.0.1:PORTA');
}
const port = Number(baseUrl.port || 80);
const k6 = process.env.K6_BIN || 'k6';
const version = spawnSync(k6, ['version'], { encoding: 'utf8' });
if (version.error || version.status !== 0) throw new Error('Instale k6 1.6.1 no PATH ou configure K6_BIN com o caminho do executável');
assertK6Version(version.stdout, fs.readFileSync('.k6-version', 'utf8').trim());

async function ensurePortFree() {
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', () => reject(new Error(`Porta ${port} ocupada. Pare a API existente ou altere BASE_URL.`)));
    probe.listen(port, () => probe.close(resolve));
  });
}

async function waitReady(api, isListening) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (api.exitCode !== null) throw new Error(`API encerrou: ${api.exitCode}`);
    if (isListening()) {
      try {
        const response = await fetch(`${baseUrl.origin}/status`, { signal: AbortSignal.timeout(1000) });
        if (response.ok && (await response.json()).status === 'ok') return;
      } catch (_) { /* startup, sem disparar carga antes do serviço ficar pronto */ }
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('API não ficou pronta em 20s; consulte api.log');
}

let apiChild, k6Child;
async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  await new Promise(resolve => {
    const timer = setTimeout(() => { child.kill('SIGKILL'); }, 5000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
    child.kill('SIGTERM');
  });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  if (k6Child) k6Child.kill(signal);
  if (apiChild) apiChild.kill(signal);
  process.exit(signal === 'SIGINT' ? 130 : 143);
});

async function run(profile) {
  await ensurePortFree();
  const runId = crypto.randomUUID();
  const directory = path.join(root, 'reports', `${new Date().toISOString().replace(/[:.]/g, '-')}_${profile}`);
  fs.mkdirSync(directory, { recursive: true });
  const settings = {
    thinkTime: Number(process.env.THINK_TIME ?? 0.5), closedVus: Number(process.env.CLOSED_VUS ?? 8),
    arrivalRate: Number(process.env.ARRIVAL_RATE ?? 90), preAllocatedVus: Number(process.env.PREALLOCATED_VUS ?? 200),
    maxVus: Number(process.env.MAX_VUS ?? 300), sloAvgMs: Number(process.env.SLO_AVG_MS ?? 400),
    sloErrorRate: Number(process.env.SLO_ERROR_RATE ?? 0.01),
  };
  const metadata = {
    runId, profile, startedAt: new Date().toISOString(), baseUrl: baseUrl.origin,
    apiCommit: JSON.parse(fs.readFileSync('docs/api-origin.json', 'utf8')).commit,
    k6Version: version.stdout.trim(), nodeVersion: process.version,
    platform: `${os.platform()} ${os.arch()} / ${os.cpus().length} CPUs / ${Math.round(os.totalmem() / 1024 ** 3)} GiB RAM`,
    settings,
  };
  const sourceFiles = fs.readdirSync(path.join(root, 'test/k6'), { recursive: true })
    .map(file => path.join('test/k6', file)).filter(file => fs.statSync(file).isFile());
  metadata.testSourceSha256 = Object.fromEntries(sourceFiles.sort().map(file => [
    file.split(path.sep).join('/'), crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  ]));
  const apiLog = fs.createWriteStream(path.join(directory, 'api.log'));
  let listening = false;
  try {
    apiChild = spawn(process.execPath, ['src/server.js'], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
    apiChild.stdout.on('data', chunk => { apiLog.write(chunk); if (chunk.toString().includes('disponível')) listening = true; });
    apiChild.stderr.on('data', chunk => apiLog.write(chunk));
    await waitReady(apiChild, () => listening);
    const env = {
      ...process.env, BASE_URL: baseUrl.origin, PROFILE: profile, RUN_ID: runId, OUTPUT_DIR: directory,
      K6_WEB_DASHBOARD: 'true', K6_WEB_DASHBOARD_EXPORT: path.join(directory, 'dashboard.html'),
      K6_WEB_DASHBOARD_PORT: '-1', K6_WEB_DASHBOARD_PERIOD: '1s',
      K6_NO_USAGE_REPORT: 'true', NO_COLOR: '1',
    };
    const log = fs.createWriteStream(path.join(directory, 'k6.log'));
    console.log(`\nExecutando ${profile}: ${baseUrl.origin}; relatórios em ${path.relative(root, directory)}`);
    const args = ['run', '--quiet', '--out', `json=${path.join(directory, 'metrics.json.gz')}`, 'test/k6/performance.js'];
    metadata.command = `${path.basename(k6)} run --quiet --out json=metrics.json.gz test/k6/performance.js`;
    metadata.k6ExitCode = await new Promise((resolve, reject) => {
      k6Child = spawn(k6, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
      k6Child.stdout.on('data', chunk => { log.write(chunk); process.stdout.write(chunk); });
      k6Child.stderr.on('data', chunk => { log.write(chunk); process.stderr.write(chunk); });
      k6Child.once('error', reject);
      k6Child.once('close', (code, signal) => { log.end(); resolve(code ?? (signal ? 130 : 1)); });
    });
    metadata.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(directory, 'run.json'), JSON.stringify(metadata, null, 2) + '\n');
    const evidence = await analyze(directory, metadata);
    if (!fs.existsSync(path.join(directory, 'dashboard.html'))) throw new Error('Dashboard HTML não foi exportado');
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, renderStepSummary(evidence));
    fs.writeFileSync(path.join(root, 'reports', 'latest.json'), JSON.stringify({ directory: path.relative(root, directory), outcome: evidence.outcome }, null, 2) + '\n');
    console.log(`Resultado: ${evidence.outcome}; endpoints com SLO violado: ${evidence.bonusEndpoints.join(', ') || 'nenhum'}; exit code: ${metadata.k6ExitCode}`);
    return evidence.outcome === 'test_failed' ? (metadata.k6ExitCode || 1) : metadata.k6ExitCode;
  } finally {
    await stop(k6Child); await stop(apiChild); apiLog.end();
  }
}

(async () => {
  let finalCode = 0;
  for (const profile of choice === 'all' ? ['smoke', 'closed', 'open'] : [choice]) {
    const code = await run(profile);
    if (code !== 0) finalCode = code;
    if (![0, 99].includes(code)) break;
  }
  process.exitCode = finalCode;
})().catch(async error => {
  console.error(error.message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### Falha na execução K6\n\n${error.message.replace(/[\r\n]/g, ' ')}\n`);
  }
  await stop(k6Child); await stop(apiChild); process.exitCode = 1;
});
