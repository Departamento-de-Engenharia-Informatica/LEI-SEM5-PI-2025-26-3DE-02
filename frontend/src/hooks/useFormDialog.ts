import { useState, useCallback } from 'react';

export function useFormDialog<T>() {
  const [open, setOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<T | null>(null);

  const openCreate = useCallback(() => {
    setSelectedEntity(null);
    setOpen(true);
  }, []);

  const openEdit = useCallback((entity: T) => {
    setSelectedEntity(entity);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // Small delay to reset entity after dialog closes
    setTimeout(() => setSelectedEntity(null), 200);
  }, []);

  return {
    open,
    selectedEntity,
    openCreate,
    openEdit,
    close,
    setOpen,
  };
}

