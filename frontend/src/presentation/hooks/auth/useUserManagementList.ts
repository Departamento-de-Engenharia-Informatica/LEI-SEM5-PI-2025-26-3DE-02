import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { userManagementContainer } from '@/infrastructure/auth/di/userManagementContainer';

export function useUserManagementList() {
  const [searchQuery, setSearchQuery] = useState('');

  const {
    data: users = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['users'],
    queryFn: () => userManagementContainer.getAllUsersUseCase().execute(),
  });

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;

    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.email.toLowerCase().includes(query) ||
        user.name.toLowerCase().includes(query) ||
        user.id.toLowerCase().includes(query) ||
        user.role.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  return {
    users: filteredUsers,
    isLoading,
    isError,
    error,
    searchQuery,
    setSearchQuery,
  };
}
