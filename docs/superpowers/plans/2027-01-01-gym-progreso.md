# Mi Gym Implementation Plan

**Goal:** App web instalable para registrar el gym, con cuentas y progreso.
**Architecture:** Módulos ES estáticos. `store.js` guarda en localStorage y marca pendientes; `sync.js` los sube a Supabase; las vistas solo hablan con el store.
**Tech Stack:** JS/CSS sin build, supabase-js incluido en `vendor/`, `node --test`, PGlite, Playwright.
**Spec:** `docs/superpowers/specs/2027-01-01-gym-progreso-design.md`

## Review Focus
- Coma decimal ("22,5") y unidades lb: el valor vuelve igual.
- Abrir sin conexión con la sesión caducada: la app abre con los datos.
- Un cambio hecho mientras se sube otro: no se pierde.
- Dos personas en el mismo móvil: nunca ven datos ajenos.
- Más de 1000 registros: se descargan todos.

## Tasks
- [x] 1. `js/logic.js`: fechas, números, récords, series, rachas. Test: `tests/logic.test.js`
- [x] 2. `js/store.js`, `js/sync.js`: `put/remove/get/list/merge`, subida y descarga. Test: `tests/store.test.js`
- [x] 3. `supabase/schema.sql`: tabla y permisos por fila. Test: `tests/schema.test.js`
- [x] 4. Vistas, gráficos, acceso y estilos. Test: `tests/e2e.test.js`
- [x] 5. `sw.js`, manifiesto, iconos, README. Test: recarga sin conexión en e2e
