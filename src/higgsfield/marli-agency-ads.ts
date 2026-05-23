/**
 * MARLI AGENCY — Higgsfield Ad Production System
 * 5 Winning Ads for AI Agency targeting Psychologists
 *
 * Platform: Higgsfield.ai
 * Niche: Psicólogos y terapeutas en Latinoamérica
 * Objetivo: Captar clientes para Marli Agency (IA para psicólogos)
 */

export interface HiggsfieldAd {
  id: string;
  title: string;
  strategy: string;
  targetAudience: string;
  painPoint: string;
  hook: {
    visual: string;
    text: string;
    duration: string;
  };
  scenes: HiggsfieldScene[];
  copy: PlatformCopy;
  higgsfield: HiggsfieldConfig;
  cta: string;
  kpi: string[];
}

export interface HiggsfieldScene {
  order: number;
  duration: string;
  description: string;
  higgsfieldPrompt: string;
  motionStyle: string;
  textOverlay?: string;
}

export interface PlatformCopy {
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
  instagramCaption: string;
  metaAdHeadline: string;
  metaAdPrimaryText: string;
  metaAdDescription: string;
}

export interface HiggsfieldConfig {
  style: string;
  aspectRatio: '9:16' | '1:1' | '16:9';
  motionPreset: string;
  colorGrading: string;
  referenceImage?: string;
  negativePrompt: string;
  seed?: number;
}

// ============================================================
// BRAND IDENTITY — MARLI AGENCY
// ============================================================

export const MARLI_BRAND = {
  name: 'Marli Agency',
  tagline: 'La IA que trabaja para tu consulta',
  taglineAlt: 'Automatiza tu consulta. Cuida a tus pacientes.',
  colors: {
    primary: '#C41E3A',      // Rojo MARLI (del robot)
    secondary: '#1A1A2E',    // Azul oscuro premium
    accent: '#E8B4B8',       // Rosa suave (salud mental)
    white: '#FFFFFF',
    gray: '#F8F9FA',
    gradient: 'linear-gradient(135deg, #C41E3A, #8B0000)',
  },
  robot: {
    description: 'Robot humanoide rojo brillante con pantalla negra en la cara mostrando emoji sonriente, placa "MARLI" en el pecho, articulaciones blancas, aspecto amigable y profesional',
    shortDesc: 'red humanoid AI robot named MARLI with smiley face screen',
  },
  audience: {
    primary: 'Psicólogos y terapeutas en práctica privada',
    secondary: 'Psicólogos que desean escalar su consulta',
    geo: 'Latinoamérica (México, Colombia, Argentina, España)',
    age: '28-45 años',
    pain: [
      'Demasiado tiempo en tareas administrativas',
      'Dificultad para atraer nuevos pacientes',
      'Gestión manual de citas y recordatorios',
      'Falta de presencia digital profesional',
      'Ingresos limitados por horas disponibles',
    ],
  },
} as const;

// ============================================================
// AD #1 — "EL PROBLEMA" (Pain-Agitate-Solve)
// ============================================================

