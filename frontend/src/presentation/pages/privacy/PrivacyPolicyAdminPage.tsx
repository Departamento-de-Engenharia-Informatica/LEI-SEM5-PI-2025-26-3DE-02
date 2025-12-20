import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { privacyPolicyContainer } from "@/modules/privacy-policy";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/presentation/components/ui/card";
import { Textarea } from "@/presentation/components/ui/textarea";
import { Button } from "@/presentation/components/ui/button";
import { useToast } from "@/presentation/hooks/use-toast";
import { Separator } from "@/presentation/components/ui/separator";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const PrivacyPolicyAdminPage = () => {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const historyQuery = useQuery({
    queryKey: ["privacy-policy", "history"],
    queryFn: () => privacyPolicyContainer.getHistoryUseCase().execute(),
  });

  const publishMutation = useMutation({
    mutationFn: () => privacyPolicyContainer.publishUseCase().execute(content),
    onSuccess: (policy) => {
      toast({
        title: "Privacy policy published",
        description: `Version v${policy.version} is now active.`,
      });
      setContent("");
      queryClient.invalidateQueries({ queryKey: ["privacy-policy", "current"] });
      queryClient.invalidateQueries({ queryKey: ["privacy-policy", "history"] });
      queryClient.invalidateQueries({ queryKey: ["privacy-policy", "status"] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || "Failed to publish policy.";
      toast({ title: "Publish failed", description: message, variant: "destructive" });
    },
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold">Manage Privacy Policy</h1>
        <p className="text-muted-foreground">Publish a new version and review the historical record.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Publish New Version</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Markdown Editor</label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste the full privacy policy (Markdown supported)"
                className="min-h-[320px]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">Preview</label>
              <div className="h-[320px] overflow-auto rounded-md border bg-white p-4">
                {content.trim().length === 0 ? (
                  <div className="text-muted-foreground">Live preview will appear here</div>
                ) : (
                  <article className="max-w-none">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ node, ...props }) => <h1 className="text-2xl font-bold mt-2 mb-2" {...props} />,
                        h2: ({ node, ...props }) => <h2 className="text-xl font-semibold mt-2 mb-1" {...props} />,
                        h3: ({ node, ...props }) => <h3 className="text-lg font-semibold mt-1 mb-1" {...props} />,
                        h4: ({ node, ...props }) => <h4 className="font-semibold mt-1 mb-1" {...props} />,
                        p: ({ node, ...props }) => <p className="mb-2" {...props} />,
                        li: ({ node, ...props }) => <li className="ml-4 mb-1" {...props} />,
                      }}
                    >
                      {content}
                    </ReactMarkdown>
                  </article>
                )}
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button
            onClick={() => publishMutation.mutate()}
            disabled={publishMutation.isPending || content.trim().length === 0}
          >
            {publishMutation.isPending ? "Publishing..." : "Publish"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Published Versions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {historyQuery.isLoading && <p>Loading history...</p>}
          {historyQuery.isError && <p className="text-red-600">Unable to load history.</p>}
          {historyQuery.data && historyQuery.data.length === 0 && <p>No versions published yet.</p>}
          {historyQuery.data && historyQuery.data.length > 0 && (
            <ul className="divide-y rounded-md border">
              {historyQuery.data.map((item) => (
                <li key={item.version} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium">Version v{item.version}</span>
                  <div className="flex gap-3 text-muted-foreground">
                    <span>Published {new Date(item.publishedAt).toLocaleString()}</span>
                    <Separator orientation="vertical" className="h-4" />
                    <span>Created {new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivacyPolicyAdminPage;
