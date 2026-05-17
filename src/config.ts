/**
 * Configuración centralizada de QYRO.
 * Todos los módulos importan desde aquí — nunca hardcodear valores de marca.
 */

export const BRAND = {
  name: 'QYRO',
  tagline: 'Habit & life tracker con IA',
  url: process.env['APP_URL'] ?? '',

  colors: {
    electricBlue: '#29A8E0',
    midBlue:      '#4B6FD4',
    purple:       '#7B4FBF',
    textDark:     '#1E1E1E',
    bgLight:      '#F5F5F7',
    bgDark:       '#0A0A0F',
    gradientCss:  'linear-gradient(135deg, #29A8E0, #4B6FD4, #7B4FBF)',
  },

  fonts: {
    display: 'Inter Tight',
    body:    'Inter',
    weights: { bold: 700, extraBold: 800, black: 900 },
    letterSpacing: '-0.03em',
  },

  logo: {
    path:        'assets/logo/qyro_logo.png',
    widthRatio:  0.20,   // 20% del ancho del frame
    marginPx:    20,
    fadeInSec:   0.5,
    showLastSec: 3,
  },
} as const;

// Formatos de exportación por plataforma
export const FORMATS = [
  { id: 'tiktok',          ratio: '9:16' as const, width: 1080, height: 1920, durations: [15, 30, 60] as const },
  { id: 'instagram_reels', ratio: '9:16' as const, width: 1080, height: 1920, durations: [15, 30] as const },
  { id: 'instagram_feed',  ratio: '1:1'  as const, width: 1080, height: 1080, durations: [15, 30] as const },
  { id: 'meta_ads',        ratio: '16:9' as const, width: 1920, height: 1080, durations: [15, 30] as const },
] as const;

export type PlatformId = typeof FORMATS[number]['id'];
export type Ratio      = typeof FORMATS[number]['ratio'];

// Targets de audio
export const AUDIO_TARGETS = {
  loudnessLufs:   -14,
  peakDbfs:       -1,
  loudnessRange:  11,
  voiceVolumeDb:  -12,
  musicVolumeDb:  -18,
} as const;

// Umbrales de validación
export const VALIDATION = {
  video: {
    minBitrateKbps: 8000,   // TikTok rechaza < 6000; apuntamos a 8000
    minDurationSec: 10,
    maxDurationSec: 65,
    loudnessTolerance: 1.5, // ±1.5 LUFS del target
  },
  image: {
    maxSizeMb:      30,
    minSidePx:      1080,
    maxTextAreaPct: 0.20,   // Regla Meta Ads
  },
} as const;

// Flows de grabación
export const FLOWS = ['onboarding', 'dashboard', 'ai-action'] as const;
export type FlowId = typeof FLOWS[number];

// Modelos de IA
export const AI_MODELS = {
  claude:       'claude-sonnet-4-20250514',
  elevenlabs:   'eleven_multilingual_v2',
  whisper:      'whisper-1',
  segmind:      'Starlight Precise 2.5',
} as const;
