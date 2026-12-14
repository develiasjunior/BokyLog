import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { formatDate, formatNumber } from '../utils';

const METRICS = [
  { key: 'maxWeight', label: 'Carga máxima (kg)', unit: 'kg', color: '#4f5fe8' },
  { key: 'best1RM', label: '1RM estimado (kg)', unit: 'kg', color: '#1f9d66' },
  { key: 'volume', label: 'Volume da sessão (kg)', unit: 'kg', color: '#d6912c' },
];

export default function Progress() {
  const { workouts } = useData();
  const exercises = useMemo(() => getUniqueExerciseNames(workouts.items), [workouts.items]);
  const [selected, setSelected] = useState('');
  const [metric, setMetric] = useState('maxWeight');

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
        subtitle="Acompanhe sua progressão de carga, 1RM estimado e volume."
        action={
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
        }
      />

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
  );
}
