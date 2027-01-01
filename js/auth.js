// Acceso con Supabase. Sin configurar, client es null y la app va en modo prueba.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { h, toast } from './ui.js';

export const client = SUPABASE_URL && SUPABASE_KEY
  ? globalThis.supabase.createClient(SUPABASE_URL.trim().replace(/\/(rest\/v1\/?)?$/, ''), SUPABASE_KEY.trim(), { auth: { flowType: 'implicit' } })
  : null;

const MESSAGES = {
  invalid_credentials: 'El correo o la contraseña no coinciden.',
  user_already_exists: 'Ese correo ya tiene cuenta. Entra con tu contraseña.',
  email_exists: 'Ese correo ya tiene cuenta. Entra con tu contraseña.',
  weak_password: 'Esa contraseña es fácil de adivinar. Prueba una más larga.',
  same_password: 'La contraseña nueva debe ser distinta de la actual.',
  email_not_confirmed: 'Falta confirmar tu correo. Busca el mensaje en tu bandeja de entrada.',
  email_address_invalid: 'Ese correo no es válido. Revísalo.',
  email_address_not_authorized: 'Esta app aún no puede enviar correos. Avisa a quien te la compartió.',
  over_email_send_rate_limit: 'Se han enviado demasiados correos. Espera una hora.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
  signup_disabled: 'El registro está cerrado en este momento.',
};
export const explain = (e) => MESSAGES[e?.code] ||
  (e?.name === 'AuthRetryableFetchError' || navigator.onLine === false ? 'No hay conexión. Inténtalo de nuevo cuando tengas señal.' : 'No se pudo completar. Inténtalo de nuevo.');

const here = () => location.origin + location.pathname;

export function loginView() {
  let mode = 'in';
  const box = h('div', { class: 'login' });
  function draw(keep = '') {
    const email = h('input', { id: 'email', type: 'email', autocomplete: 'email', required: true, value: keep });
    const pass = h('input', { id: 'pass', type: 'password', autocomplete: mode === 'up' ? 'new-password' : 'current-password', required: true, minlength: mode === 'up' ? 8 : null });
    const note = h('p', { class: 'note', role: 'alert' });
    const texts = { in: ['Entra en tu cuenta', 'Entrar'], up: ['Crea tu cuenta', 'Crear cuenta'], reset: ['Recupera tu contraseña', 'Enviar enlace'] }[mode];
    const submit = h('button', { class: 'btn primary wide' }, texts[1]);
    const to = (m, t) => h('button', { type: 'button', class: 'link', onclick: () => { mode = m; draw(email.value); } }, t);
    box.replaceChildren(h('p', { class: 'brand' }, 'Mi Gym'), h('h1', {}, texts[0]),
      h('form', { class: 'stack', onsubmit: async (e) => {
        e.preventDefault();
        submit.disabled = true; note.textContent = '';
        const cred = { email: email.value.trim(), password: pass.value };
        try {
          const { data, error } = mode === 'reset' ? await client.auth.resetPasswordForEmail(cred.email, { redirectTo: here() })
            : mode === 'up' ? await client.auth.signUp({ ...cred, options: { emailRedirectTo: here() } })
              : await client.auth.signInWithPassword(cred);
          if (error) note.textContent = explain(error);
          else if (mode === 'reset') note.textContent = 'Si ese correo tiene cuenta, recibirás un enlace para cambiar la contraseña.';
          else if (mode === 'up' && !data.session) note.textContent = 'Te enviamos un correo. Ábrelo para confirmar tu cuenta.';
        } catch (err) { note.textContent = explain(err); }
        submit.disabled = false;
      } },
        h('label', { for: 'email' }, 'Correo'), email,
        mode !== 'reset' && [h('label', { for: 'pass' }, mode === 'up' ? 'Contraseña (8 caracteres o más)' : 'Contraseña'), pass],
        note, submit),
      h('div', { class: 'stack' }, mode === 'in' ? [to('up', 'Crear una cuenta'), to('reset', 'Olvidé mi contraseña')] : to('in', 'Ya tengo cuenta')));
  }
  draw();
  return box;
}

export function passwordForm(onDone) {
  const pass = h('input', { id: 'newpass', type: 'password', autocomplete: 'new-password', minlength: 8, required: true });
  const button = h('button', { class: 'btn primary' }, 'Cambiar contraseña');
  return h('form', { class: 'stack', onsubmit: async (e) => {
    e.preventDefault(); button.disabled = true;
    try {
      const { error } = await client.auth.updateUser({ password: pass.value });
      if (error) toast(explain(error)); else { pass.value = ''; toast('Contraseña cambiada'); onDone?.(); }
    } catch (err) { toast(explain(err)); }
    button.disabled = false;
  } }, h('label', { for: 'newpass' }, 'Contraseña nueva (8 caracteres o más)'), pass, button);
}
