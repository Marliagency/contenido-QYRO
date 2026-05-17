/**
 * Genera videos demo sintéticos con ffmpeg cuando no hay grabación real de la app.
 * Crea un video con la identidad visual de QYRO: gradiente de marca, mockup de pantalla,
 * overlay de texto y logo — listo para editar con el módulo editor normal.
 */
import * as path from 'path';
import * as fs from 'fs';
import { ffmpeg } from '../utils/shell';
import { createLogger } from '../utils/logger';
import { createCanvas, registerFont } from 'canvas';

const log    = createLogger('synth-video');
const RAW_DIR = path.join(process.cwd(), 'output', 'videos', 'raw');

type FlowId = 'onboarding' | 'dashboard' | 'ai-action';

const FLOW_CONFIG: Record<FlowId, {
  title:    string;
  subtitle: string;
  stat:     string;
  statLabel: string;
  color:    string;
}> = {
  'onboarding': {
    title:     'Bienvenido a QYRO',
    subtitle:  'Tu nueva forma de construir hábitos',
    stat:      '3 min',
    statLabel: 'para configurar tu perfil',
    color:     '#29A8E0',
  },
  'dashboard': {
    title:     'Tu progreso hoy',
    subtitle:  'Hábitos completados · Racha activa',
    stat:      '🔥 7',
    statLabel: 'días seguidos',
    color:     '#4B6FD4',
  },
  'ai-action': {
    title:     'Tu IA analizó tu semana',
    subtitle:  'Sugerencia personalizada lista',
    stat:      '94%',
    statLabel: 'consistencia este mes',
    color:     '#7B4FBF',
  },
};

/**
 * Genera un frame PNG de 390×844 que simula la pantalla de la app.
 */
