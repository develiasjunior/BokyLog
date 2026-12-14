import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Button, Card, Field } from '../components/ui';
import { validateProfile } from '../domain/validation';

export default function Onboarding() {
  const { saveProfile } = useData();
  const [form, setForm] = useState({ name: '', weight: '', height: '' });
  const [errors, setErrors] = useState({});

  function handleSubmit(e) {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    saveProfile(form);
  }

  return (
    <div className="onboarding-shell">
      <Card className="onboarding-card holo-edge">
        <strong className="brand onboarding-brand">Boky<span>Log</span></strong>
        <h1>Crie seu perfil</h1>
        <p className="muted">Preencha seus dados básicos para personalizar seu painel de treinos.</p>

        <form onSubmit={handleSubmit} className="onboarding-form">
          <Field label="Nome" error={errors.name}>
            <input
              type="text"
              placeholder="Como devemos te chamar?"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoFocus
            />
          </Field>

          <div className="form-grid">
            <Field label="Peso (kg)" error={errors.weight}>
              <input
                type="number"
                min="1"
                step="0.1"
                inputMode="decimal"
                placeholder="Ex.: 75.5"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
              />
            </Field>
            <Field label="Altura (cm)" error={errors.height}>
              <input
                type="number"
                min="50"
                max="260"
                inputMode="numeric"
                placeholder="Ex.: 175"
                value={form.height}
                onChange={(e) => setForm({ ...form, height: e.target.value })}
              />
            </Field>
          </div>

          <Button type="submit" className="onboarding-submit">
            Começar a treinar <ArrowRight size={18} />
          </Button>
        </form>
      </Card>
    </div>
  );
}
