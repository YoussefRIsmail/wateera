/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
export type AmbientSoundId = 'off' | 'rain' | 'brown' | 'waves';

let audioCtx: AudioContext | null = null;
let gainNode: GainNode | null = null;
let sourceNode: AudioBufferSourceNode | null = null;
let lfoNode: OscillatorNode | null = null;
let activeSound: AmbientSoundId = 'off';

function createNoiseBuffer(ctx: AudioContext, type: Exclude<AmbientSoundId, 'off'>): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 4;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'brown') {
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.0;
    }
  } else if (type === 'rain') {
    // Pink-ish rain noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
  } else {
    // Soft ocean/breeze noise
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.2;
    }
  }
  return buffer;
}

export function stopAmbientSound(): void {
  try {
    sourceNode?.stop();
    sourceNode?.disconnect();
  } catch {
    // ignore
  }
  try {
    lfoNode?.stop();
    lfoNode?.disconnect();
  } catch {
    // ignore
  }
  sourceNode = null;
  lfoNode = null;
  activeSound = 'off';
}

export function setAmbientVolume(volume: number): void {
  if (gainNode && audioCtx) {
    gainNode.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)) * 0.35, audioCtx.currentTime, 0.08);
  }
}

export function startAmbientSound(sound: AmbientSoundId, volume = 0.5): void {
  if (sound === 'off' || typeof window === 'undefined') {
    stopAmbientSound();
    return;
  }
  if (activeSound === sound && sourceNode) {
    setAmbientVolume(volume);
    return;
  }
  stopAmbientSound();
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') void audioCtx.resume();

    const buffer = createNoiseBuffer(audioCtx, sound);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = sound === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = sound === 'rain' ? 1100 : sound === 'brown' ? 380 : 520;

    const gain = audioCtx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume)) * 0.35;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    if (sound === 'waves') {
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = Math.max(0, Math.min(1, volume)) * 0.16;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();
      lfoNode = lfo;
    }

    src.start();
    sourceNode = src;
    gainNode = gain;
    activeSound = sound;
  } catch {
    stopAmbientSound();
  }
}
