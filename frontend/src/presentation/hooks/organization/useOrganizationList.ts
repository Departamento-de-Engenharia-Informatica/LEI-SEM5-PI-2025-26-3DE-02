/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for organization list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { organizationContainer } from '@/infrastructure/organization/di/organizationContainer';
import { Organization } from '@/domain/organization/entities/Organization';

export function useOrganizationList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: organizations = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => organizationContainer.getAllOrganizationsUseCase().execute(),
  });

  const filteredOrganizations = useMemo(() => {
    if (!searchQuery) return organizations;

    const query = searchQuery.toLowerCase();
    return organizations.filter(
      (org: Organization) =>
        org.legalName.toLowerCase().includes(query) ||
        org.alternativeName.toLowerCase().includes(query) ||
        org.id.toLowerCase().includes(query) ||
        org.taxNumber.toLowerCase().includes(query)
    );
  }, [organizations, searchQuery]);

  return {
    organizations: filteredOrganizations,
    allOrganizations: organizations,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}