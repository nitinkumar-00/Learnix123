const fs = require('fs');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

function parseLocalMongoTarget(mongoUri) {
  if (!mongoUri || typeof mongoUri !== 'string') return null;
  if (!mongoUri.startsWith('mongodb://')) return null;

  try {
    const withoutProto = mongoUri.slice('mongodb://'.length);
    const afterAuth = withoutProto.includes('@')
      ? withoutProto.slice(withoutProto.lastIndexOf('@') + 1)
      : withoutProto;
    const hostPortSection = afterAuth.split('/')[0].split(',')[0].trim();
    const [rawHost, rawPort] = hostPortSection.split(':');
    const host = (rawHost || '').toLowerCase();
    const port = Number(rawPort) || 27017;

    if (host !== '127.0.0.1' && host !== 'localhost') {
      return null;
    }
    return { host: '127.0.0.1', port };
  } catch {
    return null;
  }
}

function probeTcpPort(host, port, timeoutMs = 600) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

function findCachedMongodBinary() {
  const cacheDir = path.resolve(__dirname, '../../node_modules/.cache/mongodb-memory-server');
  if (fs.existsSync(cacheDir)) {
    const entries = fs.readdirSync(cacheDir);
    const exe = entries.find((name) => /^mongod/i.test(name) && !name.endsWith('.mdmp') && !name.endsWith('.log'));
    if (exe) {
      return path.join(cacheDir, exe);
    }
  }
  return null;
}

async function resolveMongodBinary() {
  const cached = findCachedMongodBinary();
  if (cached) return cached;

  try {
    const { MongoBinary } = require('mongodb-memory-server');
    return await MongoBinary.getPath();
  } catch {
    return null;
  }
}

async function ensureLocalMongo(mongoUri, { nodeEnv, isTest } = {}) {
  if (isTest || nodeEnv === 'production') {
    return { started: false };
  }

  const target = parseLocalMongoTarget(mongoUri);
  if (!target) {
    return { started: false };
  }

  const alreadyUp = await probeTcpPort(target.host, target.port, 500);
  if (alreadyUp) {
    return { started: false, alreadyRunning: true };
  }

  const mongodBin = await resolveMongodBinary();
  if (!mongodBin) {
    console.warn('[db] Local MongoDB not reachable on port', target.port, 'and no cached mongod binary found.');
    return { started: false };
  }

  const dbPath = path.resolve(__dirname, '../../.mongodb-data');
  fs.mkdirSync(dbPath, { recursive: true });
  fs.rmSync(path.join(dbPath, 'diagnostic.data', 'metrics.interim'), { force: true });

  const logPath = path.join(dbPath, 'mongod-dev.log');
  const logFd = fs.openSync(logPath, 'a');

  console.log(`[db] Starting local MongoDB on ${target.host}:${target.port}...`);
  let exitedEarly = false;
  let exitCode = null;

  const child = spawn(
    mongodBin,
    [
      '--dbpath',
      dbPath,
      '--port',
      String(target.port),
      '--bind_ip',
      '127.0.0.1',
      '--setParameter',
      'diagnosticDataCollectionEnabled=false',
    ],
    {
      detached: true,
      windowsHide: true,
      stdio: ['ignore', logFd, logFd],
    }
  );

  child.on('exit', (code) => {
    exitedEarly = true;
    exitCode = code;
  });

  child.unref();
  fs.closeSync(logFd);

  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (exitedEarly) {
      throw new Error(
        `Local mongod exited with code ${exitCode}. Inspect ${logPath} for details.`
      );
    }
    const ready = await probeTcpPort(target.host, target.port, 400);
    if (ready) {
      console.log(`[db] Local MongoDB ready on ${target.host}:${target.port}`);
      return { started: true, pid: child.pid, dbPath };
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  throw new Error(`Timed out waiting for local MongoDB to start on ${target.host}:${target.port}`);
}

module.exports = {
  ensureLocalMongo,
  parseLocalMongoTarget,
  probeTcpPort,
};
