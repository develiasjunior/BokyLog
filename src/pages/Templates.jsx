import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Plus, Pencil, Trash2, Copy, X } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, Field, PageHeader } from '../components/ui';
import ExerciseEditor from '../components/workout/ExerciseEditor';
import { emptyExercise, emptySet, emptyTemplate, normalizeTemplate, workoutFromTemplate } from '../domain/workout';
import { validateTemplate } from '../domain/validation';

export default function Templates() {
  const { templates } = useData();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  if (templates.loading) return null;
  if (templates.error) return <EmptyState title="Erro ao carregar" text={templates.error} />;

  const startNew = () => {
    setErrors({});
    setStatus(null);
    setEditing(emptyTemplate());
  };

  const startEdit = (tpl) => {
    setErrors({});
    setStatus(null);
    setEditing({
      ...tpl,
      exercises: tpl.exercises.map((ex) => ({
        ...ex,
        unilateral: Boolean(ex.unilateral),
        notes: ex.notes || '',
        repRange: { min: String(ex.repRange.min), max: String(ex.repRange.max) },
        sets: ex.sets.map((s) => ({
          weight: s.weight === '' || s.weight == null ? '' : String(s.weight),
          reps: s.reps === '' || s.reps == null ? '' : String(s.reps),
          repsRight: s.repsRight === '' || s.repsRight == null ? '' : String(s.repsRight),
          repsLeft: s.repsLeft === '' || s.repsLeft == null ? '' : String(s.repsLeft),
          technique: s.technique || '',
        })),
      })),
    });
  };

  const setExercises = (fn) => setEditing((t) => ({ ...t, exercises: fn(t.exercises) }));
  const updateExercise = (i, patch) => setExercises((list) => list.map((ex, k) => (k === i ? { ...ex, ...patch } : ex)));
  const updateSets = (i, fn) => setExercises((list) => list.map((ex, k) => (k === i ? { ...ex, sets: fn(ex.sets) } : ex)));

  async function handleSave() {
    const found = validateTemplate(editing);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ type: 'error', text: 'Corrija os campos destacados para salvar o modelo.' });
      return;
    }
    try {
      await templates.save(normalizeTemplate(editing));
      setEditing(null);
      setStatus({ type: 'ok', text: 'Treino salvo em Meus treinos.' });
    } catch {
      setStatus({ type: 'error', text: 'Não foi possível salvar o modelo.' });
    }
  }

  async function handleDuplicate(tpl) {
    const copy = {
      name: `${tpl.name} (cópia)`,
      exercises: tpl.exercises.map((ex) => ({ ...ex })),
    };
    await templates.save(copy);
    setStatus({ type: 'ok', text: 'Modelo duplicado.' });
  }

  async function handleDelete(tpl) {
    if (!window.confirm(`Excluir o modelo "${tpl.name}"?`)) return;
    await templates.remove(tpl.id);
    setStatus({ type: 'ok', text: 'Modelo excluído.' });
  }

  function handleStartWorkout(tpl) {
    navigate('/registrar', { state: { prefill: workoutFromTemplate(tpl) } });
  }

  if (editing) {
    return (
      <>
        <PageHeader
          title={editing.id ? 'Editar treino' : 'Novo modelo de treino'}
          subtitle="Defina os exercícios, séries e faixa de repetições."
          action={
            <Button variant="ghost" onClick={() => setEditing(null)}>
              <X size={18} /> Cancelar
            </Button>
          }
        />

        <Card className="workout-meta">
          <Field label="Nome do modelo" error={errors.name}>
            <input
              value={editing.name}
              placeholder="Ex.: Push A, Pull B, Pernas…"
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
          </Field>
        </Card>

        {editing.exercises.map((ex, i) => (
          <ExerciseEditor
            key={ex.id}
            exercise={ex}
            index={i}
            errors={errors}
            onChange={(patch) => updateExercise(i, patch)}
            onRemove={() => setExercises((list) => list.filter((_, k) => k !== i))}
            onAddSet={() => updateSets(i, (sets) => [...sets, emptySet(sets.at(-1)?.weight ?? '')])}
            onRemoveSet={(j) => updateSets(i, (sets) => sets.filter((_, k) => k !== j))}
            onSetChange={(j, field, value) =>
              updateSets(i, (sets) => sets.map((s, k) => (k === j ? { ...s, [field]: value } : s)))
            }
          />
        ))}
        {errors.exercises && <p className="error">{errors.exercises}</p>}

        <div className="actions">
          <Button variant="ghost" onClick={() => setExercises((list) => [...list, emptyExercise()])}>
            <Plus size={18} /> Adicionar exercício
          </Button>
          <Button onClick={handleSave}>Salvar modelo</Button>
        </div>
        {status && <p className={`toast toast-${status.type}`} role="status">{status.text}</p>}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Meus treinos"
        subtitle="Crie fichas reutilizáveis para iniciar seus treinos em um clique."
        action={
          <Button onClick={startNew}>
            <Plus size={18} /> Novo treino
          </Button>
        }
      />

      {status && <p className={`toast toast-${status.type}`} role="status" style={{ marginBottom: 16 }}>{status.text}</p>}

      {!templates.items.length ? (
        <EmptyState
          title="Nenhum modelo criado"
          text="Monte suas fichas (ex.: Push, Pull, Legs) para preencher o registro automaticamente."
          action={<Button onClick={startNew}><Plus size={18} /> Criar primeiro modelo</Button>}
        />
      ) : (
        <div className="grid-list">
          {templates.items.map((tpl) => {
            const totalSets = tpl.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
            return (
              <Card key={tpl.id} className="template-card">
                <div className="card-top">
                  <div>
                    <h2 className="card-title">{tpl.name}</h2>
                    <span className="muted">
                      {tpl.exercises.length} {tpl.exercises.length === 1 ? 'exercício' : 'exercícios'} · {totalSets} séries
                    </span>
                  </div>
                  <div className="row-actions">
                    <button className="icon-btn" title="Editar" aria-label={`Editar ${tpl.name}`} onClick={() => startEdit(tpl)}>
                      <Pencil size={17} />
                    </button>
                    <button className="icon-btn" title="Duplicar" aria-label={`Duplicar ${tpl.name}`} onClick={() => handleDuplicate(tpl)}>
                      <Copy size={17} />
                    </button>
                    <button className="icon-btn" title="Excluir" aria-label={`Excluir ${tpl.name}`} onClick={() => handleDelete(tpl)}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <ul className="exercise-preview">
                  {tpl.exercises.map((ex) => (
                    <li key={ex.id}>
                      <span>{ex.name}</span>
                      <span className="muted">
                        {ex.sets.length}× ({ex.repRange.min}–{ex.repRange.max} reps)
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="card-foot">
                  <Button onClick={() => handleStartWorkout(tpl)}>
                    <Play size={16} /> Iniciar treino
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
