import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/presentation/components/ui/alert';

interface UserManagementErrorStateProps {
  error: Error;
}

export function UserManagementErrorState({ error }: UserManagementErrorStateProps) {
  return (
    <div className="flex items-center justify-center h-64">
      <Alert variant="destructive" className="max-w-md">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Users</AlertTitle>
        <AlertDescription>
          {error.message || 'Failed to load users. Please try again later.'}
        </AlertDescription>
      </Alert>
    </div>
  );
}
