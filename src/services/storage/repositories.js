import { storage } from './localStorageAdapter';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { createId } from '../../utils';

async function getAuthUserId() {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getUser();
  return data?.user?.id || null;
}

function createRepository(table) {
  return {
    async getAll() {
      const userId = await getAuthUserId();
      if (!userId) return storage.read(table, []);

      const { data, error } = await supabase
        .from(table)
        .select('data')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data || []).map((row) => row.data);
    },

    async save(item) {
      const now = new Date().toISOString();
      const id = item.id || createId();
      const saved = {
        ...item,
        id,
        createdAt: item.createdAt || now,
        updatedAt: now,
      };

      const userId = await getAuthUserId();
      if (!userId) {
        const all = storage.read(table, []);
        const exists = all.some((i) => i.id === id);
        storage.write(table, exists ? all.map((i) => (i.id === id ? saved : i)) : [...all, saved]);
        return saved;
      }

      const { error } = await supabase.from(table).upsert({
        id,
        user_id: userId,
        data: saved,
        created_at: saved.createdAt,
        updated_at: saved.updatedAt,
      });

      if (error) throw error;
      return saved;
    },

    async remove(id) {
      const userId = await getAuthUserId();
      if (!userId) {
        storage.write(table, storage.read(table, []).filter((i) => i.id !== id));
        return;
      }

      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) throw error;
    },
  };
}

export const workoutRepository = createRepository('workouts');
export const templateRepository = createRepository('templates');
export const cardioRepository = createRepository('cardio');
export const challengeRepository = createRepository('challenges');
