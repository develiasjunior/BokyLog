// Único arquivo que conhece o LocalStorage. Para usar um backend,
// troque esta implementação (ou os repositórios) por chamadas fetch.
const PREFIX = 'bokylog:';

export const storage = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  },
};
