/**
* Presentation Layer - Custom Hook for List Operations
* Manages state and operations for resource list
*/
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer';
import { Resource } from '@/domain/resource/entities/Resource';

export function useResourceList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: resources = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['resources'],
    queryFn: () => resourceContainer.getAllResourcesUseCase().execute(),
  });

  const filteredResources = useMemo(() => {
    if (!searchQuery) return resources;

    const query = searchQuery.toLowerCase();
    return resources.filter(
      (resource: Resource) =>
        resource.code.toLowerCase().includes(query) ||
        resource.description.toLowerCase().includes(query) ||
        resource.kind.toLowerCase().includes(query) ||
        resource.status.toLowerCase().includes(query)
    );
  }, [resources, searchQuery]);

  return {
    resources: filteredResources,
    allResources: resources,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}