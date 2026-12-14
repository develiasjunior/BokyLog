import { storage } from './localStorageAdapter';
import { createId } from '../../utils';

// Métodos assíncronos de propósito: a interface já fica pronta para uma API.
function createRepository(key) {
  return {
    async getAll() {
      return storage.read(key, []);
    },
    async save(item) {
      const all = storage.read(key, []);
      const now = new Date().toISOString();
      const exists = item.id && all.some((i) => i.id === item.id);
      const saved = exists
        ? { ...item, updatedAt: now }
        : { ...item, id: createId(), createdAt: now, updatedAt: now };
      storage.write(key, exists ? all.map((i) => (i.id === saved.id ? saved : i)) : [...all, saved]);
      return saved;
    },
    async remove(id) {
      storage.write(key, storage.read(key, []).filter((i) => i.id !== id));
    },
  };
}

export const workoutRepository = createRepository('workouts');
export const templateRepository = createRepository('templates');
export const cardioRepository = createRepository('cardio');
export const challengeRepository = createRepository('challenges');
