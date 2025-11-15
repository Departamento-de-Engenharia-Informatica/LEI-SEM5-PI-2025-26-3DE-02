import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export function useVesselVisitList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: vesselVisits = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<VesselVisit[], Error>({
    queryKey: ['vesselVisits'],
    queryFn: () => vesselVisitContainer.getAllVesselVisitsUseCase().execute(),
  });

  const filteredVesselVisits = vesselVisits.filter((visit) => {
    const query = searchQuery.toLowerCase();
    return (
      visit.imoNumber.toLowerCase().includes(query) ||
      visit.status.toLowerCase().includes(query) ||
      (visit.assignedDockId?.toString() || '').includes(query)
    );
  });

  return {
    vesselVisits: filteredVesselVisits,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}