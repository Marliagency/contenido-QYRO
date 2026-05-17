# QYRO Content Production System

Sistema automatizado de producción de contenido para **QYRO**, un habit & life tracker con IA. Genera videos, imágenes de marca y copy estructurado para TikTok, Instagram Reels, Instagram Feed y Meta Ads.

---

## Prerequisitos

| Herramienta | Versión mínima | Instalar |
|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| ffmpeg | cualquiera | `brew install ffmpeg` / `sudo apt install ffmpeg` |
| Playwright Chromium | auto | `npm run setup` |

**APIs necesarias:**
- `ANTHROPIC_API_KEY` — [console.anthropic.com](https://console.anthropic.com/settings/keys)
- `ELEVENLABS_API_KEY` — [elevenlabs.io](https://elevenlabs.io/app/settings/api-keys)
- `OPENAI_API_KEY` — [platform.openai.com](https://platform.openai.com/api-keys)
- `SEGMIND_API_KEY` — opcional, para upscaling Topaz

---

## Setup rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Instalar Playwright Chromium
npm run setup

# 3. Configurar credenciales
cp .env.template .env
# Edita .env con tus API keys

# 4. Añadir el logo
cp tu_logo.png assets/logo/qyro_logo.png

# 5. Verificar que todo está listo
npm run check

# 6. ¡Producir!
npm run produce
```

---

## Comandos

### Pipeline completo

```bash
npm run produce              # Pipeline completo
npm run produce:fresh        # Fuerza regeneración de copy (ignora cache)
npm run produce:skip-record  # Salta la grabación (usa raws existentes)
npm run produce:skip-audio   # Salta la generación de audio
```

### Módulos individuales

```bash
npm run copy       # Genera copy con Claude (con cache)
npm run prompts    # Genera 10 prompts de lifestyle para Kling/Runway
npm run branding   # Genera las 4 familias de imágenes de marca
npm run record     # Graba los 3 flujos de la app con Playwright
```

### Herramientas

```bash
npm run check      # Preflight: verifica ffmpeg, APIs, logo, Chromium
npm run report     # Genera dashboard HTML desde manifest.json
npm run pack       # Empaqueta output por plataforma en carpeta entregable
npm run watch      # Modo daemon: procesa nuevos videos automáticamente
npm run typecheck  # Verificación de tipos TypeScript
```

---

## Orden del pipeline

```
[0] fonts      → Descarga Inter Tight de Google Fonts (offline)
[1] prompts    → Genera prompts de lifestyle (sin APIs)
[2] copy       → Claude genera JSON de copy para todas las plataformas (cached)
[3] recorder   → Playwright graba onboarding + dashboard + AI-action
[4] audio      → ElevenLabs voiceover + música; normalización a -14 LUFS
[5] editor     → ffmpeg: 8 variantes por flujo (9:16 / 1:1 / 16:9)
[6] enhance    → Segmind Topaz upscaling (o ffmpeg lanczos como fallback)
[7] captions   → Whisper → SRT → burn para TikTok/Reels
[8] branding   → 4 templates × 5 variantes × 3 formatos = 60 imágenes
[9] validate   → ffprobe comprueba resolución, bitrate ≥8Mbps, loudness
[9] manifest   → manifest.json + report.html
```

---

## Flujos que graba Playwright

| ID | Qué muestra |
|---|---|
| `onboarding` | Entrada a la app → bienvenida → configuración inicial de hábitos |
| `dashboard` | Pantalla principal con hábitos del día, progreso, streaks |
| `ai-action` | La IA de QYRO analiza y sugiere — el momento "wow" |

---

## Formatos de video exportados

| Plataforma | Resolución | Duraciones |
|---|---|---|
| TikTok + Reels | 1080×1920 (9:16) | 15s, 30s, 60s |
| Instagram Feed | 1080×1080 (1:1) | 15s, 30s |
| Meta Ads | 1920×1080 (16:9) | 15s, 30s |

---

## Modo Watch

Coloca un archivo `.mp4` o `.webm` en `output/videos/raw/` con nombre que empiece por el flow ID:

```
output/videos/raw/onboarding_raw.mp4    → procesa flow 'onboarding'
output/videos/raw/dashboard_raw.mp4     → procesa flow 'dashboard'
output/videos/raw/ai-action_raw.mp4     → procesa flow 'ai-action'
```

El watcher detecta el archivo y ejecuta automáticamente copy → audio → edit → enhance → captions → validate.

```bash
npm run watch   # En una terminal separada mientras produces contenido
```

---

## Empaquetar para entrega

```bash
npm run pack
```

Genera `output/qyro_content_[fecha]/` con subcarpetas por plataforma, copy en JSON y el markdown de prompts.

---

## Prompts de lifestyle (Kling / Runway)

Los 10 prompts están en `output/prompts/qyro_lifestyle_prompts.md`. Cada uno incluye:
- Descripción de escena completa
- Especificaciones de iluminación
- Movimiento de cámara
- Paleta de color de marca
- Referencia visual (Apple, Nike, etc.)
- Prompt listo para copiar y pegar

Secuencias recomendadas en el archivo.

---

## Templates HTML editables

Están en `templates/html/` — ábrelos en el navegador para previsualizar:

| Archivo | Uso |
|---|---|
| `feature_highlight.html` | Beneficio principal, fondo oscuro, headline en gradiente |
| `social_proof.html` | Stat grande (21 días, 1%, etc.), fondo claro |
| `quote_card.html` | Cita motivacional con decoración, fondo oscuro |
| `streak_card.html` | Racha visual con dots — edita `STREAK_DAYS` en el JS |

---

## Estructura de carpetas

```
assets/
  logo/       → qyro_logo.png (colocar aquí)
  fonts/      → Inter Tight (descarga automática)
src/
  config.ts   → configuración centralizada de marca
  produce.ts  → pipeline principal
  check.ts    → preflight check
  report.ts   → generador de report HTML
  pack.ts     → empaquetador por plataforma
  watch.ts    → modo daemon
  recorder/   → grabación con Playwright
  editor/     → edición con ffmpeg
  audio/      → ElevenLabs voiceover + música
  captions/   → Whisper + SRT + burn
  branding/   → templates HTML → imágenes sharp
  copy/       → Claude copy generation
  enhance/    → upscaling Segmind/ffmpeg
  validate/   → validación de assets
  prompts/    → prompts Kling/Runway
  utils/      → logger, retry, shell, env-loader, copy-cache, fonts
output/
  videos/     → raw/ → edited/ → final/
  audio/      → voiceover/ + music/
  images/     → branding assets
  copy/       → JSON de copy (con cache)
  captions/   → archivos .srt
  reports/    → validation_*.json + report.html
  prompts/    → qyro_lifestyle_prompts.md
templates/
  html/       → 4 templates editables
manifest.json
PROGRESS.md
```

---

## Variables de entorno

Ver `.env.template` para el listado completo con instrucciones de dónde conseguir cada clave.

---

## Paleta de marca QYRO

| Nombre | Hex |
|---|---|
| Azul eléctrico | `#29A8E0` |
| Azul medio | `#4B6FD4` |
| Púrpura | `#7B4FBF` |
| Texto principal | `#1E1E1E` |
| Fondo claro | `#F5F5F7` |
| Fondo oscuro | `#0A0A0F` |
| Gradiente | `linear-gradient(135deg, #29A8E0, #4B6FD4, #7B4FBF)` |
