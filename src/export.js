// Renders the project frame by frame and packs it into an MP4 with WebCodecs.
// Nothing is uploaded: encoding happens in this tab.
import { Muxer, ArrayBufferTarget } from '../vendor/mp4-muxer.js';
import { size, duration } from './engine.js';
import { paint, loadAll, loadFonts, seekClips } from './media.js';
import { getFile } from './store.js';

export const canExport = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

async function videoConfig(width, height, framerate, bitrate) {
  const options = [['avc1.640033', 'avc'], ['avc1.640028', 'avc'], ['avc1.42e033', 'avc'], ['avc1.42e028', 'avc'], ['vp09.00.51.08', 'vp9'], ['av01.0.12M.08', 'av1']];
  for (const [codec, kind] of options) {
    const config = { codec, width, height, framerate, bitrate, ...(kind === 'avc' && { avc: { format: 'avc' } }) };
    try { if ((await VideoEncoder.isConfigSupported(config)).supported) return { config, kind }; } catch { /* try the next one */ }
  }
  throw new Error('This browser has no video encoder for this size. Try 720p, or Chrome or Edge on a computer.');
}

async function audioConfig() {
  if (typeof AudioEncoder === 'undefined') return null;
  for (const [codec, kind] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const config = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 };
    try { if ((await AudioEncoder.isConfigSupported(config)).supported) return { config, kind }; } catch { /* next */ }
  }
  return null;
}

// Music cut to the video's length, with a short fade at the end.
async function mixdown(music, seconds) {
  const blob = await getFile(music.asset);
  if (!blob) return null;
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000);
  const node = ctx.createBufferSource(), gain = ctx.createGain();
  node.buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
  node.loop = true;
  gain.gain.setValueAtTime(music.volume, 0);
  gain.gain.setValueAtTime(music.volume, Math.max(0, seconds - 1.2));
  gain.gain.linearRampToValueAtTime(0, seconds);
  node.connect(gain).connect(ctx.destination);
  node.start();
  return ctx.startRendering();
}

export async function exportVideo(project, { short = 1080, fps = 30, signal, onProgress = () => {} } = {}) {
  if (!canExport()) throw new Error('This browser cannot encode video. Use a current Chrome, Edge, Safari or Firefox.');
  await Promise.all([loadFonts(project), loadAll(project)]);
  const [width, height] = size(project, short);
  const seconds = duration(project), frames = Math.max(1, Math.round(seconds * fps));
  const { config, kind } = await videoConfig(width, height, fps, Math.round(width * height * fps * 0.14));
  const notes = [];
  let sound = null, audio = null;
  if (project.music) {
    audio = await audioConfig();
    if (audio) sound = await mixdown(project.music, seconds).catch(() => null);
    if (!sound) notes.push('The music could not be added in this browser, so this file is silent.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: 'in-memory', video: { codec: kind, width, height, frameRate: fps }, ...(sound && { audio: { codec: audio.kind, sampleRate: 48000, numberOfChannels: 2 } }) });
  let failed = null;
  const video = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { failed = e; } });
  video.configure(config);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d', { alpha: false });
  const pause = () => new Promise(r => setTimeout(r));
  try {
    for (let i = 0; i < frames; i++) {
      if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
      if (failed) throw failed;
      const t = i / fps;
      await seekClips(project, t);
      paint(canvas, project, t);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
      video.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      while (video.encodeQueueSize > 4 && !failed) await pause();
      if (i % 3 === 0) { onProgress(i / frames); await pause(); }
    }
    await video.flush();
    if (failed) throw failed;
    if (sound) {
      const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { failed = e; } });
      enc.configure(audio.config);
      const L = sound.getChannelData(0), R = sound.getChannelData(1), n = 4800;
      for (let i = 0; i < L.length; i += n) {
        const len = Math.min(n, L.length - i), data = new Float32Array(len * 2);
        data.set(L.subarray(i, i + len), 0);
        data.set(R.subarray(i, i + len), len);
        const chunk = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: len, numberOfChannels: 2, timestamp: Math.round((i / 48000) * 1e6), data });
        enc.encode(chunk);
        chunk.close();
      }
      await enc.flush();
      enc.close();
      if (failed) throw failed;
    }
    if (sound && audio.kind === 'opus') notes.push('The music is stored as Opus here, which some apps play as silence. Export from Chrome or Edge on Windows or a Mac for AAC.');
    muxer.finalize();
    if (kind !== 'avc') notes.push(`This browser has no H.264 encoder, so the video is ${kind.toUpperCase()} inside an MP4. Some apps may not open it.`);
    onProgress(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), width, height, seconds, notes };
  } finally {
    if (video.state !== 'closed') video.close();
  }
}
