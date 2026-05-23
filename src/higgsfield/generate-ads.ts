/**
 * MARLI AGENCY — Ad Generator
 * Generates all deliverables for the 5 Higgsfield ad campaigns
 */

import * as fs from 'fs';
import * as path from 'path';
import { MARLI_AGENCY_ADS, MARLI_BRAND, type HiggsfieldAd } from './marli-agency-ads';

const OUTPUT_DIR = path.join(process.cwd(), 'output', 'higgsfield-ads');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function generateHiggsfieldPromptDoc(ad: HiggsfieldAd): string {
  const scenes = ad.scenes.map(scene => `
### 🎬 Escena ${scene.order} — ${scene.duration}
**Descripción:** ${scene.description}

**Motion Style:** \`${scene.motionStyle}\`

**Prompt para Higgsfield (copiar exacto):**
\`\`\`
${scene.higgsfieldPrompt}
\`\`\`

${scene.textOverlay ? `**Texto superpuesto:** ${scene.textOverlay}` : ''}
`).join('\n');

  return `# 🎬 ${ad.title}
**ID:** \`${ad.id}\`

---

## 📋 Estrategia
${ad.strategy}

## 🎯 Audiencia Objetivo
${ad.targetAudience}

## 😰 Pain Point Principal
${ad.painPoint}

## 🪝 Hook (primeros 3 segundos)
- **Visual:** ${ad.hook.visual}
- **Texto:** "${ad.hook.text}"
- **Duración:** ${ad.hook.duration}

---

## 🎥 Escenas para Higgsfield

**Configuración Global:**
- **Style:** ${ad.higgsfield.style}
- **Aspect Ratio:** ${ad.higgsfield.aspectRatio}
- **Motion Preset:** ${ad.higgsfield.motionPreset}
- **Color Grading:** ${ad.higgsfield.colorGrading}
- **Negative Prompt:** ${ad.higgsfield.negativePrompt}
${ad.higgsfield.referenceImage ? `- **Reference Image:** ${ad.higgsfield.referenceImage}` : ''}
${scenes}

---

## 📝 Copy por Plataforma

### Hook Universal
> ${ad.copy.hook}

### Body (Caption)
${ad.copy.body}

### CTA
> ${ad.copy.cta}

### Hashtags
${ad.copy.hashtags.map(h => h).join(' ')}

### Instagram Caption (completa)
---
${ad.copy.instagramCaption}
---

### Meta Ads
**Headline:** ${ad.copy.metaAdHeadline}

**Primary Text:**
${ad.copy.metaAdPrimaryText}

**Description:** ${ad.copy.metaAdDescription}

---

## 📊 KPIs Objetivo
${ad.kpi.map(k => `- ${k}`).join('\n')}

## 🔗 CTA Final
${ad.cta}
`;
}

