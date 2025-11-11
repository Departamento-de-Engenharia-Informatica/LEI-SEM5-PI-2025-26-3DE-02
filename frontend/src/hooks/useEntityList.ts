import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

interface UseEntityListProps<T> {
  queryKey: string | string[];
  queryFn: () => Promise<T[]>;
  searchFields?: (keyof T)[];
  initialSearch?: string;
}

export function useEntityList<T extends Record<string, any>>({
  queryKey,
  queryFn,
  searchFields = [],
  initialSearch = '',
}: UseEntityListProps<T>) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);

  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: Array.isArray(queryKey) ? queryKey : [queryKey],
    queryFn,
  });

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return data;

    const query = searchQuery.toLowerCase();
    return data.filter((item) =>
      searchFields.some((field) => {
        const value = item[field];
        if (value == null) return false;
        return String(value).toLowerCase().includes(query);
      })
    );
  }, [data, searchQuery, searchFields]);

  return {
    data,
    filteredData,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}

