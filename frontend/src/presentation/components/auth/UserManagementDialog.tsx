import { useEffect } from 'react';
import { UserManagement } from '@/domain/auth/entities/UserManagement';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/presentation/hooks/use-toast';
import { 
  userManagementValidationSchema, 
  createUserValidationSchema 
} from '@/domain/auth/validation/userManagementValidation';
import { userManagementContainer } from '@/infrastructure/auth/di/userManagementContainer';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/presentation/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/presentation/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/presentation/components/ui/select';
import { Input } from '@/presentation/components/ui/input';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { Loader2, Mail, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Role } from '@/domain/auth/entities/User';

interface UserManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserManagement | null;
}

export function UserManagementDialog({ open, onOpenChange, user }: UserManagementDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditMode = !!user;

  const form = useForm<any>({
    resolver: zodResolver(isEditMode ? userManagementValidationSchema : createUserValidationSchema),
    defaultValues: isEditMode
      ? { role: user?.role || 'NoPermission' }
      : { email: '', name: '', role: 'NoPermission' as Role },
  });

  // Reset form when user changes or dialog opens/closes
  useEffect(() => {
    if (open) {
      if (user) {
        form.reset({ role: user.role });
      } else {
        form.reset({ email: '', name: '', role: 'NoPermission' as Role });
      }
    }
  }, [user, form, open]);

  const createUserMutation = useMutation({
    mutationFn: (data: { email: string; name: string; role: Role }) => {
      return userManagementContainer.createUserUseCase().execute(data);
    },
    onSuccess: (data) => {
      toast({
        title: '✅ User Registered',
        description: `${data.email} has been registered. An activation email has been sent.`,
        variant: 'default',
        duration: 3000,
        className: 'bg-green-50 border-green-200',
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.detail || 
        error?.response?.data?.message || 
        error?.message || 
        'Failed to create user';
      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: (data: { role: Role }) => {
      if (!user) throw new Error('No user selected');
      return userManagementContainer.updateUserRoleUseCase().execute(user.id, { role: data.role });
    },
    onSuccess: (data) => {
      toast({
        title: '✅ Role Updated',
        description: `${user?.email}'s role has been updated to ${data.role}.`,
        variant: 'default',
        duration: 3000,
        className: 'bg-green-50 border-green-200',
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.detail || 
        error?.response?.data?.message || 
        error?.message || 
        'Failed to update user role';
      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const cancelActivationMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('No user selected');
      return userManagementContainer.cancelActivationUseCase().execute(user.id);
    },
    onSuccess: () => {
      toast({
        title: '✅ Activation Cancelled',
        description: `Registration for ${user?.email} has been cancelled.`,
        variant: 'default',
        duration: 3000,
        className: 'bg-green-50 border-green-200',
      });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onOpenChange(false);
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.detail || 
        error?.response?.data?.message || 
        error?.message || 
        'Failed to cancel activation';
      toast({
        title: '❌ Error',
        description: message,
        variant: 'destructive',
        duration: 5000,
      });
    },
  });

  const handleSubmit = (data: any) => {
    if (isEditMode) {
      updateRoleMutation.mutate({ role: data.role });
    } else {
      createUserMutation.mutate(data);
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleString();
  };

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

  const isPending = createUserMutation.isPending || updateRoleMutation.isPending || cancelActivationMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-white p-6 rounded-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {isEditMode ? 'Update User Role' : 'Register New User'}
          </DialogTitle>
          <DialogDescription>
            {isEditMode 
              ? 'Update the internal role for this user'
              : 'Register a new user and assign their role. An activation email will be sent automatically.'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* User Information (Edit Mode Only) */}
          {isEditMode && user && (
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold text-lg mb-3">User Information</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <p className="font-medium">{user.email}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium mt-1">{user.name}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Current Role</p>
                  <Badge className={`${getRoleBadgeColor(user.role)} font-semibold mt-1`}>
                    {user.role}
                  </Badge>
                </div>
                
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <div className="mt-1">
                    {user.isActive ? (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span className="font-medium">Active</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-red-600">
                        <XCircle className="w-4 h-4" />
                        <span className="font-medium">Inactive</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Created At</p>
                  <p className="text-sm font-medium mt-1">{formatDate(user.createdAt)}</p>
                </div>
                
                <div>
                  <p className="text-sm text-muted-foreground">Last Login</p>
                  <p className="text-sm font-medium mt-1">{formatDate(user.lastLoginAt)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              {!isEditMode && (
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> An activation email will be sent to the user's email address 
                      with instructions to complete their account setup.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address *</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="user@example.com"
                              disabled={isPending}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl>
                            <Input
                              type="text"
                              placeholder="John Doe"
                              disabled={isPending}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </>
              )}

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-base font-semibold">
                      {isEditMode ? 'Update Role *' : 'Assign Role *'}
                    </FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white">
                        <SelectItem value="NoPermission">No Permission</SelectItem>
                        <SelectItem value="Administrator">Administrator</SelectItem>
                        <SelectItem value="PortAuthorityOfficer">Port Authority Officer</SelectItem>
                        <SelectItem value="LogisticsOperator">Logistics Operator</SelectItem>
                        <SelectItem value="ShippingAgent">Shipping Agent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Actions */}
              <div className="flex justify-between items-center pt-4 border-t gap-2">
                {isEditMode && user && !user.isActive && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      if (confirm(`Are you sure you want to cancel the registration for ${user.email}? This will delete the user and any pending activation tokens.`)) {
                        cancelActivationMutation.mutate();
                      }
                    }}
                    disabled={isPending}
                    className="gap-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Cancel Activation
                  </Button>
                )}
                <div className="flex gap-2 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="gap-2"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {isEditMode ? 'Updating...' : 'Registering...'}
                      </>
                    ) : (
                      isEditMode ? 'Update Role' : 'Register User'
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
