const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const STUDIO_DIR = __dirname;
const FRAMES_DIR = path.join(STUDIO_DIR, 'frames');
const AUDIO_DIR = path.join(STUDIO_DIR, 'audio');
const OUTPUT_DIR = path.join(STUDIO_DIR, 'output');
const TMP_DIR = path.join(STUDIO_DIR, '_build_tmp');

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const AUDIO_EXTS = ['.webm', '.wav', '.mp3', '.m4a', '.ogg', '.aac', '.flac'];

function loadScenes() {
  return JSON.parse(fs.readFileSync(path.join(STUDIO_DIR, 'scenes.json'), 'utf-8'));
}

function findAudioFile(baseName) {
  for (const ext of AUDIO_EXTS) {
    const candidate = path.join(AUDIO_DIR, `${baseName}${ext}`);
    if (fs.existsSync(candidate) && fs.statSync(candidate).size > 200) {
      return candidate;
    }
  }
  return null;
}

function probeDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf-8' }
  ).trim();
  const val = parseFloat(out);
  if (!Number.isFinite(val) || val <= 0) {
    // Fallback for webm streams without duration header: decode to wav and probe
    const wavTmp = path.join(TMP_DIR, `probe_${path.basename(filePath)}.wav`);
    execFileSync('ffmpeg', ['-y', '-i', filePath, '-ar', '48000', '-ac', '1', wavTmp], { stdio: 'pipe' });
    const out2 = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', wavTmp],
      { encoding: 'utf-8' }
    ).trim();
    return parseFloat(out2);
  }
  return val;
}

function runFfmpeg(args) {
  execFileSync('ffmpeg', ['-y', ...args], { stdio: 'pipe' });
}

function normalizeAudioToWav(inputPath, outputWav, padEndSec = 0.5) {
  const filter = `highpass=f=75,aresample=48000,dynaudnorm=f=150:g=15:p=0.9,apad=pad_dur=${padEndSec}`;
  runFfmpeg([
    '-i', inputPath,
    '-vn',
    '-af', filter,
    '-ar', '48000',
    '-ac', '2',
    outputWav,
  ]);
  return probeDuration(outputWav);
}

function renderSingleImageClip(imgPath, audioWav, durationSec, outMp4) {
  const fadeOutStart = Math.max(0.1, durationSec - 0.35).toFixed(3);
  const vf = `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#070b14,fps=30,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st=${fadeOutStart}:d=0.35`;
  runFfmpeg([
    '-loop', '1',
    '-framerate', '30',
    '-i', imgPath,
    '-i', audioWav,
    '-vf', vf,
    '-t', durationSec.toFixed(3),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-shortest',
    outMp4,
  ]);
}

function renderDemoSceneClip(audioWav, totalDurationSec, outMp4) {
  const steps = ['step1', 'step2', 'step3', 'step4'].map((s) => path.join(FRAMES_DIR, `scene_07_${s}.png`));
  const fade = 0.45;
  const segDur = (totalDurationSec + fade * 3) / 4;

  const args = [];
  for (const img of steps) {
    args.push('-loop', '1', '-framerate', '30', '-t', segDur.toFixed(3), '-i', img);
  }
  args.push('-i', audioWav);

  const o1 = (segDur - fade).toFixed(3);
  const o2 = (segDur * 2 - fade * 2).toFixed(3);
  const o3 = (segDur * 3 - fade * 3).toFixed(3);
  const fadeOutStart = Math.max(0.1, totalDurationSec - 0.35).toFixed(3);

  const filterComplex = [
    '[0:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1[v0]',
    '[1:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1[v1]',
    '[2:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1[v2]',
    '[3:v]scale=1920:1080,fps=30,format=yuv420p,setsar=1[v3]',
    `[v0][v1]xfade=transition=fade:duration=${fade}:offset=${o1}[x01]`,
    `[x01][v2]xfade=transition=fade:duration=${fade}:offset=${o2}[x02]`,
    `[x02][v3]xfade=transition=fade:duration=${fade}:offset=${o3},fade=t=in:st=0:d=0.35,fade=t=out:st=${fadeOutStart}:d=0.35[vout]`,
  ].join(';');

  args.push(
    '-filter_complex', filterComplex,
    '-map', '[vout]',
    '-map', '4:a',
    '-t', totalDurationSec.toFixed(3),
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-shortest',
    outMp4
  );

  runFfmpeg(args);
}

function mixBackgroundMusic(videoWithVoicePath, finalPath, totalSec) {
  const bgMusic = findAudioFile('background_music');
  if (!bgMusic) {
    fs.copyFileSync(videoWithVoicePath, finalPath);
    return false;
  }

  const fadeOutStart = Math.max(1.0, totalSec - 3.5).toFixed(2);
  // Mix normalized voice + gentle sidechain-ducked background music so voice is always crystal clear
  const filterComplex = [
    `[0:a]asplit=2[v_main][v_sc]`,
    `[1:a]atrim=0:${totalSec.toFixed(3)},asetpts=PTS-STARTPTS,volume=0.14,afade=t=in:st=0:d=2.2,afade=t=out:st=${fadeOutStart}:d=3.5[bg_pre]`,
    `[bg_pre][v_sc]sidechaincompress=threshold=0.03:ratio=4:attack=25:release=350[bg_ducked]`,
    `[v_main][bg_ducked]amix=inputs=2:duration=first:dropout_transition=2:normalize=0,alimiter=limit=0.95[aout]`,
  ].join(';');

  runFfmpeg([
    '-i', videoWithVoicePath,
    '-stream_loop', '-1',
    '-i', bgMusic,
    '-filter_complex', filterComplex,
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-shortest',
    '-movflags', '+faststart',
    finalPath,
  ]);
  return true;
}

