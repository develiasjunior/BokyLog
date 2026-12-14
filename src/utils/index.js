export const createId = () => crypto.randomUUID();
// Data local no formato AAAA-MM-DD (evita o fuso UTC do toISOString)
export const today = () => new Date().toLocaleDateString('sv-SE');
export const formatDate = (iso) => new Date(`${iso}T00:00`).toLocaleDateString('pt-BR');
export const formatNumber = (n) => Number(n).toLocaleString('pt-BR');
