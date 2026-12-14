import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Play, Sparkles } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import {
  formatSetLabel,
  getTechniqueLabel,
  suggestExerciseProgression,
  workoutFromTemplate,
} from '../domain/workout';
import { formatDate } from '../utils';

function detectNextTemplateId(templates, workouts) {
  if (!templates.length) return '';
  const sorted = [...workouts].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '')
  );
  const lastWithTemplate = sorted.find(
    (w) => w.templateId && templates.some((t) => t.id === w.templateId)
  );
  if (lastWithTemplate) {
    const idx = templates.findIndex((t) => t.id === lastWithTemplate.templateId);
    return templates[(idx + 1) % templates.length].id;
  }
  const lastByName = sorted.find((w) =>
    templates.some((t) => t.name.trim().toLowerCase() === w.name.trim().toLowerCase())
  );
  if (lastByName) {
    const idx = templates.findIndex(
      (t) => t.name.trim().toLowerCase() === lastByName.name.trim().toLowerCase()
    );
    return templates[(idx + 1) % templates.length].id;
  }
  return templates[0].id;
}

export default function NextWorkout() {
  const { templates, workouts } = useData();
  const navigate = useNavigate();

  const recommendedId = useMemo(
    () => detectNextTemplateId(templates.items, workouts.items),
    [templates.items, workouts.items]
  );
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    if (recommendedId && !templates.items.some((t) => t.id === selectedId)) {
      setSelectedId(recommendedId);
    }
  }, [recommendedId, selectedId, templates.items]);

  if (templates.loading || workouts.loading) return null;
  if (templates.error) return <EmptyState title="Erro ao carregar" text={templates.error} />;

  const activeTemplate = templates.items.find((t) => t.id === selectedId) || templates.items[0] || null;
  const fallbackWorkout =
    !activeTemplate && workouts.items.length
      ? [...workouts.items].sort((a, b) => b.date.localeCompare(a.date))[0]
      : null;

  const targetPlan = activeTemplate || fallbackWorkout;

  if (!targetPlan) {
    return (
      <>
        <PageHeader title="Próximo treino" subtitle="Sugestões automáticas de carga e repetições." />
        <EmptyState
          title="Nada para sugerir ainda"
          text="Crie um modelo em Meus treinos ou registre seu primeiro treino para receber metas de progressão."
          action={<Link to="/treinos"><Button>Criar modelo de treino</Button></Link>}
        />
      </>
    );
  }

  const recommendations = targetPlan.exercises.map((ex) => ({
    exercise: ex,
    advice: suggestExerciseProgression(ex, workouts.items),
  }));

  function handleStart() {
    const suggestedWeights = {};
    recommendations.forEach(({ exercise, advice }) => {
      if (advice.suggestedWeight != null) {
        suggestedWeights[exercise.name.trim().toLowerCase()] = advice.suggestedWeight;
      }
    });
    const prefill = workoutFromTemplate(
      activeTemplate || { ...fallbackWorkout, id: null },
      suggestedWeights
    );
    navigate('/registrar', { state: { prefill } });
  }

  return (
    <>
      <PageHeader
        title="Próximo treino"
        subtitle="Metas baseadas na sua última sessão e faixa de repetições."
        action={
          templates.items.length > 1 && (
            <select
              aria-label="Escolher modelo"
              className="select-inline"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {templates.items.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id === recommendedId ? `${t.name} (sugerido)` : t.name}
                </option>
              ))}
            </select>
          )
        }
      />

      <Card className="holo-edge next-banner">
        <div>
          <span className="badge badge-info">
            <Sparkles size={14} /> {activeTemplate && activeTemplate.id === recommendedId ? 'Sugestão da rotação' : activeTemplate ? 'Modelo selecionado' : 'Baseado no último treino'}
          </span>
          <h2 className="card-title" style={{ marginTop: 8 }}>{targetPlan.name}</h2>
          <p className="muted">
            {targetPlan.exercises.length} {targetPlan.exercises.length === 1 ? 'exercício' : 'exercícios'} · As cargas sugeridas já serão preenchidas ao iniciar.
          </p>
        </div>
        <Button onClick={handleStart}>
          <Play size={16} /> Começar este treino
        </Button>
      </Card>

      <div className="stack">
        {recommendations.map(({ exercise, advice }) => (
          <Card key={exercise.id} className="progression-card">
            <div className="card-top">
              <div>
                <h3 className="card-title">{exercise.name}</h3>
                <span className="muted">
                  {exercise.sets.length} séries · Meta {exercise.repRange.min}–{exercise.repRange.max} reps
                </span>
              </div>
              <span className={`badge badge-${advice.status}`}>
                {advice.status === 'up' && <ArrowUpRight size={14} />}
                {advice.label}
              </span>
            </div>

            <p className="progression-reason">{advice.reason}</p>

            {advice.lastSession && (
              <div className="last-session">
                <span className="muted">Última vez ({formatDate(advice.lastSession.date)}):</span>
                <div className="set-chips">
                  {advice.lastSession.sets.map((s, idx) => {
                    const tech = getTechniqueLabel(s.technique);
                    return (
                      <span key={idx} className="chip">
                        {formatSetLabel(s, s.unilateral)}
                        {tech && <em className="chip-tech">{tech}</em>}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
