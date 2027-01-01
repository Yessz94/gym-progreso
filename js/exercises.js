// Lista incluida. measure: 'reps' (por defecto), 'min' o 'seg'.
const G = {
  Pecho: ['Press de banca', 'Press inclinado', 'Press con mancuernas', 'Aperturas', 'Cruce de poleas', 'Flexiones', 'Fondos'],
  Espalda: ['Peso muerto', 'Dominadas', 'Jalón al pecho', 'Remo con barra', 'Remo con mancuerna', 'Remo en polea'],
  Piernas: ['Sentadilla', 'Prensa', 'Zancadas', 'Peso muerto rumano', 'Extensión de cuádriceps', 'Curl femoral', 'Hip thrust', 'Elevación de gemelos'],
  Hombros: ['Press militar', 'Press Arnold', 'Elevaciones laterales', 'Elevaciones frontales', 'Pájaros', 'Face pull'],
  Brazos: ['Curl de bíceps', 'Curl martillo', 'Curl predicador', 'Extensión de tríceps en polea', 'Press francés', 'Fondos en banco'],
  Abdomen: ['Abdominales', 'Elevación de piernas', ['Plancha', 'seg']],
  Cardio: [['Cinta de correr', 'min'], ['Bicicleta', 'min'], ['Elíptica', 'min'], ['Remo (máquina)', 'min']],
};
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const GROUPS = Object.keys(G);
export const BUILTIN = GROUPS.flatMap((group) => G[group].map((x) => {
  const [name, measure] = Array.isArray(x) ? x : [x, 'reps'];
  return { id: slug(name), name, measure, group };
}));
export const MEASURES = { reps: 'Repeticiones', min: 'Minutos', seg: 'Segundos' };
export const SHORT = { reps: 'reps', min: 'min', seg: 'seg' };
