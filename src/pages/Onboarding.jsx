import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useData } from '../context/DataProvider';
import { Avatar, Button, Card, Field } from '../components/ui';
import { validateProfile } from '../domain/validation';
import { compressImageFile } from '../utils/image';

export default function Onboarding() {
  const { saveProfile } = useData();
  const [form, setForm] = useState({ name: '', weight: '', height: '', avatar: null });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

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

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await saveProfile(form);
    } catch (err) {
      setSubmitError(err?.message || 'Erro ao salvar perfil. Verifique se o schema.sql foi executado no Supabase.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="onboarding-shell">
      <Card className="onboarding-card holo-edge">
        <strong className="brand onboarding-brand">Boky<span>Log</span></strong>
        <h1>Crie seu perfil</h1>
        <p className="muted">Preencha seus dados básicos para personalizar seu painel de treinos.</p>

        <form onSubmit={handleSubmit} className="onboarding-form">
          <div className="avatar-picker">
            <Avatar src={form.avatar} name={form.name} size={56} />
            <div className="avatar-picker-actions">
              <label className="btn btn-ghost btn-sm">
                Escolher avatar (opcional)
                <input type="file" accept="image/*" hidden onChange={handleAvatarChange} />
              </label>
              {errors.avatar && <small className="error">{errors.avatar}</small>}
            </div>
          </div>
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

          {submitError && <p className="error">{submitError}</p>}

          <Button type="submit" className="onboarding-submit" disabled={saving}>
            {saving ? 'Salvando…' : <>Começar a treinar <ArrowRight size={18} /></>}
          </Button>
        </form>
      </Card>
    </div>
  );
}
