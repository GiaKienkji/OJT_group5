const STORAGE_KEY = 'soms_parent_procedure_confirmations_v1';

export interface ParentConfirmationRecord {
  confirmedAt: string;
  confirmedBy: string;
}

export function getParentConfirmations(): Record<string, ParentConfirmationRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function markParentConfirmed(itemKey: string, confirmedBy = 'Phụ huynh'): ParentConfirmationRecord {
  const all = getParentConfirmations();
  const record: ParentConfirmationRecord = {
    confirmedAt: new Date().toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }),
    confirmedBy
  };
  all[itemKey] = record;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return record;
}