const AD_1: HiggsfieldAd = {
  id: 'marli_ad_01_problema',
  title: '¿Cuántas horas pierdes en esto?',
  strategy: 'Pain-Agitate-Solve. Ataca el dolor más profundo del psicólogo: el tiempo perdido en administración en lugar de estar con pacientes.',
  targetAudience: 'Psicólogos en práctica privada, 28-45 años, Latam',
  painPoint: 'Tareas administrativas que consumen tiempo de atención',
  hook: {
    visual: 'Psicóloga mirando agobiada un montón de papeles y pantalla con agenda desordenada',
    text: '¿Cuántas horas pierdes en esto cada semana? 😰',
    duration: '3 segundos',
  },
  scenes: [
    {
      order: 1,
      duration: '3s',
      description: 'HOOK: Psicóloga profesional (30-35 años) sentada en escritorio, expresión agotada, rodeada de papeles, mirando pantalla con agenda caótica. Luz de oficina, tarde.',
      higgsfieldPrompt: 'Professional female psychologist in her 30s sitting at cluttered desk, exhausted expression, surrounded by papers and files, looking at a chaotic computer screen with appointments. Warm office lighting, afternoon light. Close-up shot starting on papers then slowly pulling back to reveal overwhelmed therapist. Cinematic, photorealistic. Color: warm amber tones with harsh office fluorescent contrast.',
      motionStyle: 'slow_zoom_out',
      textOverlay: '¿Cuántas horas pierdes en esto cada semana?',
    },
    {
      order: 2,
      duration: '4s',
      description: 'AGITATE: Rápida secuencia de dolores — teléfono sonando sin parar, WhatsApp lleno de mensajes de citas, facturación manual.',
      higgsfieldPrompt: 'Close-up of smartphone screen flooded with WhatsApp messages from patients requesting appointments, unread notifications piling up. Then cut to hand writing appointment schedules manually in paper calendar. Stress-inducing pace. Office environment. High contrast lighting. Cinematic vertical format.',
      motionStyle: 'dynamic_cuts',
      textOverlay: 'Citas • Recordatorios • Facturación • Redes sociales',
    },
    {
      order: 3,
      duration: '4s',
      description: 'SOLVE: MARLI robot aparece en escena, se sienta al escritorio, comienza a organizar todo. El escritorio se ordena mágicamente.',
      higgsfieldPrompt: 'Shiny red humanoid AI robot with smiley face screen display and "MARLI" nameplate on chest, sitting confidently at a clean organized desk. Robot hands typing efficiently on laptop. Desk magically transforms from cluttered to clean and organized. Modern, bright office. Optimistic warm lighting. Cinematic smooth transition.',
      motionStyle: 'smooth_reveal',
      textOverlay: 'MARLI lo hace por ti 🤖',
    },
    {
      order: 4,
      duration: '4s',
      description: 'CTA: La misma psicóloga, ahora relajada y sonriente, en sesión con paciente. Libertad y propósito.',
      higgsfieldPrompt: 'Same professional female psychologist, now calm and smiling, sitting across from a patient in a comfortable therapy office. Natural light, warm and inviting atmosphere. She is fully present, engaged. The office is clean and organized. Soft bokeh background. Cinematic portrait shot.',
      motionStyle: 'gentle_push_in',
      textOverlay: 'Tú con tus pacientes. MARLI con lo demás.',
    },
  ],
  higgsfield: {
    style: 'cinematic_realistic',
    aspectRatio: '9:16',
    motionPreset: 'smooth_professional',
    colorGrading: 'warm_professional',
    negativePrompt: 'cartoon, anime, low quality, blurry, text artifacts, watermark, ugly, deformed',
  },
  copy: {
    hook: '¿Cuántas horas pierdes en admin cada semana? 😰',
    body: 'Los psicólogos más exitosos no trabajan más horas.\n\nUsaron IA para recuperar su tiempo.\n\n✅ Agenda automática 24/7\n✅ Recordatorios por WhatsApp\n✅ Notas de sesión con IA\n✅ Contenido para redes en minutos\n\nMarli Agency automatiza tu consulta para que puedas dedicarte a lo que importa: tus pacientes.',
    cta: '👇 Agenda tu demo gratuita hoy',
    hashtags: ['#psicologia', '#psicologos', '#salud_mental', '#consultaprivada', '#IA', '#automatizacion', '#marliagency', '#psicologo', '#terapia'],
    instagramCaption: '¿Cuántas horas a la semana pierdes en tareas que no son terapia? 😔\n\nAgenda, recordatorios, notas, facturación, redes sociales...\n\nLos psicólogos que usan IA están recuperando 15+ horas semanales.\n\n🤖 Marli Agency es la agencia de IA diseñada específicamente para psicólogos.\n\nNosotros automatizamos. Tú terapeas.\n\n👇 Link en bio para tu demo gratuita',
    metaAdHeadline: '¿Cuántas horas pierde tu consulta en admin?',
    metaAdPrimaryText: 'Los psicólogos que automatizan con IA recuperan 15+ horas a la semana.\n\nMarli Agency implementa IA en tu consulta en 7 días:\n✅ Agenda automática 24/7\n✅ Recordatorios por WhatsApp\n✅ Notas de sesión inteligentes\n✅ Marketing para redes\n\nDemo gratuita — sin compromiso.',
    metaAdDescription: 'IA especializada para psicólogos. Demo gratuita esta semana.',
  },
  cta: 'Agenda tu demo gratuita → marliagency.com',
  kpi: ['CTR objetivo: 4-6%', 'CPL objetivo: $8-15 USD', 'Duración: 15 segundos total'],
};

