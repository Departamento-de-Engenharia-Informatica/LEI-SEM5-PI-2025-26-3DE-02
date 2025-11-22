import { UserManagement } from '@/domain/auth/entities/UserManagement';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/presentation/components/ui/table';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface UserManagementTableProps {
  users: UserManagement[];
  onRowClick: (user: UserManagement) => void;
}

export function UserManagementTable({ users, onRowClick }: UserManagementTableProps) {
  const { t } = useTranslation();
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Administrator':
        return 'bg-red-100 text-red-800 hover:bg-red-200';
      case 'PortAuthorityOfficer':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'LogisticsOperator':
        return 'bg-green-100 text-green-800 hover:bg-green-200';
      case 'ShippingAgent':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return t('userManagement.table.never');
    return new Date(date).toLocaleString();
  };

  if (users.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">{t('userManagement.noRecords')}</p>
        <p className="text-sm mt-2">{t('userManagement.tryAdjusting')}</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-white shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold">{t('userManagement.table.email')}</TableHead>
            <TableHead className="font-semibold">{t('userManagement.table.name')}</TableHead>
            <TableHead className="font-semibold">{t('userManagement.table.role')}</TableHead>
            <TableHead className="font-semibold">{t('userManagement.table.status')}</TableHead>
            <TableHead className="font-semibold">{t('userManagement.table.lastLogin')}</TableHead>
            <TableHead className="font-semibold text-right">{t('userManagement.table.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow
              key={user.id}
              className="cursor-pointer hover:bg-gray-50 transition-colors"
            >
              <TableCell className="font-medium">{user.email}</TableCell>
              <TableCell>{user.name}</TableCell>
              <TableCell>
                <Badge className={`${getRoleBadgeColor(user.role)} font-semibold`}>
                  {t(`userManagement.roles.${user.role}`)}
                </Badge>
              </TableCell>
              <TableCell>
                {user.isActive ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    <span className="font-medium">{t('userManagement.status.active')}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-red-600">
                    <XCircle className="w-4 h-4" />
                    <span className="font-medium">{t('userManagement.status.inactive')}</span>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(user.lastLoginAt)}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRowClick(user)}
                  className="hover:bg-blue-50"
                >
                  {t('userManagement.actions.manage')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
