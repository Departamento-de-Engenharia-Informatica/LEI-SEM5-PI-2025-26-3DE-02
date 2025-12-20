import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { privacyPolicyContainer } from "@/modules/privacy-policy";
import { Card, CardContent, CardHeader, CardTitle } from "@/presentation/components/ui/card";
import { Separator } from "@/presentation/components/ui/separator";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export const PrivacyPolicyPage = () => {
  const currentQuery = useQuery({
    queryKey: ["privacy-policy", "current"],
    queryFn: () => privacyPolicyContainer.getCurrentUseCase().execute(),
  });

  const historyQuery = useQuery({
    queryKey: ["privacy-policy", "history"],
    queryFn: () => privacyPolicyContainer.getHistoryUseCase().execute(),
  });

  const slug = (s: string) =>
    s
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");

  const buildToc = (md: string | undefined) => {
    if (!md) return [] as { id: string; level: number; text: string }[];
    const lines = md.split(/\r?\n/);
    const items: { id: string; level: number; text: string }[] = [];
    for (const line of lines) {
      const m = line.match(/^(#{1,6})\s+(.*)$/);
      if (m) {
        const level = m[1].length;
        const text = m[2].trim();
        items.push({ id: slug(text), level, text });
      }
    }
    return items;
  };

  const toc = useMemo(() => buildToc(currentQuery.data?.content), [currentQuery.data?.content]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-muted-foreground">Review the current privacy policy and prior published versions.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {currentQuery.isLoading && <p>Loading policy...</p>}
          {currentQuery.isError && <p className="text-red-600">Unable to load the current privacy policy.</p>}
          {currentQuery.data && (
            <>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span>Version v{currentQuery.data.version}</span>
                <span>Published {new Date(currentQuery.data.publishedAt).toLocaleString()}</span>
              </div>
              <Separator />
              <div className="flex gap-6">
                <aside className="hidden w-64 shrink-0 md:block">
                  <div className="rounded-md border bg-muted p-3 text-sm">
                    <div className="font-medium mb-2">Contents</div>
                    <nav className="space-y-1">
                      {toc.length === 0 && <div className="text-muted-foreground">No sections</div>}
                      {toc.map((it) => (
                        <a
                          key={it.id}
                          href={`#${it.id}`}
                          className={`block text-sm hover:underline ${it.level > 2 ? 'pl-4' : ''}`}
                        >
                          {it.text}
                        </a>
                      ))}
                    </nav>
                  </div>
                </aside>

                <article className="prose max-w-none leading-relaxed text-sm w-full">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ node, ...props }) => (
                        <h1 id={slug(String(props.children))} className="text-2xl font-bold mt-4 mb-2" {...props} />
                      ),
                      h2: ({ node, ...props }) => (
                        <h2 id={slug(String(props.children))} className="text-xl font-semibold mt-3 mb-1" {...props} />
                      ),
                      h3: ({ node, ...props }) => (
                        <h3 id={slug(String(props.children))} className="text-lg font-semibold mt-2 mb-1" {...props} />
                      ),
                      h4: ({ node, ...props }) => (
                        <h4 id={slug(String(props.children))} className="font-semibold mt-2 mb-1" {...props} />
                      ),
                      h5: ({ node, ...props }) => (
                        <h5 id={slug(String(props.children))} className="font-semibold mt-1 mb-1" {...props} />
                      ),
                      h6: ({ node, ...props }) => (
                        <h6 id={slug(String(props.children))} className="font-semibold mt-1 mb-1" {...props} />
                      ),
                      p: ({ node, ...props }) => <p className="mb-2" {...props} />,
                      li: ({ node, ...props }) => <li className="ml-4 mb-1" {...props} />,
                    }}
                  >
                    {currentQuery.data.content}
                  </ReactMarkdown>
                </article>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Version History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {historyQuery.isLoading && <p>Loading history...</p>}
          {historyQuery.isError && <p className="text-red-600">Unable to load history.</p>}
          {historyQuery.data && historyQuery.data.length === 0 && <p>No previous versions recorded yet.</p>}
          {historyQuery.data && historyQuery.data.length > 0 && (
            <ul className="divide-y rounded-md border">
              {historyQuery.data.map((item) => (
                <li key={item.version} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium">Version v{item.version}</span>
                  <span className="text-muted-foreground">Published {new Date(item.publishedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivacyPolicyPage;