// ============================================================
// AD #2 — "LA TRANSFORMACIÓN" (Before/After)
// ============================================================

const AD_2: HiggsfieldAd = {
  id: 'marli_ad_02_transformacion',
  title: 'Tu consulta. Con y sin IA.',
  strategy: 'Before/After poderoso. Muestra el contraste emocional entre el psicólogo agotado vs. el psicólogo liberado. Aspiracional y directo.',
  targetAudience: 'Psicólogos con práctica establecida que sienten el techo de cristal de las horas',
  painPoint: 'Ingresos limitados por tiempo disponible, agotamiento profesional',
  hook: {
    visual: 'Pantalla dividida: izquierda caos, derecha orden y paz',
    text: 'ANTES vs DESPUÉS de implementar IA 👇',
    duration: '2 segundos',
  },
  scenes: [
    {
      order: 1,
      duration: '2s',
      description: 'HOOK: Split screen — izquierda caótica, derecha limpia. Transición dinámica.',
      higgsfieldPrompt: 'Split screen composition: LEFT SIDE - chaotic therapist office, stressed psychologist overwhelmed with papers, dim harsh lighting, cluttered desk, stressed expression. RIGHT SIDE - same office transformed, clean minimalist setup, calm confident psychologist smiling, warm natural light, organized space. Dynamic split screen reveal. Cinematic quality. 9:16 vertical.',
      motionStyle: 'split_screen_reveal',
      textOverlay: 'ANTES ← → DESPUÉS',
    },
    {
      order: 2,
      duration: '5s',
      description: 'ANTES: Secuencia rápida mostrando el caos — agenda manual, WhatsApp desbordado, trabajando de noche.',
      higgsfieldPrompt: 'Montage sequence BEFORE: Female psychologist stressed at 11pm still working, dark office with only desk lamp, looking at phone with overwhelming messages. Then filling paper appointment book manually. Then tired face at end of long day. Each shot 1.5 seconds. Documentary style, gritty warm tones.',
      motionStyle: 'fast_cuts_emotional',
      textOverlay: '😩 Sin IA: 60+ horas semanales',
    },
    {
      order: 3,
      duration: '5s',
      description: 'DESPUÉS: Misma psicóloga, ahora en control — agenda perfecta en pantalla, MARLI robot trabajando en segundo plano, ella en sesión con paciente con paz.',
      higgsfieldPrompt: 'Montage sequence AFTER: Same psychologist now relaxed at clean desk at 5pm, leaving office on time, smiling. Phone screen showing perfectly organized automated schedule. MARLI red AI robot visible in background efficiently handling tasks on computer. Psychologist in serene therapy session, fully present. Golden hour lighting. Each shot 1.5 seconds. Warm, aspirational, premium.',
      motionStyle: 'smooth_cuts_aspirational',
      textOverlay: '😊 Con Marli: 40 horas. Más pacientes.',
    },
    {
      order: 4,
      duration: '3s',
      description: 'CTA con logo MARLI. La psicóloga mira a cámara con confianza.',
      higgsfieldPrompt: 'Professional female psychologist looking directly at camera with confident warm smile, modern well-lit office background. Clean professional frame. Logo space at bottom. Inviting and trustworthy expression. Slight push-in motion. Cinematic portrait.',
      motionStyle: 'subtle_push_in',
      textOverlay: 'Marli Agency — IA para psicólogos\n🔗 Demo gratuita',
    },
  ],
  higgsfield: {
    style: 'cinematic_documentary',
    aspectRatio: '9:16',
    motionPreset: 'emotional_journey',
    colorGrading: 'contrast_before_after',
    negativePrompt: 'cartoon, anime, low quality, blurry, inconsistent lighting, watermark, text artifacts',
  },
  copy: {
    hook: 'Tu consulta ANTES vs DESPUÉS de implementar IA 👀',
    body: 'ANTES de Marli:\n❌ 60+ horas semanales\n❌ Agenda manual caótica\n❌ Pacientes que no vuelven\n❌ Sin tiempo para crecer\n\nDESPUÉS de Marli:\n✅ 40 horas semanales\n✅ Agenda automática 24/7\n✅ 40% más retención de pacientes\n✅ Tiempo para lo que importa\n\nEsto no es magia. Es IA bien implementada.',
    cta: '¿Listo para el después? 👇',
    hashtags: ['#psicologia', '#transformacion', '#IA', '#psicologos', '#salud_mental', '#productividad', '#marliagency', '#automatizacion', '#consultaprivada'],
    instagramCaption: 'Lo que nadie te dijo sobre llevar una consulta privada exitosa... 🧵\n\nANTES (sin IA):\n❌ Agenda manual = citas perdidas\n❌ Recordatorios manuales = no-shows\n❌ Marketing = ¿qué es eso?\n❌ Notas = horas de tu vida\n\nDESPUÉS (con Marli):\n✅ Agenda 24/7 automática\n✅ WhatsApp automatizado\n✅ Contenido creado por IA\n✅ Más tiempo con pacientes\n\nLos psicólogos que implementaron IA este año están viendo resultados reales.\n\n¿Quieres ver cómo? Demo gratuita 👇 (link en bio)',
    metaAdHeadline: 'Psicólogos: recupera 20 horas a la semana con IA',
    metaAdPrimaryText: 'Los psicólogos que trabajan con Marli Agency recuperan en promedio 20 horas semanales.\n\nNo trabajando menos — trabajando mejor.\n\n🤖 IA que automatiza tu consulta:\n• Agenda y citas\n• Recordatorios WhatsApp\n• Notas de sesión\n• Marketing digital\n\nResultados en 30 días o te devolvemos tu inversión.',
    metaAdDescription: 'Demo gratuita. Resultados en 30 días.',
  },
  cta: 'Empieza tu transformación → marliagency.com',
  kpi: ['CTR objetivo: 5-8%', 'CPL objetivo: $10-18 USD', 'Duración: 15 segundos total'],
};

