'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import { Loader2, FileCheck2, AlertTriangle, CheckCircle, Info } from 'lucide-react';

export default function Reviewer() {
  const metrics = useStore((state) => state.modelMetrics);
  
  const [isReviewing, setIsReviewing] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [report, setReport] = useState<any>(null);

  const handleGenerateReport = async () => {
    if (!metrics) return;
    setIsReviewing(true);
    
    // In a real flow, we'd fetch the latest drift and bias from backend or store.
    // For this prototype, we mock the drift and bias data to send to the reviewer if they haven't been run.
    const mockDrift = { status: "Healthy", high_drift_features: 0 };
    const mockBias = [
      { group: "A", count: 100, positive_rate: 0.4 },
      { group: "B", count: 120, positive_rate: 0.42 }
    ];
    
    try {
      const res = await axios.post('http://localhost:8000/api/reviewer', {
        metrics,
        drift_summary: mockDrift,
        bias_metrics: mockBias
      });
      setReport(res.data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to generate report');
    } finally {
      setIsReviewing(false);
    }
  };

  if (!metrics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">No Model Found</h2>
        <p className="text-muted-foreground">Train a model first to run the AI reviewer.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">AI Model Reviewer</h2>
          <p className="text-muted-foreground mt-2">Automated rule-based assessment of model quality and readiness.</p>
        </div>
        {!report && (
          <Button onClick={handleGenerateReport} disabled={isReviewing} size="lg">
            {isReviewing ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <><FileCheck2 className="mr-2 h-5 w-5"/> Generate Report</>}
          </Button>
        )}
      </div>

      {report && (
        <div className="space-y-6">
          <Card className="border-l-4 border-l-blue-600">
            <CardHeader>
              <CardTitle>Executive Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg">{report.executive_summary}</p>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-1">
              <CardHeader>
                <CardTitle>Risk Level</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-6">
                <div className={`text-4xl font-bold mb-2 ${
                  report.risk_level === 'High' ? 'text-red-600' :
                  report.risk_level === 'Medium' ? 'text-amber-500' : 'text-green-600'
                }`}>
                  {report.risk_level}
                </div>
                <div className="text-sm text-muted-foreground flex items-center mt-4">
                  <Info className="h-4 w-4 mr-1"/> Confidence: {report.confidence_score}/100
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Assessment details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="flex items-center text-green-700 font-medium mb-2">
                    <CheckCircle className="mr-2 h-4 w-4" /> Strengths
                  </h4>
                  <ul className="list-disc pl-6 space-y-1 text-slate-700 dark:text-slate-300">
                    {report.strengths.map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                    {report.strengths.length === 0 && <li className="text-slate-500 italic">No significant strengths identified.</li>}
                  </ul>
                </div>
                
                <div>
                  <h4 className="flex items-center text-red-700 font-medium mb-2">
                    <AlertTriangle className="mr-2 h-4 w-4" /> Weaknesses / Risks
                  </h4>
                  <ul className="list-disc pl-6 space-y-1 text-slate-700 dark:text-slate-300">
                    {report.weaknesses.map((w: string, i: number) => (
                      <li key={i}>{w}</li>
                    ))}
                    {report.weaknesses.length === 0 && <li className="text-slate-500 italic">No significant weaknesses identified.</li>}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
