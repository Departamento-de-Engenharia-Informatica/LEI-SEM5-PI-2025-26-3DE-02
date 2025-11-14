import { Loader2 } from 'lucide-react';

export function UserManagementLoadingState() {
  return (
    <div className="flex flex-col items-center justify-center h-64 space-y-4">
      <Loader2 className="w-12 h-12 animate-spin text-primary" />
      <p className="text-lg font-medium text-muted-foreground">Loading users...</p>
    </div>
  );
}
