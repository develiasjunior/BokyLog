import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useCollection } from '../hooks/useCollection';
import {
  workoutRepository,
  templateRepository,
  cardioRepository,
  challengeRepository,
} from '../services/storage/repositories';
import { storage } from '../services/storage/localStorageAdapter';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profile, setProfile] = useState(() => (isSupabaseConfigured ? null : storage.read('profile', null)));
  const [profileLoading, setProfileLoading] = useState(isSupabaseConfigured);
  const lastUserIdRef = useRef(undefined);

  const workouts = useCollection(workoutRepository);
  const templates = useCollection(templateRepository);
  const cardio = useCollection(cardioRepository);
  const challenges = useCollection(challengeRepository);

  const reloadAll = useCallback(async (currentUser) => {
    if (!isSupabaseConfigured) return;
    if (!currentUser) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('name, weight, height, avatar, updated_at')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (!error && data) {
        setProfile({
          name: data.name,
          weight: Number(data.weight),
          height: Number(data.height),
          avatar: data.avatar || null,
          updatedAt: data.updated_at,
        });
      } else {
        setProfile(null);
      }
    } finally {
      setProfileLoading(false);
    }

    await Promise.all([
      workouts.reload(),
      templates.reload(),
      cardio.reload(),
      challenges.reload(),
    ]);
  }, [workouts.reload, templates.reload, cardio.reload, challenges.reload]);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data?.session?.user || null;
      lastUserIdRef.current = sessionUser?.id || null;
      setUser(sessionUser);
      setAuthLoading(false);
      reloadAll(sessionUser);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return;
      const sessionUser = session?.user || null;
      const nextId = sessionUser?.id || null;
      if (nextId === lastUserIdRef.current) return;
      lastUserIdRef.current = nextId;
      setUser(sessionUser);
      reloadAll(sessionUser);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [reloadAll]);

  const saveProfile = useCallback(async (data) => {
    const next = {
      name: data.name.trim(),
      weight: Number(data.weight),
      height: Number(data.height),
      avatar: data.avatar || null,
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && user) {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        name: next.name,
        weight: next.weight,
        height: next.height,
        avatar: next.avatar,
        updated_at: next.updatedAt,
      });
      if (error) throw error;
    } else {
      storage.write('profile', next);
    }

    setProfile(next);
    return next;
  }, [user]);

  const signOut = useCallback(async () => {
    sessionStorage.removeItem('bokylog:workout_draft');
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
  }, []);

  return (
    <DataContext.Provider
      value={{
        workouts,
        templates,
        cardio,
        challenges,
        profile,
        profileLoading,
        saveProfile,
        user,
        authLoading,
        signOut,
        isSupabaseConfigured,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData precisa estar dentro de <DataProvider>');
  return ctx;
}
