import fs from "node:fs";
import path from "node:path";

const sampleRate = 44100;
const outDir = new URL("../public/assets/audio/", import.meta.url);
fs.mkdirSync(outDir, { recursive: true });

function clamp(value) {
  return Math.max(-1, Math.min(1, value));
}

function writeWav(filename, channels) {
  const numChannels = channels.length;
  const length = channels[0].length;
  const interleaved = Buffer.alloc(length * numChannels * 2);
  for (let i = 0; i < length; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.round(clamp(channels[ch][i]) * 32767);
      interleaved.writeInt16LE(sample, (i * numChannels + ch) * 2);
    }
  }

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + interleaved.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * numChannels * 2, 28);
  header.writeUInt16LE(numChannels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(interleaved.length, 40);

  fs.writeFileSync(new URL(filename, outDir), Buffer.concat([header, interleaved]));
}

function makeBuffer(durationSec) {
  return new Float32Array(Math.floor(durationSec * sampleRate));
}

function envelope(t, attack, decay, sustain, release, duration) {
  if (t < 0 || t > duration) return 0;
  if (t < attack) return t / attack;
  if (t < attack + decay) {
    const k = (t - attack) / decay;
    return 1 + (sustain - 1) * k;
  }
  if (t < duration - release) return sustain;
  const k = (t - (duration - release)) / release;
  return sustain * (1 - k);
}

function sine(freq, t) {
  return Math.sin(2 * Math.PI * freq * t);
}

function triangle(freq, t) {
  return 2 * Math.abs(2 * ((freq * t) % 1) - 1) - 1;
}

function saw(freq, t) {
  return 2 * ((freq * t) % 1) - 1;
}

