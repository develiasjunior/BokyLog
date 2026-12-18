import { useCallback, useEffect, useState } from 'react';

export function useCollection(repository) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setItems(await repository.getAll());
      setError(null);
    } catch {
      setError('Não foi possível carregar os dados salvos.');
    } finally {
      setLoading(false);
    }
  }, [repository]);

  useEffect(() => { reload(); }, [reload]);

  const save = useCallback(async (item) => {
    const saved = await repository.save(item);
    await reload();
    return saved;
  }, [repository, reload]);

  const remove = useCallback(async (id) => {
    await repository.remove(id);
    await reload();
  }, [repository, reload]);

  return { items, loading, error, save, remove, reload };
}
