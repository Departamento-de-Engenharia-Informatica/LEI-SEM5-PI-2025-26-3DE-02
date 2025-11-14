/**
 * Presentation Layer - Custom Hook for List Operations
 * Manages state and operations for staff member list
 */
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer';
import { StaffMember } from '@/domain/staff-member/entities/StaffMember';

export function useStaffMemberList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: staffMembers = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['staffMembers'],
    queryFn: () => staffMemberContainer.getAllStaffMembersUseCase().execute(),
  });

  const filteredStaffMembers = useMemo(() => {
    if (!searchQuery) return staffMembers;

    const query = searchQuery.toLowerCase();
    return staffMembers.filter(
      (member: StaffMember) =>
        member.shortName.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.status.toLowerCase().includes(query) ||
        (member.id && member.id.toLowerCase().includes(query)) ||
        (member.qualifications && member.qualifications.some(q => q.toLowerCase().includes(query)))
    );
  }, [staffMembers, searchQuery]);

  return {
    staffMembers: filteredStaffMembers,
    allStaffMembers: staffMembers,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
    refetch,
  };
}