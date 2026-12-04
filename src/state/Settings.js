import { storage } from '../core/storage.js';

const isCoarse = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const DEFAULT_SETTINGS = {
  language: (typeof navigator !== 'undefined' && navigator.language?.startsWith('en')) ? 'en' : 'fr',
  quality: 'auto', // 'auto' | 'low' | 'high'
  sensitivity: 1.0, // multiplier
  invertY: false,
  fov: 62,
  reducedMotion: prefersReducedMotion(),
  headBob: false,
  cameraEffects: true, // gentle idle sway, landing easing
  subtitles: true,
  instantBoot: false,
  textSize: 'normal', // 'normal' | 'large'
  volume: { master: 0.8, environment: 0.7, interaction: 0.8, narration: 0.9 },
  showFps: false,
  showHands: true, // first-person hands & forearms
  narrationVoice: true, // synthesized voice for memory narrations (subtitles always available)
};

/** Persistent user settings with change notification. */
export class Settings {
  constructor(bus) {
    this.bus = bus;
    const saved = storage.get('settings', {});
    this.values = {
      ...DEFAULT_SETTINGS,
      ...saved,
      volume: { ...DEFAULT_SETTINGS.volume, ...(saved.volume || {}) },
    };
  }

  get(key) {
    return this.values[key];
  }

  set(key, value) {
    this.values[key] = value;
    storage.set('settings', this.values);
    this.bus.emit('settings:changed', { key, value, values: this.values });
  }

  setVolume(channel, value) {
    this.values.volume = { ...this.values.volume, [channel]: value };
    storage.set('settings', this.values);
    this.bus.emit('settings:changed', { key: 'volume', value: this.values.volume, values: this.values });
  }

  /** Resolved quality tier, taking 'auto' into account. */
  get resolvedQuality() {
    const q = this.values.quality;
    if (q !== 'auto') return q;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 8;
    if (isCoarse() || cores <= 4 || mem <= 4) return 'low';
    return 'high';
  }

  get isTouch() {
    return isCoarse();
  }
}
