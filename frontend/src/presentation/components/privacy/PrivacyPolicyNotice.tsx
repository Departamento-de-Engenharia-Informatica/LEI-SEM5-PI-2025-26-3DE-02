import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { privacyPolicyContainer } from "@/modules/privacy-policy";
import { useAuth } from "@/contexts/AuthContext";
import { PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";
import { useToast } from "@/presentation/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/presentation/components/ui/dialog";
import { Button } from "@/presentation/components/ui/button";
import { ScrollArea } from "@/presentation/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const STORAGE_KEY = "privacy_policy_status";

const loadStoredStatus = (): PrivacyPolicyStatus | undefined => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PrivacyPolicyStatus) : undefined;
  } catch {
    return undefined;
  }
};

const storeStatus = (status: PrivacyPolicyStatus | undefined) => {
  try {
    if (!status) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(status));
  } catch {
    // ignore storage errors
  }
};

export const PrivacyPolicyNotice = () => {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const statusQuery = useQuery({
    queryKey: ["privacy-policy", "status"],
    queryFn: () => privacyPolicyContainer.getStatusUseCase().execute(),
    enabled: isAuthenticated,
    initialData: loadStoredStatus,
  });

  const shouldShow = statusQuery.data?.requiresAcknowledgement && !!statusQuery.data.currentVersion;

  useEffect(() => {
    if (statusQuery.data) {
      storeStatus(statusQuery.data);
      setOpen(!!statusQuery.data.requiresAcknowledgement);
    }
  }, [statusQuery.data]);

  const policyQuery = useQuery({
    queryKey: ["privacy-policy", "current"],
    queryFn: () => privacyPolicyContainer.getCurrentUseCase().execute(),
    enabled: isAuthenticated && shouldShow,
    staleTime: 5 * 60 * 1000,
  });

  const acknowledgeMutation = useMutation({
    mutationFn: async () => {
      if (!statusQuery.data?.currentVersion) return;
      await privacyPolicyContainer.acknowledgeUseCase().execute(statusQuery.data.currentVersion);
    },
    onSuccess: async () => {
      toast({
        title: "Privacy Policy acknowledged",
        description: "Thank you for reviewing the latest privacy policy.",
      });
      await queryClient.invalidateQueries({ queryKey: ["privacy-policy", "status"] });
      setOpen(false);
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || "Could not record acknowledgment.";
      toast({
        title: "Failed to acknowledge",
        description: message,
        variant: "destructive",
      });
    },
  });

  const policyContent = useMemo(() => policyQuery.data?.content ?? "", [policyQuery.data]);

  if (!isAuthenticated || !shouldShow) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Privacy Policy Updated</DialogTitle>
          <DialogDescription>
            Please review and acknowledge the latest privacy policy (v{statusQuery.data?.currentVersion}).
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
          <div>Published: {policyQuery.data ? new Date(policyQuery.data.publishedAt).toLocaleString() : "--"}</div>
          <div>Last acknowledged: {statusQuery.data?.lastAcknowledgedVersion ?? "never"}</div>
        </div>
        <ScrollArea className="max-h-80 rounded-md border bg-background p-4 text-sm leading-relaxed">
          {policyQuery.isLoading && <p>Loading latest policy...</p>}
          {policyQuery.isError && <p>Unable to load policy content right now.</p>}
          {!policyQuery.isLoading && !policyQuery.isError && (
            <article className="prose prose-sm max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ node, ...props }) => <h1 className="text-2xl font-bold" {...props} />,
                  h2: ({ node, ...props }) => <h2 className="text-xl font-semibold" {...props} />,
                  h3: ({ node, ...props }) => <h3 className="text-lg font-semibold" {...props} />,
                  h4: ({ node, ...props }) => <h4 className="text-base font-semibold" {...props} />,
                  p: ({ node, ...props }) => <p className="m-0" {...props} />,
                  li: ({ node, ...props }) => <li className="ml-6 list-disc" {...props} />,
                  a: ({ node, ...props }) => <a className="text-primary underline" {...props} />,
                }}
              >
                {policyContent}
              </ReactMarkdown>
            </article>
          )}
        </ScrollArea>
        <DialogFooter>
          <Button
            variant="default"
            onClick={() => acknowledgeMutation.mutate()}
            disabled={acknowledgeMutation.isPending || !statusQuery.data?.currentVersion}
          >
            {acknowledgeMutation.isPending ? "Saving..." : "Acknowledge"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
