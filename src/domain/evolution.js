import { workoutVolume } from './workout';

function parseIsoDate(dateStr) {
  return new Date(`${dateStr}T12:00:00`);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function calcDelta(current, previous) {
  if (previous === 0 && current === 0) return { diff: 0, pct: 0, trend: 'hold' };
  if (previous === 0) return { diff: current, pct: 100, trend: 'up' };
  const diff = current - previous;
  const pct = Math.round((diff / previous) * 100);
  const trend = pct >= 5 ? 'up' : pct <= -5 ? 'down' : 'hold';
  return { diff, pct, trend };
}

function summarizePeriod(workouts, cardio) {
  const workoutCount = workouts.length;
  const volume = workouts.reduce((sum, w) => sum + workoutVolume(w), 0);
  const totalSets = workouts.reduce(
    (sum, w) => sum + w.exercises.reduce((s, ex) => s + ex.sets.length, 0),
    0
  );

  const cardioCount = cardio.length;
  const cardioMinutes = cardio.reduce((sum, c) => sum + (Number(c.duration) || 0), 0);
  const cardioDistance = cardio.reduce((sum, c) => sum + (Number(c.distance) || 0), 0);
  const cardioCalories = cardio.reduce((sum, c) => sum + (Number(c.calories) || 0), 0);

  const activeDays = new Set([
    ...workouts.map((w) => w.date),
    ...cardio.map((c) => c.date),
  ]).size;

  return {
    workoutCount,
    volume,
    avgVolume: workoutCount ? Math.round(volume / workoutCount) : 0,
    totalSets,
    cardioCount,
    cardioMinutes,
    cardioDistance: Math.round(cardioDistance * 10) / 10,
    cardioCalories,
    activeDays,
    totalSessions: workoutCount + cardioCount,
  };
}

function buildVerdict(current, previous, days) {
  const hasCurrent = current.totalSessions > 0;
  const hasPrevious = previous.totalSessions > 0;

  if (!hasCurrent && !hasPrevious) {
    return {
      status: 'new',
      title: 'Sem dados suficientes ainda',
      summary: `Registre treinos e cardios para comparar sua evolução nos últimos ${days} dias.`,
      workoutTrend: 'hold',
      cardioTrend: 'hold',
    };
  }

  if (hasCurrent && !hasPrevious) {
    return {
      status: 'up',
      title: 'Você começou com tudo!',
      summary: `Você registrou ${current.workoutCount} treino(s) e ${current.cardioMinutes} min de cardio nos últimos ${days} dias. Continue assim para comparar com o próximo ciclo.`,
      workoutTrend: current.workoutCount > 0 ? 'up' : 'hold',
      cardioTrend: current.cardioMinutes > 0 ? 'up' : 'hold',
    };
  }

  const volDelta = calcDelta(current.volume, previous.volume);
  const wkCountDelta = calcDelta(current.workoutCount, previous.workoutCount);
  const cardioMinDelta = calcDelta(current.cardioMinutes, previous.cardioMinutes);
  const cardioCountDelta = calcDelta(current.cardioCount, previous.cardioCount);

  const workoutScore =
    (volDelta.trend === 'up' ? 1 : volDelta.trend === 'down' ? -1 : 0) +
    (wkCountDelta.trend === 'up' ? 1 : wkCountDelta.trend === 'down' ? -1 : 0);

  const cardioScore =
    (cardioMinDelta.trend === 'up' ? 1 : cardioMinDelta.trend === 'down' ? -1 : 0) +
    (cardioCountDelta.trend === 'up' ? 1 : cardioCountDelta.trend === 'down' ? -1 : 0);

  const workoutTrend = workoutScore > 0 ? 'up' : workoutScore < 0 ? 'down' : 'hold';
  const cardioTrend = cardioScore > 0 ? 'up' : cardioScore < 0 ? 'down' : 'hold';
  const totalScore = workoutScore + cardioScore;

  const parts = [];
  if (volDelta.pct !== 0) {
    parts.push(`volume de treino ${volDelta.pct > 0 ? `subiu +${volDelta.pct}%` : `caiu ${volDelta.pct}%`}`);
  } else if (current.workoutCount > 0) {
    parts.push('volume de treino estável');
  }

  if (cardioMinDelta.pct !== 0) {
    parts.push(`tempo de cardio ${cardioMinDelta.pct > 0 ? `subiu +${cardioMinDelta.pct}%` : `caiu ${cardioMinDelta.pct}%`}`);
  } else if (current.cardioMinutes > 0) {
    parts.push('cardio estável');
  }

  const detailText = parts.length
    ? `Nos últimos ${days} dias, seu ${parts.join(' e seu ')} em relação aos ${days} dias anteriores.`
    : `Seu ritmo nos últimos ${days} dias ficou igual ao período anterior.`;

  if (totalScore >= 1) {
    return {
      status: 'up',
      title: 'Você está evoluindo!',
      summary: detailText,
      workoutTrend,
      cardioTrend,
    };
  }

  if (totalScore <= -1) {
    return {
      status: 'down',
      title: 'Ritmo em queda — hora de retomar',
      summary: detailText,
      workoutTrend,
      cardioTrend,
    };
  }

  return {
    status: 'hold',
    title: 'Evolução estável',
    summary: detailText,
    workoutTrend,
    cardioTrend,
  };
}

export function analyzeEvolution(workouts, cardio, days = 14) {
  const todayDate = parseIsoDate(toIsoDate(new Date()));
  const currentStart = toIsoDate(addDays(todayDate, -(days - 1)));
  const currentEnd = toIsoDate(todayDate);
  const prevStart = toIsoDate(addDays(todayDate, -(days * 2 - 1)));
  const prevEnd = toIsoDate(addDays(todayDate, -days));

  const inRange = (item, start, end) => item.date >= start && item.date <= end;

  const currentWorkouts = workouts.filter((w) => inRange(w, currentStart, currentEnd));
  const previousWorkouts = workouts.filter((w) => inRange(w, prevStart, prevEnd));
  const currentCardio = cardio.filter((c) => inRange(c, currentStart, currentEnd));
  const previousCardio = cardio.filter((c) => inRange(c, prevStart, prevEnd));

  const current = summarizePeriod(currentWorkouts, currentCardio);
  const previous = summarizePeriod(previousWorkouts, previousCardio);
  const verdict = buildVerdict(current, previous, days);

  // Série diária dos últimos `days` dias combinando volume de treino e minutos de cardio
  const timeline = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const iso = toIsoDate(addDays(todayDate, -i));
    const dayWorkouts = currentWorkouts.filter((w) => w.date === iso);
    const dayCardio = currentCardio.filter((c) => c.date === iso);
    const [, m, d] = iso.split('-');
    timeline.push({
      date: iso,
      label: `${d}/${m}`,
      workoutVolume: dayWorkouts.reduce((sum, w) => sum + workoutVolume(w), 0),
      cardioMinutes: dayCardio.reduce((sum, c) => sum + (Number(c.duration) || 0), 0),
    });
  }

  return {
    days,
    current,
    previous,
    deltas: {
      workoutCount: calcDelta(current.workoutCount, previous.workoutCount),
      volume: calcDelta(current.volume, previous.volume),
      cardioCount: calcDelta(current.cardioCount, previous.cardioCount),
      cardioMinutes: calcDelta(current.cardioMinutes, previous.cardioMinutes),
      activeDays: calcDelta(current.activeDays, previous.activeDays),
    },
    verdict,
    timeline,
  };
}
