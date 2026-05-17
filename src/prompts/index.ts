import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';

const log = createLogger('prompts');

const PROMPTS_DIR = path.join(process.cwd(), 'output', 'prompts');

interface LifestylePrompt {
  id:           number;
  title:        string;
  scene:        string;
  lighting:     string;
  camera:       string;
  palette:      string;
  duration:     string;
  reference:    string;
  full_prompt:  string;
}

const LIFESTYLE_PROMPTS: LifestylePrompt[] = [
  {
    id: 1,
    title: 'Amanecer con determinación',
    scene: 'Persona joven (25-30 años, género neutro) abriendo el móvil al despertar. Luz de mañana suave entrando por la ventana. Expresión de determinación serena, no de urgencia. La cama está ordenada, el ambiente es minimalista.',
    lighting: 'Golden hour interior. Luz cálida y suave desde ventana lateral derecha. Sombras largas y suaves. Temperatura de color: 4500K.',
    camera: 'Slow zoom muy sutil hacia el rostro. Empieza en plano medio, termina en primer plano. Movimiento orgánico, casi imperceptible.',
    palette: 'Tonos cálidos con acentos de azul eléctrico en el reflejo de la pantalla del móvil. Beige, blanco roto, azul #29A8E0 muy sutil.',
    duration: '7 segundos',
    reference: 'Estética Apple product launch 2023 — iPhone 15 "Titanium" campaign',
    full_prompt: '',
  },
  {
    id: 2,
    title: 'Carrera urbana al amanecer',
    scene: 'Persona corriendo en ciudad al amanecer. Vista desde atrás (plano trasero), siguiendo su ritmo. Auriculares inalámbricos. Las luces de la ciudad todavía encendidas pero el cielo empieza a aclararse. Ritmo constante, no de competición — de hábito.',
    lighting: 'Blue hour / pre-dawn. Cielo azul profundo que transiciona a naranja en el horizonte. Farolas creando puntos de luz cálida.',
    camera: 'Tracking shot — cámara sigue al corredor desde atrás a la misma velocidad. Handheld ligero para sensación orgánica.',
    palette: 'Azules nocturnos (#0A0A0F, #1a2a4a) con destellos de naranja amanecer. La ropa del corredor en tonos neutros.',
    duration: '6 segundos',
    reference: 'Nike "Just Do It" morning run ads — formato vertical TikTok',
    full_prompt: '',
  },
  {
    id: 3,
    title: 'Cocina minimalista — meal prep',
    scene: 'Manos en primer plano preparando comida sana en cocina minimalista. Verduras coloridas, tabla de cortar de madera clara, encimera blanca. El foco es en las manos y el proceso, transmite cuidado y consciencia.',
    lighting: 'Luz natural cenital desde ventana. Blanca y limpia, estilo editorial de food photography. Sin sombras duras.',
    camera: 'Static close-up con muy ligero rack focus de las manos al ingrediente. Sin movimiento de cámara.',
    palette: 'Blancos, beige, madera clara. Colores naturales de los ingredientes. Ningún elemento artificial en escena.',
    duration: '6 segundos',
    reference: 'Estética editorial Whole Foods / Goop — clean eating photography',
    full_prompt: '',
  },
  {
    id: 4,
    title: 'Workspace productivo — calma activa',
    scene: 'Mesa de trabajo ordenada y minimalista. MacBook abierto, cuaderno, vaso de agua, planta pequeña. Manos escribiendo en el cuaderno. La escena irradia foco tranquilo y productividad serena. Sin teléfono visible — esto es concentración.',
    lighting: 'Luz natural suave desde ventana lateral. Hora de media mañana. Temperatura neutra 5500K.',
    camera: 'Static wide con muy ligero push in durante los 6 segundos. Estabilizado.',
    palette: 'Blancos, grises claros, verde de la planta, madera. Paleta neutra y limpia.',
    duration: '6 segundos',
    reference: 'Estética Notion / Linear — productividad como lifestyle premium',
    full_prompt: '',
  },
  {
    id: 5,
    title: 'Momento de cierre — satisfacción',
    scene: 'Persona cerrando el móvil con una sonrisa de satisfacción. Plano medio. Está sentada en sofá o silla de lectura cómoda. El gesto de cerrar la pantalla es el cierre de un logro del día, no de evasión.',
    lighting: 'Luz de tarde cálida. Golden hour interior. Sensación de día cumplido.',
    camera: 'Slow zoom suave hacia el gesto de cerrar el móvil. Termina en la expresión de satisfacción.',
    palette: 'Tonos ámbar y dorado. Cálido y reconfortante. Acentos púrpura muy sutiles en el ambiente.',
    duration: '7 segundos',
    reference: 'Apple "Privacy" campaign — uso consciente de tecnología',
    full_prompt: '',
  },
  {
    id: 6,
    title: 'Yoga / stretching — inicio de día',
    scene: 'Persona en postura de yoga o stretching matutino. Habitación con luz de amanecer. Mata de yoga en color neutro. La escena es de inicio de ritual, no de performance. Tranquilidad activa.',
    lighting: 'Golden hour muy suave. Contraluces delicados que crean silueta parcial.',
    camera: 'Slow zoom muy amplio. Cámara baja, perspectiva de suelo. Majestuoso pero íntimo.',
    palette: 'Tonos rosados de amanecer, neutros, verde muy suave. Sin colores saturados.',
    duration: '8 segundos',
    reference: 'Lululemon "Feel" campaign — mindful movement',
    full_prompt: '',
  },
  {
    id: 7,
    title: 'Hidratación — pequeño ritual',
    scene: 'Mano agarrando un vaso de agua con hielo o botella de agua minimalista. Primer plano. El gesto es consciente, presente. De fondo borroso: ventana con luz.',
    lighting: 'Luz limpia y blanca. Minimalista. El agua debe verse cristalina.',
    camera: 'Static macro / close-up. El movimiento es solo el del agua.',
    palette: 'Blancos, azules muy claros (#E8F4FD), el agua como elemento central.',
    duration: '5 segundos',
    reference: 'Publicidad de Evian / Voss — minimalismo premium',
    full_prompt: '',
  },
  {
    id: 8,
    title: 'Logro nocturno — fin del día',
    scene: 'Persona en cama, con la aplicación en pantalla mostrando su progreso del día. La luz es solo la del móvil, todo lo demás en penumbra cálida. Expresión de orgullo tranquilo. Ritual de cierre.',
    lighting: 'Solo luz de pantalla de móvil (azul-blanca fría) sobre el rostro. Ambiente oscuro cálido de fondo.',
    camera: 'Overhead shot — cámara mirando desde arriba hacia la persona. Ángulo íntimo.',
    palette: 'Negro, azul de pantalla #29A8E0, tonos oscuros cálidos. Contraste dramático pero no agresivo.',
    duration: '6 segundos',
    reference: 'Estética A24 — cinematografía íntima y emotiva',
    full_prompt: '',
  },
  {
    id: 9,
    title: 'Ciudad — transición y movimiento',
    scene: 'Plano amplio de ciudad moderna. La persona camina hacia la cámara. Hay movimiento, hay vida, hay propósito. No es prisa — es dirección. Auriculares, ropa casual premium.',
    lighting: 'Magic hour — sol bajo. Luz dramática pero no agresiva. Contraluces urbanos.',
    camera: 'Tracking shot frontal — la persona camina hacia la cámara que retrocede. Estabilizado.',
    palette: 'Tonos urbanos fríos (gris, azul) con el calor del golden hour. Contraste cinematográfico.',
    duration: '7 segundos',
    reference: 'Nike "You Can\'t Stop Us" — editorial urbano',
    full_prompt: '',
  },
  {
    id: 10,
    title: 'Transformación — espejo y decisión',
    scene: 'Persona mirándose en el espejo. No con crítica — con intención. El gesto es de preparación consciente para el día. Puede estar terminando de vestirse o simplemente mirándose con determinación tranquila.',
    lighting: 'Luz de baño minimalista. Blanca limpia. Sin sombras duras.',
    camera: 'Plano desde detrás mostrando el espejo. Doble perspectiva: persona real y reflejo.',
    palette: 'Blancos, grises claros, neutros totales. El color llega solo del reflejo de la persona.',
    duration: '6 segundos',
    reference: 'Campañas de Uniqlo — simplicity as strength',
    full_prompt: '',
  },
];

