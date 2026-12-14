import { today } from '../utils';

export const CARDIO_TYPES = [
  'Corrida',
  'Caminhada',
  'Esteira inclinada',
  'Bicicleta',
  'Elíptico',
  'Remo',
  'HIIT',
  'Natação',
  'Escada',
  'Outro',
];

export const CARDIO_INTENSITIES = [
  { value: 'leve', label: 'Leve' },
  { value: 'moderada', label: 'Moderada' },
  { value: 'alta', label: 'Alta' },
];

export const emptyCardio = () => ({
  type: 'Corrida',
  date: today(),
  duration: '',
  distance: '',
  calories: '',
  intensity: 'moderada',
  notes: '',
});

export const normalizeCardio = (c) => ({
  ...c,
  duration: Number(c.duration),
  distance: c.distance === '' ? null : Number(c.distance),
  calories: c.calories === '' ? null : Number(c.calories),
  notes: (c.notes || '').trim(),
});
