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

## Configuración de Supabase (Fase 2)

Sigue estos pasos en orden. Necesitas una cuenta en [supabase.com](https://supabase.com).

### 1. Crear el proyecto

1. En el dashboard, pulsa **New project**.
2. Elige un nombre (por ejemplo `roomies-granada-dev`), una contraseña de base de datos
   (guárdala en un gestor de contraseñas) y la región más cercana (por ejemplo `West EU (Ireland)`).
3. Espera a que termine el aprovisionamiento.

### 2. Copiar las claves en `.env.local`

1. Ve a **Project Settings → API**.
2. Copia **Project URL** y la clave **anon public**.
3. En la raíz del proyecto:

   ```bash
   cp .env.example .env.local
   ```

4. Rellena `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   `NEXT_PUBLIC_SITE_URL` ya viene como `http://localhost:3000`.

> La clave **service_role** no se usa en la Fase 2. No la pegues en ningún fichero del proyecto
> ni la compartas.

### 3. Activar el registro por email

1. Ve a **Authentication → Sign In / Providers → Email**.
2. Activa **Enable Email provider**.
3. **Desactiva Confirm email** de momento, para poder crear cuentas sin confirmar el correo
   (modo de desarrollo). Así el registro entra directamente en la app.
   > Antes de abrir el piloto a estudiantes, **vuelve a activarlo** para que cada cuenta
   > confirme su correo universitario.
4. En **Minimum password length**, pon `8`.
5. Guarda los cambios.

### 4. Configurar el SMTP (envío de emails)

Supabase incluye un servicio de email de prueba, pero tiene un límite muy bajo de envíos por hora
y los emails pueden acabar en spam. Para desarrollo y el piloto, usa un SMTP propio.

1. Ve a **Authentication → Emails → SMTP Settings**
   (en algunas versiones del dashboard: **Project Settings → Authentication → SMTP Settings**).
2. Activa **Enable Custom SMTP**.
3. Rellena los campos:

   | Campo        | Valor                                                                                                            |
   | ------------ | ---------------------------------------------------------------------------------------------------------------- |
   | Sender email | Dirección desde la que se envían los emails, de un dominio que controles (por ejemplo `no-reply@tu-dominio.com`) |
   | Sender name  | `Roomies Granada`                                                                                                |
   | Host         | Host de tu proveedor SMTP                                                                                        |
   | Port number  | `465` (SSL) o `587` (STARTTLS), según el proveedor                                                               |
   | Username     | Usuario SMTP que te da el proveedor                                                                              |
   | Password     | Contraseña o API key SMTP del proveedor                                                                          |

4. Pulsa **Save**.

**Proveedores habituales:**

- **Resend**: host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña = tu API key.
  Hay que verificar antes el dominio del remitente en el panel de Resend.
- **Brevo, Mailgun o SendGrid**: usan el mismo esquema. Copia host, puerto y credenciales de su panel
  de SMTP.
- **Gmail**: no lo recomendamos para producción. Si lo usas en pruebas, necesitas una contraseña de
  aplicación y tiene límites bajos de envío.

**Comprobar que funciona:** registra una cuenta de prueba con un correo universitario. Debe llegar
el email de confirmación con remitente _Roomies Granada_. Si no llega, revisa la pestaña
**Logs → Auth** del dashboard.

### 5. Configurar las URLs de redirección

Los enlaces de confirmación y de recuperación de contraseña redirigen a tu app. Supabase solo
permite las URLs que estén en la lista blanca.

1. Ve a **Authentication → URL Configuration**.
2. En **Site URL** pon:

   ```
   http://localhost:3000
   ```

3. En **Redirect URLs**, añade esta entrada y pulsa **Save**:

   ```
   http://localhost:3000/**
   ```

   El `**` permite cualquier ruta bajo `localhost:3000`, incluido el callback `/es/auth/callback`.

4. Cuando despliegues en producción, añade también tu dominio, por ejemplo:

   ```
   https://tu-dominio.com/**
   ```

   y cambia el **Site URL** a esa dirección. No dejes `localhost` en producción.

### 6. Comprobar el flujo completo

1. `npm run dev` y abre `http://localhost:3000`.
2. Registro: crea una cuenta con un correo universitario, confirma desde el email y comprueba que
   llegas a `/es/app`.
3. Recuperación: en `/es/forgot-password` pide un enlace, ábrelo y define una contraseña nueva.
4. Si algo falla, revisa **Logs → Auth** en Supabase y la consola del terminal.

## Dominios de correo permitidos

Solo se aceptan los dominios definidos en `src/features/auth/university-email.ts`
(actualmente `ugr.es` y `correo.ugr.es`, pendientes de confirmar con la UGR).

> **Nota de seguridad:** la validación de dominio se hace en el servidor (server actions).
> Una petición directa a la API de Supabase podría saltársela. Se cerrará con un hook
> de Supabase que valide el correo antes de crear la cuenta (pendiente).
