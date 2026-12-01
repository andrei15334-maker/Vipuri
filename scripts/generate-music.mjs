/**
 * Generates an original, royalty-free romantic instrumental composition
 * (felt piano + warm string ensemble + hall reverb) saved as WAV and converted to MP3.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'audio');
fs.mkdirSync(outDir, { recursive: true });

const SAMPLE_RATE = 44100;
const LOOP_SECONDS = 64; // 16 bars at 60 BPM (4 beats/bar)
const TAIL_SECONDS = 4;
const TOTAL_SAMPLES = SAMPLE_RATE * LOOP_SECONDS;
const RENDER_SAMPLES = SAMPLE_RATE * (LOOP_SECONDS + TAIL_SECONDS);

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI note numbers for F major romantic ballad
const NOTE = {
  Bb2: 46, C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58,
  C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70,
  C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81,
};

const left = new Float64Array(RENDER_SAMPLES);
const right = new Float64Array(RENDER_SAMPLES);

function addFeltPiano(midi, startSec, durationSec, velocity = 0.5) {
  const freq = midiToFreq(midi);
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor((durationSec + 2.6) * SAMPLE_RATE);
  const pan = Math.max(-0.35, Math.min(0.35, (midi - 64) * 0.018));
  const gainL = Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = Math.sin(((pan + 1) * Math.PI) / 4);

  const w1 = 2 * Math.PI * freq;
  const w2 = 2 * w1;
  const w3 = 3 * w1;
  const w4 = 4 * w1;

  for (let i = 0; i < len && startIdx + i < RENDER_SAMPLES; i++) {
    const t = i / SAMPLE_RATE;
    const attack = t < 0.022 ? Math.sin((t / 0.022) * (Math.PI / 2)) : 1;
    const sustainDecay = Math.exp(-t * (t > durationSec ? 2.4 : 0.78));
    const env = attack * sustainDecay * velocity * 0.24;
    if (env < 1e-5 && t > 0.1) break;

    const h2Decay = Math.exp(-t * 1.9);
    const h3Decay = Math.exp(-t * 3.4);
    const h4Decay = Math.exp(-t * 5.2);

    const sample =
      (Math.sin(w1 * t) +
        0.26 * h2Decay * Math.sin(w2 * t) +
        0.08 * h3Decay * Math.sin(w3 * t) +
        0.025 * h4Decay * Math.sin(w4 * t)) *
      env;

    left[startIdx + i] += sample * gainL;
    right[startIdx + i] += sample * gainR;
  }
}

function addStringPad(midis, startSec, durationSec, level = 0.12) {
  const startIdx = Math.floor(startSec * SAMPLE_RATE);
  const fade = 1.1;
  const len = Math.floor((durationSec + fade) * SAMPLE_RATE);

  for (const midi of midis) {
    const freq = midiToFreq(midi);
    const wA = 2 * Math.PI * (freq - 0.22);
    const wB = 2 * Math.PI * (freq + 0.22);
    const wOct = 2 * Math.PI * (freq * 2);

    for (let i = 0; i < len && startIdx + i < RENDER_SAMPLES; i++) {
      const t = i / SAMPLE_RATE;
      let env = 1;
      if (t < fade) env = 0.5 - 0.5 * Math.cos((Math.PI * t) / fade);
      else if (t > durationSec) env = 0.5 + 0.5 * Math.cos((Math.PI * (t - durationSec)) / fade);

      const breathe = 1 + 0.08 * Math.sin(2 * Math.PI * 0.22 * t);
      const val =
        (Math.sin(wA * t) + Math.sin(wB * t) + 0.14 * Math.sin(wOct * t)) *
        env *
        breathe *
        level *
        0.16;

      left[startIdx + i] += val * 0.95;
      right[startIdx + i] += val * 0.95;
    }
  }
}

// 16-bar romantic progression (each bar = 4s)
const bars = [
  { pad: [NOTE.F3, NOTE.C4, NOTE.E4, NOTE.A4], arp: [NOTE.F3, NOTE.C4, NOTE.G4, NOTE.A4, NOTE.C5, NOTE.A4, NOTE.G4, NOTE.C4], mel: [[0, NOTE.A4, 1.8], [2, NOTE.C5, 1.8]] },
  { pad: [NOTE.F3, NOTE.C4, NOTE.E4, NOTE.A4], arp: [NOTE.F3, NOTE.C4, NOTE.A4, NOTE.G4, NOTE.F4, NOTE.C4, NOTE.G4, NOTE.A4], mel: [[0, NOTE.G4, 2.2], [2.5, NOTE.F4, 1.5]] },
  { pad: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.F4], arp: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.F4, NOTE.A4, NOTE.F4, NOTE.E4, NOTE.A3], mel: [[0, NOTE.A4, 1.8], [2, NOTE.D5, 1.8]] },
  { pad: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.F4], arp: [NOTE.D3, NOTE.A3, NOTE.F4, NOTE.A4, NOTE.E4, NOTE.A3, NOTE.F4, NOTE.E4], mel: [[0, NOTE.C5, 2.5], [3, NOTE.A4, 1.0]] },
  { pad: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4], arp: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.D4, NOTE.A3, NOTE.F3], mel: [[0, NOTE.Bb4, 1.8], [2, NOTE.A4, 1.8]] },
  { pad: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4], arp: [NOTE.Bb2, NOTE.F3, NOTE.C4, NOTE.D4, NOTE.F4, NOTE.D4, NOTE.C4, NOTE.F3], mel: [[0, NOTE.G4, 2.2], [2.5, NOTE.F4, 1.5]] },
  { pad: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.F4], arp: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.F4, NOTE.G4, NOTE.F4, NOTE.C4, NOTE.G3], mel: [[0, NOTE.G4, 2.0]] },
  { pad: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4], arp: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.E4, NOTE.C4, NOTE.G3], mel: [[0, NOTE.E4, 2.2], [2.5, NOTE.G4, 1.4]] },

  { pad: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.A4], arp: [NOTE.D3, NOTE.A3, NOTE.E4, NOTE.A4, NOTE.C5, NOTE.A4, NOTE.E4, NOTE.A3], mel: [[0, NOTE.F5, 1.8], [2, NOTE.E5, 1.8]] },
  { pad: [NOTE.A3, NOTE.E4, NOTE.G4, NOTE.C5], arp: [NOTE.A3, NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.C5, NOTE.G4, NOTE.E4], mel: [[0, NOTE.D5, 2.0], [2.5, NOTE.C5, 1.4]] },
  { pad: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4], arp: [NOTE.Bb2, NOTE.F3, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.D4, NOTE.A3, NOTE.F3], mel: [[0, NOTE.D5, 1.8], [2, NOTE.C5, 1.8]] },
  { pad: [NOTE.G3, NOTE.D4, NOTE.F4, NOTE.Bb4], arp: [NOTE.G3, NOTE.D4, NOTE.F4, NOTE.Bb4, NOTE.D5, NOTE.Bb4, NOTE.F4, NOTE.D4], mel: [[0, NOTE.Bb4, 2.2], [2.5, NOTE.A4, 1.4]] },
  { pad: [NOTE.F3, NOTE.C4, NOTE.F4, NOTE.A4], arp: [NOTE.F3, NOTE.C4, NOTE.F4, NOTE.A4, NOTE.C5, NOTE.A4, NOTE.F4, NOTE.C4], mel: [[0, NOTE.A4, 1.8], [2, NOTE.C5, 1.8]] },
  { pad: [NOTE.Bb2, NOTE.F3, NOTE.Bb3, NOTE.D4], arp: [NOTE.Bb2, NOTE.F3, NOTE.Bb3, NOTE.D4, NOTE.G4, NOTE.D4, NOTE.Bb3, NOTE.F3], mel: [[0, NOTE.D5, 2.2], [2.5, NOTE.Bb4, 1.4]] },
  { pad: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.F4], arp: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.F4, NOTE.A4, NOTE.F4, NOTE.C4, NOTE.G3], mel: [[0, NOTE.A4, 1.8], [2, NOTE.G4, 1.8]] },
  { pad: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4], arp: [NOTE.C3, NOTE.G3, NOTE.C4, NOTE.E4, NOTE.G4, NOTE.E4, NOTE.C4, NOTE.G3], mel: [[0, NOTE.E4, 2.6], [3, NOTE.G4, 1.0]] },
];

bars.forEach((bar, idx) => {
  const t0 = idx * 4.0;
  addStringPad(bar.pad, t0, 3.85, 0.22);
  bar.arp.forEach((note, step) => {
    const vel = step === 0 ? 0.56 : 0.36 + (step % 2) * 0.04;
    addFeltPiano(note, t0 + step * 0.5, 1.45, vel);
  });
  bar.mel.forEach(([offset, note, dur]) => {
    addFeltPiano(note, t0 + offset, dur, 0.58);
  });
});

// Gentle stereo hall reverb via multi-tap delay + feedback
const revL = new Float64Array(RENDER_SAMPLES);
const revR = new Float64Array(RENDER_SAMPLES);
const tapsL = [1631, 2347, 3491, 4999, 6571, 8689];
const tapsR = [1747, 2503, 3673, 5209, 6827, 8923];

for (let i = 0; i < RENDER_SAMPLES; i++) {
  let accL = left[i];
  let accR = right[i];
  for (let t = 0; t < tapsL.length; t++) {
    const dL = tapsL[t];
    const dR = tapsR[t];
    if (i >= dL) accL += revR[i - dL] * 0.11;
    if (i >= dR) accR += revL[i - dR] * 0.11;
  }
  revL[i] = accL;
  revR[i] = accR;
}

// Mix dry + wet and wrap tail back to start for seamless loop
const mixL = new Float64Array(TOTAL_SAMPLES);
const mixR = new Float64Array(TOTAL_SAMPLES);

for (let i = 0; i < TOTAL_SAMPLES; i++) {
  mixL[i] = left[i] * 0.68 + revL[i] * 0.36;
  mixR[i] = right[i] * 0.68 + revR[i] * 0.36;
}
const tailCount = RENDER_SAMPLES - TOTAL_SAMPLES;
for (let i = 0; i < tailCount; i++) {
  const fadeOut = 1 - i / tailCount;
  mixL[i] += (left[TOTAL_SAMPLES + i] * 0.68 + revL[TOTAL_SAMPLES + i] * 0.36) * fadeOut;
  mixR[i] += (right[TOTAL_SAMPLES + i] * 0.68 + revR[TOTAL_SAMPLES + i] * 0.36) * fadeOut;
}

// Gentle peak normalization to -3.5 dBFS
let peak = 0;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  peak = Math.max(peak, Math.abs(mixL[i]), Math.abs(mixR[i]));
}
const norm = peak > 0 ? 0.66 / peak : 1;

// Write 16-bit PCM WAV
const wavPath = path.join(outDir, 'melodie-romantica.wav');
const mp3Path = path.join(outDir, 'melodie-romantica.mp3');
const dataBytes = TOTAL_SAMPLES * 4;
const wav = Buffer.alloc(44 + dataBytes);

wav.write('RIFF', 0);
wav.writeUInt32LE(36 + dataBytes, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SAMPLE_RATE, 24);
wav.writeUInt32LE(SAMPLE_RATE * 4, 28);
wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(dataBytes, 40);

let offset = 44;
for (let i = 0; i < TOTAL_SAMPLES; i++) {
  const sL = Math.max(-1, Math.min(1, mixL[i] * norm));
  const sR = Math.max(-1, Math.min(1, mixR[i] * norm));
  wav.writeInt16LE(Math.round(sL * 32767), offset);
  wav.writeInt16LE(Math.round(sR * 32767), offset + 2);
  offset += 4;
}

fs.writeFileSync(wavPath, wav);
execFileSync('ffmpeg', ['-y', '-i', wavPath, '-codec:a', 'libmp3lame', '-b:a', '128k', mp3Path], {
  stdio: 'inherit',
});
fs.unlinkSync(wavPath);
console.log('Generated romantic instrumental:', mp3Path, fs.statSync(mp3Path).size, 'bytes');
