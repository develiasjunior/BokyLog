import { createId, today } from '../utils';

export const SET_TECHNIQUES = [
  { value: '', label: 'Normal' },
  { value: 'drop-set', label: 'Drop Set' },
  { value: 'rest-pause', label: 'Rest-Pause' },
  { value: 'falha', label: 'Até a falha' },
  { value: 'myo-reps', label: 'Myo-Reps' },
  { value: 'cluster', label: 'Cluster Set' },
  { value: 'bi-set', label: 'Bi-Set / Super-Set' },
  { value: 'parciais', label: 'Parciais' },
  { value: 'negativa', label: 'Negativa (Excêntrica)' },
  { value: 'isometria', label: 'Isometria / Pico' },
];

export const getTechniqueLabel = (value) =>
  SET_TECHNIQUES.find((t) => t.value === value)?.label || '';

export const emptySet = (weight = '') => ({
  weight,
  reps: '',
  repsRight: '',
  repsLeft: '',
  technique: '',
});

export const emptyExercise = () => ({
  id: createId(),
  name: '',
  unilateral: false,
  repRange: { min: 8, max: 12 },
  notes: '',
  sets: [emptySet(), emptySet(), emptySet()],
});

export const emptyWorkout = () => ({ name: '', date: today(), templateId: null, exercises: [emptyExercise()] });

export const emptyTemplate = () => ({ name: '', exercises: [emptyExercise()] });

// Para séries unilaterais, retorna os lados; caso contrário usa reps padrão.
const isSetUnilateral = (s, unilateral) =>
  Boolean(unilateral || s.repsRight !== undefined && s.repsRight !== '' || s.repsLeft !== undefined && s.repsLeft !== '');

export function getSetRepsStats(s, unilateral = false) {
  if (isSetUnilateral(s, unilateral)) {
    const right = Number(s.repsRight) || 0;
    const left = Number(s.repsLeft) || 0;
    return {
      min: Math.min(right, left),
      max: Math.max(right, left),
      total: right + left,
    };
  }
  const reps = Number(s.reps) || 0;
  return { min: reps, max: reps, total: reps };
}

export const formatSetLabel = (s, unilateral = false) => {
  if (isSetUnilateral(s, unilateral)) {
    return `${s.weight} kg × ${s.repsRight}D / ${s.repsLeft}E`;
  }
  return `${s.weight} kg × ${s.reps}`;
};

// Volume = carga × repetições (unilateral soma direita + esquerda)
export const setVolume = (s, unilateral = false) =>
  (Number(s.weight) || 0) * getSetRepsStats(s, unilateral).total;

export const exerciseVolume = (ex) =>
  ex.sets.reduce((t, s) => t + setVolume(s, Boolean(ex.unilateral)), 0);

export const workoutVolume = (w) => w.exercises.reduce((t, ex) => t + exerciseVolume(ex), 0);

// 1RM estimado (fórmula de Epley)
export const estimate1RM = (weight, reps) => {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  return r === 1 ? w : Math.round(w * (1 + r / 30) * 10) / 10;
};

// Converte os textos dos inputs em números antes de salvar
const normalizeSetForWorkout = (s, unilateral) => ({
  weight: Number(s.weight),
  ...(unilateral
    ? { repsRight: Number(s.repsRight), repsLeft: Number(s.repsLeft) }
    : { reps: Number(s.reps) }),
  ...(s.technique ? { technique: s.technique } : {}),
});

const normalizeSetForTemplate = (s, unilateral) => ({
  weight: s.weight === '' ? '' : Number(s.weight),
  ...(unilateral
    ? {
        repsRight: s.repsRight === '' || s.repsRight == null ? '' : Number(s.repsRight),
        repsLeft: s.repsLeft === '' || s.repsLeft == null ? '' : Number(s.repsLeft),
      }
    : { reps: s.reps === '' || s.reps == null ? '' : Number(s.reps) }),
  ...(s.technique ? { technique: s.technique } : {}),
});

export const normalizeWorkout = (w) => ({
  ...w,
  name: w.name.trim(),
  exercises: w.exercises.map((ex) => {
    const unilateral = Boolean(ex.unilateral);
    return {
      ...ex,
      name: ex.name.trim(),
      unilateral,
      notes: (ex.notes || '').trim(),
      repRange: { min: Number(ex.repRange.min), max: Number(ex.repRange.max) },
      sets: ex.sets.map((s) => normalizeSetForWorkout(s, unilateral)),
    };
  }),
});

export const normalizeTemplate = (t) => ({
  ...t,
  name: t.name.trim(),
  exercises: t.exercises.map((ex) => {
    const unilateral = Boolean(ex.unilateral);
    return {
      ...ex,
      name: ex.name.trim(),
      unilateral,
      notes: (ex.notes || '').trim(),
      repRange: { min: Number(ex.repRange.min), max: Number(ex.repRange.max) },
      sets: ex.sets.map((s) => normalizeSetForTemplate(s, unilateral)),
    };
  }),
});

