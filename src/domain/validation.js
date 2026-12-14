export function validateWorkout(w) {
  const errors = {};
  if (!w.name.trim()) errors.name = 'Informe o nome do treino.';
  if (!w.date) errors.date = 'Selecione a data.';
  if (!w.exercises.length) errors.exercises = 'Adicione pelo menos um exercício.';

  w.exercises.forEach((ex, i) => {
    if (!ex.name.trim()) errors[`ex${i}`] = 'Informe o nome do exercício.';
    const min = Number(ex.repRange.min), max = Number(ex.repRange.max);
    if (!(min >= 1 && max >= min)) errors[`ex${i}range`] = 'Faixa de reps inválida.';
    if (!ex.sets.length) errors[`ex${i}sets`] = 'Adicione pelo menos uma série.';
    ex.sets.forEach((s, j) => {
      const weight = Number(s.weight);
      if (s.weight === '' || weight < 0) {
        errors[`ex${i}s${j}`] = 'Carga inválida.';
        return;
      }
      if (ex.unilateral) {
        const right = Number(s.repsRight);
        const left = Number(s.repsLeft);
        if (!Number.isInteger(right) || right < 1 || !Number.isInteger(left) || left < 1) {
          errors[`ex${i}s${j}`] = 'Informe reps válidas para Direita e Esquerda.';
        }
      } else {
        const reps = Number(s.reps);
        if (!Number.isInteger(reps) || reps < 1) errors[`ex${i}s${j}`] = 'Reps inválidas.';
      }
    });
  });
  return errors;
}

export function validateTemplate(t) {
  const errors = {};
  if (!t.name.trim()) errors.name = 'Informe o nome do treino.';
  if (!t.exercises.length) errors.exercises = 'Adicione pelo menos um exercício.';

  t.exercises.forEach((ex, i) => {
    if (!ex.name.trim()) errors[`ex${i}`] = 'Informe o nome do exercício.';
    const min = Number(ex.repRange.min), max = Number(ex.repRange.max);
    if (!(min >= 1 && max >= min)) errors[`ex${i}range`] = 'Faixa de reps inválida.';
    if (!ex.sets.length) errors[`ex${i}sets`] = 'Adicione pelo menos uma série.';
  });
  return errors;
}

export function validateCardio(c) {
  const errors = {};
  if (!c.type) errors.type = 'Selecione a modalidade.';
  if (!c.date) errors.date = 'Selecione a data.';
  const duration = Number(c.duration);
  if (!duration || duration < 1) errors.duration = 'Informe a duração em minutos.';
  if (c.distance !== '' && Number(c.distance) < 0) errors.distance = 'Distância inválida.';
  if (c.calories !== '' && Number(c.calories) < 0) errors.calories = 'Calorias inválidas.';
  return errors;
}

export function validateProfile(p) {
  const errors = {};
  if (!p.name.trim()) errors.name = 'Informe seu nome.';
  const weight = Number(p.weight);
  const height = Number(p.height);
  if (!weight || weight <= 0 || weight > 400) errors.weight = 'Informe um peso válido (kg).';
  if (!height || height < 50 || height > 260) errors.height = 'Informe uma altura válida (cm).';
  return errors;
}
