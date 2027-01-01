# Mi Gym: diseño

**Para qué:** registrar asistencia y ejercicios del gym desde el móvil, ver el progreso en gráficos y compartir la app para que cada persona la use con su cuenta.

**Aprobado por el usuario:** app web instalable, en español, cuentas con correo y contraseña, GitHub Pages + Supabase.

## Qué hace
- **Hoy:** asistencia; series con peso y repeticiones; muestra la última vez. Registrar una serie cuenta como asistir.
- **Rutinas:** ejercicios por día de la semana, con series y repeticiones objetivo; lista incluida más ejercicios propios.
- **Calendario:** días asistidos y total del mes. Tocar un día permite corregirlo.
- **Progreso:** peso por ejercicio, asistencia por semana, récords.
- **Ajustes:** kg/lb, contraseña, instalar, cerrar sesión.
- **Sin conexión:** todo se guarda primero en el móvil y se sube al recuperar la señal.
- **Privacidad:** cada persona solo lee y escribe sus filas; lo impone la base de datos.

## Enfoques considerados
1. **Web instalable + Supabase (elegido):** un enlace sirve para Android y iPhone, sin tiendas ni coste.
2. **Sin cuentas, datos en el móvil:** más simple, pero se pierde el progreso con el móvil. Descartado por el usuario.
3. **App nativa:** exige tiendas, cuotas y revisión; dificulta compartirla.

## Decisiones propias
- JavaScript sin compilación: los archivos del repositorio son los que se publican.
- Una tabla `records` (usuario, tipo, id, datos); gana el cambio más reciente.
- Pesos guardados en kg; la unidad solo cambia cómo se muestran.
- Ejercicios sin peso muestran repeticiones; cardio, minutos; plancha, segundos.
- Sin configurar Supabase, la app funciona en "modo prueba" solo en ese dispositivo.
- Registro sin confirmar correo: el correo incluido en Supabase solo llega al equipo del proyecto.

## Fuera de alcance
Ver el progreso de otros, tiendas de apps, entrenadores, notificaciones.
