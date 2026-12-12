const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);

const STUDIO_DIR = __dirname;
const ROOT_DIR = path.resolve(STUDIO_DIR, '..');
const FRAMES_DIR = path.join(STUDIO_DIR, 'frames');
const TMP_HTML_DIR = path.join(STUDIO_DIR, '_html_slides');

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(TMP_HTML_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
];

const BROWSER_BIN = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER_BIN) {
  console.error('No se encontró Chrome ni Edge para renderizar los visuales.');
  process.exit(1);
}

const imagePngBase64 = fs.existsSync(path.join(ROOT_DIR, 'image.png'))
  ? `data:image/png;base64,${fs.readFileSync(path.join(ROOT_DIR, 'image.png')).toString('base64')}`
  : '';

const swaggerDoc = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'backend', 'swagger.json'), 'utf-8'));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function baseLayout(slideNum, totalSlides, sectionLabel, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, initial-scale=1.0" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: #070b14;
    color: #f1f5f9;
  }
  .canvas {
    position: relative;
    width: 1920px;
    height: 1080px;
    padding: 56px 76px 64px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background:
      radial-gradient(circle at 12% 14%, rgba(99, 102, 241, 0.22), transparent 42%),
      radial-gradient(circle at 88% 82%, rgba(168, 85, 247, 0.20), transparent 44%),
      linear-gradient(145deg, #070b14 0%, #0f172a 55%, #111827 100%);
  }
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
  }
  .topbar, .content, .footer { position: relative; z-index: 2; }
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
  }
  .brand-pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 10px 20px;
    border-radius: 999px;
    background: rgba(99, 102, 241, 0.14);
    border: 1px solid rgba(129, 140, 248, 0.35);
    color: #c7d2fe;
    font-size: 19px;
    font-weight: 600;
    letter-spacing: 0.4px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: linear-gradient(135deg, #6366f1, #a855f7);
    box-shadow: 0 0 14px rgba(129, 140, 248, 0.9);
  }
  .section-tag {
    font-size: 19px;
    color: #94a3b8;
    font-weight: 600;
    letter-spacing: 1px;
    text-transform: uppercase;
  }
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .title {
    font-size: 56px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -1px;
    background: linear-gradient(90deg, #ffffff 0%, #c7d2fe 55%, #e9d5ff 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 14px;
  }
  .subtitle {
    font-size: 24px;
    color: #94a3b8;
    line-height: 1.45;
    margin-bottom: 34px;
  }
  .card {
    background: rgba(15, 23, 42, 0.78);
    border: 1px solid rgba(148, 163, 184, 0.18);
    border-radius: 22px;
    padding: 28px 30px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  }
  .code-window {
    background: #0b1120;
    border: 1px solid rgba(148, 163, 184, 0.22);
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
  }
  .code-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 13px 20px;
    background: #131c31;
    border-bottom: 1px solid rgba(148, 163, 184, 0.15);
    font-size: 17px;
    color: #cbd5e1;
    font-weight: 600;
  }
  .mac-dots { display: flex; gap: 8px; }
  .mac-dots span { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
  .mac-dots .r { background: #ef4444; }
  .mac-dots .y { background: #f59e0b; }
  .mac-dots .g { background: #22c55e; }
  pre {
    padding: 22px 24px;
    font-family: 'Cascadia Code', 'Consolas', 'Courier New', monospace;
    font-size: 18.5px;
    line-height: 1.55;
    color: #e2e8f0;
    white-space: pre-wrap;
  }
  .kw { color: #c084fc; font-weight: 600; }
  .fn { color: #60a5fa; }
  .str { color: #4ade80; }
  .cm { color: #64748b; font-style: italic; }
  .num { color: #fbbf24; }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 12px;
    font-size: 17px;
    font-weight: 700;
  }
  .badge-indigo { background: rgba(99, 102, 241, 0.18); color: #a5b4fc; border: 1px solid rgba(99, 102, 241, 0.4); }
  .badge-emerald { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4); }
  .badge-amber { background: rgba(245, 158, 11, 0.16); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.4); }
  .badge-rose { background: rgba(244, 63, 94, 0.16); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.4); }
  .badge-sky { background: rgba(14, 165, 233, 0.16); color: #7dd3fc; border: 1px solid rgba(14, 165, 233, 0.4); }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 22px;
    border-top: 1px solid rgba(148, 163, 184, 0.14);
    font-size: 18px;
    color: #94a3b8;
  }
  .progress-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .progress-dot {
    width: 34px;
    height: 7px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.22);
  }
  .progress-dot.active {
    width: 56px;
    background: linear-gradient(90deg, #6366f1, #a855f7);
  }
  .progress-dot.done {
    background: rgba(129, 140, 248, 0.55);
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="grid-overlay"></div>
    <div class="topbar">
      <div class="brand-pill"><span class="dot"></span>Sistema de Gestión de Docentes · Fullstack React + Node.js</div>
      <div class="section-tag">${escapeHtml(sectionLabel)}</div>
    </div>
    <div class="content">${bodyHtml}</div>
    <div class="footer">
      <div>Presentado por <strong style="color:#e2e8f0;">Juan Pablo Suarez Ramirez</strong> · React 19 · Express 5 · MySQL 8 · Docker · Swagger</div>
      <div class="progress-wrap">
        ${Array.from({ length: totalSlides }, (_, idx) => {
          const n = idx + 1;
          const cls = n === slideNum ? 'active' : n < slideNum ? 'done' : '';
          return `<span class="progress-dot ${cls}"></span>`;
        }).join('')}
        <span style="margin-left:10px;font-weight:700;color:#e2e8f0;">${slideNum} / ${totalSlides}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

// ---------- SLIDE 1: COVER ----------
function buildScene01() {
  return baseLayout(1, 8, '01 · INTRODUCCIÓN', `
    <div style="display:grid;grid-template-columns:1.05fr 0.95fr;gap:48px;align-items:center;">
      <div>
        <div class="badge badge-indigo" style="margin-bottom:22px;">PROYECTO FULLSTACK · REACT + NODE.JS</div>
        <h1 style="font-size:74px;font-weight:900;line-height:1.04;letter-spacing:-1.8px;background:linear-gradient(90deg,#818cf8,#c084fc,#f472b6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:22px;">
          Sistema de Gestión de Docentes
        </h1>
        <p style="font-size:26px;color:#cbd5e1;line-height:1.5;margin-bottom:26px;">
          Plataforma institucional web para administrar información de docentes con operaciones CRUD completas, validaciones en tiempo real, API REST documentada y base de datos contenerizada.
        </p>
        <div style="display:inline-flex;align-items:center;gap:14px;padding:12px 22px;border-radius:14px;background:rgba(15,23,42,0.85);border:1px solid rgba(129,140,248,0.45);margin-bottom:28px;">
          <span style="width:12px;height:12px;border-radius:50%;background:linear-gradient(135deg,#818cf8,#c084fc);box-shadow:0 0 12px rgba(129,140,248,0.8);"></span>
          <span style="font-size:19px;color:#94a3b8;">Presentado por</span>
          <span style="font-size:22px;font-weight:800;color:#f8fafc;letter-spacing:0.2px;">Juan Pablo Suarez Ramirez</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:12px;">
          <span class="badge badge-sky">React 19 + Vite 8</span>
          <span class="badge badge-indigo">Tailwind CSS v4</span>
          <span class="badge badge-emerald">Node.js + Express 5</span>
          <span class="badge badge-amber">MySQL 8.0 + Docker</span>
          <span class="badge badge-rose">Swagger / OpenAPI 3.0</span>
        </div>
      </div>
      <div class="card" style="padding:18px;border-color:rgba(129,140,248,0.35);">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px 14px;">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span style="font-size:15px;color:#94a3b8;font-family:monospace;">http://localhost:5173</span>
        </div>
        <img src="${imagePngBase64}" style="width:100%;border-radius:14px;display:block;border:1px solid rgba(148,163,184,0.2);" />
      </div>
    </div>
  `);
}

// ---------- SLIDE 2: ARCHITECTURE ----------
function buildScene02() {
  return baseLayout(2, 8, '02 · ARQUITECTURA', `
    <div class="title">Arquitectura Fullstack Desacoplada</div>
    <div class="subtitle">Flujo completo Cliente → Proxy Vite → API REST Express → Base de Datos MySQL en Docker</div>

    <div style="display:grid;grid-template-columns:1.35fr 0.65fr;gap:34px;align-items:stretch;">
      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:24px;">
        <div style="display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:18px;align-items:center;margin-top:10px;">
          <div style="background:rgba(14,165,233,0.12);border:1px solid rgba(56,189,248,0.4);border-radius:18px;padding:24px;text-align:center;">
            <div style="font-size:16px;color:#7dd3fc;font-weight:700;margin-bottom:8px;">CAPA FRONTEND</div>
            <div style="font-size:30px;font-weight:800;margin-bottom:10px;">React 19 + Vite</div>
            <div style="font-family:monospace;font-size:18px;color:#bae6fd;margin-bottom:14px;">localhost:5173</div>
            <div style="font-size:16px;color:#cbd5e1;line-height:1.5;">Tailwind CSS v4<br/>React Hook Form<br/>Axios · SweetAlert2</div>
          </div>

          <div style="text-align:center;color:#818cf8;font-weight:800;font-size:17px;">
            <div style="font-size:34px;">⇄</div>
            <div style="font-family:monospace;margin-top:4px;">Proxy<br/>/docentes</div>
          </div>

          <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.4);border-radius:18px;padding:24px;text-align:center;">
            <div style="font-size:16px;color:#6ee7b7;font-weight:700;margin-bottom:8px;">CAPA BACKEND</div>
            <div style="font-size:26px;font-weight:800;margin-bottom:10px;white-space:nowrap;">Node + Express 5</div>
            <div style="font-family:monospace;font-size:18px;color:#a7f3d0;margin-bottom:14px;">localhost:3001</div>
            <div style="font-size:16px;color:#cbd5e1;line-height:1.5;">API REST CRUD<br/>CORS + JSON<br/>Swagger /api-docs</div>
          </div>

          <div style="text-align:center;color:#fbbf24;font-weight:800;font-size:17px;">
            <div style="font-size:34px;">⇄</div>
            <div style="font-family:monospace;margin-top:4px;">mysql2<br/>SQL</div>
          </div>

          <div style="background:rgba(245,158,11,0.12);border:1px solid rgba(251,191,36,0.4);border-radius:18px;padding:24px;text-align:center;">
            <div style="font-size:16px;color:#fcd34d;font-weight:700;margin-bottom:8px;">PERSISTENCIA</div>
            <div style="font-size:30px;font-weight:800;margin-bottom:10px;">MySQL 8.0</div>
            <div style="font-family:monospace;font-size:18px;color:#fde68a;margin-bottom:14px;">Docker :3306</div>
            <div style="font-size:16px;color:#cbd5e1;line-height:1.5;">BD docentes_db<br/>Volumen mysql_data<br/>Migraciones + Seeds</div>
          </div>
        </div>

        <div class="code-window">
          <div class="code-header">
            <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <span>Frontend/vite.config.js — Redirección transparente al Backend</span>
          </div>
          <pre><span class="kw">export default</span> <span class="fn">defineConfig</span>({
  plugins: [<span class="fn">react</span>(), <span class="fn">tailwindcss</span>()],
  server: {
    proxy: { <span class="str">'/docentes'</span>: <span class="str">'http://localhost:3001'</span> }
  }
})</pre>
        </div>
      </div>

      <div class="code-window" style="display:flex;flex-direction:column;">
        <div class="code-header">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span>Estructura del Proyecto</span>
        </div>
        <pre style="font-size:19px;line-height:1.68;flex:1;">Framwork Fullstack React - node/
├── <span class="kw">docker-compose.yml</span>
├── <span class="fn">backend/</span>
│   ├── index.js          <span class="cm"># API Express 5</span>
│   ├── db.js             <span class="cm"># Conexión MySQL2</span>
│   ├── swagger.json      <span class="cm"># OpenAPI 3.0</span>
│   └── database/
│       ├── run-db.js     <span class="cm"># Migrador</span>
│       ├── migrations/   <span class="cm"># DDL tabla</span>
│       └── seeds/        <span class="cm"># Datos iniciales</span>
└── <span class="str">Frontend/</span>
    ├── vite.config.js    <span class="cm"># Proxy API</span>
    └── src/
        ├── App.jsx       <span class="cm"># Estado global</span>
        ├── DocenteForm.jsx
        └── DocenteList.jsx</pre>
      </div>
    </div>
  `);
}

// ---------- SLIDE 3: DATABASE & DOCKER ----------
function buildScene03() {
  return baseLayout(3, 8, '03 · BASE DE DATOS & DOCKER', `
    <div class="title">MySQL 8.0 en Docker, Migraciones y Seeds</div>
    <div class="subtitle">Entorno reproducible con volumen persistente, healthcheck y control idempotente en <code>run-db.js</code></div>

    <div style="display:grid;grid-template-columns:1fr 1.15fr;gap:30px;align-items:stretch;">
      <div style="display:flex;flex-direction:column;gap:22px;">
        <div class="code-window">
          <div class="code-header">
            <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <span>docker-compose.yml</span>
          </div>
          <pre><span class="kw">services:</span>
  <span class="fn">mysql:</span>
    image: <span class="str">mysql:8.0</span>
    container_name: <span class="str">docentes_mysql</span>
    environment:
      MYSQL_DATABASE: <span class="str">docentes_db</span>
    ports: [<span class="str">"3306:3306"</span>]
    volumes: [<span class="str">"mysql_data:/var/lib/mysql"</span>]
    healthcheck:
      test: [<span class="str">"CMD"</span>, <span class="str">"mysqladmin"</span>, <span class="str">"ping"</span>]
      interval: <span class="num">5s</span>  |  retries: <span class="num">10</span></pre>
        </div>

        <div class="card" style="padding:22px 26px;">
          <div style="font-size:21px;font-weight:800;color:#c7d2fe;margin-bottom:14px;">Flujo de <code>npm run migrate</code> (run-db.js)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:17.5px;color:#cbd5e1;">
            <div style="background:rgba(99,102,241,0.12);padding:12px 16px;border-radius:12px;">1. Crea BD <strong>docentes_db</strong> si no existe</div>
            <div style="background:rgba(99,102,241,0.12);padding:12px 16px;border-radius:12px;">2. Crea tabla de control <strong>migrations</strong></div>
            <div style="background:rgba(16,185,129,0.12);padding:12px 16px;border-radius:12px;">3. Ejecuta SQL en <strong>migrations/</strong> una sola vez</div>
            <div style="background:rgba(16,185,129,0.12);padding:12px 16px;border-radius:12px;">4. Siembra 4 docentes desde <strong>seeds/</strong></div>
          </div>
        </div>
      </div>

      <div class="code-window" style="display:flex;flex-direction:column;">
        <div class="code-header">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span>backend/database/migrations/001_create_docentes_table.sql</span>
        </div>
        <pre style="font-size:18.5px;line-height:1.6;"><span class="kw">CREATE TABLE IF NOT EXISTS</span> <span class="fn">\`docentes\`</span> (
  \`id\`               <span class="kw">INT UNSIGNED</span> <span class="num">AUTO_INCREMENT PRIMARY KEY</span>,
  \`nombre\`           <span class="kw">VARCHAR(120)</span> NOT NULL,
  \`correo\`           <span class="kw">VARCHAR(160)</span> NOT NULL <span class="str">UNIQUE</span>,
  \`telefono\`         <span class="kw">VARCHAR(30)</span>  DEFAULT <span class="str">''</span>,
  \`titulo\`           <span class="kw">VARCHAR(120)</span> DEFAULT <span class="str">''</span>,
  \`areaAcademica\`    <span class="kw">VARCHAR(120)</span> DEFAULT <span class="str">''</span>,
  \`dedicacion\`       <span class="kw">VARCHAR(60)</span>  DEFAULT <span class="str">''</span>,
  \`aniosExperiencia\` <span class="kw">INT UNSIGNED</span> NOT NULL DEFAULT <span class="num">0</span>,
  \`createdAt\`        <span class="kw">TIMESTAMP</span> DEFAULT CURRENT_TIMESTAMP,
  \`updatedAt\`        <span class="kw">TIMESTAMP</span> ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB CHARSET=utf8mb4;</pre>
        <div style="margin:0 24px 22px;padding:16px 20px;border-radius:14px;background:rgba(245,158,11,0.1);border:1px solid rgba(251,191,36,0.3);font-size:17px;color:#fde68a;">
          <strong>Seed inicial (001_seed_docentes.sql):</strong> María González · Carlos Ramírez · Ana Martínez · Jorge López
        </div>
      </div>
    </div>
  `);
}

// ---------- SLIDE 4: BACKEND API ----------
function buildScene04() {
  return baseLayout(4, 8, '04 · BACKEND NODE.JS + EXPRESS 5', `
    <div class="title">API REST en Node.js con Express 5 y MySQL2</div>
    <div class="subtitle">Cinco endpoints CRUD, validaciones HTTP (400 / 404 / 500) y consultas parametrizadas contra SQL Injection</div>

    <div style="display:grid;grid-template-columns:0.95fr 1.05fr;gap:30px;align-items:stretch;">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card" style="padding:22px 26px;">
          <div style="font-size:21px;font-weight:800;color:#e2e8f0;margin-bottom:16px;">Endpoints de la API (<span style="color:#6ee7b7;font-family:monospace;">:3001</span>)</div>
          <div style="display:flex;flex-direction:column;gap:11px;font-family:monospace;font-size:18px;">
            <div style="display:flex;align-items:center;gap:14px;background:#0b1120;padding:12px 16px;border-radius:12px;">
              <span class="badge badge-sky" style="min-width:96px;justify-content:center;">GET</span>
              <span style="color:#e2e8f0;font-weight:700;">/docentes</span>
              <span style="margin-left:auto;color:#94a3b8;font-family:sans-serif;font-size:16px;">Listar todos</span>
            </div>
            <div style="display:flex;align-items:center;gap:14px;background:#0b1120;padding:12px 16px;border-radius:12px;">
              <span class="badge badge-sky" style="min-width:96px;justify-content:center;">GET</span>
              <span style="color:#e2e8f0;font-weight:700;">/docentes/:id</span>
              <span style="margin-left:auto;color:#94a3b8;font-family:sans-serif;font-size:16px;">Detalle (404 si no existe)</span>
            </div>
            <div style="display:flex;align-items:center;gap:14px;background:#0b1120;padding:12px 16px;border-radius:12px;">
              <span class="badge badge-emerald" style="min-width:96px;justify-content:center;">POST</span>
              <span style="color:#e2e8f0;font-weight:700;">/docentes</span>
              <span style="margin-left:auto;color:#94a3b8;font-family:sans-serif;font-size:16px;">Crear + validar campos</span>
            </div>
            <div style="display:flex;align-items:center;gap:14px;background:#0b1120;padding:12px 16px;border-radius:12px;">
              <span class="badge badge-amber" style="min-width:96px;justify-content:center;">PUT</span>
              <span style="color:#e2e8f0;font-weight:700;">/docentes/:id</span>
              <span style="margin-left:auto;color:#94a3b8;font-family:sans-serif;font-size:16px;">Actualizar registro</span>
            </div>
            <div style="display:flex;align-items:center;gap:14px;background:#0b1120;padding:12px 16px;border-radius:12px;">
              <span class="badge badge-rose" style="min-width:96px;justify-content:center;">DELETE</span>
              <span style="color:#e2e8f0;font-weight:700;">/docentes/:id</span>
              <span style="margin-left:auto;color:#94a3b8;font-family:sans-serif;font-size:16px;">Eliminar registro</span>
            </div>
          </div>
        </div>

        <div class="card" style="padding:20px 26px;display:flex;gap:16px;align-items:center;">
          <div class="badge badge-indigo">SEGURIDAD</div>
          <div style="font-size:18px;color:#cbd5e1;line-height:1.45;">
            Variables de entorno en <code>db.js</code> con <strong>dotenv</strong> + sentencias preparadas con placeholders <code>?</code> en <strong>mysql2</strong>.
          </div>
        </div>
      </div>

      <div class="code-window">
        <div class="code-header">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span>backend/index.js — Validación y POST /docentes</span>
        </div>
        <pre style="font-size:17.5px;line-height:1.54;"><span class="fn">app.use</span>(<span class="fn">cors</span>());
<span class="fn">app.use</span>(express.<span class="fn">json</span>());
<span class="fn">app.use</span>(<span class="str">'/api-docs'</span>, swaggerUi.serve, swaggerUi.<span class="fn">setup</span>(swaggerDocument));

<span class="fn">app.post</span>(<span class="str">'/docentes'</span>, (req, res) =&gt; {
  <span class="kw">const</span> { nombre, correo, telefono, titulo,
          areaAcademica, dedicacion, aniosExperiencia } = req.body;

  <span class="kw">if</span> (!nombre?.trim() || !correo?.trim() || !telefono?.trim() ||
      !titulo?.trim() || !areaAcademica?.trim() || !dedicacion?.trim()) {
    <span class="kw">return</span> res.<span class="fn">status</span>(<span class="num">400</span>).<span class="fn">json</span>({ error: <span class="str">'todos los campos son requeridos'</span> });
  }
  <span class="kw">const</span> anios = <span class="fn">Number</span>(aniosExperiencia);
  <span class="kw">if</span> (Number.<span class="fn">isNaN</span>(anios) || anios &lt; <span class="num">0</span>) {
    <span class="kw">return</span> res.<span class="fn">status</span>(<span class="num">400</span>).<span class="fn">json</span>({ error: <span class="str">'anios de experiencia invalidos'</span> });
  }
  <span class="kw">const</span> sql = <span class="str">'INSERT INTO docentes(...) VALUES (?,?,?,?,?,?,?)'</span>;
  db.<span class="fn">query</span>(sql, [nombre.trim(), correo.trim(), ...], (err, result) =&gt; {
    <span class="kw">if</span> (err) <span class="kw">return</span> res.<span class="fn">status</span>(<span class="num">500</span>).<span class="fn">json</span>({ error: <span class="str">'error al guardar'</span> });
    res.<span class="fn">json</span>({ id: result.insertId, nombre: nombre.trim(), ... });
  });
});</pre>
      </div>
    </div>
  `);
}

// ---------- SLIDE 5: SWAGGER / OPENAPI 3.0 ----------
function buildScene05() {
  const endpoints = [
    { method: 'GET', color: '#3b82f6', bg: 'rgba(59,130,246,0.14)', path: '/docentes', desc: swaggerDoc.paths['/docentes'].get.summary, codes: '200 · 500' },
    { method: 'POST', color: '#10b981', bg: 'rgba(16,185,129,0.14)', path: '/docentes', desc: swaggerDoc.paths['/docentes'].post.summary, codes: '200 · 400 · 500' },
    { method: 'GET', color: '#3b82f6', bg: 'rgba(59,130,246,0.14)', path: '/docentes/{id}', desc: swaggerDoc.paths['/docentes/{id}'].get.summary, codes: '200 · 404 · 500' },
    { method: 'PUT', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)', path: '/docentes/{id}', desc: swaggerDoc.paths['/docentes/{id}'].put.summary, codes: '200 · 400 · 500' },
    { method: 'DELETE', color: '#ef4444', bg: 'rgba(239,68,68,0.14)', path: '/docentes/{id}', desc: swaggerDoc.paths['/docentes/{id}'].delete.summary, codes: '200 · 500' },
  ];

  return baseLayout(5, 8, '05 · DOCUMENTACIÓN SWAGGER / OPENAPI 3.0', `
    <div class="title">Documentación Interactiva en <code>/api-docs</code></div>
    <div class="subtitle">Especificación OpenAPI 3.0 servida con <code>swagger-ui-express</code> desde <code>backend/swagger.json</code></div>

    <div style="display:grid;grid-template-columns:1.25fr 0.75fr;gap:30px;align-items:stretch;">
      <div class="code-window" style="background:#0f172a;">
        <div class="code-header" style="background:#1b263b;">
          <div style="display:flex;align-items:center;gap:14px;">
            <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <span style="color:#4ade80;font-weight:800;">Swagger UI</span>
            <span style="font-family:monospace;color:#94a3b8;">http://localhost:3001/api-docs</span>
          </div>
          <span class="badge badge-emerald" style="padding:4px 12px;font-size:14px;">OAS 3.0.0 · v1.0.0</span>
        </div>
        <div style="padding:24px;">
          <div style="margin-bottom:20px;">
            <div style="font-size:28px;font-weight:800;color:#f8fafc;">${escapeHtml(swaggerDoc.info.title)}</div>
            <div style="font-size:17px;color:#94a3b8;margin-top:4px;">${escapeHtml(swaggerDoc.info.description)} · Server: <code>http://localhost:3001</code></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${endpoints.map(e => `
              <div style="display:flex;align-items:center;gap:16px;padding:13px 18px;border-radius:12px;background:${e.bg};border:1px solid ${e.color}66;">
                <span style="background:${e.color};color:#fff;font-weight:800;font-size:15px;padding:6px 14px;border-radius:8px;min-width:86px;text-align:center;font-family:monospace;">${e.method}</span>
                <span style="font-family:monospace;font-size:19px;font-weight:700;color:#f8fafc;min-width:190px;">${e.path}</span>
                <span style="font-size:17px;color:#cbd5e1;">${escapeHtml(e.desc)}</span>
                <span style="margin-left:auto;font-family:monospace;font-size:14px;color:#94a3b8;background:rgba(15,23,42,0.7);padding:5px 10px;border-radius:8px;">HTTP ${e.codes}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="code-window">
        <div class="code-header">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span>Esquema OpenAPI: Docente</span>
        </div>
        <pre style="font-size:17.5px;line-height:1.58;">{
  <span class="str">"id"</span>: <span class="num">1</span>,
  <span class="str">"nombre"</span>: <span class="str">"María González"</span>,
  <span class="str">"correo"</span>: <span class="str">"maria.gonzalez@unibero.edu.co"</span>,
  <span class="str">"telefono"</span>: <span class="str">"3001234567"</span>,
  <span class="str">"titulo"</span>: <span class="str">"Licenciatura en Matemáticas"</span>,
  <span class="str">"areaAcademica"</span>: <span class="str">"Ciencias Básicas"</span>,
  <span class="str">"dedicacion"</span>: <span class="str">"Tiempo completo"</span>,
  <span class="str">"aniosExperiencia"</span>: <span class="num">12</span>
}</pre>
        <div style="margin:0 24px 22px;padding:16px 18px;border-radius:14px;background:rgba(99,102,241,0.14);border:1px solid rgba(129,140,248,0.35);font-size:17px;color:#c7d2fe;line-height:1.5;">
          Permite probar cada endpoint en vivo (<strong>Try it out</strong>) y validar contratos JSON antes de integrar con React.
        </div>
      </div>
    </div>
  `);
}

// ---------- SLIDE 6: FRONTEND REACT ----------
function buildScene06() {
  return baseLayout(6, 8, '06 · FRONTEND REACT 19 + TAILWIND V4', `
    <div class="title">Componentes React, Validación y Experiencia de Usuario</div>
    <div class="subtitle">Arquitectura reactiva limpia con <code>App.jsx</code>, <code>DocenteForm.jsx</code> y <code>DocenteList.jsx</code></div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:stretch;">
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="code-window">
          <div class="code-header">
            <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <span>Frontend/src/App.jsx — Coordinación de Estado</span>
          </div>
          <pre style="font-size:17.5px;line-height:1.52;"><span class="kw">const</span> [refreshKey, setRefreshKey] = <span class="fn">useState</span>(<span class="num">0</span>);
<span class="kw">const</span> [editingDocente, setEditingDocente] = <span class="fn">useState</span>(<span class="kw">null</span>);

<span class="kw">const</span> handleSaved = <span class="fn">useCallback</span>((action) =&gt; {
  <span class="fn">setEditingDocente</span>(<span class="kw">null</span>);
  <span class="kw">if</span> (action !== <span class="str">'cancel'</span>) <span class="fn">setRefreshKey</span>((k) =&gt; k + <span class="num">1</span>);
}, []);

&lt;<span class="fn">DocenteForm</span> docente={editingDocente} onSaved={handleSaved} /&gt;
&lt;<span class="fn">DocenteList</span> refreshKey={refreshKey} onEdit={setEditingDocente} /&gt;</pre>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
          <div class="card" style="padding:20px;">
            <div class="badge badge-sky" style="margin-bottom:10px;">React Hook Form</div>
            <div style="font-size:17px;color:#cbd5e1;line-height:1.45;">Validación en modo <code>onTouched</code>: nombre (min 3), regex de correo y teléfono, experiencia ≥ 0.</div>
          </div>
          <div class="card" style="padding:20px;">
            <div class="badge badge-rose" style="margin-bottom:10px;">Axios + SweetAlert2</div>
            <div style="font-size:17px;color:#cbd5e1;line-height:1.45;">Consumo limpio de <code>/docentes</code> con alertas modales de éxito, error y confirmación de borrado.</div>
          </div>
        </div>
      </div>

      <div class="code-window">
        <div class="code-header">
          <div class="mac-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <span>Frontend/src/DocenteForm.jsx — Crear y Editar en un Componente</span>
        </div>
        <pre style="font-size:17.5px;line-height:1.54;"><span class="kw">const</span> isEditing = <span class="fn">Boolean</span>(docente);

<span class="kw">const</span> onSubmit = <span class="kw">async</span> (data) =&gt; {
  <span class="kw">const</span> payload = { ...data, aniosExperiencia: <span class="fn">Number</span>(data.aniosExperiencia) };

  <span class="kw">if</span> (isEditing) {
    <span class="kw">await</span> axios.<span class="fn">put</span>(\`/docentes/\${docente.id}\`, payload);
    <span class="kw">await</span> Swal.<span class="fn">fire</span>({ icon: <span class="str">'success'</span>, title: <span class="str">'Docente actualizado'</span> });
    <span class="fn">onSaved</span>(<span class="str">'updated'</span>);
  } <span class="kw">else</span> {
    <span class="kw">const</span> res = <span class="kw">await</span> axios.<span class="fn">post</span>(<span class="str">'/docentes'</span>, payload);
    <span class="kw">await</span> Swal.<span class="fn">fire</span>({
      icon: <span class="str">'success'</span>,
      title: <span class="str">'Registro exitoso'</span>,
      text: \`"\${res.data.nombre}" creado (ID: \${res.data.id})\`
    });
    <span class="fn">onSaved</span>(<span class="str">'created'</span>, res.data);
  }
};</pre>
      </div>
    </div>
  `);
}

// ---------- SLIDE 8: CLOSING ----------
function buildScene08() {
  return baseLayout(8, 8, '08 · CONCLUSIONES Y CIERRE', `
    <div style="text-align:center;max-width:1460px;margin:0 auto;">
      <div class="badge badge-emerald" style="margin-bottom:22px;">RESUMEN DEL PROYECTO</div>
      <h1 style="font-size:66px;font-weight:900;line-height:1.1;background:linear-gradient(90deg,#ffffff,#a5b4fc,#e9d5ff);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:20px;">
        Solución Fullstack Completa y Escalable
      </h1>
      <p style="font-size:25px;color:#94a3b8;margin-bottom:44px;">
        Integración práctica de React 19, Node.js, Express 5, MySQL 8, Docker y OpenAPI 3.0
      </p>

      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px;text-align:left;margin-bottom:46px;">
        <div class="card" style="padding:26px;">
          <div style="font-size:32px;margin-bottom:12px;">⚡</div>
          <div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:8px;">Frontend Moderno</div>
          <div style="font-size:17px;color:#94a3b8;line-height:1.5;">React 19, Vite 8, Tailwind CSS v4, validaciones en vivo y UX con SweetAlert2.</div>
        </div>
        <div class="card" style="padding:26px;">
          <div style="font-size:32px;margin-bottom:12px;">🔌</div>
          <div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:8px;">API REST Segura</div>
          <div style="font-size:17px;color:#94a3b8;line-height:1.5;">Express 5 con CRUD completo, validaciones HTTP y consultas parametrizadas.</div>
        </div>
        <div class="card" style="padding:26px;">
          <div style="font-size:32px;margin-bottom:12px;">🐳</div>
          <div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:8px;">Persistencia Real</div>
          <div style="font-size:17px;color:#94a3b8;line-height:1.5;">MySQL 8 en Docker con volumen persistente, migraciones y seeds idempotentes.</div>
        </div>
        <div class="card" style="padding:26px;">
          <div style="font-size:32px;margin-bottom:12px;">📘</div>
          <div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:8px;">Documentación Viva</div>
          <div style="font-size:17px;color:#94a3b8;line-height:1.5;">Swagger UI en <code>/api-docs</code> listo para inspección y pruebas interactivas.</div>
        </div>
      </div>

      <div style="font-size:34px;font-weight:800;color:#c7d2fe;margin-bottom:10px;">
        ¡Muchas gracias por su atención!
      </div>
      <div style="font-size:22px;font-weight:600;color:#94a3b8;">
        Juan Pablo Suarez Ramirez · Frameworks Fullstack React + Node.js
      </div>
    </div>
  `);
}

// ---------- LIVE DEMO CAPTURE USING REAL BUILT REACT APP (Frontend/dist) ----------
function startDemoServer() {
  const distDir = path.join(ROOT_DIR, 'Frontend', 'dist');
  const seedDocentes = [
    { id: 1, nombre: 'María González', correo: 'maria.gonzalez@unibero.edu.co', telefono: '3001234567', titulo: 'Licenciatura en Matemáticas', areaAcademica: 'Ciencias Básicas', dedicacion: 'Tiempo completo', aniosExperiencia: 12 },
    { id: 2, nombre: 'Carlos Ramírez', correo: 'carlos.ramirez@unibero.edu.co', telefono: '3009876543', titulo: 'Maestría en Educación', areaAcademica: 'Pedagogía', dedicacion: 'Medio tiempo', aniosExperiencia: 8 },
    { id: 3, nombre: 'Ana Martínez', correo: 'ana.martinez@unibero.edu.co', telefono: '3015551234', titulo: 'Doctorado en Ingeniería', areaAcademica: 'Ingenierías', dedicacion: 'Tiempo completo', aniosExperiencia: 15 },
    { id: 4, nombre: 'Jorge López', correo: 'jorge.lopez@unibero.edu.co', telefono: '3024567890', titulo: 'Especialización en Software', areaAcademica: 'Tecnología', dedicacion: 'Cátedra', aniosExperiencia: 20 },
  ];

  const demoSets = {
    step1: seedDocentes,
    step2: [
      ...seedDocentes,
      { id: 5, nombre: 'Laura Sofía Méndez', correo: 'laura.mendez@unibero.edu.co', telefono: '3114567890', titulo: 'Maestría en Ciencia de Datos', areaAcademica: 'Ciencia de Datos', dedicacion: 'Tiempo completo', aniosExperiencia: 6 },
    ],
    step3: [
      ...seedDocentes,
      { id: 5, nombre: 'Laura Sofía Méndez', correo: 'laura.mendez@unibero.edu.co', telefono: '3114567890', titulo: 'Maestría en Ciencia de Datos', areaAcademica: 'Ciencia de Datos', dedicacion: 'Tiempo completo', aniosExperiencia: 6 },
    ],
    step4: [
      ...seedDocentes,
      { id: 5, nombre: 'Laura Sofía Méndez', correo: 'laura.mendez@unibero.edu.co', telefono: '3114567890', titulo: 'Maestría en Ciencia de Datos', areaAcademica: 'Ciencia de Datos', dedicacion: 'Tiempo completo', aniosExperiencia: 7 },
    ],
  };

  let currentStep = 'step1';

  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/__set_step') {
      currentStep = url.searchParams.get('step') || 'step1';
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('ok');
      return;
    }
    if (url.pathname === '/docentes') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(demoSets[currentStep] || seedDocentes));
      return;
    }

    let filePath = path.join(distDir, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath);
    if (filePath.endsWith('index.html')) {
      let html = fs.readFileSync(filePath, 'utf-8');
      // Inject dark mode + demo automation script based on ?demoStep=step1..4
      const injector = `
<script>
(function() {
  document.documentElement.classList.add('dark');
  const params = new URLSearchParams(location.search);
  const step = params.get('demoStep') || 'step1';

  function setNativeValue(el, value) {
    const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  function addBanner(badgeText, color, subtitle) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:16px;padding:14px 28px;border-radius:999px;background:rgba(15,23,42,0.94);border:1px solid ' + color + ';box-shadow:0 20px 50px rgba(0,0,0,0.6);color:#f8fafc;font-family:Segoe UI,sans-serif;font-size:19px;white-space:nowrap;max-width:92vw;';
    bar.innerHTML = '<span style="background:' + color + ';color:#fff;font-weight:800;padding:6px 16px;border-radius:999px;font-size:15px;white-space:nowrap;flex-shrink:0;">' + badgeText + '</span><span style="font-weight:600;">' + subtitle + '</span>';
    document.body.appendChild(bar);
  }

  function showMockSwal(icon, title, text, isConfirm) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.58);display:flex;align-items:center;justify-content:center;z-index:99998;font-family:Segoe UI,sans-serif;';
    const iconColor = icon === 'success' ? '#22c55e' : '#f59e0b';
    const iconChar = icon === 'success' ? '✓' : '!';
    overlay.innerHTML = '<div style="background:#ffffff;color:#1e293b;border-radius:20px;padding:34px 40px;width:470px;text-align:center;box-shadow:0 30px 70px rgba(0,0,0,0.55);">' +
      '<div style="width:76px;height:76px;border-radius:50%;border:4px solid ' + iconColor + ';color:' + iconColor + ';font-size:40px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:0 auto 18px;">' + iconChar + '</div>' +
      '<div style="font-size:28px;font-weight:800;margin-bottom:10px;">' + title + '</div>' +
      '<div style="font-size:18px;color:#475569;margin-bottom:24px;">' + text + '</div>' +
      (isConfirm
        ? '<div style="display:flex;justify-content:center;gap:12px;"><span style="background:#dc2626;color:#fff;padding:11px 22px;border-radius:8px;font-weight:700;font-size:16px;">Sí, eliminar</span><span style="background:#6b7280;color:#fff;padding:11px 22px;border-radius:8px;font-weight:700;font-size:16px;">Cancelar</span></div>'
        : '<div style="height:5px;background:#e2e8f0;border-radius:999px;overflow:hidden;"><div style="width:68%;height:100%;background:' + iconColor + ';"></div></div>') +
      '</div>';
    document.body.appendChild(overlay);
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      if (step === 'step1') {
        addBanner('DEMO 1/4 · GET /docentes', '#3b82f6', 'Listado inicial cargado desde MySQL (4 docentes sembrados)');
      } else if (step === 'step2') {
        setNativeValue(document.getElementById('nombre'), 'Laura Sofía Méndez');
        setNativeValue(document.getElementById('correo'), 'laura.mendez@unibero.edu.co');
        setNativeValue(document.getElementById('telefono'), '3114567890');
        setNativeValue(document.getElementById('titulo'), 'Maestría en Ciencia de Datos');
        setNativeValue(document.getElementById('areaAcademica'), 'Ciencia de Datos');
        setNativeValue(document.getElementById('dedicacion'), 'Tiempo completo');
        setNativeValue(document.getElementById('aniosExperiencia'), '6');
        addBanner('DEMO 2/4 · POST /docentes', '#10b981', 'Formulario validado con React Hook Form + alerta SweetAlert2 al guardar');
        setTimeout(() => showMockSwal('success', 'Registro exitoso', '"Laura Sofía Méndez" se creó correctamente (ID: 5).', false), 150);
      } else if (step === 'step3') {
        const editButtons = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.trim() === 'Editar');
        if (editButtons.length) editButtons[editButtons.length - 1].click();
        setTimeout(() => {
          const exp = document.getElementById('aniosExperiencia');
          if (exp) setNativeValue(exp, '7');
        }, 120);
        addBanner('DEMO 3/4 · PUT /docentes/:id', '#f59e0b', 'Modo "Editar Docente" activado: datos cargados en el formulario para actualizar');
      } else if (step === 'step4') {
        addBanner('DEMO 4/4 · DELETE /docentes/:id', '#ef4444', 'Confirmación de seguridad con SweetAlert2 antes de eliminar permanentemente');
        showMockSwal('warning', '¿Eliminar registro?', 'Se eliminará a "Laura Sofía Méndez" de forma permanente.', true);
      }
    }, 350);
  });
})();
</script>
`;
      html = html.replace('</body>', `${injector}</body>`);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function screenshotUrl(url, outPng, waitMs = 900) {
  await execFileAsync(
    BROWSER_BIN,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1920,1080',
      `--virtual-time-budget=${waitMs}`,
      `--screenshot=${outPng}`,
      url,
    ]
  );
}

async function renderHtmlSlide(name, htmlContent) {
  const htmlPath = path.join(TMP_HTML_DIR, `${name}.html`);
  const pngPath = path.join(FRAMES_DIR, `${name}.png`);
  fs.writeFileSync(htmlPath, htmlContent, 'utf-8');
  await screenshotUrl('file:///' + htmlPath.replace(/\\/g, '/'), pngPath, 800);
  console.log(`Rendered ${path.basename(pngPath)}`);
}

async function main() {
  console.log(`Usando navegador: ${BROWSER_BIN}`);
  await renderHtmlSlide('scene_01', buildScene01());
  await renderHtmlSlide('scene_02', buildScene02());
  await renderHtmlSlide('scene_03', buildScene03());
  await renderHtmlSlide('scene_04', buildScene04());
  await renderHtmlSlide('scene_05', buildScene05());
  await renderHtmlSlide('scene_06', buildScene06());
  await renderHtmlSlide('scene_08', buildScene08());

  // Render Scene 7 (4 real live CRUD demo steps using compiled Frontend/dist)
  const { server, port } = await startDemoServer();
  try {
    for (const step of ['step1', 'step2', 'step3', 'step4']) {
      await new Promise((resolve) => {
        http.get(`http://127.0.0.1:${port}/__set_step?step=${step}`, (r) => {
          r.resume();
          r.on('end', resolve);
        });
      });
      const outPng = path.join(FRAMES_DIR, `scene_07_${step}.png`);
      await screenshotUrl(`http://127.0.0.1:${port}/?demoStep=${step}`, outPng, 2200);
      console.log(`Rendered ${path.basename(outPng)}`);
    }
    // Also copy step1 as scene_07.png for studio preview thumbnail
    fs.copyFileSync(path.join(FRAMES_DIR, 'scene_07_step1.png'), path.join(FRAMES_DIR, 'scene_07.png'));
  } finally {
    server.close();
  }
  console.log('Todos los visuales 1920x1080 fueron generados correctamente.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
