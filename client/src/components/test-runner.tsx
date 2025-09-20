import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Play, Square, RefreshCw, CheckCircle, XCircle, Clock, Camera } from "lucide-react";
import { type Test, type TestRun } from "@shared/schema";

interface TestRunnerProps {
  selectedTestId: string | null;
}

export default function TestRunner({ selectedTestId }: TestRunnerProps) {
  const [runningTestId, setRunningTestId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: test, isLoading: isLoadingTest } = useQuery<Test>({
    queryKey: ["/api/tests", selectedTestId],
    enabled: !!selectedTestId,
  });

  const { data: testRuns = [], isLoading: isLoadingRuns } = useQuery<TestRun[]>({
    queryKey: ["/api/tests", selectedTestId, "runs"],
    enabled: !!selectedTestId,
  });

  const runTestMutation = useMutation({
    mutationFn: async (testId: string) => {
      const response = await apiRequest('POST', `/api/tests/${testId}/run`, {});
      return response.json();
    },
    onSuccess: (data, testId) => {
      setRunningTestId(data.testRunId);
      queryClient.invalidateQueries({ queryKey: ["/api/test-runs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tests", testId, "runs"] });
      toast({
        title: "Test Started",
        description: "Test execution has begun",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Start Test",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRunTest = () => {
    if (!selectedTestId) return;
    runTestMutation.mutate(selectedTestId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-destructive" />;
      case 'running':
        return <Clock className="w-4 h-4 text-warning status-running" />;
      default:
        return <Clock className="w-4 h-4 text-warning" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'passed': return 'bg-success/10 text-success border-success/20';
      case 'failed': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'running': return 'bg-warning/10 text-warning border-warning/20';
      default: return 'bg-muted/10 text-muted-foreground border-muted/20';
    }
  };

  if (!selectedTestId) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">No Test Selected</h3>
          <p className="text-muted-foreground">Select a test from the sidebar to run it</p>
        </div>
      </div>
    );
  }

  if (isLoadingTest) {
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

  return (
    <div className="flex flex-col h-full">
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-2">Test Runner</h2>
            <p className="text-sm text-muted-foreground">Execute tests with Playwright and view real-time results.</p>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              onClick={handleRunTest}
              disabled={runTestMutation.isPending}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              data-testid="button-run-selected-test"
            >
              {runTestMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Run Test
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      
      <div className="flex-1 p-4 overflow-auto">
        <div className="space-y-4">
          {/* Test Info Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{test.name}</span>
                <Badge variant="outline">{Array.isArray(test.steps) ? test.steps.length : 0} steps</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {test.baseUrl && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Base URL: </span>
                    <span className="text-foreground font-mono">{test.baseUrl}</span>
                  </div>
                )}
                <div className="text-sm">
                  <span className="text-muted-foreground">Created: </span>
                  <span className="text-foreground">{test.createdAt ? new Date(test.createdAt).toLocaleString() : 'Unknown'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Test Runs History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Test Runs</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    queryClient.invalidateQueries({ queryKey: ["/api/tests", selectedTestId, "runs"] });
                  }}
                  data-testid="button-refresh-runs"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingRuns ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : testRuns.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No test runs yet. Click "Run Test" to execute this test.
                </div>
              ) : (
                <div className="space-y-3">
                  {testRuns.map((run: any) => (
                    <div key={run.id} className="border border-border rounded-lg overflow-hidden">
                      <div className="flex items-center justify-between p-3 bg-secondary/50">
                        <div className="flex items-center space-x-3">
                          {getStatusIcon(run.status)}
                          <span className="text-sm font-medium">
                            {new Date(run.createdAt).toLocaleString()}
                          </span>
                          <Badge className={getStatusColor(run.status)}>
                            {run.status}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-2">
                          {run.screenshots && (
                            <Button size="sm" variant="ghost" className="text-xs">
                              <Camera className="w-3 h-3 mr-1" />
                              Screenshots
                            </Button>
                          )}
                          <span className="text-sm text-muted-foreground">
                            {run.duration || 'Running...'}
                          </span>
                        </div>
                      </div>
                      
                      {run.results && (
                        <div className="p-3">
                          {run.status === 'failed' && run.results.error && (
                            <div className="bg-destructive/10 border border-destructive/20 rounded p-3">
                              <div className="text-destructive font-medium mb-1">Error:</div>
                              <div className="text-sm text-muted-foreground font-mono">{run.results.error}</div>
                            </div>
                          )}
                          {run.status === 'passed' && run.results.message && (
                            <div className="bg-success/10 border border-success/20 rounded p-3">
                              <div className="text-success font-medium mb-1">Success:</div>
                              <div className="text-sm text-muted-foreground">{run.results.message}</div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
