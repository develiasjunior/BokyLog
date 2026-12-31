import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, Field, PageHeader } from '../components/ui';
import ExerciseEditor from '../components/workout/ExerciseEditor';
import {
  emptyExercise,
  emptySet,
  emptyWorkout,
  normalizeWorkout,
  suggestExerciseProgression,
  workoutFromTemplate,
  workoutVolume,
} from '../domain/workout';
import { validateWorkout } from '../domain/validation';
import { formatNumber } from '../utils';

const DRAFT_KEY = 'bokylog:workout_draft';

function loadDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function LogWorkout() {
  const { workouts, templates } = useData();
  const location = useLocation();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(() => location.state?.prefill || loadDraft() || emptyWorkout());
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (workout.id) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(workout));
    } catch {
      // ignora erro de quota
    }
  }, [workout]);

  useEffect(() => {
    if (location.state?.prefill) {
      setWorkout(location.state.prefill);
      setErrors({});
      setStatus(null);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const setExercises = (fn) => setWorkout((w) => ({ ...w, exercises: fn(w.exercises) }));
  const updateExercise = (i, patch) => setExercises((list) => list.map((ex, k) => (k === i ? { ...ex, ...patch } : ex)));
  const updateSets = (i, fn) => setExercises((list) => list.map((ex, k) => (k === i ? { ...ex, sets: fn(ex.sets) } : ex)));

  function handleSelectTemplate(templateId) {
    if (!templateId) return;
    const tpl = templates.items.find((t) => t.id === templateId);
    if (!tpl) return;
    setWorkout(workoutFromTemplate(tpl));
    setErrors({});
    setStatus(null);
  }

  async function handleSave() {
    const found = validateWorkout(workout);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ type: 'error', text: 'Corrija os campos destacados para salvar.' });
      return;
    }
    try {
      const wasEditing = Boolean(workout.id);
      await workouts.save(normalizeWorkout(workout));
      sessionStorage.removeItem(DRAFT_KEY);
      setWorkout(emptyWorkout());
      setStatus({ type: 'ok', text: wasEditing ? 'Treino atualizado.' : 'Treino salvo.' });
    } catch {
      setStatus({ type: 'error', text: 'Não foi possível salvar. Verifique o espaço do navegador e tente de novo.' });
    }
  }

  return (
    <>
      <PageHeader
        title={workout.id ? 'Editar treino' : 'Registrar treino'}
        subtitle="Anote cada série com carga e repetições."
        action={
          !workout.id && templates.items.length > 0 ? (
            <select
              aria-label="Carregar modelo de treino"
              className="select-inline"
              value={workout.templateId || ''}
              onChange={(e) => handleSelectTemplate(e.target.value)}
            >
              <option value="">Usar modelo…</option>
              {templates.items.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          ) : null
        }
      />

      <Card className="workout-meta">
        <Field label="Nome do treino" error={errors.name}>
          <input value={workout.name} placeholder="Push, Pull, Legs…" onChange={(e) => setWorkout({ ...workout, name: e.target.value })} />
        </Field>
        <Field label="Data" error={errors.date}>
          <input type="date" value={workout.date} onChange={(e) => setWorkout({ ...workout, date: e.target.value })} />
        </Field>
        <div className="volume-readout holo-edge">
          <span>Volume do treino</span>
          <strong>{formatNumber(workoutVolume(workout))}<small> kg</small></strong>
        </div>
      </Card>

      {workout.exercises.map((ex, i) => (
        <ExerciseEditor key={ex.id} exercise={ex} index={i} errors={errors}
          advice={
            ex.name.trim()
              ? suggestExerciseProgression(ex, workouts.items, {
                  workoutName: workout.name,
                  templateId: workout.templateId,
                  exerciseIndex: i,
                })
              : null
          }
          onChange={(patch) => updateExercise(i, patch)}
          onRemove={() => setExercises((list) => list.filter((_, k) => k !== i))}
          onAddSet={() => updateSets(i, (sets) => [...sets, emptySet(sets.at(-1)?.weight ?? '')])}
          onRemoveSet={(j) => updateSets(i, (sets) => sets.filter((_, k) => k !== j))}
          onSetChange={(j, field, value) => updateSets(i, (sets) => sets.map((s, k) => (k === j ? { ...s, [field]: value } : s)))}
        />
      ))}
      {errors.exercises && <p className="error">{errors.exercises}</p>}

      <div className="actions">
        <Button variant="ghost" onClick={() => setExercises((list) => [...list, emptyExercise()])}><Plus size={18} /> Adicionar exercício</Button>
        <Button onClick={handleSave}>{workout.id ? 'Atualizar treino' : 'Salvar treino'}</Button>
      </div>
      {status && <p className={`toast toast-${status.type}`} role="status">{status.text}</p>}
    </>
  );
}