// ============================================================
// AD #3 — "EL ROBOT MARLI" (Character-Driven)
// ============================================================

const AD_3: HiggsfieldAd = {
  id: 'marli_ad_03_robot_marli',
  title: 'Conoce a MARLI, tu asistente de IA',
  strategy: 'Character-driven. Presenta al robot MARLI como el "empleado perfecto" de la consulta. Entretenido, memorable, viral. Ideal para top of funnel.',
  targetAudience: 'Psicólogos curiosos sobre IA, 25-40 años, redes sociales activos',
  painPoint: 'Necesitan un asistente pero no pueden permitirse uno',
  hook: {
    visual: 'El robot MARLI entra a la consulta del psicólogo con determinación',
    text: 'Contraté al mejor asistente del mundo 🤖',
    duration: '3 segundos',
  },
  scenes: [
    {
      order: 1,
      duration: '3s',
      description: 'HOOK VIRAL: El robot MARLI entra caminando a una consulta de psicología, con energía y confianza. La psicóloga lo mira sorprendida pero intrigada.',
      higgsfieldPrompt: 'Shiny red humanoid robot named MARLI with smiling face screen and chest nameplate walks confidently into a modern psychology consultation office. Professional female psychologist looks up from her desk with surprised but curious expression. Robot has friendly, upbeat energy. Clean modern therapy office with plants, warm lighting. Wide shot establishing scene. Cinematic, slightly playful tone.',
      motionStyle: 'confident_walk_in',
      textOverlay: 'Contraté al mejor asistente del mundo 🤖',
    },
    {
      order: 2,
      duration: '4s',
      description: 'MARLI en acción — manos sobre el teclado gestionando agenda, enviando mensajes, organizando archivos a velocidad impresionante.',
      higgsfieldPrompt: 'MARLI red robot sitting at desk, robotic hands moving efficiently and rapidly over keyboard. Multiple screens showing: appointment scheduling filling up, WhatsApp messages being sent automatically, digital patient files organizing themselves. Fast, impressive, satisfying motion. Robot face screen showing happy emoji. Cinematic tracking shot around robot working.',
      motionStyle: 'dynamic_working_montage',
      textOverlay: '✅ Agenda • ✅ WhatsApp • ✅ Notas • ✅ Marketing',
    },
    {
      order: 3,
      duration: '4s',
      description: 'La psicóloga libre — sale de sesión perfecta con paciente satisfecho, va a recoger a sus hijos, disfruta de tiempo libre.',
      higgsfieldPrompt: 'Professional female psychologist leaving a successful therapy session, smiling warmly as patient exits looking relieved. Then psychologist picking up children from school, genuinely happy and present. Beautiful afternoon golden light. She checks phone briefly to see perfectly organized schedule managed by MARLI. Heartwarming, aspirational lifestyle footage.',
      motionStyle: 'aspirational_lifestyle',
      textOverlay: 'Tú vives. MARLI trabaja. 💫',
    },
    {
      order: 4,
      duration: '4s',
      description: 'MARLI mira a cámara, da un pulgar arriba, aparece el logo de Marli Agency.',
      higgsfieldPrompt: 'MARLI red humanoid robot facing camera directly, giving enthusiastic thumbs up with robotic hand. Face screen shows extra-wide smiley face. Clean white background. Then logo "MARLI AGENCY" appears prominently. Friendly, inviting, brand-closing shot. Robot waves goodbye. Cinematic product shot quality.',
      motionStyle: 'direct_to_camera',
      textOverlay: 'Marli Agency\nIA para Psicólogos\n🔗 Demo gratuita',
    },
  ],
  higgsfield: {
    style: 'cinematic_playful',
    aspectRatio: '9:16',
    motionPreset: 'character_driven',
    colorGrading: 'warm_vibrant',
    referenceImage: 'assets/marli_robot_reference.png',
    negativePrompt: 'scary robot, dark atmosphere, horror, uncanny valley, low quality, blurry, inconsistent robot design',
  },
  copy: {
    hook: 'Contraté al mejor asistente del mundo... 🤖👇',
    body: 'Se llama MARLI.\n\nNo pide vacaciones.\nNo llega tarde.\nNo comete errores en la agenda.\n\nTrabaja 24/7 gestionando tu consulta:\n🗓️ Agenda citas automáticamente\n📱 Envía recordatorios por WhatsApp\n📝 Toma notas con IA\n📲 Crea tu contenido de redes\n\nMientras tú haces lo que viniste a hacer: ayudar a tus pacientes.',
    cta: '¿Quieres a MARLI en tu consulta? 👇',
    hashtags: ['#psicologia', '#IA', '#robot', '#asistente', '#psicologos', '#automatizacion', '#marli', '#marliagency', '#salud_mental', '#consultaprivada'],
    instagramCaption: 'Encontré al empleado perfecto para mi consulta 😅🤖\n\nSe llama MARLI.\n\nNo pide aumentos.\nNo falta los lunes.\nNo manda whatsapps a las 3am.\n\nSolo... trabaja. Sin parar. Con precisión.\n\nGestiona mi agenda, mis recordatorios, mis notas y hasta mi contenido para redes.\n\n¿Resultado? Recuperé 20 horas semanales y atiendo 30% más pacientes.\n\nMarli Agency nos lo instaló en 7 días 🙌\n\n(Link en bio si quieres conocer a MARLI)',
    metaAdHeadline: 'Tu consulta necesita este asistente de IA 🤖',
    metaAdPrimaryText: 'Imagina un asistente que trabaja 24/7, nunca comete errores y cuesta menos que una hora de consulta.\n\nESO es MARLI — el asistente de IA de Marli Agency para psicólogos.\n\n✅ Agenda automática\n✅ Recordatorios WhatsApp\n✅ Notas inteligentes\n✅ Contenido para redes\n\nLo implementamos en tu consulta en 7 días.',
    metaAdDescription: 'El asistente de IA para psicólogos. Demo gratuita.',
  },
  cta: 'Conoce a MARLI → marliagency.com',
  kpi: ['CTR objetivo: 6-10% (viral potential)', 'CPL objetivo: $6-12 USD', 'Duración: 15 segundos total', 'Share rate objetivo: alto'],
};

