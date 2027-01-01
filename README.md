# Mi Gym

App para registrar los días que vas al gym, tus ejercicios y tu progreso. Se instala en Android y iPhone desde un enlace, y cada persona entra con su propia cuenta.

## Publicarla

### 1. Crear la base de datos (Supabase, gratis)
1. Crea una cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo. Elige la región más cercana.
2. Abre **SQL Editor**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**.
3. En **Authentication**, abre las opciones del proveedor **Email** y desactiva **Confirm email**. El correo incluido en Supabase solo llega a tu propio equipo, así que tus amigos no podrían confirmar su cuenta.

### 2. Conectar la app
En la configuración del proyecto, busca **API Keys** y copia la URL del proyecto y la clave **publishable** (o **anon**). Pégalas en [`js/config.js`](js/config.js):

```js
export const SUPABASE_URL = 'https://tu-proyecto.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_...';
```

Estas dos se pueden publicar: la privacidad la imponen los permisos de `schema.sql`. **Nunca** pongas aquí la clave `secret` o `service_role`.

### 3. Publicar (GitHub Pages, gratis)
1. Sube esta carpeta a un repositorio **público** de GitHub.
2. En el repositorio: **Settings > Pages > Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En unos minutos tendrás el enlace: `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.
4. En Supabase, **Authentication > URL Configuration**, pon ese enlace como **Site URL**.

### 4. Instalarla y compartirla
Envía el enlace. En Android (Chrome): menú > **Instalar app**. En iPhone (Safari): **Compartir > Añadir a pantalla de inicio**.

## Conviene saber
- **Contraseñas olvidadas:** para que «Olvidé mi contraseña» funcione con tus amigos, configura un servicio de correo propio (SMTP) en Supabase. [Guía](https://supabase.com/docs/guides/auth/auth-smtp).
- **Pausa por inactividad:** Supabase pausa los proyectos gratuitos con muy poca actividad durante una semana. Los datos se conservan y se reactiva desde su panel. [Detalles](https://supabase.com/kb/faqs/platform/free-project-pausing).
- **Quién ve qué:** entre usuarios nadie ve datos ajenos. Como dueño del proyecto, tú sí puedes verlos en el panel de Supabase; díselo a quien invites.
- **Registro abierto:** cualquiera con el enlace puede crear una cuenta. Puedes cerrar el registro en Supabase, **Authentication**.

## Probarla en tu ordenador
Con `js/config.js` vacío funciona en modo prueba, solo en ese dispositivo:

```bash
npm start
```

Abre `http://localhost:8080`.

## Pruebas

```bash
npm install
npm test
```

`npm run test:e2e` prueba la app en un navegador y requiere Playwright instalado aparte.
