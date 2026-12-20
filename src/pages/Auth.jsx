import { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { Button, Card, Field } from '../components/ui';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim() || password.length < 6) {
      setError('Informe um e-mail válido e senha com pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (!data.session) {
          setInfo('Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.');
          setMode('login');
        }
      }
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('invalid login credentials')) {
        setError('E-mail ou senha inválidos.');
      } else if (msg.includes('already registered')) {
        setError('Este e-mail já está cadastrado.');
      } else if (msg.includes('email not confirmed')) {
        setError('Confirme seu e-mail antes de entrar.');
      } else {
        setError('Não foi possível autenticar. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="onboarding-shell">
      <Card className="onboarding-card holo-edge">
        <strong className="brand onboarding-brand">Boky<span>Log</span></strong>
        <h1>{mode === 'login' ? 'Entrar na sua conta' : 'Criar conta'}</h1>
        <p className="muted">
          Seus treinos, cardios e fotos ficam salvos na nuvem para acessar de qualquer dispositivo.
        </p>

        <form onSubmit={handleSubmit} className="onboarding-form">
          <Field label="E-mail">
            <input
              type="email"
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </Field>
          <Field label="Senha">
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>

          {error && <p className="error">{error}</p>}
          {info && <p className="toast toast-ok" style={{ marginTop: 0 }}>{info}</p>}

          <Button type="submit" className="onboarding-submit" disabled={loading}>
            {mode === 'login' ? <><LogIn size={17} /> {loading ? 'Entrando…' : 'Entrar'}</> : <><UserPlus size={17} /> {loading ? 'Criando…' : 'Criar conta'}</>}
          </Button>
        </form>

        <button
          type="button"
          className="link-btn"
          style={{ justifySelf: 'center', marginTop: 6 }}
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError('');
            setInfo('');
          }}
        >
          {mode === 'login' ? 'Não tem conta? Criar agora' : 'Já tem conta? Entrar'}
        </button>
      </Card>
    </div>
  );
}
