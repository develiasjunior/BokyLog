import { exerciseVolume, getSetRepsStats, workoutVolume } from './workout';

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function aggregateExercises(workouts) {
  const map = new Map();

  workouts.forEach((w) => {
    w.exercises.forEach((ex) => {
      const clean = (ex.name || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      const entry = map.get(key) || {
        name: clean,
        sessions: 0,
        maxWeight: 0,
        totalReps: 0,
        totalSets: 0,
        volume: 0,
      };

      entry.sessions += 1;
      entry.volume += exerciseVolume(ex);

      ex.sets.forEach((s) => {
        const weight = Number(s.weight) || 0;
        const reps = getSetRepsStats(s, Boolean(ex.unilateral)).min;
        if (weight > entry.maxWeight) entry.maxWeight = weight;
        if (reps > 0) {
          entry.totalReps += reps;
          entry.totalSets += 1;
        }
      });

      map.set(key, entry);
    });
  });

  return map;
}

function calcPct(curr, prev) {
  if (prev === 0 && curr === 0) return 0;
  if (prev === 0) return 100;
  return Math.round(((curr - prev) / prev) * 100);
}

export function analyzeWorkoutPeriod(workouts, days) {
  const validWorkouts = (workouts || []).filter((w) => w && w.date && Array.isArray(w.exercises));
  const todayDate = new Date(`${toIsoDate(new Date())}T12:00:00`);
  const currStart = toIsoDate(addDays(todayDate, -(days - 1)));
  const currEnd = toIsoDate(todayDate);
  const prevStart = toIsoDate(addDays(todayDate, -(days * 2 - 1)));
  const prevEnd = toIsoDate(addDays(todayDate, -days));

  const inRange = (w, start, end) => w.date >= start && w.date <= end;
  const currWorkouts = validWorkouts.filter((w) => inRange(w, currStart, currEnd));
  const prevWorkouts = validWorkouts.filter((w) => inRange(w, prevStart, prevEnd));

  const currVolume = currWorkouts.reduce((s, w) => s + workoutVolume(w), 0);
  const prevVolume = prevWorkouts.reduce((s, w) => s + workoutVolume(w), 0);

  const currMap = aggregateExercises(currWorkouts);
  const prevMap = aggregateExercises(prevWorkouts);
  const allKeys = new Set([...currMap.keys(), ...prevMap.keys()]);

  const exercises = Array.from(allKeys).map((key) => {
    const curr = currMap.get(key);
    const prev = prevMap.get(key);
    const currMaxWeight = curr?.maxWeight || 0;
    const prevMaxWeight = prev?.maxWeight || 0;
    const currAvgReps = curr?.totalSets ? Math.round((curr.totalReps / curr.totalSets) * 10) / 10 : 0;
    const prevAvgReps = prev?.totalSets ? Math.round((prev.totalReps / prev.totalSets) * 10) / 10 : 0;
    const currExVol = curr?.volume || 0;
    const prevExVol = prev?.volume || 0;

    const weightDiff = Math.round((currMaxWeight - prevMaxWeight) * 10) / 10;
    const repsDiff = Math.round((currAvgReps - prevAvgReps) * 10) / 10;
    const volumePct = calcPct(currExVol, prevExVol);

    let status = 'hold';
    if (!prev && curr) {
      status = 'new';
    } else if (weightDiff > 0 || (weightDiff === 0 && repsDiff > 0)) {
      status = 'up';
    } else if (weightDiff < 0 || volumePct <= -10) {
      status = 'down';
    }

    return {
      name: curr?.name || prev?.name,
      currMaxWeight,
      prevMaxWeight,
      weightDiff,
      currAvgReps,
      prevAvgReps,
      repsDiff,
      currVolume: currExVol,
      prevVolume: prevExVol,
      volumePct,
      status,
    };
  });

  const topProgress = exercises
    .filter((e) => e.status === 'up')
    .sort((a, b) => b.weightDiff - a.weightDiff || b.volumePct - a.volumePct)
    .slice(0, 5);

  const attentionList = exercises
    .filter((e) => e.status === 'hold' || e.status === 'down')
    .sort((a, b) => a.weightDiff - b.weightDiff);

  const chartData = [...currWorkouts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => {
      const [, m, d] = w.date.split('-');
      return {
        label: `${d}/${m}`,
        name: w.name,
        volume: workoutVolume(w),
      };
    });

  return {
    days,
    currCount: currWorkouts.length,
    prevCount: prevWorkouts.length,
    currVolume,
    prevVolume,
    volumePct: calcPct(currVolume, prevVolume),
    exercises: exercises.sort((a, b) => b.currVolume - a.currVolume),
    topProgress,
    attentionList,
    chartData,
  };
}
