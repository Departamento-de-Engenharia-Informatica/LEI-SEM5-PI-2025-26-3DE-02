import { Button } from '@/presentation/components/ui/button';
import { LoadingSpinner } from '@/presentation/components/ui/loading-spinner';

interface FormActionsProps {
  isSubmitting: boolean;
  onCancel?: () => void;
  submitText?: string;
  cancelText?: string;
  disabled?: boolean;
}

export function FormActions({
  isSubmitting,
  onCancel,
  submitText = 'Submit',
  cancelText = 'Cancel',
  disabled = false,
}: FormActionsProps) {
  return (
    <div className="flex justify-end gap-3 pt-4 border-t">
      {onCancel && (
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          {cancelText}
        </Button>
      )}
      <Button
        type="submit"
        disabled={isSubmitting || disabled}
        className="gap-2 bg-blue-600 text-white hover:bg-blue-700 focus:ring-4 focus:ring-blue-300"
      >
        {isSubmitting ? (
          <>
            <LoadingSpinner/>
            Saving...
          </>
        ) : (
          submitText
        )}
      </Button>
    </div>
  );
}

