/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for storage area list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer';
import { StorageArea } from '@/domain/storage-area/entities/StorageArea';

export function useStorageAreaList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: storageAreas = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['storageAreas'],
    queryFn: () => storageAreaContainer.getAllStorageAreasUseCase().execute(),
  });

  const filteredStorageAreas = useMemo(() => {
    if (!searchQuery) return storageAreas;

    const query = searchQuery.toLowerCase();
    return storageAreas.filter(
      (storageArea: StorageArea) =>
        storageArea.type.toLowerCase().includes(query) ||
        storageArea.location.toLowerCase().includes(query)
    );
  }, [storageAreas, searchQuery]);

  return {
    storageAreas: filteredStorageAreas,
    allStorageAreas: storageAreas,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}
