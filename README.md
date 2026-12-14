# Roomies Granada

App piloto para que estudiantes de Granada conozcan a futuros compañeros de piso.
Estilo "deslizar para conectar": cartas, like o pass, y match cuando hay interés mutuo.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Framer Motion (animaciones de las cartas)
- next-intl (idiomas; en la v1 solo español)
- Supabase (auth, PostgreSQL y RLS) — pendiente de la Fase 2
- Zod (validación), Vitest (tests), Prettier, ESLint

## Desarrollo

```bash
npm install
cp .env.example .env.local   # rellenar cuando exista el proyecto de Supabase
npm run dev                  # http://localhost:3000 → redirige a /es
```

| Comando             | Qué hace                 |
| ------------------- | ------------------------ |
| `npm run dev`       | Servidor de desarrollo   |
| `npm run build`     | Build de producción      |
| `npm run typecheck` | Comprobación de tipos    |
| `npm run lint`      | ESLint                   |
| `npm run test`      | Tests unitarios (Vitest) |
| `npm run format`    | Formatear con Prettier   |

## Estructura

```
messages/            Textos de la interfaz por idioma (es.json)
src/
  app/[locale]/      Rutas localizadas (/es/...)
  components/ui/     Componentes de shadcn/ui
  i18n/              Configuración de idiomas
  lib/               Utilidades compartidas
  proxy.ts           Proxy de Next.js: detección de idioma y redirecciones
```

## Idiomas

Para añadir un idioma: añadirlo en `src/i18n/routing.ts` y crear `messages/<locale>.json`
con las mismas claves que `es.json`.

## Alcance de la v1

- Solo Granada (proyecto piloto).
- Registro restringido a correos universitarios.
- Solo español.
