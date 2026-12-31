import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Minus, Sparkles } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, PageHeader } from '../components/ui';
import { getExerciseHistory, getUniqueExerciseNames, workoutVolume } from '../domain/workout';
import { analyzeWorkoutPeriod } from '../domain/periodEvolution';
import { formatDate, formatNumber } from '../utils';

const METRICS = [
  { key: 'maxWeight', label: 'Carga máxima (kg)', unit: 'kg', color: '#4f5fe8' },
  { key: 'best1RM', label: '1RM estimado (kg)', unit: 'kg', color: '#1f9d66' },
  { key: 'volume', label: 'Volume da sessão (kg)', unit: 'kg', color: '#d6912c' },
];

const STATUS_LABEL = {
  up: 'Aumento',
  hold: 'Manutenção',
  down: 'Redução',
  new: 'Novo',
};

function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {status === 'up' && <ArrowUpRight size={13} />}
      {status === 'down' && <ArrowDownRight size={13} />}
      {status === 'hold' && <Minus size={13} />}
      {status === 'new' && <Sparkles size={13} />}
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export default function Progress() {
  const { workouts } = useData();
  const exercises = useMemo(() => getUniqueExerciseNames(workouts.items), [workouts.items]);
  const [view, setView] = useState('exercise');
  const [selected, setSelected] = useState('');
  const [metric, setMetric] = useState('maxWeight');

  const weekly = useMemo(() => analyzeWorkoutPeriod(workouts.items, 7), [workouts.items]);
  const monthly = useMemo(() => analyzeWorkoutPeriod(workouts.items, 30), [workouts.items]);

  const dailySessions = useMemo(() => {
    const asc = [...workouts.items].sort(
      (a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || '')
    );
    const lastByWorkout = new Map();
    const enriched = asc.map((w) => {
      const vol = workoutVolume(w);
      const key = w.templateId || w.name.trim().toLowerCase();
      const prevVol = lastByWorkout.get(key);
      lastByWorkout.set(key, vol);

      let intensity = 'new';
      let pct = 0;
      if (prevVol !== undefined && prevVol > 0) {
        pct = Math.round(((vol - prevVol) / prevVol) * 100);
        intensity = pct >= 5 ? 'up' : pct <= -5 ? 'down' : 'hold';
      }

      const setsCount = w.exercises.reduce((s, ex) => s + ex.sets.length, 0);
      return {
        id: w.id,
        date: w.date,
        name: w.name,
        volume: vol,
        exercisesCount: w.exercises.length,
        setsCount,
        intensity,
        pct,
      };
    });
    return enriched.reverse();
  }, [workouts.items]);

  useEffect(() => {
    if (exercises.length && !exercises.includes(selected)) {
      setSelected(exercises[0]);
    }
  }, [exercises, selected]);

  const history = useMemo(
    () => (selected ? getExerciseHistory(workouts.items, selected) : []),
    [workouts.items, selected]
  );

  const chartData = useMemo(
    () =>
      history.map((item) => ({
        ...item,
        label: formatDate(item.date),
      })),
    [history]
  );

  const workoutTrend = useMemo(
    () =>
      [...workouts.items]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-15)
        .map((w) => ({
          label: formatDate(w.date),
          name: w.name,
          volume: workoutVolume(w),
        })),
    [workouts.items]
  );

  if (workouts.loading) return null;
  if (workouts.error) return <EmptyState title="Erro ao carregar" text={workouts.error} />;

  if (!workouts.items.length || !exercises.length) {
    return (
      <>
        <PageHeader title="Evolução" subtitle="Acompanhe sua progressão de carga e volume." />
        <EmptyState
          title="Sem dados suficientes"
          text="Registre pelo menos um treino para visualizar gráficos de evolução e recordes pessoais."
          action={<Link to="/registrar"><Button>Registrar treino</Button></Link>}
        />
      </>
    );
  }

  const activeMetric = METRICS.find((m) => m.key === metric) || METRICS[0];
  const prWeight = Math.max(...history.map((h) => h.maxWeight), 0);
  const pr1RM = Math.max(...history.map((h) => h.best1RM), 0);
  const prVolume = Math.max(...history.map((h) => h.volume), 0);

  return (
    <>
      <PageHeader
        title="Evolução"
        subtitle="Acompanhe sua progressão por exercício, semanal e mensal."
        action={
          <div className="dashboard-actions">
            <div className="segmented" role="tablist" aria-label="Visualização de evolução">
              <button type="button" className={`seg-btn ${view === 'exercise' ? 'active' : ''}`} onClick={() => setView('exercise')}>
                Por exercício
              </button>
              <button type="button" className={`seg-btn ${view === 'general' ? 'active' : ''}`} onClick={() => setView('general')}>
                Geral
              </button>
              <button type="button" className={`seg-btn ${view === 'weekly' ? 'active' : ''}`} onClick={() => setView('weekly')}>
                Semanal
              </button>
              <button type="button" className={`seg-btn ${view === 'monthly' ? 'active' : ''}`} onClick={() => setView('monthly')}>
                Mensal
              </button>
            </div>
            {view === 'exercise' && (
              <select
                aria-label="Selecionar exercício"
                className="select-inline"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {exercises.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            )}
          </div>
        }
      />

      {view === 'general' && (
        <>
          <div className="stats" style={{ marginBottom: 16 }}>
            <Card>
              <span className="muted">Treinos registrados</span>
              <strong className="stat">{dailySessions.length}</strong>
            </Card>
            <Card>
              <span className="muted">Média de volume/treino</span>
              <strong className="stat">
                {formatNumber(
                  dailySessions.length
                    ? Math.round(dailySessions.reduce((s, d) => s + d.volume, 0) / dailySessions.length)
                    : 0
                )}{' '}
                kg
              </strong>
            </Card>
            <Card>
              <span className="muted">Evolução mensal</span>
              <strong className="stat">{monthly.volumePct >= 0 ? `+${monthly.volumePct}%` : `${monthly.volumePct}%`}</strong>
            </Card>
          </div>

          <Card>
            <h2 className="card-title" style={{ marginBottom: 12 }}>Histórico geral por dia e treino</h2>
            <div className="period-list">
              {dailySessions.map((d) => (
                <div key={d.id} className="period-row">
                  <div>
                    <strong>{d.name} · {formatDate(d.date)}</strong>
                    <span className="muted">
                      {d.exercisesCount} exercícios · {d.setsCount} séries · <b>{formatNumber(d.volume)} kg</b>
                    </span>
                  </div>
                  <span className={`badge badge-${d.intensity}`}>
                    {d.intensity === 'up' && <><ArrowUpRight size={13} /> Mais pesado (+{d.pct}%)</>}
                    {d.intensity === 'down' && <><ArrowDownRight size={13} /> Mais leve ({d.pct}%)</>}
                    {d.intensity === 'hold' && <><Minus size={13} /> Estável</>}
                    {d.intensity === 'new' && <><Sparkles size={13} /> 1º registro</>}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {view === 'weekly' && (
        <>
          <div className="stats" style={{ marginBottom: 16 }}>
            <Card>
              <span className="muted">Treinos (7 dias)</span>
              <strong className="stat">{weekly.currCount}</strong>
              <span className="muted">Anterior: {weekly.prevCount}</span>
            </Card>
            <Card>
              <span className="muted">Volume semanal</span>
              <strong className="stat">{formatNumber(weekly.currVolume)} kg</strong>
              <span className="muted">Anterior: {formatNumber(weekly.prevVolume)} kg ({weekly.volumePct >= 0 ? `+${weekly.volumePct}%` : `${weekly.volumePct}%`})</span>
            </Card>
          </div>

          {!weekly.exercises.length ? (
            <EmptyState title="Sem treinos nos últimos 14 dias" text="Registre treinos para comparar a semana atual com a anterior." />
          ) : (
            <Card>
              <h2 className="card-title" style={{ marginBottom: 12 }}>Desempenho por exercício (semana atual × anterior)</h2>
              <div className="period-list">
                {weekly.exercises.map((ex) => (
                  <div key={ex.name} className="period-row">
                    <div>
                      <strong>{ex.name}</strong>
                      <span className="muted">
                        Carga: {formatNumber(ex.prevMaxWeight)} → <b>{formatNumber(ex.currMaxWeight)} kg</b>
                        {' · '}Reps méd.: {ex.prevAvgReps} → <b>{ex.currAvgReps}</b>
                      </span>
                    </div>
                    <StatusBadge status={ex.status} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {view === 'monthly' && (
        <>
          <div className="stats" style={{ marginBottom: 16 }}>
            <Card>
              <span className="muted">Treinos (30 dias)</span>
              <strong className="stat">{monthly.currCount}</strong>
              <span className="muted">Anterior: {monthly.prevCount}</span>
            </Card>
            <Card>
              <span className="muted">Volume mensal</span>
              <strong className="stat">{formatNumber(monthly.currVolume)} kg</strong>
              <span className="muted">Anterior: {formatNumber(monthly.prevVolume)} kg ({monthly.volumePct >= 0 ? `+${monthly.volumePct}%` : `${monthly.volumePct}%`})</span>
            </Card>
          </div>

          {monthly.chartData.length > 0 && (
            <Card>
              <h2 className="card-title" style={{ marginBottom: 12 }}>Histórico de volume no mês</h2>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={monthly.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4e6eb" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6c727f' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#6c727f' }} width={52} />
                    <Tooltip formatter={(v) => [`${formatNumber(v)} kg`, 'Volume']} contentStyle={{ borderRadius: 12, border: '1px solid #e4e6eb' }} />
                    <Bar dataKey="volume" fill="#4f5fe8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          <div className="compare-grid">
            <Card>
              <h3 className="card-title" style={{ marginBottom: 10 }}>Maior progresso no mês</h3>
              {!monthly.topProgress.length ? (
                <p className="muted">Nenhum exercício com aumento registrado ainda.</p>
              ) : (
                <div className="period-list">
                  {monthly.topProgress.map((ex) => (
                    <div key={ex.name} className="period-row">
                      <div>
                        <strong>{ex.name}</strong>
                        <span className="muted">{formatNumber(ex.prevMaxWeight)} → <b>{formatNumber(ex.currMaxWeight)} kg</b></span>
                      </div>
                      <StatusBadge status="up" />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <h3 className="card-title" style={{ marginBottom: 10 }}>Estagnação ou regressão</h3>
              {!monthly.attentionList.length ? (
                <p className="muted">Nenhum exercício estagnado ou em queda.</p>
              ) : (
                <div className="period-list">
                  {monthly.attentionList.map((ex) => (
                    <div key={ex.name} className="period-row">
                      <div>
                        <strong>{ex.name}</strong>
                        <span className="muted">{formatNumber(ex.prevMaxWeight)} → <b>{formatNumber(ex.currMaxWeight)} kg</b></span>
                      </div>
                      <StatusBadge status={ex.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {view === 'exercise' && (
        <>

      <div className="stats" style={{ marginBottom: 16 }}>
        <Card><span className="muted">Carga máxima (PR)</span><strong className="stat">{formatNumber(prWeight)} kg</strong></Card>
        <Card><span className="muted">Melhor 1RM est.</span><strong className="stat">{formatNumber(pr1RM)} kg</strong></Card>
        <Card><span className="muted">Maior volume</span><strong className="stat">{formatNumber(prVolume)} kg</strong></Card>
        <Card><span className="muted">Sessões</span><strong className="stat">{history.length}</strong></Card>
      </div>

      <Card>
        <div className="card-top" style={{ marginBottom: 16 }}>
          <div>
            <h2 className="card-title">{selected}</h2>
            <span className="muted">{activeMetric.label} ao longo do tempo</span>
          </div>
          <div className="segmented">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`seg-btn ${metric === m.key ? 'active' : ''}`}
                onClick={() => setMetric(m.key)}
              >
                {m.key === 'maxWeight' ? 'Carga' : m.key === 'best1RM' ? '1RM' : 'Volume'}
              </button>
            ))}
          </div>
        </div>

        <div className="chart-box">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="metricFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activeMetric.color} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={activeMetric.color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#dfe2e7" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5d6570' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5d6570' }} width={48} />
              <Tooltip
                formatter={(value) => [`${formatNumber(value)} ${activeMetric.unit}`, activeMetric.label]}
                labelFormatter={(label, payload) => payload?.[0]?.payload?.workoutName ? `${label} · ${payload[0].payload.workoutName}` : label}
              />
              <Area
                type="monotone"
                dataKey={activeMetric.key}
                stroke={activeMetric.color}
                strokeWidth={2.5}
                fill="url(#metricFill)"
                dot={{ r: 4, fill: activeMetric.color }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <div className="card-top" style={{ marginBottom: 16 }}>
          <div>
            <h2 className="card-title">Volume por treino</h2>
            <span className="muted">Últimos {workoutTrend.length} treinos registrados</span>
          </div>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={workoutTrend} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dfe2e7" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5d6570' }} />
              <YAxis tick={{ fontSize: 12, fill: '#5d6570' }} width={56} />
              <Tooltip
                formatter={(value) => [`${formatNumber(value)} kg`, 'Volume total']}
                labelFormatter={(label, payload) => payload?.[0]?.payload?.name ? `${label} · ${payload[0].payload.name}` : label}
              />
              <Bar dataKey="volume" fill="#23272e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
        </>
      )}
    </>
  );
}
