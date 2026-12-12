const http = require('http');
const fs = require('fs');
const path = require('path');
const { buildVideo, findAudioFile, loadScenes, AUDIO_DIR, FRAMES_DIR, OUTPUT_DIR } = require('./build-video');

const STUDIO_DIR = __dirname;
const PORT = Number(process.env.STUDIO_PORT || 4500);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webm': 'audio/webm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function getStatus() {
  const config = loadScenes();
  const scenes = config.scenes.map((s) => {
    const audioPath = findAudioFile(s.id);
    return {
      ...s,
      hasAudio: Boolean(audioPath),
      audioUrl: audioPath ? `/audio/${path.basename(audioPath)}?t=${fs.statSync(audioPath).mtimeMs}` : null,
      previewUrl: `/frames/${s.id}.png`,
    };
  });
  const fullAudioPath = findAudioFile('full_audio');
  const outputVideo = path.join(OUTPUT_DIR, 'presentacion_sistema_docentes.mp4');
  const hasVideo = fs.existsSync(outputVideo);

  return {
    title: config.title,
    scenes,
    recordedCount: scenes.filter((s) => s.hasAudio).length,
    totalCount: scenes.length,
    hasFullAudio: Boolean(fullAudioPath),
    fullAudioUrl: fullAudioPath ? `/audio/${path.basename(fullAudioPath)}?t=${fs.statSync(fullAudioPath).mtimeMs}` : null,
    hasVideo,
    videoUrl: hasVideo ? `/output/presentacion_sistema_docentes.mp4?t=${fs.statSync(outputVideo).mtimeMs}` : null,
    videoSizeMB: hasVideo ? Number((fs.statSync(outputVideo).size / (1024 * 1024)).toFixed(2)) : 0,
  };
}

function clearOldAudio(baseName) {
  for (const file of fs.readdirSync(AUDIO_DIR)) {
    if (file.startsWith(`${baseName}.`)) {
      fs.unlinkSync(path.join(AUDIO_DIR, file));
    }
  }
}

function serveFile(req, res, filePath) {
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';

  if (req.headers.range) {
    const parts = req.headers.range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    return serveFile(req, res, path.join(STUDIO_DIR, 'studio.html'));
  }

  if (req.method === 'GET' && url.pathname === '/api/status') {
    return sendJson(res, 200, getStatus());
  }

  if (req.method === 'POST' && url.pathname === '/api/upload-audio') {
    const targetId = url.searchParams.get('id') || '';
    const rawExt = (url.searchParams.get('ext') || '.webm').toLowerCase();
    const allowedIds = ['scene_01', 'scene_02', 'scene_03', 'scene_04', 'scene_05', 'scene_06', 'scene_07', 'scene_08', 'full_audio'];
    const allowedExts = ['.webm', '.wav', '.mp3', '.m4a', '.ogg', '.aac'];
    if (!allowedIds.includes(targetId)) {
      return sendJson(res, 400, { error: 'ID de escena inválido' });
    }
    const ext = allowedExts.includes(rawExt) ? rawExt : '.webm';

    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      if (buffer.length < 200) {
        return sendJson(res, 400, { error: 'El audio está vacío' });
      }
      clearOldAudio(targetId);
      const outPath = path.join(AUDIO_DIR, `${targetId}${ext}`);
      fs.writeFileSync(outPath, buffer);
      return sendJson(res, 200, { ok: true, saved: path.basename(outPath), status: getStatus() });
    });
    return;
  }

  if (req.method === 'DELETE' && url.pathname === '/api/delete-audio') {
    const targetId = url.searchParams.get('id') || '';
    clearOldAudio(targetId);
    return sendJson(res, 200, { ok: true, status: getStatus() });
  }

  if (req.method === 'POST' && url.pathname === '/api/update-script') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { id, script } = JSON.parse(body);
        const config = loadScenes();
        const found = config.scenes.find((s) => s.id === id);
        if (!found) return sendJson(res, 404, { error: 'Escena no encontrada' });
        found.script = String(script || '');
        fs.writeFileSync(path.join(STUDIO_DIR, 'scenes.json'), JSON.stringify(config, null, 2), 'utf-8');
        return sendJson(res, 200, { ok: true, status: getStatus() });
      } catch (e) {
        return sendJson(res, 400, { error: e.message });
      }
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/render-video') {
    const mode = url.searchParams.get('mode') || 'auto';
    try {
      const result = buildVideo(mode);
      return sendJson(res, 200, { ok: true, result, status: getStatus() });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (url.pathname.startsWith('/frames/')) {
    const safeName = path.basename(url.pathname);
    return serveFile(req, res, path.join(FRAMES_DIR, safeName));
  }

  if (url.pathname.startsWith('/audio/')) {
    const safeName = path.basename(url.pathname);
    return serveFile(req, res, path.join(AUDIO_DIR, safeName));
  }

  if (url.pathname.startsWith('/output/')) {
    const safeName = path.basename(url.pathname);
    return serveFile(req, res, path.join(OUTPUT_DIR, safeName));
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Estudio de Voz y Video corriendo en http://localhost:${PORT}`);
});