// ============================================================
// AD #4 — "PRUEBA SOCIAL" (Results & Testimonial)
// ============================================================

const AD_4: HiggsfieldAd = {
  id: 'marli_ad_04_prueba_social',
  title: '+30% ingresos en 90 días',
  strategy: 'Números + resultado emocional. Psicólogos confían en evidencia. Mostrar resultados concretos y reales genera credibilidad inmediata.',
  targetAudience: 'Psicólogos escépticos, orientados a resultados, 30-45 años',
  painPoint: 'Ingresos estancados, no saben cómo crecer sin más horas',
  hook: {
    visual: 'Gráfico de ingresos subiendo dramáticamente en pantalla',
    text: '+30% ingresos en 90 días. Sin trabajar más horas.',
    duration: '3 segundos',
  },
  scenes: [
    {
      order: 1,
      duration: '3s',
      description: 'HOOK con número impactante — pantalla de ordenador mostrando analytics de consulta con curva de ingresos claramente ascendente.',
      higgsfieldPrompt: 'Close-up of computer screen displaying impressive upward growth chart for therapy practice analytics — appointments booked, revenue increasing, patient retention improving. Green numbers and upward arrows. Professional financial dashboard aesthetic. Slight reflection of a smiling face in the monitor glass. Cinematic close shot with dramatic lighting on screen.',
      motionStyle: 'reveal_data',
      textOverlay: '+30% ingresos\n+40% pacientes\n90 días con Marli Agency',
    },
    {
      order: 2,
      duration: '4s',
      description: 'Psicóloga mirando cámara, estilo mini-testimonial auténtico.',
      higgsfieldPrompt: 'Authentic testimonial style: confident female psychologist in her late 30s sitting in modern therapy office, speaking directly to camera with genuine enthusiasm. Natural lighting from window. Slightly informal framing as if recording self-video. Behind her: organized bookshelf, modern decor. Expression: genuinely happy and grateful. Handheld organic feel but high quality.',
      motionStyle: 'authentic_testimonial',
      textOverlay: '"No creía que la IA pudiera funcionar para mí..."',
    },
    {
      order: 3,
      duration: '4s',
      description: 'Continuación del testimonial — muestra el antes y el resultado.',
      higgsfieldPrompt: 'Same psychologist, continuing authentic testimonial to camera. She gestures naturally as she speaks. Phone screen briefly shown with fully booked appointment calendar. Expression shifts from slight disbelief to confident satisfaction. Natural, real, trustworthy. Documentary lighting. Medium close-up.',
      motionStyle: 'natural_testimonial_b',
      textOverlay: '"Ahora tengo agenda llena y salgo a las 6pm"',
    },
    {
      order: 4,
      duration: '4s',
      description: 'Resultados clave en pantalla + logo Marli Agency + CTA fuerte.',
      higgsfieldPrompt: 'Clean, professional product-style closing shot. Organized modern therapy office in background, beautifully lit. MARLI red robot standing proudly in corner as visual element. Screen graphic showing results: 40 new patients, 30% income increase, 20 hours saved per week. Premium advertising aesthetic. Strong CTA visual energy.',
      motionStyle: 'premium_close',
      textOverlay: '¿Tu consulta puede tener estos resultados?\n👇 Demo gratuita hoy',
    },
  ],
  higgsfield: {
    style: 'documentary_testimonial',
    aspectRatio: '9:16',
    motionPreset: 'authentic_social_proof',
    colorGrading: 'clean_natural',
    negativePrompt: 'fake looking, staged, overly polished, stock photo feel, watermark, low quality',
  },
  copy: {
    hook: 'Esta psicóloga aumentó sus ingresos 30% en 90 días sin trabajar más horas 👇',
    body: '"Llevaba 3 años con la misma cantidad de pacientes. Creía que el techo era el tiempo que tenía.\n\nDespués de implementar Marli Agency:\n📈 +30% ingresos\n👥 +40% nuevos pacientes\n⏰ Salgo a las 6pm todos los días\n\nLa IA hace el trabajo administrativo. Yo hago la terapia."\n\n— Dra. María, Psicóloga Clínica',
    cta: '¿Quieres estos resultados? 👇',
    hashtags: ['#psicologia', '#resultados', '#psicologos', '#IA', '#ingresos', '#consultaprivada', '#marliagency', '#salud_mental', '#crecimiento'],
    instagramCaption: 'Lo que cambió en mi consulta después de 90 días con IA 📊\n\nEra escéptica. Total.\n\n"¿IA para psicólogos? Eso no es para mí."\n\nPero los números hablan solos:\n\n✅ +30% ingresos mensuales\n✅ +40% pacientes nuevos\n✅ -20 horas de trabajo administrativo\n✅ 0 citas perdidas por olvidos\n\nMarli Agency implementó todo en 7 días.\n\nSi llevas más de 2 años con los mismos resultados, quizás la IA es lo que faltaba.\n\n🔗 Link en bio para tu demo gratuita (sin compromiso)',
    metaAdHeadline: 'Psicóloga aumentó +30% ingresos en 90 días con IA',
    metaAdPrimaryText: '"No creía que la IA pudiera funcionar para mi consulta. Me equivoqué."\n\n+30% ingresos | +40% pacientes | -20h semanales de admin\n\nMarli Agency implementa IA en consultas de psicólogos en 7 días.\n\nResultados documentados en 30 días o devolución de inversión.',
    metaAdDescription: 'Resultados reales en 30 días. Demo gratuita esta semana.',
  },
  cta: 'Empieza en 7 días → marliagency.com',
  kpi: ['CTR objetivo: 3-5%', 'CPL objetivo: $12-20 USD (alta intención)', 'Duración: 15 segundos total', 'Conversión alta por credibilidad'],
};

