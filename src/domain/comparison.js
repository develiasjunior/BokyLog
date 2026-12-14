import { today } from '../utils';

export const CHALLENGE_TYPES = [
  { value: 'cutting', label: 'Cutting (Secar)' },
  { value: 'bulking', label: 'Bulking (Ganhar massa)' },
  { value: 'recomp', label: 'Recomposição corporal' },
  { value: 'manutencao', label: 'Manutenção' },
];

export const CHALLENGE_PRESET_DAYS = [15, 30, 60, 90];

export const emptyChallenge = () => ({
  type: 'cutting',
  title: '',
  days: 30,
  startDate: today(),
  photos: [],
  notes: [],
  finishedAt: null,
});

export function getChallengeLabel(type) {
  return CHALLENGE_TYPES.find((t) => t.value === type)?.label || type;
}

export function getChallengeProgress(challenge) {
  if (!challenge?.startDate) return { elapsed: 0, total: 0, pct: 0, remaining: 0, isCompleted: false };
  const start = new Date(`${challenge.startDate}T12:00:00`);
  const now = new Date(`${today()}T12:00:00`);
  const diffDays = Math.floor((now - start) / (1000 * 60 * 60 * 24)) + 1;
  const total = Math.max(1, Number(challenge.days) || 30);
  const elapsed = Math.max(1, Math.min(total, diffDays));
  const remaining = Math.max(0, total - elapsed);
  const pct = Math.min(100, Math.round((elapsed / total) * 100));
  const isCompleted = Boolean(challenge.finishedAt) || diffDays > total;
  return { elapsed, total, pct, remaining, isCompleted };
}
