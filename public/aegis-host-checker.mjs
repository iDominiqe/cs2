#!/usr/bin/env node
/**
 * AEGIS // CS2 Local API Host Checker (UDP A2S_INFO)
 * Zero-dependency Node.js server allowing cs2.idominiqe.com in your browser
 * to query real CS2/Source game servers locally via UDP from your PC.
 *
 * Usage: node aegis-host-checker.mjs [port=27080]
 */
import http from 'node:http';
import dgram from 'node:dgram';
import dns from 'node:dns/promises';

const PORT = Number(process.env.PORT || process.argv[2] || 27080);
const A2S_INFO_HEADER = Buffer.from([
  0xff, 0xff, 0xff, 0xff, 0x54,
  ...Buffer.from('Source Engine Query\0', 'utf8'),
]);

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
}

function readCString(buf, offset) {
  let end = offset;
  while (end < buf.length && buf[end] !== 0) end++;
  return { str: buf.toString('utf8', offset, end), next: end + 1 };
}

function parseA2SInfo(buf) {
  if (buf.length < 6) return null;
  const header = buf.readInt32LE(0);
  if (header !== -1) return null;
  const type = buf[4];
  if (type === 0x41) {
    return { challenge: buf.subarray(5, 9) };
  }
  if (type !== 0x49) return null;

  let off = 5;
  const protocol = buf[off++];
  const nameRes = readCString(buf, off);
  off = nameRes.next;
  const mapRes = readCString(buf, off);
  off = mapRes.next;
  const folderRes = readCString(buf, off);
  off = folderRes.next;
  const gameRes = readCString(buf, off);
  off = gameRes.next;

  if (off + 7 > buf.length) return null;
  const appId = buf.readUInt16LE(off);
  off += 2;
  const players = buf[off++];
  const maxPlayers = buf[off++];
  const bots = buf[off++];
  const serverType = String.fromCharCode(buf[off++]);
  const env = String.fromCharCode(buf[off++]);
  const visibility = buf[off++];
  const vac = buf[off++] === 1;
  const verRes = readCString(buf, off);

  return {
    protocol,
    name: nameRes.str,
    map: mapRes.str,
    folder: folderRes.str,
    game: gameRes.str,
    appId,
    players,
    maxPlayers,
    bots,
    serverType,
    env,
    privateServer: visibility === 1,
    vac,
    version: verRes.str,
  };
}

async function queryA2S(rawAddr, timeoutMs = 2000) {
  const trimmed = String(rawAddr || '').trim();
  const lastColon = trimmed.lastIndexOf(':');
  if (lastColon <= 0) {
    return { addr: trimmed, online: false, error: 'Invalid host:port' };
  }
  const host = trimmed.slice(0, lastColon).replace(/^\[|\]$/g, '');
  const port = Number(trimmed.slice(lastColon + 1));
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    return { addr: trimmed, online: false, error: 'Invalid port' };
  }

  let ip = host;
  try {
    const resolved = await dns.lookup(host, { family: 4 });
    ip = resolved.address;
  } catch {}

  return new Promise((resolve) => {
    const socket = dgram.createSocket('udp4');
    let settled = false;
    let t0 = performance.now();

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket.close();
      } catch {}
      resolve({ addr: `${host}:${port}`, ip, ...payload, checkedAt: Date.now() });
    };

    const timer = setTimeout(() => {
      finish({ online: false, pingMs: null, error: 'Timeout' });
    }, timeoutMs);

    socket.on('error', (err) => {
      finish({ online: false, pingMs: null, error: err.message });
    });

    socket.on('message', (msg) => {
      const rtt = Math.max(1, Math.round(performance.now() - t0));
      const parsed = parseA2SInfo(msg);
      if (!parsed) {
        finish({ online: false, pingMs: rtt, error: 'Unrecognized A2S packet' });
        return;
      }
      if (parsed.challenge) {
        t0 = performance.now();
        const withChallenge = Buffer.concat([A2S_INFO_HEADER, parsed.challenge]);
        socket.send(withChallenge, port, ip);
        return;
      }
      finish({
        online: true,
        pingMs: rtt,
        name: parsed.name,
        map: parsed.map,
        game: parsed.game,
        appId: parsed.appId,
        players: parsed.players,
        maxPlayers: parsed.maxPlayers,
        bots: parsed.bots,
        vac: parsed.vac,
        version: parsed.version,
      });
    });

    socket.send(A2S_INFO_HEADER, port, ip);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  if (url.pathname === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, service: 'aegis-host-checker', version: '1.0.0', port: PORT }));
    return;
  }

  if (url.pathname === '/check' && req.method === 'GET') {
    const addr = url.searchParams.get('addr') || '';
    const result = await queryA2S(addr);
    res.writeHead(200);
    res.end(JSON.stringify(result));
    return;
  }

  if (url.pathname === '/check-batch' && req.method === 'POST') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', async () => {
      try {
        const body = JSON.parse(raw || '{}');
        const addrs = Array.isArray(body.addrs) ? body.addrs.slice(0, 30) : [];
        const results = await Promise.all(addrs.map((a) => queryA2S(a)));
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, results }));
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Bad JSON' }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AEGIS CS2 Host Checker listening on http://127.0.0.1:${PORT}`);
});