function generateMasterGuide(): string {
  const adSummaries = MARLI_AGENCY_ADS.map((ad, i) => `
### Anuncio ${i + 1}: ${ad.title}
- **ID:** \`${ad.id}\`
- **Estrategia:** ${ad.strategy.split('.')[0]}
- **Audiencia:** ${ad.targetAudience}
- **KPI Principal:** ${ad.kpi[0]}
`).join('\n');

  return `# 🤖 MARLI AGENCY — Sistema de Anuncios Higgsfield
> Generado: ${new Date().toISOString().split('T')[0]}

## 🎯 Resumen Ejecutivo

**Cliente:** Marli Agency
**Producto:** Agencia de IA para psicólogos
**Plataforma de Producción:** Higgsfield.ai
**Total de Anuncios:** 5
**Formatos:** 9:16 (TikTok/Reels), 1:1 (Feed), 16:9 (Meta Ads)

---

## 🏷️ Identidad de Marca

| Elemento | Valor |
|---|---|
| Nombre | ${MARLI_BRAND.name} |
| Tagline | ${MARLI_BRAND.tagline} |
| Color Principal | ${MARLI_BRAND.colors.primary} (Rojo MARLI) |
| Color Secundario | ${MARLI_BRAND.colors.secondary} |
| Acento | ${MARLI_BRAND.colors.accent} |
| Mascota | Robot MARLI (rojo brillante, cara emoji sonriente) |

---

## 🎬 Los 5 Anuncios
${adSummaries}

---

## 📐 Cómo Usar Higgsfield

### Paso 1: Configura tu cuenta
1. Ve a [higgsfield.ai](https://higgsfield.ai)
2. Crea tu cuenta y selecciona el plan
3. Ve a **"Create Video"**

### Paso 2: Para cada escena
1. Selecciona **"Text to Video"** o **"Image to Video"**
2. Pega el prompt de cada escena en el campo correspondiente
3. Configura:
   - **Aspect Ratio:** Según el config del anuncio (9:16 para TikTok/Reels)
   - **Duration:** Según la escena (3-5 segundos)
   - **Motion Style:** Busca el preset más cercano al indicado
4. Genera y descarga

### Paso 3: Para el robot MARLI (Ad #3)
1. Usa la imagen del robot MARLI como **reference image**
2. Selecciona **"Image to Video"**
3. Pega el prompt correspondiente
4. Higgsfield mantendrá la consistencia visual del personaje

### Paso 4: Ensamblaje
1. Descarga todos los clips de cada anuncio
2. Usa el editor integrado de Higgsfield o exporta a edición externa
3. Añade los textos superpuestos indicados
4. Aplica el color grading especificado
5. Agrega música de fondo (chill/motivational, -14 LUFS)

### Paso 5: Formato final
- **TikTok/Reels:** 1080×1920, H.264, máx 60 segundos
- **Instagram Feed:** 1080×1080, H.264
- **Meta Ads:** 1920×1080, H.264

---

## 🎯 Estrategia de Lanzamiento

### Semana 1: Test
- Lanza Ad #1 (Pain Point) y Ad #3 (Robot MARLI)
- Presupuesto: $10-20/día por anuncio
- Audiencia: Psicólogos 28-45, Latam

### Semana 2: Optimización
- Analiza CTR y CPL
- Escala el ganador con +50% presupuesto
- Lanza Ad #2 (Transformación)

### Semana 3: Full Funnel
- Top Funnel: Ad #3 (viral, awareness)
- Mid Funnel: Ad #1 y #2 (consideration)
- Bottom Funnel: Ad #4 (social proof) y #5 (urgency)

### Segmentación Meta Ads Recomendada
\`\`\`
Intereses: Psicología, Psicoterapia, Salud Mental
Comportamientos: Pequeños negocios, Profesionales independientes
Ocupación: Psicólogo, Terapeuta
Edad: 28-45 años
Geo: México, Colombia, Argentina, España
Idioma: Español
\`\`\`

---

## 📊 Dashboard de KPIs

| Anuncio | Estrategia | CTR Obj. | CPL Obj. |
|---|---|---|---|
| #1 Pain Point | PAS | 4-6% | $8-15 |
| #2 Transformación | Before/After | 5-8% | $10-18 |
| #3 Robot MARLI | Character | 6-10% | $6-12 |
| #4 Prueba Social | Testimonial | 3-5% | $12-20 |
| #5 Futuro/FOMO | Urgency | 5-7% | $8-15 |

---

## 🎨 Paleta para Overlays de Texto

\`\`\`css
--marli-red:    #C41E3A;
--marli-dark:   #1A1A2E;
--marli-pink:   #E8B4B8;
--marli-white:  #FFFFFF;
--gradient:     linear-gradient(135deg, #C41E3A, #8B0000);

/* Tipografía recomendada */
font-family: 'Inter Tight', sans-serif;
font-weight: 700-900;
letter-spacing: -0.03em;
\`\`\`

---

*Marli Agency — IA para Psicólogos | marliagency.com*
`;
}

