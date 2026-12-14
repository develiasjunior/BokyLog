import { createId, today } from '../utils';

export const emptySet = (weight = '') => ({ weight, reps: '' });

export const emptyExercise = () => ({
  id: createId(),
  name: '',
  repRange: { min: 8, max: 12 },
  notes: '',
  sets: [emptySet(), emptySet(), emptySet()],
});

export const emptyWorkout = () => ({ name: '', date: today(), templateId: null, exercises: [emptyExercise()] });

export const emptyTemplate = () => ({ name: '', exercises: [emptyExercise()] });

// Volume = carga × repetições
export const setVolume = (s) => (Number(s.weight) || 0) * (Number(s.reps) || 0);
export const exerciseVolume = (ex) => ex.sets.reduce((t, s) => t + setVolume(s), 0);
export const workoutVolume = (w) => w.exercises.reduce((t, ex) => t + exerciseVolume(ex), 0);

// 1RM estimado (fórmula de Epley)
export const estimate1RM = (weight, reps) => {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  return r === 1 ? w : Math.round(w * (1 + r / 30) * 10) / 10;
};

// Converte os textos dos inputs em números antes de salvar
export const normalizeWorkout = (w) => ({
  ...w,
  name: w.name.trim(),
  exercises: w.exercises.map((ex) => ({
    ...ex,
    name: ex.name.trim(),
    notes: (ex.notes || '').trim(),
    repRange: { min: Number(ex.repRange.min), max: Number(ex.repRange.max) },
    sets: ex.sets.map((s) => ({ weight: Number(s.weight), reps: Number(s.reps) })),
  })),
});

export const normalizeTemplate = (t) => ({
  ...t,
  name: t.name.trim(),
  exercises: t.exercises.map((ex) => ({
    ...ex,
    name: ex.name.trim(),
    notes: (ex.notes || '').trim(),
    repRange: { min: Number(ex.repRange.min), max: Number(ex.repRange.max) },
    sets: ex.sets.map((s) => ({
      weight: s.weight === '' ? '' : Number(s.weight),
      reps: s.reps === '' ? '' : Number(s.reps),
    })),
  })),
});

export const workoutFromTemplate = (tpl, suggestedWeights = {}) => ({
  name: tpl.name,
  date: today(),
  templateId: tpl.id,
  exercises: tpl.exercises.map((ex) => {
    const key = ex.name.trim().toLowerCase();
    const suggested = suggestedWeights[key];
    return {
      id: createId(),
      name: ex.name,
      repRange: { ...ex.repRange },
      notes: ex.notes || '',
      sets: ex.sets.map((s) => ({
        weight: suggested !== undefined ? String(suggested) : (s.weight === '' ? '' : String(s.weight)),
        reps: s.reps === '' ? '' : String(s.reps),
      })),
    };
  }),
});

export function getUniqueExerciseNames(workouts) {
  const map = new Map();
  workouts.forEach((w) => {
    w.exercises.forEach((ex) => {
      const clean = ex.name.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!map.has(key)) map.set(key, clean);
    });
  });
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function getExerciseHistory(workouts, exerciseName) {
  const target = exerciseName.trim().toLowerCase();
  if (!target) return [];

  return [...workouts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((w) => {
      const matches = w.exercises.filter((ex) => ex.name.trim().toLowerCase() === target);
      if (!matches.length) return [];
      const allSets = matches.flatMap((ex) => ex.sets);
      const maxWeight = Math.max(...allSets.map((s) => Number(s.weight) || 0), 0);
      const best1RM = Math.max(...allSets.map((s) => estimate1RM(s.weight, s.reps)), 0);
      const volume = matches.reduce((sum, ex) => sum + exerciseVolume(ex), 0);
      return [{
        date: w.date,
        workoutId: w.id,
        workoutName: w.name,
        sets: allSets,
        maxWeight,
        best1RM,
        volume,
        repRange: matches[0].repRange,
      }];
    });
}

export function suggestExerciseProgression(exercise, workouts) {
  const history = getExerciseHistory(workouts, exercise.name);
  if (!history.length) {
    return {
      status: 'new',
      label: 'Sem histórico',
      reason: 'Primeiro registro deste exercício. Escolha uma carga confortável para a faixa de reps.',
      suggestedWeight: null,
      lastSession: null,
    };
  }

  const last = history[history.length - 1];
  const minRep = Number(exercise.repRange?.min) || 8;
  const maxRep = Number(exercise.repRange?.max) || 12;
  const topWeight = last.maxWeight;
  const workingSets = last.sets.filter((s) => Number(s.weight) > 0);
  const allHitMax = workingSets.length > 0 && workingSets.every((s) => Number(s.reps) >= maxRep);
  const anyBelowMin = workingSets.some((s) => Number(s.reps) < minRep);

  if (allHitMax && topWeight > 0) {
    const increment = topWeight >= 40 ? 2.5 : 2;
    const nextWeight = Math.round((topWeight + increment) * 2) / 2;
    return {
      status: 'up',
      label: `Subir para ${nextWeight} kg`,
      reason: `Você bateu ${maxRep}+ reps em todas as séries com ${topWeight} kg. Hora de aumentar +${increment} kg.`,
      suggestedWeight: nextWeight,
      lastSession: last,
    };
  }

  if (anyBelowMin) {
    return {
      status: 'down',
      label: `Consolidar ${topWeight} kg`,
      reason: `Algumas séries ficaram abaixo de ${minRep} reps. Mantenha ${topWeight} kg até estabilizar a faixa.`,
      suggestedWeight: topWeight,
      lastSession: last,
    };
  }

  return {
    status: 'hold',
    label: `Manter ${topWeight} kg`,
    reason: `Dentro da faixa (${minRep}–${maxRep} reps). Tente ganhar +1 rep por série antes de subir a carga.`,
    suggestedWeight: topWeight,
    lastSession: last,
  };
}