// ============================================================
// AD #5 — "EL FUTURO ES AHORA" (Urgency + FOMO)
// ============================================================

const AD_5: HiggsfieldAd = {
  id: 'marli_ad_05_futuro',
  title: 'Los psicólogos del futuro ya usan IA',
  strategy: 'FOMO + autoridad + urgencia. Los primeros en adoptar IA ganan ventaja competitiva real. Apela a la identidad del psicólogo progresista que no quiere quedarse atrás.',
  targetAudience: 'Psicólogos ambiciosos, early adopters, 25-38 años',
  painPoint: 'Miedo a quedarse obsoleto, competencia con consultas más modernas',
  hook: {
    visual: 'Visión del futuro — consulta ultra moderna, psicóloga radiante, tecnología invisible',
    text: 'Los psicólogos del futuro ya están aquí. ¿Tú dónde estás?',
    duration: '3 segundos',
  },
  scenes: [
    {
      order: 1,
      duration: '3s',
      description: 'HOOK ASPIRACIONAL: Consulta del futuro — minimalista, luminosa, tecnología integrada de forma invisible. Psicóloga entra con energía y propósito.',
      higgsfieldPrompt: 'Futuristic but warm psychology consultation office — clean minimalist design, large windows, smart technology seamlessly integrated. Confident young female psychologist walks in with energy and purpose, sits at beautiful organized desk. Everything feels premium and modern. Holographic-style appointment display on wall. Golden hour light flooding in. Cinematic wide establishing shot.',
      motionStyle: 'epic_reveal',
      textOverlay: 'La consulta del futuro. Disponible hoy.',
    },
    {
      order: 2,
      duration: '4s',
      description: 'Visualización del sistema IA — datos fluyendo, MARLI coordinando todo en segundo plano, la psicóloga libre.',
      higgsfieldPrompt: 'Split reality visualization: MARLI red AI robot in digital space handling streams of data — appointment requests flowing in and being automatically scheduled, WhatsApp messages being answered, social media content being created, patient notes being organized. Meanwhile in foreground, psychologist sits peacefully with patient, completely focused. Beautiful holographic data visualization aesthetic. Cinematic.',
      motionStyle: 'data_visualization_cinematic',
      textOverlay: 'IA trabajando → Tú enfocada → Pacientes felices',
    },
    {
      order: 3,
      duration: '4s',
      description: 'Estadística impactante: el crecimiento de IA en salud mental. Psicólogos temprano en el juego ganan.',
      higgsfieldPrompt: 'Confident psychologist looking at camera, then at impressive growth statistics floating on a transparent screen beside her. Numbers show mental health + AI market growth. She nods knowingly. Behind her, a calendar filling up with appointments automatically. Professional, slightly futuristic aesthetic. Cinematic medium shot.',
      motionStyle: 'authority_statement',
      textOverlay: '73% de psicólogos que usan IA\nreportan más tiempo con pacientes',
    },
    {
      order: 4,
      duration: '4s',
      description: 'CTA urgente — MARLI robot + psicóloga mirando a cámara juntos. "Solo quedan X demos esta semana."',
      higgsfieldPrompt: 'Dynamic duo shot: Professional psychologist and MARLI red humanoid robot standing side by side, both facing camera. Psychologist smiling confidently, robot with happy face screen. Clean, modern background with Marli Agency branding. Both look friendly, approachable, powerful. Cinematic portrait composition. Sense of partnership and strength.',
      motionStyle: 'powerful_closing',
      textOverlay: 'Marli Agency\nSolo 10 demos disponibles esta semana\n👇 Reserva la tuya',
    },
  ],
  higgsfield: {
    style: 'cinematic_futuristic_warm',
    aspectRatio: '9:16',
    motionPreset: 'epic_aspirational',
    colorGrading: 'premium_cinematic',
    negativePrompt: 'dystopian, cold, clinical, sterile, scary tech, low quality, blurry, inconsistent',
  },
  copy: {
    hook: 'Los psicólogos del futuro ya usan IA. ¿Tú cuándo? 🚀',
    body: 'No es ciencia ficción. Es 2025.\n\nEl 73% de los psicólogos que implementaron IA el año pasado reportan:\n\n🚀 Más tiempo con pacientes\n💰 Mayores ingresos\n🧘 Menos estrés profesional\n📈 Consultas más rentables\n\nLos que esperen, perderán terreno.\n\nMarli Agency implementa IA en tu consulta en 7 días. Sin código. Sin complicaciones.\n\nQuedan 10 demos disponibles esta semana.',
    cta: '⚡ Reserva tu demo antes de que se llene',
    hashtags: ['#psicologia', '#futuro', '#IA', '#psicologos', '#innovacion', '#salud_mental', '#marliagency', '#tecnologia', '#consultaprivada', '#2025'],
    instagramCaption: 'La IA no va a reemplazar a los psicólogos.\n\nPero los psicólogos que usan IA sí van a reemplazar a los que no. 🤖\n\nEso no lo digo yo. Lo dicen los números:\n\n📊 73% de psicólogos con IA reportan más tiempo terapéutico\n📊 40% más capacidad de atención sin más horas\n📊 Retención de pacientes significativamente mayor\n\nMarli Agency lleva la IA a tu consulta en 7 días.\n\nSin código. Sin complejidad técnica. Solo resultados.\n\n¿Tienes 30 min para una demo? (link en bio) 👇',
    metaAdHeadline: '¿Tu consulta está lista para el futuro?',
    metaAdPrimaryText: 'Los psicólogos que adoptan IA ahora están construyendo ventaja competitiva real.\n\n73% reportan más tiempo con pacientes.\n40% incremento en capacidad.\n\nMarli Agency implementa IA en tu consulta en 7 días:\n• Agenda inteligente\n• Comunicación automatizada\n• Marketing con IA\n• Análisis y reportes\n\nQuedan 10 spots disponibles esta semana.',
    metaAdDescription: 'Implementación en 7 días. Solo 10 spots disponibles.',
  },
  cta: 'Reserva tu spot → marliagency.com',
  kpi: ['CTR objetivo: 5-7%', 'CPL objetivo: $8-15 USD', 'Duración: 15 segundos total', 'FOMO + urgencia = alta conversión'],
};

// ============================================================
// EXPORT — All Ads Collection
// ============================================================

export const MARLI_AGENCY_ADS: HiggsfieldAd[] = [AD_1, AD_2, AD_3, AD_4, AD_5];

export function getAdById(id: string): HiggsfieldAd | undefined {
  return MARLI_AGENCY_ADS.find(ad => ad.id === id);
}

export function getAllHiggsfieldPrompts(): string {
  return MARLI_AGENCY_ADS.flatMap(ad =>
    ad.scenes.map(scene => ({
      adId: ad.id,
      sceneOrder: scene.order,
      prompt: scene.higgsfieldPrompt,
      motionStyle: scene.motionStyle,
    }))
  ).map(p =>
    `[${p.adId} — Escena ${p.sceneOrder}]\nMotion: ${p.motionStyle}\n${p.prompt}`
  ).join('\n\n---\n\n');
}
