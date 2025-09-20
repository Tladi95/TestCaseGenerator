import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, Download, Play } from "lucide-react";
import { type Test } from "@shared/schema";

interface JsonViewerProps {
  selectedTestId: string | null;
}

export default function JsonViewer({ selectedTestId }: JsonViewerProps) {
  const { data: test, isLoading } = useQuery<Test>({
    queryKey: ["/api/tests", selectedTestId],
    enabled: !!selectedTestId,
  });

  if (!selectedTestId) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">No Test Selected</h3>
          <p className="text-muted-foreground">Select a test from the sidebar to view its JSON DSL</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading test...</p>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">Test Not Found</h3>
          <p className="text-muted-foreground">The selected test could not be loaded</p>
        </div>
      </div>
    );
  }

  const testDSL = {
    meta: {
      name: test.name,
      baseUrl: test.baseUrl || undefined,
    },
    steps: test.steps,
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(testDSL, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${test.name}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">JSON DSL Viewer</h2>
            <p className="text-sm text-muted-foreground">View and download the JSON DSL for the selected test.</p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="text-xs bg-success/10 text-success border-success/20">
              <CheckCircle className="w-3 h-3 mr-1" />
              Valid
            </Badge>
          </div>
        </div>
      </div>
      
      <div className="flex-1 p-4">
        <div className="h-full border border-border rounded-lg overflow-hidden">
          <div className="bg-secondary p-3 border-b border-border flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-success rounded-full"></div>
              <span className="text-sm text-foreground">{test.name}.json</span>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                size="sm" 
                variant="ghost"
                onClick={handleDownload}
                className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded bg-muted hover:bg-muted/80"
                data-testid="button-download-json"
              >
                <Download className="w-3 h-3 mr-1" />
                Download
              </Button>
              <Button 
                size="sm"
                className="text-xs text-accent hover:text-accent/80 px-2 py-1 rounded bg-accent/10 hover:bg-accent/20"
                data-testid="button-run-json-test"
              >
                <Play className="w-3 h-3 mr-1" />
                Run Test
              </Button>
            </div>
          </div>
          <div className="h-full overflow-auto">
            <pre className="p-4 text-sm font-mono bg-background text-foreground leading-relaxed" data-testid="pre-json-dsl">
              <code>
                <span dangerouslySetInnerHTML={{
                  __html: JSON.stringify(testDSL, null, 2)
                    .replace(/"([^"]+)":/g, '<span class="syntax-property">"$1"</span>:')
                    .replace(/: "([^"]+)"/g, ': <span class="syntax-string">"$1"</span>')
                    .replace(/: (\d+)/g, ': <span class="syntax-number">$1</span>')
                }} />
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
