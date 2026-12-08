import { useState, useEffect } from 'react';
import { LinkedChild } from '../types/parent.types';
import { parentApi } from '../services/parentApi';

export const useParentChildren = () => {
  const [children, setChildren] = useState<LinkedChild[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await parentApi.getChildren();
      setChildren(data);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách con em');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return { children, isLoading, error, refresh };
};
