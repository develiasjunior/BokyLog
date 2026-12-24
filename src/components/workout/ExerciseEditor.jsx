import { Trash2, Plus, X, ArrowLeftRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { Card, Field } from '../ui';
import { exerciseVolume, formatSetLabel, SET_TECHNIQUES } from '../../domain/workout';
import { formatDate, formatNumber } from '../../utils';

export default function ExerciseEditor({ exercise, index, errors, advice, onChange, onRemove, onAddSet, onRemoveSet, onSetChange }) {
  const e = (key) => errors[`ex${index}${key}`];
  const isUnilateral = Boolean(exercise.unilateral);

  function handleToggleUnilateral() {
    const nextUnilateral = !isUnilateral;
    const nextSets = exercise.sets.map((s) => {
      if (nextUnilateral) {
        return {
          ...s,
          repsRight: s.repsRight !== '' && s.repsRight != null ? s.repsRight : (s.reps ?? ''),
          repsLeft: s.repsLeft !== '' && s.repsLeft != null ? s.repsLeft : (s.reps ?? ''),
        };
      }
      return {
        ...s,
        reps: s.reps !== '' && s.reps != null ? s.reps : (s.repsRight || s.repsLeft || ''),
      };
    });
    onChange({ unilateral: nextUnilateral, sets: nextSets });
  }

  return (
    <Card className="exercise">
      <div className="exercise-head">
        <Field label="Exercício" error={e('')}>
          <input value={exercise.name} placeholder="Ex.: Supino reto" onChange={(ev) => onChange({ name: ev.target.value })} />
        </Field>
        <Field label="Faixa de reps" error={e('range')}>
          <div className="range">
            <input type="number" min="1" value={exercise.repRange.min}
              onChange={(ev) => onChange({ repRange: { ...exercise.repRange, min: ev.target.value } })} />
            <span>a</span>
            <input type="number" min="1" value={exercise.repRange.max}
              onChange={(ev) => onChange({ repRange: { ...exercise.repRange, max: ev.target.value } })} />
          </div>
        </Field>
        <button className="icon-btn" aria-label="Remover exercício" onClick={onRemove}><Trash2 size={18} /></button>
      </div>

      <div className="exercise-options">
        <button
          type="button"
          className={`toggle-pill ${isUnilateral ? 'active' : ''}`}
          aria-pressed={isUnilateral}
          onClick={handleToggleUnilateral}
        >
          <ArrowLeftRight size={14} />
          Unilateral (D / E)
        </button>
      </div>

      {advice && (
        <div className="exercise-tip">
          <div className="exercise-tip-head">
            <span className={`badge badge-${advice.status}`}>
              {advice.status === 'up' && <ArrowUpRight size={13} />}
              {advice.status === 'new' && <Sparkles size={13} />}
              {advice.label}
            </span>
            {advice.lastSession && (
              <span className="muted">
                Última ({formatDate(advice.lastSession.date)}):{' '}
                {advice.lastSession.sets.map((s) => formatSetLabel(s, s.unilateral)).join(', ')}
              </span>
            )}
          </div>
          <p className="exercise-tip-reason">{advice.reason}</p>
        </div>
      )}

      <div className="sets">
        <div className={`set-row set-labels ${isUnilateral ? 'set-row-unilateral' : ''}`}>
          <span>Série</span>
          <span>Carga (kg)</span>
          {isUnilateral ? (
            <>
              <span>Dir. (D)</span>
              <span>Esq. (E)</span>
            </>
          ) : (
            <span>Reps</span>
          )}
          <span>Técnica</span>
          <span />
        </div>
        {exercise.sets.map((s, j) => (
          <div key={j}>
            <div className={`set-row ${isUnilateral ? 'set-row-unilateral' : ''}`}>
              <span className="set-n">{j + 1}</span>
              <input
                type="number"
                min="0"
                step="0.5"
                inputMode="decimal"
                aria-label={`Carga série ${j + 1}`}
                value={s.weight}
                onChange={(ev) => onSetChange(j, 'weight', ev.target.value)}
              />
              {isUnilateral ? (
                <>
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    placeholder="D"
                    aria-label={`Repetições direita série ${j + 1}`}
                    value={s.repsRight ?? ''}
                    onChange={(ev) => onSetChange(j, 'repsRight', ev.target.value)}
                  />
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    placeholder="E"
                    aria-label={`Repetições esquerda série ${j + 1}`}
                    value={s.repsLeft ?? ''}
                    onChange={(ev) => onSetChange(j, 'repsLeft', ev.target.value)}
                  />
                </>
              ) : (
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  aria-label={`Repetições série ${j + 1}`}
                  value={s.reps ?? ''}
                  onChange={(ev) => onSetChange(j, 'reps', ev.target.value)}
                />
              )}
              <select
                aria-label={`Técnica série ${j + 1}`}
                value={s.technique || ''}
                onChange={(ev) => onSetChange(j, 'technique', ev.target.value)}
              >
                {SET_TECHNIQUES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <button className="icon-btn" aria-label={`Remover série ${j + 1}`} onClick={() => onRemoveSet(j)}><X size={16} /></button>
            </div>
            {e(`s${j}`) && <small className="error">{e(`s${j}`)}</small>}
          </div>
        ))}
        {e('sets') && <small className="error">{e('sets')}</small>}
      </div>

      <div className="exercise-foot">
        <button className="link-btn" onClick={onAddSet}><Plus size={16} /> Adicionar série</button>
        <span className="muted">Volume <b>{formatNumber(exerciseVolume(exercise))} kg</b></span>
      </div>
      <textarea placeholder="Observações (opcional)" value={exercise.notes} onChange={(ev) => onChange({ notes: ev.target.value })} />
    </Card>
  );
}
