import { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Columns2, FileText, Flag, Plus, Trash2, Trophy } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, Field, PageHeader } from '../components/ui';
import {
  CHALLENGE_PRESET_DAYS,
  CHALLENGE_TYPES,
  emptyChallenge,
  getChallengeLabel,
  getChallengeProgress,
} from '../domain/comparison';
import { workoutVolume } from '../domain/workout';
import { compressImageFile } from '../utils/image';
import { createId, formatDate, formatNumber, today } from '../utils';

function DayActivityBadges({ date, workouts, cardio }) {
  const dayWorkouts = workouts.filter((w) => w.date === date);
  const dayCardio = cardio.filter((c) => c.date === date);
  if (!dayWorkouts.length && !dayCardio.length) return null;

  return (
    <div className="day-activity-list">
      {dayWorkouts.map((w) => (
        <span key={w.id} className="chip">
          {w.name} · {formatNumber(workoutVolume(w))} kg
        </span>
      ))}
      {dayCardio.map((c) => (
        <span key={c.id} className="chip">
          {c.type} · {c.duration} min
        </span>
      ))}
    </div>
  );
}

export default function Comparison() {
  const { challenges, workouts, cardio } = useData();
  const [subTab, setSubTab] = useState('photos');
  const [creating, setCreating] = useState(false);
  const [newChallenge, setNewChallenge] = useState(emptyChallenge);
  const [photoWeight, setPhotoWeight] = useState('');
  const [photoDate, setPhotoDate] = useState(today);
  const [photoNote, setPhotoNote] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteDate, setNoteDate] = useState(today);
  const [status, setStatus] = useState(null);

  const active = useMemo(() => {
    if (!challenges.items.length) return null;
    return [...challenges.items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
  }, [challenges.items]);

  if (challenges.loading) return null;
  if (challenges.error) return <EmptyState title="Erro ao carregar" text={challenges.error} />;

  async function handleCreateChallenge(e) {
    e.preventDefault();
    const days = Math.max(1, Number(newChallenge.days) || 30);
    await challenges.save({
      ...newChallenge,
      title: newChallenge.title.trim() || getChallengeLabel(newChallenge.type),
      days,
    });
    setCreating(false);
    setNewChallenge(emptyChallenge());
    setSubTab('photos');
    setStatus({ type: 'ok', text: 'Desafio iniciado!' });
  }

  async function handleAddPhoto(e) {
    const file = e.target.files?.[0];
    if (!file || !active) return;
    e.target.value = '';
    try {
      const src = await compressImageFile(file, { maxSize: 800, quality: 0.76 });
      const nextPhoto = {
        id: createId(),
        date: photoDate || today(),
        weight: photoWeight === '' ? null : Number(photoWeight),
        note: photoNote.trim(),
        src,
        createdAt: new Date().toISOString(),
      };
      await challenges.save({
        ...active,
        photos: [...(active.photos || []), nextPhoto],
      });
      setPhotoWeight('');
      setPhotoNote('');
      setStatus({ type: 'ok', text: 'Foto adicionada ao desafio.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  }

  async function handleRemovePhoto(photoId) {
    if (!active) return;
    await challenges.save({
      ...active,
      photos: active.photos.filter((p) => p.id !== photoId),
    });
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!active || !noteText.trim()) return;
    const nextNote = {
      id: createId(),
      date: noteDate || today(),
      text: noteText.trim(),
      createdAt: new Date().toISOString(),
    };
    await challenges.save({
      ...active,
      notes: [nextNote, ...(active.notes || [])],
    });
    setNoteText('');
    setStatus({ type: 'ok', text: 'Anotação salva.' });
  }

  async function handleRemoveNote(noteId) {
    if (!active) return;
    await challenges.save({
      ...active,
      notes: active.notes.filter((n) => n.id !== noteId),
    });
  }

  async function handleFinishChallenge() {
    if (!active) return;
    await challenges.save({
      ...active,
      finishedAt: new Date().toISOString(),
    });
    setSubTab('result');
    setStatus({ type: 'ok', text: 'Desafio concluído! Veja seu resultado.' });
  }

  if (!active || creating) {
    return (
      <>
        <PageHeader
          title="Comparação"
          subtitle="Defina seu desafio (Cutting, Bulking) e acompanhe sua evolução com fotos e anotações."
          action={
            active && (
              <Button variant="ghost" onClick={() => setCreating(false)}>
                Voltar ao desafio atual
              </Button>
            )
          }
        />

        <Card className="holo-edge">
          <h2 className="card-title" style={{ marginBottom: 14 }}>Iniciar novo desafio</h2>
          <form onSubmit={handleCreateChallenge} className="onboarding-form">
            <div className="form-grid">
              <Field label="Objetivo do desafio">
                <select
                  value={newChallenge.type}
                  onChange={(e) => setNewChallenge({ ...newChallenge, type: e.target.value })}
                >
                  {CHALLENGE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nome (opcional)">
                <input
                  placeholder="Ex.: Cutting de verão"
                  value={newChallenge.title}
                  onChange={(e) => setNewChallenge({ ...newChallenge, title: e.target.value })}
                />
              </Field>
              <Field label="Data de início">
                <input
                  type="date"
                  value={newChallenge.startDate}
                  onChange={(e) => setNewChallenge({ ...newChallenge, startDate: e.target.value })}
                />
              </Field>
            </div>

            <Field label="Duração do desafio (dias)">
              <div className="days-picker">
                <div className="segmented">
                  {CHALLENGE_PRESET_DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`seg-btn ${Number(newChallenge.days) === d ? 'active' : ''}`}
                      onClick={() => setNewChallenge({ ...newChallenge, days: d })}
                    >
                      {d} dias
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="365"
                  style={{ maxWidth: 110 }}
                  value={newChallenge.days}
                  onChange={(e) => setNewChallenge({ ...newChallenge, days: e.target.value })}
                />
              </div>
            </Field>

            <div className="actions" style={{ justifyContent: 'flex-end' }}>
              <Button type="submit">
                <Flag size={16} /> Começar desafio
              </Button>
            </div>
          </form>
        </Card>
      </>
    );
  }

  const progress = getChallengeProgress(active);
  const photos = [...(active.photos || [])].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || '')
  );
  const notes = active.notes || [];
  const latestTwo = photos.length >= 2 ? [photos[photos.length - 2], photos[photos.length - 1]] : null;
  const firstAndLast = photos.length >= 2 ? [photos[0], photos[photos.length - 1]] : null;

  return (
    <>
      <PageHeader
        title="Comparação"
        subtitle="Acompanhe seu desafio com fotos lado a lado, anotações e resultado final."
        action={
          <Button variant="ghost" onClick={() => setCreating(true)}>
            <Plus size={16} /> Novo desafio
          </Button>
        }
      />

      {status && <p className={`toast toast-${status.type}`} role="status" style={{ marginBottom: 16 }}>{status.text}</p>}

      <Card className="holo-edge challenge-banner">
        <div className="card-top">
          <div>
            <span className={`badge ${progress.isCompleted ? 'badge-up' : 'badge-info'}`}>
              {progress.isCompleted ? <CheckCircle2 size={13} /> : <Flag size={13} />}
              {getChallengeLabel(active.type)} · {progress.isCompleted ? 'Concluído' : 'Em andamento'}
            </span>
            <h2 className="card-title" style={{ marginTop: 8 }}>{active.title || getChallengeLabel(active.type)}</h2>
            <span className="muted">
              Início em {formatDate(active.startDate)} · Dia <b>{progress.elapsed}</b> de <b>{progress.total}</b>
              {!progress.isCompleted && ` (${progress.remaining} dias restantes)`}
            </span>
          </div>
          {!progress.isCompleted && (
            <Button variant="ghost" onClick={handleFinishChallenge}>
              <Trophy size={16} /> Concluir desafio
            </Button>
          )}
        </div>
        <div className="progress-track" aria-label={`Progresso: ${progress.pct}%`}>
          <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
        </div>
      </Card>

      <div className="segmented" role="tablist" style={{ marginBottom: 16 }}>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'photos'}
          className={`seg-btn ${subTab === 'photos' ? 'active' : ''}`}
          onClick={() => setSubTab('photos')}
        >
          <Columns2 size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Fotos ({photos.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'notes'}
          className={`seg-btn ${subTab === 'notes' ? 'active' : ''}`}
          onClick={() => setSubTab('notes')}
        >
          <FileText size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Anotações ({notes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'result'}
          className={`seg-btn ${subTab === 'result' ? 'active' : ''}`}
          onClick={() => setSubTab('result')}
        >
          <Trophy size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Resultado
        </button>
      </div>

      {subTab === 'photos' && (
        <>
          <Card>
            <h3 className="card-title" style={{ marginBottom: 12 }}>Enviar nova foto</h3>
            <div className="form-grid" style={{ marginBottom: 12 }}>
              <Field label="Data">
                <input type="date" value={photoDate} onChange={(e) => setPhotoDate(e.target.value)} />
              </Field>
              <Field label="Peso no dia (kg, opcional)">
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex.: 74.5"
                  value={photoWeight}
                  onChange={(e) => setPhotoWeight(e.target.value)}
                />
              </Field>
              <Field label="Observação (opcional)">
                <input
                  placeholder="Ex.: Em jejum, pós-treino…"
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                />
              </Field>
            </div>
            <label className="btn btn-primary">
              <Camera size={16} /> Selecionar foto
              <input type="file" accept="image/*" hidden onChange={handleAddPhoto} />
            </label>
          </Card>

          {latestTwo ? (
            <Card>
              <div className="card-top" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Comparação das 2 últimas fotos</h3>
                  <span className="muted">Penúltima foto enviada × foto mais recente</span>
                </div>
              </div>
              <div className="compare-photos">
                {latestTwo.map((p, idx) => (
                  <div key={p.id} className="compare-photo-box">
                    <span className="badge badge-info">{idx === 0 ? 'Anterior' : 'Mais recente'}</span>
                    <img src={p.src} alt={`Foto de ${formatDate(p.date)}`} />
                    <div className="compare-photo-meta">
                      <strong>{formatDate(p.date)}</strong>
                      {p.weight != null && <span>{formatNumber(p.weight)} kg</span>}
                    </div>
                    {p.note && <p className="muted note-line">{p.note}</p>}
                    <DayActivityBadges date={p.date} workouts={workouts.items} cardio={cardio.items} />
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <EmptyState
              title={photos.length === 0 ? 'Nenhuma foto enviada' : 'Envie mais 1 foto para comparar'}
              text="Quando houver pelo menos 2 fotos, colocaremos as duas últimas lado a lado automaticamente."
            />
          )}

          {photos.length > 0 && (
            <Card>
              <h3 className="card-title" style={{ marginBottom: 12 }}>Todas as fotos ({photos.length})</h3>
              <div className="photo-gallery">
                {[...photos].reverse().map((p) => (
                  <div key={p.id} className="photo-thumb">
                    <img src={p.src} alt={`Registro ${formatDate(p.date)}`} />
                    <div className="photo-thumb-foot">
                      <div>
                        <strong>{formatDate(p.date)}</strong>
                        {p.weight != null && <span className="muted"> · {formatNumber(p.weight)} kg</span>}
                      </div>
                      <button
                        className="icon-btn"
                        aria-label="Excluir foto"
                        onClick={() => handleRemovePhoto(p.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {subTab === 'notes' && (
        <>
          <Card>
            <h3 className="card-title" style={{ marginBottom: 12 }}>Nova anotação</h3>
            <form onSubmit={handleAddNote} className="onboarding-form">
              <Field label="Data">
                <input type="date" value={noteDate} onChange={(e) => setNoteDate(e.target.value)} style={{ maxWidth: 200 }} />
              </Field>
              <Field label="O que aconteceu hoje?">
                <textarea
                  placeholder="Ex.: Hoje saí da dieta e comi pizza, mas bati a meta de proteína…"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
              </Field>
              <div className="actions" style={{ justifyContent: 'flex-end' }}>
                <Button type="submit">Salvar anotação</Button>
              </div>
            </form>
          </Card>

          {!notes.length ? (
            <EmptyState
              title="Nenhuma anotação ainda"
              text="Anote furos na dieta, sensações do treino ou ajustes para consultar no final do desafio."
            />
          ) : (
            <div className="stack">
              {notes.map((n) => (
                <Card key={n.id}>
                  <div className="card-top">
                    <div>
                      <span className="muted">{formatDate(n.date)}</span>
                      <p style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{n.text}</p>
                      <DayActivityBadges date={n.date} workouts={workouts.items} cardio={cardio.items} />
                    </div>
                    <button className="icon-btn" aria-label="Excluir anotação" onClick={() => handleRemoveNote(n.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === 'result' && (
        <>
          <div className="stats" style={{ marginBottom: 16 }}>
            <Card>
              <span className="muted">Dias do desafio</span>
              <strong className="stat">{progress.elapsed}/{progress.total}</strong>
            </Card>
            <Card>
              <span className="muted">Fotos registradas</span>
              <strong className="stat">{photos.length}</strong>
            </Card>
            <Card>
              <span className="muted">Anotações</span>
              <strong className="stat">{notes.length}</strong>
            </Card>
          </div>

          {firstAndLast ? (
            <Card>
              <div className="card-top" style={{ marginBottom: 12 }}>
                <div>
                  <h3 className="card-title">Resultado: Início × Atual</h3>
                  <span className="muted">Primeira foto do desafio comparada com a última</span>
                </div>
              </div>
              <div className="compare-photos">
                {firstAndLast.map((p, idx) => (
                  <div key={p.id} className="compare-photo-box">
                    <span className={`badge ${idx === 0 ? 'badge-hold' : 'badge-up'}`}>
                      {idx === 0 ? 'Início' : 'Final / Atual'}
                    </span>
                    <img src={p.src} alt={`Foto ${idx === 0 ? 'inicial' : 'final'}`} />
                    <div className="compare-photo-meta">
                      <strong>{formatDate(p.date)}</strong>
                      {p.weight != null && <span>{formatNumber(p.weight)} kg</span>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <EmptyState
              title="Resultado visual indisponível"
              text="Envie pelo menos 2 fotos na aba Fotos para comparar o início e o final do desafio."
            />
          )}
        </>
      )}
    </>
  );
}
