import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, XCircle, Clock, Camera, BarChart3, X } from "lucide-react";
import { type TestRun } from "@shared/schema";

interface ResultsModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ResultsModal({ open, onClose }: ResultsModalProps) {
  const { data: testRuns = [] } = useQuery<TestRun[]>({
    queryKey: ["/api/test-runs"],
    enabled: open,
  });

  const passedTests = testRuns.filter((run: any) => run.status === 'passed').length;
  const failedTests = testRuns.filter((run: any) => run.status === 'failed').length;
  const pendingTests = testRuns.filter((run: any) => run.status === 'running').length;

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

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'passed': return 'bg-success/5 border-success/20';
      case 'failed': return 'bg-destructive/5 border-destructive/20';
      case 'running': return 'bg-warning/5 border-warning/20';
      default: return 'bg-muted/5 border-muted/20';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <BarChart3 className="text-primary text-xl" />
            <span>Test Results</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="overflow-auto max-h-[70vh]">
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card className="bg-success/10 border-success/20">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-success">{passedTests}</div>
                <div className="text-sm text-success">Passed</div>
              </CardContent>
            </Card>
            <Card className="bg-destructive/10 border-destructive/20">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-destructive">{failedTests}</div>
                <div className="text-sm text-destructive">Failed</div>
              </CardContent>
            </Card>
            <Card className="bg-warning/10 border-warning/20">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-warning">{pendingTests}</div>
                <div className="text-sm text-warning">Pending</div>
              </CardContent>
            </Card>
          </div>
          
          {/* Test Results List */}
          <div className="space-y-4">
            {testRuns.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No test runs found. Run some tests to see results here.
              </div>
            ) : (
              testRuns.map((run: any) => (
                <Card key={run.id} className="border border-border">
                  <div className={`flex items-center justify-between p-4 border-b border-border ${getStatusBgColor(run.status)}`}>
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(run.status)}
                      <span className="font-medium text-foreground">
                        {run.testId ? `Test ${run.testId}` : 'Unknown Test'}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {run.status}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      {run.screenshots && (
                        <Button size="sm" variant="ghost" className="text-xs text-primary hover:text-primary/80 px-2 py-1 bg-primary/10">
                          <Camera className="w-3 h-3 mr-1" />
                          Screenshot
                        </Button>
                      )}
                      <span className="text-sm text-muted-foreground">
                        {run.duration || 'Running...'}
                      </span>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(run.status)}
                        <span className="text-foreground">
                          {run.status === 'passed' && 'Test completed successfully'}
                          {run.status === 'failed' && 'Test execution failed'}
                          {run.status === 'running' && 'Test is currently running'}
                        </span>
                      </div>
                      {run.createdAt && (
                        <div className="text-muted-foreground">
                          Started: {new Date(run.createdAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                    
                    {run.results && (
                      <div className="mt-3">
                        {run.status === 'failed' && run.results.error && (
                          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded">
                            <div className="text-destructive font-medium mb-1">Error Details:</div>
                            <div className="text-muted-foreground font-mono text-sm">{run.results.error}</div>
                          </div>
                        )}
                        {run.status === 'passed' && run.results.message && (
                          <div className="p-3 bg-success/10 border border-success/20 rounded">
                            <div className="text-success font-medium mb-1">Success:</div>
                            <div className="text-muted-foreground text-sm">{run.results.message}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
        
        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-border">
          <Button variant="outline">
            Export Report
          </Button>
          <Button onClick={onClose} data-testid="button-close-results-modal">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
