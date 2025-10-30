import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Copy, RotateCcw, CheckCircle } from "lucide-react";

interface TestBuilderProps {
  selectedTestId: string | null;
}

export default function TestBuilder({ selectedTestId }: TestBuilderProps) {
  const [instructions, setInstructions] = useState(`Go to https://demo-site.com/login
Fill Username with testuser
Fill Password with wrongpass
Click Login
Invalid credentials should be visible
URL should not end with /dashboard`);

  const [convertedDSL, setConvertedDSL] = useState<any>(null);
  const [isConverting, setIsConverting] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const convertMutation = useMutation({
    mutationFn: async (instructions: string) => {
      const response = await apiRequest('POST', '/api/convert', { instructions });
      return response.json();
    },
    onSuccess: (data) => {
      setConvertedDSL(data);
      toast({
        title: "Conversion Successful",
        description: "Instructions converted to JSON DSL",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Conversion Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (testData: any) => {
      const response = await apiRequest('POST', '/api/tests', testData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tests'] });
      toast({
        title: "Test Saved",
        description: "Test has been saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleConvert = async () => {
    if (!instructions.trim()) {
      toast({
        title: "No Instructions",
        description: "Please enter test instructions",
        variant: "destructive",
      });
      return;
    }

    setIsConverting(true);
    try {
      await convertMutation.mutateAsync(instructions);
    } finally {
      setIsConverting(false);
    }
  };

  const handleSave = () => {
    if (!convertedDSL) {
      toast({
        title: "Nothing to Save",
        description: "Please convert instructions first",
        variant: "destructive",
      });
      return;
    }

    saveMutation.mutate(convertedDSL);
  };

  const handleCopy = async () => {
    if (!convertedDSL) return;
    
    try {
      await navigator.clipboard.writeText(JSON.stringify(convertedDSL, null, 2));
      toast({
        title: "Copied",
        description: "JSON DSL copied to clipboard",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex-1 flex">
      {/* Input Panel */}
      <div className="flex-1 flex flex-col">
        <div className="bg-card border-b border-border p-4">
          <h2 className="text-lg font-semibold text-foreground mb-2">Plain English Instructions</h2>
          <p className="text-sm text-muted-foreground">Write your test steps in natural language. They'll be automatically converted to JSON DSL.</p>
        </div>
        
        <div className="flex-1 p-4">
          <div className="h-full border border-border rounded-lg overflow-hidden">
            <div className="bg-secondary p-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-warning rounded-full"></div>
                <span className="text-sm text-foreground">test_instructions.txt</span>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={handleCopy}
                  className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded bg-muted hover:bg-muted/80"
                  data-testid="button-copy-instructions"
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Copy
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleConvert}
                  disabled={isConverting || convertMutation.isPending}
                  className="text-xs text-primary hover:text-primary/80 px-2 py-1 rounded bg-primary/10 hover:bg-primary/20"
                  data-testid="button-convert"
                >
                  {isConverting || convertMutation.isPending ? (
                    <>
                      <RotateCcw className="w-3 h-3 mr-1 animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3 h-3 mr-1" />
                      Convert
                    </>
                  )}
                </Button>
              </div>
            </div>
            <div className="h-[500px]">
              <Textarea 
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full h-full p-4 bg-background text-foreground font-mono text-sm border-none outline-none resize-none rounded-none"
                placeholder="Enter your test instructions here...&#10;Example:&#10;Go to https://demo-site.com/login&#10;Fill Username with testuser&#10;Fill Password with wrongpass&#10;Click Login&#10;Invalid credentials should be visible&#10;URL should not end with /dashboard"
                data-testid="textarea-instructions"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Output Panel */}
      <div className="flex-1 flex flex-col border-l border-border">
        <div className="bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-2">Generated JSON DSL</h2>
              <p className="text-sm text-muted-foreground">Automatically generated test specification ready for Playwright execution.</p>
            </div>
            <div className="flex items-center space-x-2">
              {convertedDSL && (
                <Badge className="text-xs bg-success/10 text-success border-success/20">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Valid
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex-1 p-4">
          <div className="h-full border border-border rounded-lg overflow-hidden">
            <div className="bg-secondary p-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-success rounded-full"></div>
                <span className="text-sm text-foreground">{convertedDSL?.meta?.name || 'test'}.json</span>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  size="sm" 
                  variant="ghost"
                  onClick={handleSave}
                  disabled={!convertedDSL || saveMutation.isPending}
                  className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded bg-muted hover:bg-muted/80"
                  data-testid="button-save-test"
                >
                  💾 Save
                </Button>
                <Button 
                  size="sm"
                  disabled={!convertedDSL}
                  className="text-xs text-accent hover:text-accent/80 px-2 py-1 rounded bg-accent/10 hover:bg-accent/20"
                  data-testid="button-run-test"
                >
                  ▶️ Run Test
                </Button>
              </div>
            </div>
            <div className="h-full overflow-auto">
              <pre className="p-4 text-sm font-mono bg-background text-foreground leading-relaxed" data-testid="pre-json-output">
                <code>
                  {convertedDSL ? (
                    <span dangerouslySetInnerHTML={{
                      __html: JSON.stringify(convertedDSL, null, 2)
                        .replace(/"([^"]+)":/g, '<span class="syntax-property">"$1"</span>:')
                        .replace(/: "([^"]+)"/g, ': <span class="syntax-string">"$1"</span>')
                        .replace(/: (\d+)/g, ': <span class="syntax-number">$1</span>')
                    }} />
                  ) : (
                    <span className="text-muted-foreground">
                      No JSON DSL generated yet. Click "Convert" to generate from your instructions.
                    </span>
                  )}
                </code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
