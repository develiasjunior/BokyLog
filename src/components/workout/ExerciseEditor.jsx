import { Trash2, Plus, X } from 'lucide-react';
import { Card, Field } from '../ui';
import { exerciseVolume } from '../../domain/workout';
import { formatNumber } from '../../utils';

export default function ExerciseEditor({ exercise, index, errors, onChange, onRemove, onAddSet, onRemoveSet, onSetChange }) {
  const e = (key) => errors[`ex${index}${key}`];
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

      <div className="sets">
        <div className="set-row set-labels"><span>Série</span><span>Carga (kg)</span><span>Reps</span><span /></div>
        {exercise.sets.map((s, j) => (
          <div key={j}>
            <div className="set-row">
              <span className="set-n">{j + 1}</span>
              <input type="number" min="0" step="0.5" inputMode="decimal" value={s.weight}
                onChange={(ev) => onSetChange(j, 'weight', ev.target.value)} />
              <input type="number" min="1" inputMode="numeric" value={s.reps}
                onChange={(ev) => onSetChange(j, 'reps', ev.target.value)} />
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