function noise(index) {
  const x = Math.sin(index * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

function panMono(input, pan) {
  const left = new Float32Array(input.length);
  const right = new Float32Array(input.length);
  const leftGain = Math.cos((pan + 1) * Math.PI * 0.25);
  const rightGain = Math.sin((pan + 1) * Math.PI * 0.25);
  for (let i = 0; i < input.length; i += 1) {
    left[i] = input[i] * leftGain;
    right[i] = input[i] * rightGain;
  }
  return [left, right];
}

function normalizeStereo(channels, target = 0.88) {
  let peak = 0.0001;
  channels.forEach((channel) => {
    for (let i = 0; i < channel.length; i += 1) {
      peak = Math.max(peak, Math.abs(channel[i]));
    }
  });
  const gain = target / peak;
  channels.forEach((channel) => {
    for (let i = 0; i < channel.length; i += 1) {
      channel[i] *= gain;
    }
  });
}

function synthBlip(duration, build) {
  const mono = makeBuffer(duration);
  for (let i = 0; i < mono.length; i += 1) {
    const t = i / sampleRate;
    mono[i] = build(t, i);
  }
  return mono;
}

function addStereo(base, addition) {
  for (let ch = 0; ch < 2; ch += 1) {
    for (let i = 0; i < base[ch].length; i += 1) {
      base[ch][i] += addition[ch][i] || 0;
    }
  }
}

function createSfx() {
  const select = synthBlip(0.18, (t) => 0.45 * triangle(880, t) * envelope(t, 0.003, 0.05, 0.2, 0.08, 0.18));
  writeWav("select.wav", panMono(select, -0.1));

  const move = synthBlip(0.24, (t) => {
    const freq = 320 + 70 * Math.exp(-t * 12);
    return 0.55 * sine(freq, t) * envelope(t, 0.005, 0.05, 0.25, 0.1, 0.24);
  });
  writeWav("move.wav", panMono(move, 0.15));

  const rotate = synthBlip(0.34, (t, i) => {
    const tone = 0.32 * saw(240 + 340 * t, t);
    const air = 0.06 * noise(i) * envelope(t, 0.01, 0.08, 0.18, 0.12, 0.34);
    return (tone + air) * envelope(t, 0.005, 0.06, 0.32, 0.14, 0.34);
  });
  writeWav("rotate.wav", panMono(rotate, 0.25));

  const reset = synthBlip(0.48, (t) => {
    const toneA = 0.28 * sine(500 - 260 * t, t);
    const toneB = 0.21 * triangle(250 - 90 * t, t);
    return (toneA + toneB) * envelope(t, 0.005, 0.08, 0.3, 0.22, 0.48);
  });
  writeWav("reset.wav", panMono(reset, -0.25));

  const solve = synthBlip(1.9, (t, i) => {
    const chord =
      0.22 * sine(523.25, t) +
      0.2 * sine(659.25, t) +
      0.18 * sine(783.99, t) +
      0.12 * triangle(1046.5, t);
    const shimmer = 0.04 * noise(i) * envelope(t, 0.01, 0.12, 0.1, 0.7, 1.9);
    return (chord + shimmer) * envelope(t, 0.01, 0.35, 0.45, 0.7, 1.9);
  });
  writeWav("solve.wav", panMono(solve, 0));
}

function noteFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function createMusic() {
  const duration = 21;
  const left = makeBuffer(duration);
  const right = makeBuffer(duration);
  const stereo = [left, right];
  const beat = 60 / 106;
  const chordRoots = [57, 62, 54, 59, 57, 64, 55, 60];
  const lead = [69, 71, 72, 76, 74, 72, 71, 67, 69, 71, 74, 76, 78, 76, 74, 71];

  chordRoots.forEach((root, bar) => {
    const start = bar * beat * 2;
    [0, 4, 7].forEach((interval, index) => {
      const freq = noteFrequency(root + interval);
      const mono = synthBlip(beat * 2, (t) => {
        const wobble = 0.002 * Math.sin(2 * Math.PI * 4 * t);
        return (
          0.14 * sine(freq * (1 + wobble), t) +
          0.05 * triangle(freq * 0.5, t) +
          0.03 * sine(freq * 2, t)
        ) * envelope(t, 0.08, 0.35, 0.58, 0.5, beat * 2);
      });
      const panned = panMono(mono, -0.45 + index * 0.45);
      const offset = Math.floor(start * sampleRate);
      for (let ch = 0; ch < 2; ch += 1) {
        for (let i = 0; i < panned[ch].length && offset + i < stereo[ch].length; i += 1) {
          stereo[ch][offset + i] += panned[ch][i];
        }
      }
    });
  });

  lead.forEach((midi, step) => {
    const start = step * beat * 0.5 + beat * 0.25;
    const mono = synthBlip(beat * 0.68, (t) => {
      const freq = noteFrequency(midi);
      return (
        0.2 * saw(freq, t) +
        0.12 * sine(freq * 2, t) +
        0.03 * noise(Math.floor((start + t) * sampleRate))
      ) * envelope(t, 0.01, 0.08, 0.2, 0.22, beat * 0.68);
    });
    const panned = panMono(mono, step % 2 === 0 ? 0.2 : -0.2);
    const offset = Math.floor(start * sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      for (let i = 0; i < panned[ch].length && offset + i < stereo[ch].length; i += 1) {
        stereo[ch][offset + i] += panned[ch][i];
      }
    }
  });

  for (let bar = 0; bar < chordRoots.length * 2; bar += 1) {
    const start = bar * beat;
    const mono = synthBlip(0.18, (t) => {
      const freq = noteFrequency(chordRoots[Math.floor(bar / 2)] - 12);
      return (
        0.18 * sine(freq, t) +
        0.08 * triangle(freq * 2, t)
      ) * envelope(t, 0.002, 0.03, 0.12, 0.08, 0.18);
    });
    const panned = panMono(mono, 0);
    const offset = Math.floor(start * sampleRate);
    addStereo(
      stereo.map((channel) => channel.subarray(offset, offset + panned[0].length)),
      panned,
    );
  }

  normalizeStereo(stereo, 0.82);
  writeWav("music.wav", stereo);
}

createSfx();
createMusic();
console.log(`Audio written to ${path.resolve(new URL(".", outDir).pathname)}`);
