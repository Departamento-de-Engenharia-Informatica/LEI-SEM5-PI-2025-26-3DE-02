// frontend/src/components/ui/loading-spinner.tsx
import { Loader2 } from "lucide-react";

export function LoadingSpinner({ text }: { text?: string }) {
    return (
        <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            {text && <span>{text}</span>}
        </div>
    );
}
