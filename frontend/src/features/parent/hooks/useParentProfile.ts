import { useState, useEffect } from 'react';
import { ParentProfile } from '../types/parent.types';
import { parentApi } from '../services/parentApi';

export const useParentProfile = () => {
  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await parentApi.getProfile();
      setProfile(data);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải hồ sơ phụ huynh');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return { profile, isLoading, error, refresh };
};
