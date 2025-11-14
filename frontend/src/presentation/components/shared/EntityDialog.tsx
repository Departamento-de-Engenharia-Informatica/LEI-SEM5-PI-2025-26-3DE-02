import { ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/presentation/components/ui/dialog';
import { Form } from '@/presentation/components/ui/form';
import { UseFormReturn } from 'react-hook-form';

interface EntityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  form: UseFormReturn<any>;
  onSubmit: (data: any) => void;
  children: ReactNode;
  maxWidth?: string;
  className?: string;
}

export function EntityDialog({
  open,
  onOpenChange,
  title,
  description,
  form,
  onSubmit,
  children,
  maxWidth = 'max-w-2xl',
  className = '',
}: EntityDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${maxWidth} bg-white p-4 rounded-xl shadow-2xl max-h-[95vh] overflow-y-auto ${className}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {children}
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}