# RoomieMatch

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
   | Sender name  | `RoomieMatch`                                                                                                    |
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
el email de confirmación con remitente _RoomieMatch_. Si no llega, revisa la pestaña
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

## Usuarios de prueba

El script `scripts/seed-test-users.mjs` crea usuarios con perfil completo y foto para probar
el feed y los matches. Son cuentas de desarrollo: no las uses en el piloto real.

```bash
node scripts/seed-test-users.mjs 20   # crea 20 usuarios (prueba.seed01@ugr.es … prueba.seed20@ugr.es)
```

- Contraseña: la definida en el script (`RoomiesTest-2026!`).
- Las fotos son degradados generados por código, no personas reales.
- Se pueden ejecutar varias veces: las cuentas existentes se reutilizan.

**Borrar los usuarios de prueba.** En **SQL Editor**:

```sql
delete from auth.users where email like 'prueba.seed%@ugr.es';
```

Esto borra también sus perfiles, swipes y matches (por las restricciones de clave ajena).
Sus fotos quedan en el bucket `profile-photos`; bórralas desde **Storage** si quieres dejar el
proyecto limpio.

## Panel de administración

La revisión de reportes está en `/es/admin`. Solo ven la página los administradores; para los
demás responde 404.

**Dar acceso a alguien.** En **Authentication → Users** copia el UID de la cuenta y ejecuta en
**SQL Editor**:

```sql
insert into public.admins (user_id) values ('<UID-copiado>');
```

**Quitar el acceso:**

```sql
delete from public.admins where user_id = '<UID>';
```

En el panel puedes **retirar una foto** (la borra del bucket y la persona tendrá que subir otra
para volver a la app) o **descartar los reportes** abiertos contra una persona.

## Propietarios y pisos

Al registrarse, cada persona elige **Estudiante** o **Propietario**. El rol se guarda en los metadatos de la cuenta
(`user_metadata.role`) y lo comprueban las políticas de la base de datos con `public.is_owner()`.

- **Estudiante**: ve el feed de compañeros y la sección **Pisos** con los pisos publicados. La dirección exacta no se muestra.
- **Propietario**: en **Mis pisos** publica un piso en 5 pasos (ubicación y precio, habitaciones y baños, zonas comunes,
  condiciones y fotos). Publicar exige completar todos los pasos y al menos una foto.

Para crear un propietario de prueba, regístrate en la app eligiendo **Propietario**, o crea el usuario en
**Authentication → Users** con el metadato `{"role": "owner"}`.

Migración: `supabase/migrations/20261215000000_listings.sql` (ejecutar después de `…000700_admin_metrics.sql`).