function buildFullPrompt(p: LifestylePrompt): string {
  return `## Prompt ${p.id}: ${p.title}

**Para usar en:** Kling 3.0 / Runway Gen-3 Alpha / Sora

**Escena:**
${p.scene}

**Iluminación:**
${p.lighting}

**Movimiento de cámara:**
${p.camera}

**Paleta de color:**
${p.palette}

**Duración objetivo:** ${p.duration}

**Referencia visual:**
${p.reference}

**Prompt completo (copiar y pegar):**
\`\`\`
${p.scene} ${p.lighting} ${p.camera} Color palette: ${p.palette}. Style: cinematic, ${p.reference}. Duration: ${p.duration}. 8K, photorealistic, premium lifestyle brand. No text, no logos, no UI elements.
\`\`\`

---`;
}

export function generateLifestylePrompts(): string {
  const allPrompts = LIFESTYLE_PROMPTS.map(p => ({
    ...p,
    full_prompt: buildFullPrompt(p),
  }));

  const content = `# QYRO — Prompts de Video Lifestyle
> Generado el ${new Date().toISOString().split('T')[0]}

Estos prompts están listos para usar en **Kling 3.0** o **Runway Gen-3 Alpha**.
Cada clip de 6-8 segundos se ensambla en el editor para crear el video final.

**Paleta de marca QYRO a mantener siempre:**
- Azul eléctrico: \`#29A8E0\`
- Azul medio: \`#4B6FD4\`
- Púrpura: \`#7B4FBF\`
- Fondo claro: \`#F5F5F7\`
- Fondo oscuro: \`#0A0A0F\`

---

${allPrompts.map(p => p.full_prompt).join('\n\n')}

## Cómo ensamblar los clips

1. Genera cada prompt en Kling/Runway → descarga como MP4
2. Coloca los clips en \`/output/videos/raw/lifestyle_[número]_raw.mp4\`
3. Ejecuta \`npm run produce -- --mode lifestyle\` para editarlos automáticamente
4. El editor aplicará: cortes, música, overlays de texto y logo QYRO

## Secuencias recomendadas

**Para TikTok/Reels 15s:** Prompts 1 → 5 → 8 (amanecer → logro → noche)
**Para TikTok/Reels 30s:** Prompts 2 → 3 → 4 → 5 → 8 (rutina completa del día)
**Para Meta Ads 15s:** Prompts 1 → 9 → 5 (aspiracional urbano)
`;

  const outputPath = path.join(PROMPTS_DIR, 'qyro_lifestyle_prompts.md');
  fs.writeFileSync(outputPath, content);
  log.success(`Lifestyle prompts saved → ${outputPath}`);

  return outputPath;
}
