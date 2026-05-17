# QYRO Production Progress

> Sistema inicializado. Ejecuta `npm run produce` para comenzar la primera producción.

## Prerequisitos

- [ ] Copiar `.env.template` → `.env` y añadir las API keys
- [ ] Colocar el logo en `assets/logo/qyro_logo.png`
- [ ] Verificar que ffmpeg está instalado (`ffmpeg -version`)
- [ ] Ejecutar `npm run setup` para instalar Playwright Chromium

## Módulos disponibles

| Comando | Módulo | Descripción |
|---------|--------|-------------|
| `npm run produce` | Pipeline completo | Ejecuta todos los módulos en orden |
| `npm run copy` | Copy | Solo genera copy con Claude |
| `npm run prompts` | Prompts | Solo genera prompts de lifestyle |
| `npm run branding` | Branding | Solo genera imágenes de marca |
| `npm run record` | Recorder | Solo graba la app con Playwright |
| `npm run typecheck` | TypeScript | Verifica tipos sin compilar |

## Próximos pasos

1. Configurar `.env` con las API keys
2. Ejecutar `npm run produce`
3. Revisar `/output/` con los assets generados
4. Usar los prompts de `/output/prompts/qyro_lifestyle_prompts.md` en Kling/Runway
