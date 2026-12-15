import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LinkedChild } from '../types/parent.types';
import { parentApi } from '../services/parentApi';

interface SelectedChildContextType {
  childrenList: LinkedChild[];
  selectedChild: LinkedChild | null;
  setSelectedChild: (child: LinkedChild) => void;
  selectChildById: (studentId: string) => void;
  isLoading: boolean;
  error: string | null;
  refreshChildren: () => Promise<void>;
}

const SelectedChildContext = createContext<SelectedChildContextType | undefined>(undefined);

const SELECTED_CHILD_KEY = 'soms_parent_selected_child_id';

export const SelectedChildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [childrenList, setChildrenList] = useState<LinkedChild[]>([]);
  const [selectedChild, setSelectedChildState] = useState<LinkedChild | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadChildren = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setError(null);
    try {
      const data = await parentApi.getChildren();
      setChildrenList(data);
      if (!data.length) setSelectedChildState(null);

      const savedChildId = localStorage.getItem(SELECTED_CHILD_KEY);
      const matched = data.find(c => c.studentId === savedChildId);

      if (matched) {
        setSelectedChildState(matched);
      } else if (data.length > 0) {
        setSelectedChildState(data[0]);
        localStorage.setItem(SELECTED_CHILD_KEY, data[0].studentId);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách con em.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  const setSelectedChild = (child: LinkedChild) => {
    setSelectedChildState(child);
    localStorage.setItem(SELECTED_CHILD_KEY, child.studentId);
  };

  const selectChildById = (studentId: string) => {
    const found = childrenList.find(c => c.studentId === studentId);
    if (found) {
      setSelectedChild(found);
    }
  };

  return (
    <SelectedChildContext.Provider
      value={{
        childrenList,
        selectedChild,
        setSelectedChild,
        selectChildById,
        isLoading,
        error,
        refreshChildren: loadChildren
      }}
    >
      {children}
    </SelectedChildContext.Provider>
  );
};

export const useSelectedChild = () => {
  const context = useContext(SelectedChildContext);
  if (!context) {
    throw new Error('useSelectedChild must be used within a SelectedChildProvider');
  }
  return context;
};
