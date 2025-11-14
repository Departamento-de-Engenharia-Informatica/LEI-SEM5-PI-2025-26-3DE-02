import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { representativeContainer } from '@/infrastructure/representative/di/representativeContainer';
import { Representative } from '@/domain/representative/entities/Representative';

export function useRepresentativeList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: representatives = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['representatives'],
    queryFn: () => representativeContainer.getAllRepresentativesUseCase().execute(),
  });

  const filteredRepresentatives = useMemo(() => {
    if (!searchQuery) return representatives;

    const query = searchQuery.toLowerCase();
    return representatives.filter(
      (rep: Representative) =>
        rep.name.toLowerCase().includes(query) ||
        rep.email.toLowerCase().includes(query) ||
        rep.nationality.toLowerCase().includes(query) ||
        String(rep.citizenId).includes(query)
    );
  }, [representatives, searchQuery]);

  return {
    representatives: filteredRepresentatives,
    allRepresentatives: representatives,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}