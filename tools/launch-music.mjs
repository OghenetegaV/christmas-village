// Renders the village's own synthesised Jingle Bells offline to a WAV for the launch video.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'fs';
const SECS = +(process.argv[2] || 34);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const p = await b.newPage();
await p.goto('http://localhost:5199/lab2.html', { waitUntil: 'domcontentloaded' });
const b64 = await p.evaluate(async SECS => {
  const off = new OfflineAudioContext(2, 44100 * SECS, 44100);
  window.AudioContext = function () { return off; };
  const { createAudio } = await import('/src/audio.js');
  createAudio().start();
  const buf = await off.startRendering();
  const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1);
  const dv = new DataView(new ArrayBuffer(44 + n * 4));
  const s = (o, t) => [...t].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
  dv.setUint32(24, 44100, true); dv.setUint32(28, 44100 * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); s(36, 'data'); dv.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  let str = ''; const u = new Uint8Array(dv.buffer); for (let i = 0; i < u.length; i += 0x8000) str += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(str);
}, SECS);
writeFileSync('shots/launch/music.wav', Buffer.from(b64, 'base64')); await b.close(); console.log('ok');
