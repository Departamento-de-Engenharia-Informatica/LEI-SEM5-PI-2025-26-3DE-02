/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for dock list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { dockContainer } from '@/infrastructure/dock/di/dockContainer';
import { Dock } from '@/domain/dock/entities/Dock';

export function useDockList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: docks = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['docks'],
    queryFn: () => dockContainer.getAllDocksUseCase().execute(),
  });

  const filteredDocks = useMemo(() => {
    if (!searchQuery) return docks;

    const query = searchQuery.toLowerCase();
    return docks.filter(
      (dock: Dock) =>
        dock.name.toLowerCase().includes(query) ||
        dock.terminal.toLowerCase().includes(query) ||
        dock.berth.toLowerCase().includes(query)
    );
  }, [docks, searchQuery]);

  return {
    docks: filteredDocks,
    allDocks: docks,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}

