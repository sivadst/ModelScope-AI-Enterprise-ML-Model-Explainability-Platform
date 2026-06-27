'use client';

import { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import axios from 'axios';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Explainability() {
  const fileId = useStore((state) => state.fileId);
  const modelId = useStore((state) => state.modelId);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [explainData, setExplainData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sampleIndex, setSampleIndex] = useState(0);

  const fetchExplanation = async (index: number) => {
    if (!fileId || !modelId) return;
    
    setIsLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/api/explain', {
        file_id: fileId,
        model_id: modelId,
        sample_index: index
      });
      setExplainData(res.data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to generate explanation');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (fileId && modelId && !explainData) {
      fetchExplanation(0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileId, modelId]);

  if (!fileId || !modelId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">No Model Found</h2>
        <p className="text-muted-foreground">Train a model first to view explainability insights.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Model Explainability</h2>
        <p className="text-muted-foreground mt-2">Understand global feature importance and local SHAP explanations.</p>
      </div>

      {!explainData && isLoading && (
        <div className="flex flex-col items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-4" />
          <p>Computing SHAP values... this might take a moment.</p>
        </div>
      )}

      {explainData && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Global Feature Importance (SHAP)</CardTitle>
              <CardDescription>Average impact on model output magnitude.</CardDescription>
            </CardHeader>
            <CardContent className="h-[400px]">
              <Plot
                data={[
                  {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    x: explainData.global_importance.map((i: any) => i.importance).reverse(),
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    y: explainData.global_importance.map((i: any) => i.feature).reverse(),
                    type: 'bar',
                    orientation: 'h',
                    marker: { color: 'rgba(55, 128, 191, 0.7)' }
                  }
                ]}
                layout={{
                  autosize: true,
                  margin: { l: 150, r: 20, t: 20, b: 40 },
                  xaxis: { title: 'Mean |SHAP value|' },
                  yaxis: { automargin: true }
                }}
                useResizeHandler={true}
                style={{ width: '100%', height: '100%' }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Local Prediction Explanation</CardTitle>
                <CardDescription>
                  Why did the model make this specific prediction? 
                  {explainData.local_explanation.prediction_probability !== null && (
                    <span className="ml-2 font-medium text-slate-900 dark:text-slate-100">
                      Positive Prob: {(explainData.local_explanation.prediction_probability * 100).toFixed(1)}%
                    </span>
                  )}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Input 
                  type="number" 
                  value={sampleIndex} 
                  onChange={(e) => setSampleIndex(parseInt(e.target.value) || 0)}
                  className="w-24"
                  min={0}
                />
                <Button onClick={() => fetchExplanation(sampleIndex)} disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Analyze'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="h-[400px]">
              <Plot
                data={[
                  {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    x: explainData.local_explanation.features.map((i: any) => i.shap_value).reverse(),
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    y: explainData.local_explanation.features.map((i: any) => `${i.feature} = ${i.value.toFixed(2)}`).reverse(),
                    type: 'bar',
                    orientation: 'h',
                    marker: { 
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      color: explainData.local_explanation.features.map((i: any) => i.shap_value > 0 ? 'rgba(255, 65, 54, 0.7)' : 'rgba(0, 116, 217, 0.7)').reverse()
                    }
                  }
                ]}
                layout={{
                  autosize: true,
                  margin: { l: 200, r: 20, t: 20, b: 40 },
                  xaxis: { title: 'SHAP value (Impact on Output)' },
                  yaxis: { automargin: true }
                }}
                useResizeHandler={true}
                style={{ width: '100%', height: '100%' }}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
