import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Dumbbell, Minus, Pencil, Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataProvider';
import { Avatar, Button, Card, EmptyState, Field, PageHeader } from '../components/ui';
import { workoutVolume } from '../domain/workout';
import { analyzeEvolution } from '../domain/evolution';
import { validateProfile } from '../domain/validation';
import { compressImageFile } from '../utils/image';
import { formatDate, formatNumber } from '../utils';

const WINDOWS = [
  { days: 7, label: '7 dias' },
  { days: 14, label: '14 dias' },
  { days: 30, label: '30 dias' },
];

function DeltaBadge({ delta, unit = '' }) {
  if (!delta) return null;
  const sign = delta.diff > 0 ? '+' : '';
  const text = delta.pct !== 0
    ? `${sign}${delta.pct}% (${sign}${formatNumber(delta.diff)}${unit})`
    : 'Estável';
  return (
    <span className={`badge badge-${delta.trend}`}>
      {delta.trend === 'up' && <TrendingUp size={13} />}
      {delta.trend === 'down' && <TrendingDown size={13} />}
      {delta.trend === 'hold' && <Minus size={13} />}
      {text}
    </span>
  );
}

export default function Dashboard() {
  const { workouts, cardio, profile, saveProfile } = useData();
  const [tab, setTab] = useState('overview');
  const [windowDays, setWindowDays] = useState(14);
  const [editingProfile, setEditingProfile] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  const evolution = useMemo(
    () => analyzeEvolution(workouts.items, cardio.items, windowDays),
    [workouts.items, cardio.items, windowDays]
  );

  if (workouts.loading || cardio.loading) return null;
  if (workouts.error) return <EmptyState title="Erro ao carregar" text={workouts.error} />;
  if (cardio.error) return <EmptyState title="Erro ao carregar" text={cardio.error} />;

  const list = [...workouts.items].sort((a, b) => b.date.localeCompare(a.date));
  const imc = profile ? profile.weight / ((profile.height / 100) ** 2) : 0;

  function openEdit() {
    setForm({
      name: profile.name,
      weight: String(profile.weight),
      height: String(profile.height),
      avatar: profile.avatar || null,
    });
    setErrors({});
    setEditingProfile(true);
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, { maxSize: 360, quality: 0.8 });
      setForm((prev) => ({ ...prev, avatar: dataUrl }));
    } catch (err) {
      setErrors((prev) => ({ ...prev, avatar: err.message }));
    }
  }

  function handleSaveProfile(e) {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    saveProfile(form);
    setEditingProfile(false);
  }

  const header = (
    <PageHeader
      title={`Olá, ${profile.name}!`}
      subtitle="Seu resumo de treinos, cardio e evolução."
      action={
        <div className="dashboard-actions">
          <div className="segmented" role="tablist" aria-label="Abas do dashboard">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'overview'}
              className={`seg-btn ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => setTab('overview')}
            >
              Visão geral
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'evolution'}
              className={`seg-btn ${tab === 'evolution' ? 'active' : ''}`}
              onClick={() => setTab('evolution')}
            >
              Evolução
            </button>
          </div>
          <Button variant="ghost" onClick={editingProfile ? () => setEditingProfile(false) : openEdit}>
            {editingProfile ? <><X size={16} /> Cancelar</> : <><Pencil size={16} /> Editar perfil</>}
          </Button>
        </div>
      }
    />
  );

  const profileSection = editingProfile ? (
    <Card>
      <h2 className="card-title" style={{ marginBottom: 12 }}>Atualizar dados</h2>
      <form onSubmit={handleSaveProfile} className="onboarding-form">
        <div className="avatar-picker">
          <Avatar src={form.avatar} name={form.name} size={64} />
          <div className="avatar-picker-actions">
            <label className="btn btn-ghost btn-sm">
              Escolher foto
              <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            </label>
            {form.avatar && (
              <button
                type="button"
                className="link-btn"
                onClick={() => setForm((prev) => ({ ...prev, avatar: null }))}
              >
                Remover foto
              </button>
            )}
            {errors.avatar && <small className="error">{errors.avatar}</small>}
          </div>
        </div>
        <div className="form-grid">
          <Field label="Nome" error={errors.name}>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Peso (kg)" error={errors.weight}>
            <input type="number" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
          </Field>
          <Field label="Altura (cm)" error={errors.height}>
            <input type="number" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
          </Field>
        </div>
        <div className="actions" style={{ justifyContent: 'flex-end' }}>
          <Button type="submit">Salvar alterações</Button>
        </div>
      </form>
    </Card>
  ) : (
    <Card className="profile-strip">
      <div className="profile-identity">
        <Avatar src={profile.avatar} name={profile.name} size={48} />
        <div><span className="muted">Peso atual</span><strong>{formatNumber(profile.weight)} kg</strong></div>
      </div>
      <div><span className="muted">Altura</span><strong>{formatNumber(profile.height)} cm</strong></div>
      <div><span className="muted">IMC</span><strong>{imc.toFixed(1).replace('.', ',')}</strong></div>
    </Card>
  );

  if (tab === 'evolution') {
    const { current, previous, deltas, verdict, timeline } = evolution;
    const hasAnyData = workouts.items.length > 0 || cardio.items.length > 0;

    return (
      <>
        {header}
        {profileSection}

        <div className="evolution-toolbar">
          <span className="muted">Comparando últimos <b>{windowDays} dias</b> vs {windowDays} anteriores</span>
          <div className="segmented">
            {WINDOWS.map((w) => (
              <button
                key={w.days}
                type="button"
                className={`seg-btn ${windowDays === w.days ? 'active' : ''}`}
                onClick={() => setWindowDays(w.days)}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {!hasAnyData ? (
          <EmptyState
            title="Sem dados para comparar"
            text="Registre seus treinos e sessões de cardio para acompanhar sua evolução aqui."
            action={<Link to="/registrar"><Button>Registrar treino</Button></Link>}
          />
        ) : (
          <>
            <Card className="holo-edge verdict-card">
              <div className="verdict-head">
                <div>
                  <span className={`badge badge-${verdict.status}`}>
                    {verdict.status === 'up' && <TrendingUp size={14} />}
                    {verdict.status === 'down' && <TrendingDown size={14} />}
                    {verdict.status === 'hold' && <Minus size={14} />}
                    {verdict.status === 'new' && <Sparkles size={14} />}
                    {verdict.status === 'up' ? 'Em evolução' : verdict.status === 'down' ? 'Em queda' : verdict.status === 'hold' ? 'Estável' : 'Início'}
                  </span>
                  <h2 className="verdict-title">{verdict.title}</h2>
                </div>
                <div className="verdict-pills">
                  <span className={`badge badge-${verdict.workoutTrend}`}>
                    <Dumbbell size={13} /> Treino: {verdict.workoutTrend === 'up' ? 'Subindo' : verdict.workoutTrend === 'down' ? 'Caindo' : 'Estável'}
                  </span>
                  <span className={`badge badge-${verdict.cardioTrend}`}>
                    <Activity size={13} /> Cardio: {verdict.cardioTrend === 'up' ? 'Subindo' : verdict.cardioTrend === 'down' ? 'Caindo' : 'Estável'}
                  </span>
                </div>
              </div>
              <p className="verdict-summary">{verdict.summary}</p>
            </Card>

            <div className="compare-grid">
              <Card>
                <div className="card-top">
                  <div>
                    <span className="muted">Musculação · Volume</span>
                    <strong className="stat">{formatNumber(current.volume)} kg</strong>
                  </div>
                  <DeltaBadge delta={deltas.volume} unit=" kg" />
                </div>
                <div className="compare-meta">
                  <span>Anterior: <b>{formatNumber(previous.volume)} kg</b></span>
                  <span>Treinos: <b>{current.workoutCount}</b> (ant. {previous.workoutCount})</span>
                  <span>Média/treino: <b>{formatNumber(current.avgVolume)} kg</b></span>
                </div>
              </Card>

              <Card>
                <div className="card-top">
                  <div>
                    <span className="muted">Cardio · Duração</span>
                    <strong className="stat">{formatNumber(current.cardioMinutes)} min</strong>
                  </div>
                  <DeltaBadge delta={deltas.cardioMinutes} unit=" min" />
                </div>
                <div className="compare-meta">
                  <span>Anterior: <b>{formatNumber(previous.cardioMinutes)} min</b></span>
                  <span>Sessões: <b>{current.cardioCount}</b> (ant. {previous.cardioCount})</span>
                  <span>
                    {current.cardioDistance > 0
                      ? <>Distância: <b>{formatNumber(current.cardioDistance)} km</b></>
                      : <>Calorias: <b>{formatNumber(current.cardioCalories)} kcal</b></>}
                  </span>
                </div>
              </Card>

              <Card>
                <div className="card-top">
                  <div>
                    <span className="muted">Consistência · Dias ativos</span>
                    <strong className="stat">{current.activeDays} dias</strong>
                  </div>
                  <DeltaBadge delta={deltas.activeDays} />
                </div>
                <div className="compare-meta">
                  <span>Anterior: <b>{previous.activeDays} dias</b></span>
                  <span>Total de sessões: <b>{current.totalSessions}</b> (treino + cardio)</span>
                </div>
              </Card>
            </div>

            <Card>
              <div className="card-top" style={{ marginBottom: 16 }}>
                <div>
                  <h2 className="card-title">Treino × Cardio nos últimos {windowDays} dias</h2>
                  <span className="muted">Barras: volume de treino (kg) · Linha: cardio (min)</span>
                </div>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={260}>
                  <ComposedChart data={timeline} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4e6eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6c727f' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#4f5fe8' }} width={52} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#1f9d66' }} width={40} />
                    <Tooltip
                      formatter={(val, name) =>
                        name === 'workoutVolume'
                          ? [`${formatNumber(val)} kg`, 'Volume de treino']
                          : [`${formatNumber(val)} min`, 'Cardio']
                      }
                      contentStyle={{ borderRadius: 12, border: '1px solid #e4e6eb' }}
                    />
                    <Bar yAxisId="left" dataKey="workoutVolume" fill="#4f5fe8" radius={[6, 6, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="cardioMinutes" stroke="#1f9d66" strokeWidth={2.5} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </>
        )}
      </>
    );
  }

  if (!list.length) return (
    <>{header}
      {profileSection}
      <EmptyState title="Nenhum treino registrado"
        text="Registre seu primeiro treino para ver o resumo aqui."
        action={<Link to="/registrar"><Button>Registrar treino</Button></Link>} />
    </>
  );

  const total = list.reduce((t, w) => t + workoutVolume(w), 0);
  const last = list[0];
  return (
    <>{header}
      {profileSection}
      <div className="stats">
        <Card><span className="muted">Treinos realizados</span><strong className="stat">{list.length}</strong></Card>
        <Card><span className="muted">Volume total</span><strong className="stat">{formatNumber(total)} kg</strong></Card>
        <Card className="holo-edge"><span className="muted">Último treino</span>
          <strong className="stat">{last.name}</strong><span className="muted">{formatDate(last.date)}</span></Card>
      </div>
    </>
  );
}