export const workoutFromTemplate = (tpl, suggestedWeights = {}) => ({
  name: tpl.name,
  date: today(),
  templateId: tpl.id,
  exercises: tpl.exercises.map((ex) => {
    const key = ex.name.trim().toLowerCase();
    const suggested = suggestedWeights[key];
    const unilateral = Boolean(ex.unilateral);
    return {
      id: createId(),
      name: ex.name,
      unilateral,
      repRange: { ...ex.repRange },
      notes: ex.notes || '',
      sets: ex.sets.map((s) => ({
        weight: suggested !== undefined ? String(suggested) : (s.weight === '' || s.weight == null ? '' : String(s.weight)),
        reps: s.reps === '' || s.reps == null ? '' : String(s.reps),
        repsRight: s.repsRight === '' || s.repsRight == null ? '' : String(s.repsRight),
        repsLeft: s.repsLeft === '' || s.repsLeft == null ? '' : String(s.repsLeft),
        technique: s.technique || '',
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
      const allSets = matches.flatMap((ex) =>
        ex.sets.map((s) => ({ ...s, unilateral: Boolean(ex.unilateral) }))
      );
      const maxWeight = Math.max(...allSets.map((s) => Number(s.weight) || 0), 0);
      const best1RM = Math.max(
        ...allSets.map((s) => estimate1RM(s.weight, getSetRepsStats(s, s.unilateral).min)),
        0
      );
      const volume = matches.reduce((sum, ex) => sum + exerciseVolume(ex), 0);
      const exerciseIndex = w.exercises.findIndex((ex) => ex.name.trim().toLowerCase() === target);
      return [{
        date: w.date,
        workoutId: w.id,
        workoutName: w.name,
        templateId: w.templateId || null,
        exerciseIndex,
        sets: allSets,
        maxWeight,
        best1RM,
        volume,
        repRange: matches[0].repRange,
      }];
    });
}

export function suggestExerciseProgression(exercise, workouts, context = {}) {
  const fullHistory = getExerciseHistory(workouts, exercise.name);
  if (!fullHistory.length) {
    return {
      status: 'new',
      label: 'Sem histórico',
      reason: 'Primeiro registro deste exercício. Escolha uma carga confortável para a faixa de reps.',
      suggestedWeight: null,
      lastSession: null,
    };
  }

  const { workoutName = '', templateId = null, exerciseIndex = null } = context;
  const cleanName = workoutName.trim().toLowerCase();
  const sameWorkout = (h) =>
    (templateId && h.templateId === templateId) ||
    (cleanName && h.workoutName.trim().toLowerCase() === cleanName);
  const sameOrder = (h) => exerciseIndex !== null && h.exerciseIndex === exerciseIndex;

  let history = fullHistory.filter((h) => sameWorkout(h) && sameOrder(h));
  let contextLabel = '';
  if (history.length) {
    contextLabel = ` (${exerciseIndex + 1}º exercício${workoutName ? ` em ${workoutName}` : ''})`;
  } else {
    history = fullHistory.filter((h) => sameOrder(h));
    if (history.length) {
      contextLabel = ` (como ${exerciseIndex + 1}º exercício)`;
    } else {
      history = fullHistory.filter((h) => sameWorkout(h));
      if (history.length) {
        contextLabel = workoutName ? ` (em ${workoutName})` : '';
      } else {
        history = fullHistory;
        contextLabel = ' (histórico geral)';
      }
    }
  }

  const last = history[history.length - 1];
  const minRep = Number(exercise.repRange?.min) || 8;
  const maxRep = Number(exercise.repRange?.max) || 12;
  const topWeight = last.maxWeight;
  const workingSets = last.sets.filter((s) => Number(s.weight) > 0);
  const allHitMax =
    workingSets.length > 0 &&
    workingSets.every((s) => getSetRepsStats(s, s.unilateral).min >= maxRep);
  const anyBelowMin = workingSets.some((s) => getSetRepsStats(s, s.unilateral).min < minRep);

  if (allHitMax && topWeight > 0) {
    const increment = topWeight >= 40 ? 2.5 : 2;
    const nextWeight = Math.round((topWeight + increment) * 2) / 2;
    return {
      status: 'up',
      label: `Subir para ${nextWeight} kg`,
      reason: `Você bateu ${maxRep}+ reps em todas as séries com ${topWeight} kg${contextLabel}. Hora de aumentar +${increment} kg.`,
      suggestedWeight: nextWeight,
      lastSession: last,
    };
  }

  if (anyBelowMin) {
    return {
      status: 'down',
      label: `Consolidar ${topWeight} kg`,
      reason: `Algumas séries ficaram abaixo de ${minRep} reps${contextLabel}. Mantenha ${topWeight} kg até estabilizar a faixa.`,
      suggestedWeight: topWeight,
      lastSession: last,
    };
  }

  return {
    status: 'hold',
    label: `Manter ${topWeight} kg`,
    reason: `Dentro da faixa (${minRep}–${maxRep} reps)${contextLabel}. Tente ganhar +1 rep por série antes de subir a carga.`,
    suggestedWeight: topWeight,
    lastSession: last,
  };
}
