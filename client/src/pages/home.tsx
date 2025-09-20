import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import TestBuilder from "@/components/test-builder";
import JsonViewer from "@/components/json-viewer";
import TestRunner from "@/components/test-runner";
import ResultsModal from "@/components/results-modal";
import { Play, FileCode, BarChart3, Edit, Bot, Settings, HelpCircle, Plus, CheckCircle, XCircle, Clock } from "lucide-react";
import { type Test, type TestRun } from "@shared/schema";

export default function Home() {
  const [activeTab, setActiveTab] = useState("builder");
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [showResultsModal, setShowResultsModal] = useState(false);

  const { data: tests = [] } = useQuery<Test[]>({
    queryKey: ["/api/tests"],
  });

  const { data: testRuns = [] } = useQuery<TestRun[]>({
    queryKey: ["/api/test-runs"],
  });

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
      case 'passed': return 'text-success';
      case 'failed': return 'text-destructive';
      case 'running': return 'text-warning';
      default: return 'text-warning';
    }
  };

  const tabs = [
    { id: "builder", label: "Builder", icon: Edit },
    { id: "json", label: "JSON DSL", icon: FileCode },
    { id: "runner", label: "Runner", icon: Play },
    { id: "results", label: "Results", icon: BarChart3 },
  ];

  const passedTests = testRuns.filter(run => run.status === 'passed').length;
  const failedTests = testRuns.filter(run => run.status === 'failed').length;
  const pendingTests = testRuns.filter(run => run.status === 'running').length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Bot className="text-primary text-2xl" />
              <h1 className="text-xl font-bold text-foreground">Playwright DSL Builder</h1>
            </div>
            <Badge variant="secondary" className="text-sm">v1.0.0</Badge>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <Settings className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
              <HelpCircle className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Sidebar */}
        <aside className="w-64 bg-card border-r border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <Button 
              className="w-full"
              onClick={() => setActiveTab("builder")}
              data-testid="button-new-test"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Test
            </Button>
          </div>
          
          <div className="flex-1 overflow-auto">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Test Files</h3>
              <div className="space-y-1">
                {tests.map((test: any) => (
                  <div 
                    key={test.id}
                    className={`flex items-center space-x-2 p-2 rounded hover:bg-secondary cursor-pointer group ${
                      selectedTestId === test.id ? 'bg-secondary' : ''
                    }`}
                    onClick={() => setSelectedTestId(test.id)}
                    data-testid={`test-file-${test.id}`}
                  >
                    <FileCode className="text-muted-foreground text-sm group-hover:text-foreground" />
                    <span className="text-sm text-foreground flex-1">{test.name}.json</span>
                    {getStatusIcon('passed')}
                  </div>
                ))}
              </div>
            </div>
            
            <div className="p-4 border-t border-border">
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Recent Runs</h3>
              <div className="space-y-2">
                {testRuns.slice(0, 5).map((run: any) => (
                  <div key={run.id} className="text-xs text-muted-foreground flex items-center justify-between">
                    <span>{run.testId || 'Unknown test'}</span>
                    <span className={getStatusColor(run.status)}>
                      {run.status === 'passed' ? '✓' : run.status === 'failed' ? '✗' : '⏳'} {run.duration || 'Running...'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col">
          {/* Tab Navigation */}
          <div className="bg-card border-b border-border">
            <div className="flex">
              {tabs.map((tab) => {
                const IconComponent = tab.icon;
                return (
                  <Button
                    key={tab.id}
                    variant="ghost"
                    className={`px-4 py-3 text-sm font-medium border-b-2 rounded-none ${
                      activeTab === tab.id
                        ? 'border-primary text-primary bg-primary/10'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                    data-testid={`tab-${tab.id}`}
                  >
                    <IconComponent className="w-4 h-4 mr-2" />
                    {tab.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === "builder" && <TestBuilder selectedTestId={selectedTestId} />}
            {activeTab === "json" && <JsonViewer selectedTestId={selectedTestId} />}
            {activeTab === "runner" && <TestRunner selectedTestId={selectedTestId} />}
            {activeTab === "results" && (
              <div className="p-8">
                <h2 className="text-2xl font-bold mb-6">Test Results</h2>
                <Button onClick={() => setShowResultsModal(true)} data-testid="button-view-results">
                  View Detailed Results
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Bottom Panel */}
      <div className="bg-card border-t border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-success rounded-full status-running"></div>
              <span className="text-sm text-foreground">Test Runner Ready</span>
            </div>
            <div className="text-sm text-muted-foreground">
              <span className="mr-4">Tests: <span className="text-foreground font-medium">{tests.length}</span></span>
              <span className="mr-4">Passed: <span className="text-success font-medium">{passedTests}</span></span>
              <span className="mr-4">Failed: <span className="text-destructive font-medium">{failedTests}</span></span>
              <span>Pending: <span className="text-warning font-medium">{pendingTests}</span></span>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <FileCode className="w-4 h-4 mr-2" />
              Console
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <FileCode className="w-4 h-4 mr-2" />
              Screenshots ({testRuns.filter(run => run.screenshots).length})
            </Button>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90" data-testid="button-run-all-tests">
              <Play className="w-4 h-4 mr-2" />
              Run All Tests
            </Button>
          </div>
        </div>
      </div>

      <ResultsModal open={showResultsModal} onClose={() => setShowResultsModal(false)} />
    </div>
  );
}
