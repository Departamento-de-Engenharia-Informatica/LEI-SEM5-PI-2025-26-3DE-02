/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for qualification list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { qualificationContainer } from '@/infrastructure/qualification/di/qualificationContainer';
import { Qualification } from '@/domain/qualification/entities/Qualification';

export function useQualificationList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: qualifications = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['qualifications'],
    queryFn: () => qualificationContainer.getAllQualificationsUseCase().execute(),
  });

  const filteredQualifications = useMemo(() => {
    if (!searchQuery) return qualifications;

    const query = searchQuery.toLowerCase();
    return qualifications.filter(
      (qual: Qualification) =>
        qual.name.toLowerCase().includes(query) ||
        qual.code.toLowerCase().includes(query)
    );
  }, [qualifications, searchQuery]);

  return {
    qualifications: filteredQualifications,
    allQualifications: qualifications,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}