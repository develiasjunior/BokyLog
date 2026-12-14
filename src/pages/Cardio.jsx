import { useMemo, useState } from 'react';
import { Flame, Plus, Trash2 } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, Field, PageHeader } from '../components/ui';
import { CARDIO_INTENSITIES, CARDIO_TYPES, emptyCardio, normalizeCardio } from '../domain/cardio';
import { validateCardio } from '../domain/validation';
import { formatDate, formatNumber } from '../utils';

export default function Cardio() {
  const { cardio } = useData();
  const [form, setForm] = useState(emptyCardio);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  const sorted = useMemo(
    () =>
      [...cardio.items].sort(
        (a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '')
      ),
    [cardio.items]
  );

  if (cardio.loading) return null;
  if (cardio.error) return <EmptyState title="Erro ao carregar" text={cardio.error} />;

  const totalMinutes = sorted.reduce((sum, c) => sum + (Number(c.duration) || 0), 0);
  const totalDistance = sorted.reduce((sum, c) => sum + (Number(c.distance) || 0), 0);

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateCardio(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus({ type: 'error', text: 'Corrija os campos destacados para salvar.' });
      return;
    }
    try {
      await cardio.save(normalizeCardio(form));
      setForm(emptyCardio());
      setStatus({ type: 'ok', text: 'Sessão de cardio registrada.' });
    } catch {
      setStatus({ type: 'error', text: 'Não foi possível salvar a sessão.' });
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Excluir ${item.type} de ${formatDate(item.date)}?`)) return;
    await cardio.remove(item.id);
  }

  return (
    <>
      <PageHeader title="Cardio" subtitle="Registre suas sessões aeróbicas e acompanhe o volume semanal." />

      <div className="stats" style={{ marginBottom: 16 }}>
        <Card><span className="muted">Sessões</span><strong className="stat">{sorted.length}</strong></Card>
        <Card><span className="muted">Tempo total</span><strong className="stat">{formatNumber(totalMinutes)} min</strong></Card>
        <Card><span className="muted">Distância total</span><strong className="stat">{formatNumber(Math.round(totalDistance * 10) / 10)} km</strong></Card>
      </div>

      <Card>
        <h2 className="card-title" style={{ marginBottom: 14 }}>Registrar cardio</h2>
        <form onSubmit={handleSubmit} className="cardio-form">
          <div className="form-grid">
            <Field label="Modalidade" error={errors.type}>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {CARDIO_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Data" error={errors.date}>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Duração (min)" error={errors.duration}>
              <input
                type="number"
                min="1"
                inputMode="numeric"
                placeholder="30"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </Field>
            <Field label="Distância (km)" error={errors.distance}>
              <input
                type="number"
                min="0"
                step="0.1"
                inputMode="decimal"
                placeholder="Opcional"
                value={form.distance}
                onChange={(e) => setForm({ ...form, distance: e.target.value })}
              />
            </Field>
            <Field label="Calorias (kcal)" error={errors.calories}>
              <input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder="Opcional"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
              />
            </Field>
            <Field label="Intensidade">
              <select value={form.intensity} onChange={(e) => setForm({ ...form, intensity: e.target.value })}>
                {CARDIO_INTENSITIES.map((i) => (
                  <option key={i.value} value={i.value}>{i.label}</option>
                ))}
              </select>
            </Field>
          </div>

          <textarea
            placeholder="Observações (opcional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div className="actions" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
            <Button type="submit"><Plus size={18} /> Salvar cardio</Button>
          </div>
          {status && <p className={`toast toast-${status.type}`} role="status">{status.text}</p>}
        </form>
      </Card>

      {!sorted.length ? (
        <EmptyState title="Nenhum cardio registrado" text="Adicione sua primeira sessão acima para acompanhar seu histórico." />
      ) : (
        <div className="stack">
          {sorted.map((c) => (
            <Card key={c.id} className="cardio-item">
              <div className="card-top">
                <div>
                  <div className="cardio-title-row">
                    <h3 className="card-title">{c.type}</h3>
                    <span className={`badge badge-intensity-${c.intensity}`}>
                      <Flame size={12} /> {CARDIO_INTENSITIES.find((i) => i.value === c.intensity)?.label || c.intensity}
                    </span>
                  </div>
                  <span className="muted">
                    {formatDate(c.date)} · <b>{formatNumber(c.duration)} min</b>
                    {c.distance != null && ` · ${formatNumber(c.distance)} km`}
                    {c.calories != null && ` · ${formatNumber(c.calories)} kcal`}
                  </span>
                  {c.notes && <p className="muted note-line">{c.notes}</p>}
                </div>
                <button
                  className="icon-btn"
                  title="Excluir sessão"
                  aria-label={`Excluir ${c.type}`}
                  onClick={() => handleDelete(c)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
