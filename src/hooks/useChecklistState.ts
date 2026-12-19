import { useCallback, useEffect, useState } from 'react';
import type { ChecklistStorage } from '../types';

const STORAGE_KEY = 'ctv_checklist_v1';

const EMPTY_STORAGE: ChecklistStorage = {
  checked: {},
  starred: {},
  notes: {},
};

function loadInitialStorage(): ChecklistStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORAGE;
    const parsed = JSON.parse(raw) as Partial<ChecklistStorage>;
    return {
      checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
      starred: parsed.starred && typeof parsed.starred === 'object' ? parsed.starred : {},
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
    };
  } catch {
    return EMPTY_STORAGE;
  }
}

export interface BulkUndoState {
  label: string;
  previousChecked: Record<string, string>;
}

export function useChecklistState() {
  const [state, setState] = useState<ChecklistStorage>(loadInitialStorage);
  const [undoState, setUndoState] = useState<BulkUndoState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [state]);

  const isChecked = useCallback(
    (id: string) => Boolean(state.checked[id]),
    [state.checked]
  );

  const isStarred = useCallback(
    (id: string) => Boolean(state.starred[id]),
    [state.starred]
  );

  const getNote = useCallback(
    (id: string) => state.notes[id] ?? '',
    [state.notes]
  );

  const toggleChecked = useCallback((id: string) => {
    setUndoState(null);
    setState((prev) => {
      const nextChecked = { ...prev.checked };
      if (nextChecked[id]) {
        delete nextChecked[id];
      } else {
        nextChecked[id] = new Date().toISOString();
      }
      return { ...prev, checked: nextChecked };
    });
  }, []);

  const toggleStarred = useCallback((id: string) => {
    setState((prev) => {
      const nextStarred = { ...prev.starred };
      if (nextStarred[id]) {
        delete nextStarred[id];
      } else {
        nextStarred[id] = true;
      }
      return { ...prev, starred: nextStarred };
    });
  }, []);

  const setNote = useCallback((id: string, text: string) => {
    setState((prev) => {
      const nextNotes = { ...prev.notes };
      if (text.trim().length === 0) {
        delete nextNotes[id];
      } else {
        nextNotes[id] = text;
      }
      return { ...prev, notes: nextNotes };
    });
  }, []);

  const bulkSetChecked = useCallback((ids: string[], checkedValue: boolean, label: string) => {
    if (ids.length === 0) return;
    setState((prev) => {
      setUndoState({ label, previousChecked: { ...prev.checked } });
      const nextChecked = { ...prev.checked };
      const now = new Date().toISOString();
      for (const id of ids) {
        if (checkedValue) {
          if (!nextChecked[id]) nextChecked[id] = now;
        } else {
          delete nextChecked[id];
        }
      }
      return { ...prev, checked: nextChecked };
    });
  }, []);

  const undoLastBulk = useCallback(() => {
    if (!undoState) return;
    const restore = undoState.previousChecked;
    setState((prev) => ({ ...prev, checked: restore }));
    setUndoState(null);
  }, [undoState]);

  const dismissUndo = useCallback(() => {
    setUndoState(null);
  }, []);

  const exportBackup = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      ...state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `casey-travel-checklist-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [state]);

  const importBackup = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<ChecklistStorage>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid backup file format.' };
      }
      const next: ChecklistStorage = {
        checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
        starred: parsed.starred && typeof parsed.starred === 'object' ? parsed.starred : {},
        notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      };
      setUndoState(null);
      setState(next);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  return {
    checkedMap: state.checked,
    starredMap: state.starred,
    notesMap: state.notes,
    isChecked,
    isStarred,
    getNote,
    toggleChecked,
    toggleStarred,
    setNote,
    bulkSetChecked,
    undoState,
    undoLastBulk,
    dismissUndo,
    exportBackup,
    importBackup,
  };
}
