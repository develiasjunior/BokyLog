import { createContext, useCallback, useContext, useState } from 'react';
import { useCollection } from '../hooks/useCollection';
import {
  workoutRepository,
  templateRepository,
  cardioRepository,
  challengeRepository,
} from '../services/storage/repositories';
import { storage } from '../services/storage/localStorageAdapter';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const workouts = useCollection(workoutRepository);
  const templates = useCollection(templateRepository);
  const cardio = useCollection(cardioRepository);
  const challenges = useCollection(challengeRepository);
  const [profile, setProfile] = useState(() => storage.read('profile', null));

  const saveProfile = useCallback((data) => {
    const next = {
      name: data.name.trim(),
      weight: Number(data.weight),
      height: Number(data.height),
      avatar: data.avatar || null,
      updatedAt: new Date().toISOString(),
    };
    storage.write('profile', next);
    setProfile(next);
    return next;
  }, []);

  return (
    <DataContext.Provider value={{ workouts, templates, cardio, challenges, profile, saveProfile }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData precisa estar dentro de <DataProvider>');
  return ctx;
}
