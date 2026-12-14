import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, X } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, EmptyState, Field, PageHeader } from '../components/ui';
import { workoutVolume } from '../domain/workout';
import { validateProfile } from '../domain/validation';
import { formatDate, formatNumber } from '../utils';

export default function Dashboard() {
  const { workouts, profile, saveProfile } = useData();
  const [editingProfile, setEditingProfile] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  if (workouts.loading) return null;
  if (workouts.error) return <EmptyState title="Erro ao carregar" text={workouts.error} />;

  const list = [...workouts.items].sort((a, b) => b.date.localeCompare(a.date));
  const imc = profile ? profile.weight / ((profile.height / 100) ** 2) : 0;

  function openEdit() {
    setForm({
      name: profile.name,
      weight: String(profile.weight),
      height: String(profile.height),
    });
    setErrors({});
    setEditingProfile(true);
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
      subtitle="Seu resumo de treinos e medidas."
      action={
        <Button variant="ghost" onClick={editingProfile ? () => setEditingProfile(false) : openEdit}>
          {editingProfile ? <><X size={16} /> Cancelar</> : <><Pencil size={16} /> Editar perfil</>}
        </Button>
      }
    />
  );

  const profileSection = editingProfile ? (
    <Card>
      <h2 className="card-title" style={{ marginBottom: 12 }}>Atualizar dados</h2>
      <form onSubmit={handleSaveProfile} className="onboarding-form">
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
      <div><span className="muted">Peso atual</span><strong>{formatNumber(profile.weight)} kg</strong></div>
      <div><span className="muted">Altura</span><strong>{formatNumber(profile.height)} cm</strong></div>
      <div><span className="muted">IMC</span><strong>{imc.toFixed(1).replace('.', ',')}</strong></div>
    </Card>
  );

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