function buildSceneByScene(config) {
  const missing = [];
  const sceneEntries = config.scenes.map((scene) => {
    const audio = findAudioFile(scene.id);
    if (!audio) missing.push(scene.id);
    return { scene, audio };
  });

  if (missing.length > 0) {
    throw new Error(`Faltan audios para las escenas: ${missing.join(', ')}. Graba o sube todas las escenas (o usa un audio completo en modo "Audio Único").`);
  }

  const clipPaths = [];
  let totalSec = 0;

  for (const { scene, audio } of sceneEntries) {
    console.log(`Procesando ${scene.id} (${scene.title})...`);
    const wavPath = path.join(TMP_DIR, `${scene.id}_norm.wav`);
    const clipPath = path.join(TMP_DIR, `${scene.id}.mp4`);
    const dur = normalizeAudioToWav(audio, wavPath, 0.55);
    totalSec += dur;

    if (scene.id === 'scene_07') {
      renderDemoSceneClip(wavPath, dur, clipPath);
    } else {
      const imgPath = path.join(FRAMES_DIR, `${scene.id}.png`);
      renderSingleImageClip(imgPath, wavPath, dur, clipPath);
    }
    clipPaths.push(clipPath);
  }

  const concatListPath = path.join(TMP_DIR, 'concat.txt');
  fs.writeFileSync(
    concatListPath,
    clipPaths.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
    'utf-8'
  );

  const voiceOnlyMp4 = path.join(TMP_DIR, 'concat_voice_only.mp4');
  runFfmpeg([
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListPath,
    '-c', 'copy',
    voiceOnlyMp4,
  ]);

  const finalPath = path.join(OUTPUT_DIR, 'presentacion_sistema_docentes.mp4');
  const hasMusic = mixBackgroundMusic(voiceOnlyMp4, finalPath, totalSec);

  return { finalPath, totalSeconds: Number(totalSec.toFixed(1)), mode: 'scenes', hasMusic };
}

function buildFromSingleAudio(config, fullAudioPath) {
  console.log(`Procesando audio único: ${path.basename(fullAudioPath)}...`);
  const wavPath = path.join(TMP_DIR, 'full_audio_norm.wav');
  const totalDur = normalizeAudioToWav(fullAudioPath, wavPath, 0.4);

  // Expand scene_07 into its 4 demo sub-steps
  const totalWeight = config.scenes.reduce((acc, s) => acc + (s.estimatedSeconds || 30), 0);
  const timeline = [];
  for (const s of config.scenes) {
    const sceneDur = (totalDur * (s.estimatedSeconds || 30)) / totalWeight;
    if (s.id === 'scene_07') {
      for (const step of ['step1', 'step2', 'step3', 'step4']) {
        timeline.push({ img: path.join(FRAMES_DIR, `scene_07_${step}.png`), dur: sceneDur / 4 });
      }
    } else {
      timeline.push({ img: path.join(FRAMES_DIR, `${s.id}.png`), dur: sceneDur });
    }
  }

  const silentClips = [];
  timeline.forEach((item, idx) => {
    const outClip = path.join(TMP_DIR, `full_part_${String(idx).padStart(2, '0')}.mp4`);
    const fadeOutStart = Math.max(0.1, item.dur - 0.3).toFixed(3);
    runFfmpeg([
      '-loop', '1',
      '-framerate', '30',
      '-i', item.img,
      '-t', item.dur.toFixed(3),
      '-vf', `scale=1920:1080,fps=30,format=yuv420p,fade=t=in:st=0:d=0.3,fade=t=out:st=${fadeOutStart}:d=0.3`,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-an',
      outClip,
    ]);
    silentClips.push(outClip);
  });

  const concatListPath = path.join(TMP_DIR, 'full_concat.txt');
  fs.writeFileSync(
    concatListPath,
    silentClips.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'),
    'utf-8'
  );

  const videoOnly = path.join(TMP_DIR, 'video_only.mp4');
  runFfmpeg(['-f', 'concat', '-safe', '0', '-i', concatListPath, '-c', 'copy', videoOnly]);

  const finalPath = path.join(OUTPUT_DIR, 'presentacion_sistema_docentes.mp4');
  runFfmpeg([
    '-i', videoOnly,
    '-i', wavPath,
    '-map', '0:v',
    '-map', '1:a',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-ac', '2',
    '-shortest',
    '-movflags', '+faststart',
    finalPath,
  ]);

  return { finalPath, totalSeconds: Number(totalDur.toFixed(1)), mode: 'full' };
}

function buildVideo(requestedMode = 'auto') {
  const config = loadScenes();
  const fullAudio = findAudioFile('full_audio');
  const recordedScenesCount = config.scenes.filter((s) => Boolean(findAudioFile(s.id))).length;

  if (requestedMode === 'full' || (requestedMode === 'auto' && recordedScenesCount === 0 && fullAudio)) {
    if (!fullAudio) throw new Error('No se encontró un archivo de audio completo (full_audio).');
    return buildFromSingleAudio(config, fullAudio);
  }
  return buildSceneByScene(config);
}

if (require.main === module) {
  const modeArg = process.argv.find((a) => a.startsWith('--mode='));
  const mode = modeArg ? modeArg.split('=')[1] : 'auto';
  try {
    const result = buildVideo(mode);
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
  } catch (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
}

module.exports = { buildVideo, findAudioFile, loadScenes, AUDIO_DIR, FRAMES_DIR, OUTPUT_DIR };
