import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import { exerciseVolume, formatSetLabel, getTechniqueLabel, workoutVolume } from '../domain/workout';
import { createId, formatDate, formatNumber, today } from '../utils';

function toEditableWorkout(w, asCopy = false) {
  return {
    ...(asCopy ? { templateId: w.templateId || null } : { id: w.id, templateId: w.templateId || null }),
    name: w.name,
    date: asCopy ? today() : w.date,
    exercises: w.exercises.map((ex) => ({
      ...ex,
      id: asCopy ? createId() : ex.id,
      unilateral: Boolean(ex.unilateral),
      notes: ex.notes || '',
      repRange: { min: String(ex.repRange.min), max: String(ex.repRange.max) },
      sets: ex.sets.map((s) => ({
        weight: String(s.weight),
        reps: s.reps == null ? '' : String(s.reps),
        repsRight: s.repsRight == null ? '' : String(s.repsRight),
        repsLeft: s.repsLeft == null ? '' : String(s.repsLeft),
        technique: s.technique || '',
      })),
    })),
  };
}

export default function History() {
  const { workouts } = useData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...workouts.items]
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''))
      .filter((w) => {
        if (!q) return true;
        if (w.name.toLowerCase().includes(q)) return true;
        return w.exercises.some((ex) => ex.name.toLowerCase().includes(q));
      });
  }, [workouts.items, query]);

  if (workouts.loading) return null;
  if (workouts.error) return <EmptyState title="Erro ao carregar" text={workouts.error} />;

  async function handleDelete(w) {
    if (!window.confirm(`Excluir o treino "${w.name}" de ${formatDate(w.date)}?`)) return;
    await workouts.remove(w.id);
  }

  return (
    <>
      <PageHeader
        title="Histórico"
        subtitle="Consulte, repita ou edite seus treinos registrados."
        action={
          workouts.items.length > 0 && (
            <div className="search-box">
              <Search size={16} />
              <input
                type="search"
                placeholder="Buscar treino ou exercício…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          )
        }
      />

      {!workouts.items.length ? (
        <EmptyState
          title="Nenhum treino registrado"
          text="Quando você salvar seus treinos, todo o histórico aparecerá aqui."
          action={<Link to="/registrar"><Button>Registrar treino</Button></Link>}
        />
      ) : !sorted.length ? (
        <EmptyState
          title="Nenhum resultado"
          text={`Não encontramos treinos para "${query}".`}
          action={<Button variant="ghost" onClick={() => setQuery('')}>Limpar busca</Button>}
        />
      ) : (
        <div className="stack">
          {sorted.map((w) => {
            const isOpen = expandedId === w.id;
            const totalSets = w.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
            return (
              <Card key={w.id} className="history-card">
                <div className="card-top">
                  <button
                    type="button"
                    className="history-toggle"
                    onClick={() => setExpandedId(isOpen ? null : w.id)}
                    aria-expanded={isOpen}
                  >
                    <div>
                      <h2 className="card-title">{w.name}</h2>
                      <span className="muted">
                        {formatDate(w.date)} · {w.exercises.length} {w.exercises.length === 1 ? 'exercício' : 'exercícios'} · {totalSets} séries · <b>{formatNumber(workoutVolume(w))} kg</b>
                      </span>
                    </div>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>

                  <div className="row-actions">
                    <button
                      className="icon-btn"
                      title="Repetir treino hoje"
                      aria-label={`Repetir ${w.name}`}
                      onClick={() => navigate('/registrar', { state: { prefill: toEditableWorkout(w, true) } })}
                    >
                      <RotateCcw size={17} />
                    </button>
                    <button
                      className="icon-btn"
                      title="Editar treino"
                      aria-label={`Editar ${w.name}`}
                      onClick={() => navigate('/registrar', { state: { prefill: toEditableWorkout(w, false) } })}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      className="icon-btn"
                      title="Excluir treino"
                      aria-label={`Excluir ${w.name}`}
                      onClick={() => handleDelete(w)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="history-detail">
                    {w.exercises.map((ex) => (
                      <div key={ex.id} className="history-ex">
                        <div className="history-ex-head">
                          <strong>{ex.name}</strong>
                          <span className="muted">
                            Meta {ex.repRange.min}–{ex.repRange.max} reps · Volume {formatNumber(exerciseVolume(ex))} kg
                          </span>
                        </div>
                        <div className="set-chips">
                          {ex.sets.map((s, idx) => {
                            const tech = getTechniqueLabel(s.technique);
                            return (
                              <span key={idx} className="chip">
                                {formatSetLabel(s, ex.unilateral)}
                                {tech && <em className="chip-tech">{tech}</em>}
                              </span>
                            );
                          })}
                        </div>
                        {ex.notes && <p className="muted note-line">{ex.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