function generateInstagramPack(ad: HiggsfieldAd): string {
  return `# Instagram Pack — ${ad.title}

## Caption Lista para Publicar
${ad.copy.instagramCaption}

## Hashtags (30 máx.)
${ad.copy.hashtags.join(' ')}

## Stories / Reels Texto
Hook: ${ad.copy.hook}
CTA: ${ad.copy.cta}
`;
}

function generateMetaAdsPack(ad: HiggsfieldAd): string {
  return `# Meta Ads Copy — ${ad.title}

## Headline (40 chars máx.)
${ad.copy.metaAdHeadline}

## Primary Text (125 chars recomendado)
${ad.copy.metaAdPrimaryText}

## Description
${ad.copy.metaAdDescription}

## CTA Button
Más información / Reservar / Enviar mensaje

## Notas de Segmentación
- Edad: 28-45 años
- Género: Todos (predominio femenino en psicología)
- Intereses: Psicología, Salud Mental, Pequeños Negocios
- Geo: México, Colombia, Argentina, España
- Comportamientos: Dueños de pequeños negocios
`;
}

export function generateAllAds(): void {
  ensureDir(OUTPUT_DIR);

  // Generate individual ad files
  for (const ad of MARLI_AGENCY_ADS) {
    const adDir = path.join(OUTPUT_DIR, ad.id);
    ensureDir(adDir);

    // Main Higgsfield prompt doc
    fs.writeFileSync(
      path.join(adDir, 'higgsfield_prompts.md'),
      generateHiggsfieldPromptDoc(ad)
    );

    // Instagram pack
    fs.writeFileSync(
      path.join(adDir, 'instagram_copy.md'),
      generateInstagramPack(ad)
    );

    // Meta Ads pack
    fs.writeFileSync(
      path.join(adDir, 'meta_ads_copy.md'),
      generateMetaAdsPack(ad)
    );

    // JSON data for programmatic use
    fs.writeFileSync(
      path.join(adDir, 'ad_data.json'),
      JSON.stringify(ad, null, 2)
    );

    console.log(`✅ Generated: ${ad.id}`);
  }

  // Generate master guide
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'MASTER_GUIDE.md'),
    generateMasterGuide()
  );

  // Generate all prompts in one file for quick reference
  const allPrompts = MARLI_AGENCY_ADS.map(ad =>
    `## ${ad.title}\n\n` +
    ad.scenes.map(s =>
      `### Escena ${s.order} (${s.duration}) — ${s.motionStyle}\n\`\`\`\n${s.higgsfieldPrompt}\n\`\`\`\n`
    ).join('\n')
  ).join('\n\n---\n\n');

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'ALL_HIGGSFIELD_PROMPTS.md'),
    `# Todos los Prompts Higgsfield — Marli Agency\n\n${allPrompts}`
  );

  // Generate full copy sheet
  const copySheet = MARLI_AGENCY_ADS.map(ad => `
## Anuncio ${MARLI_AGENCY_ADS.indexOf(ad) + 1}: ${ad.title}

**Hook:** ${ad.copy.hook}

**Body:**
${ad.copy.body}

**CTA:** ${ad.copy.cta}

**Hashtags:** ${ad.copy.hashtags.join(' ')}

---
`).join('\n');

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'COPY_SHEET.md'),
    `# Copy Sheet Completo — Marli Agency Ads\n\n${copySheet}`
  );

  console.log(`\n🎉 All files generated in: ${OUTPUT_DIR}`);
  console.log('📁 Files created:');
  console.log('   - MASTER_GUIDE.md');
  console.log('   - ALL_HIGGSFIELD_PROMPTS.md');
  console.log('   - COPY_SHEET.md');
  MARLI_AGENCY_ADS.forEach(ad => {
    console.log(`   - ${ad.id}/`);
    console.log(`     ├── higgsfield_prompts.md`);
    console.log(`     ├── instagram_copy.md`);
    console.log(`     ├── meta_ads_copy.md`);
    console.log(`     └── ad_data.json`);
  });
}

// Run if called directly
generateAllAds();