function generateAppFrame(flowId: FlowId, frameNum: number): Buffer {
  const canvas = createCanvas(390, 844);
  const ctx    = canvas.getContext('2d');
  const cfg    = FLOW_CONFIG[flowId];

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 844);
  bg.addColorStop(0, '#0A0A0F');
  bg.addColorStop(1, '#0d1525');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 390, 844);

  // Status bar simulation
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, 390, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '11px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('9:41', 195, 27);

  // App header
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(0, 44, 390, 60);

  // QYRO logo in header
  const hgrad = ctx.createLinearGradient(16, 74, 80, 74);
  hgrad.addColorStop(0, '#29A8E0');
  hgrad.addColorStop(1, '#7B4FBF');
  ctx.fillStyle = hgrad;
  ctx.font = 'bold 22px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('QYRO', 20, 81);

  // Avatar circle
  ctx.beginPath();
  ctx.arc(362, 74, 18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('U', 362, 79);

  // Main card
  const cardY     = 130;
  const cardH     = 220;
  const cardGrad  = ctx.createLinearGradient(20, cardY, 370, cardY + cardH);
  cardGrad.addColorStop(0, 'rgba(41,168,224,0.18)');
  cardGrad.addColorStop(1, 'rgba(123,79,191,0.12)');
  ctx.fillStyle = cardGrad;
  ctx.beginPath();
  (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(20, cardY, 350, cardH, 20);
  ctx.fill();

  // Card border glow
  ctx.strokeStyle = 'rgba(41,168,224,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(20, cardY, 350, cardH, 20);
  ctx.stroke();

  // Card title
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '12px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(cfg.subtitle.toUpperCase(), 36, cardY + 30);

  // Big stat
  const statGrad = ctx.createLinearGradient(36, cardY + 50, 200, cardY + 120);
  statGrad.addColorStop(0, '#29A8E0');
  statGrad.addColorStop(1, '#7B4FBF');
  ctx.fillStyle = statGrad;
  ctx.font = `bold ${cfg.stat.length > 3 ? '52' : '72'}px Arial`;
  ctx.textAlign = 'left';
  ctx.fillText(cfg.stat, 36, cardY + 115);

  // Stat label
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '14px Arial';
  ctx.fillText(cfg.statLabel, 36, cardY + 140);

  // Progress bar
  const barY = cardY + 165;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(36, barY, 318, 8, 4);
  ctx.fill();

  const progress = flowId === 'onboarding' ? 0.3
    : flowId === 'dashboard' ? 0.72
    : 0.94;
  const animated = Math.min(progress * (0.5 + frameNum * 0.01), progress);

  const barGrad = ctx.createLinearGradient(36, barY, 36 + 318 * animated, barY);
  barGrad.addColorStop(0, '#29A8E0');
  barGrad.addColorStop(1, '#7B4FBF');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(36, barY, 318 * animated, 8, 4);
  ctx.fill();

  // Habit list items
  const habits = flowId === 'onboarding'
    ? [{ name: 'Beber 2L de agua', done: false }, { name: 'Leer 20 minutos', done: false }, { name: 'Meditar', done: false }]
    : flowId === 'dashboard'
    ? [{ name: 'Agua 2L', done: true }, { name: 'Ejercicio 30min', done: true }, { name: 'Leer', done: frameNum > 30 }, { name: 'Meditar', done: false }]
    : [{ name: 'Consistencia semanal: 94%', done: true }, { name: 'Mejor racha: 14 días', done: true }, { name: 'Recomendación IA lista', done: true }];

  habits.forEach((habit, i) => {
    const hy = 390 + i * 72;

    // Item background
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(20, hy, 350, 58, 12);
    ctx.fill();

    // Checkbox
    if (habit.done) {
      const checkGrad = ctx.createLinearGradient(36, hy+19, 56, hy+39);
      checkGrad.addColorStop(0, '#29A8E0'); checkGrad.addColorStop(1, '#7B4FBF');
      ctx.fillStyle = checkGrad;
      ctx.beginPath(); ctx.arc(45, hy+29, 12, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'white'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.fillText('✓', 45, 34+hy);
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(45, hy+29, 12, 0, Math.PI*2); ctx.stroke();
    }

    // Habit name
    ctx.fillStyle = habit.done ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.85)';
    ctx.font = `${habit.done ? '400' : '500'} 15px Arial`;
    ctx.textAlign = 'left';
    ctx.fillText(habit.name, 68, hy+34);

    // Right chevron
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.font = '16px Arial';
    ctx.textAlign = 'right';
    ctx.fillText('›', 355, hy+34);
  });

  // AI badge (ai-action flow)
  if (flowId === 'ai-action') {
    const badgeY = 650;
    const aiGrad = ctx.createLinearGradient(20, badgeY, 370, badgeY + 80);
    aiGrad.addColorStop(0, 'rgba(123,79,191,0.3)');
    aiGrad.addColorStop(1, 'rgba(41,168,224,0.2)');
    ctx.fillStyle = aiGrad;
    ctx.beginPath();
    (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(20, badgeY, 350, 80, 16);
    ctx.fill();

    ctx.strokeStyle = 'rgba(123,79,191,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath();
    (ctx as unknown as {roundRect:(x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(20, badgeY, 350, 80, 16);
    ctx.stroke();

    ctx.fillStyle = '#7B4FBF'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'left';
    ctx.fillText('✦  Sugerencia de tu IA', 36, badgeY + 22);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '13px Arial';
    ctx.fillText('Descansa mañana — llevas 7 días.', 36, badgeY + 44);
    ctx.fillText('Tu cuerpo lo agradecerá.', 36, badgeY + 62);
  }

  // Bottom nav
  const navY = 790;
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(0, navY, 390, 54);

  const navItems = ['🏠', '📊', '✦', '📅', '👤'];
  const activeIdx = flowId === 'onboarding' ? 0 : flowId === 'dashboard' ? 0 : 2;
  navItems.forEach((icon, i) => {
    const nx = 39 + i * 78;
    if (i === activeIdx) {
      const dotGrad = ctx.createLinearGradient(nx-16, navY+8, nx+16, navY+8);
      dotGrad.addColorStop(0, '#29A8E0'); dotGrad.addColorStop(1, '#7B4FBF');
      ctx.fillStyle = dotGrad;
      ctx.beginPath(); ctx.arc(nx, navY+10, 3, 0, Math.PI*2); ctx.fill();
    }
    ctx.font = '22px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = i === activeIdx ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.3)';
    ctx.fillText(icon, nx, navY + 38);
  });

  return canvas.toBuffer('image/png');
}

export async function generateSyntheticVideo(flowId: FlowId): Promise<string> {
  const outPath   = path.join(RAW_DIR, `${flowId}_raw.mp4`);
  const framesDir = path.join(RAW_DIR, `frames_${flowId}`);

  if (fs.existsSync(outPath)) {
    log.info(`Synthetic video already exists: ${outPath}`);
    return outPath;
  }

  log.info(`Generating synthetic video for flow: ${flowId}`);
  fs.mkdirSync(framesDir, { recursive: true });

  const FPS      = 30;
  const DURATION = 10; // seconds
  const TOTAL    = FPS * DURATION;

  log.info(`  Rendering ${TOTAL} frames...`);
  for (let i = 0; i < TOTAL; i++) {
    const frame  = generateAppFrame(flowId, i);
    const fname  = `frame_${String(i).padStart(4, '0')}.png`;
    fs.writeFileSync(path.join(framesDir, fname), frame);
  }
  log.success(`  ${TOTAL} frames rendered`);

  log.info('  Encoding video with ffmpeg...');
  await ffmpeg([
    '-framerate', String(FPS),
    '-i',         path.join(framesDir, 'frame_%04d.png'),
    '-c:v',       'libx264',
    '-preset',    'fast',
    '-crf',       '18',
    '-pix_fmt',   'yuv420p',
    '-movflags',  '+faststart',
    outPath,
  ]);

  // Cleanup frames
  fs.rmSync(framesDir, { recursive: true });
  log.success(`Synthetic video saved → ${outPath}`);
  return outPath;
}

export async function generateAllSyntheticVideos(): Promise<Record<FlowId, string>> {
  const flows: FlowId[] = ['onboarding', 'dashboard', 'ai-action'];
  const results = {} as Record<FlowId, string>;

  for (const flow of flows) {
    results[flow] = await generateSyntheticVideo(flow);
  }

  return results;
}
