'use client';

import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function Dashboard() {
  const metrics = useStore((state) => state.modelMetrics);
  const charts = useStore((state) => state.modelCharts);

  if (!metrics || !charts) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">No Model Found</h2>
        <p className="text-muted-foreground">Train a model first to view the dashboard.</p>
        <Link href="/train">
          <Button>Go to Training</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Model Evaluation Dashboard</h2>
        <p className="text-muted-foreground mt-2">Standard metrics and performance curves on the test set.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Accuracy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(metrics.accuracy * 100).toFixed(2)}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Precision</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(metrics.precision * 100).toFixed(2)}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recall</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(metrics.recall * 100).toFixed(2)}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">F1 Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(metrics.f1 * 100).toFixed(2)}%</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>ROC Curve</CardTitle>
          </CardHeader>
          <CardContent className="h-[400px]">
            <Plot
              data={[
                {
                  x: charts.roc.fpr,
                  y: charts.roc.tpr,
                  type: 'scatter',
                  mode: 'lines',
                  line: { color: 'blue' },
                  name: 'ROC'
                },
                {
                  x: [0, 1],
                  y: [0, 1],
                  type: 'scatter',
                  mode: 'lines',
                  line: { color: 'grey', dash: 'dash' },
                  name: 'Random'
                }
              ]}
              layout={{
                autosize: true,
                margin: { l: 40, r: 20, t: 20, b: 40 },
                xaxis: { title: 'False Positive Rate' },
                yaxis: { title: 'True Positive Rate' }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Precision-Recall Curve</CardTitle>
          </CardHeader>
          <CardContent className="h-[400px]">
            <Plot
              data={[
                {
                  x: charts.pr.recall,
                  y: charts.pr.precision,
                  type: 'scatter',
                  mode: 'lines',
                  line: { color: 'purple' },
                  name: 'PR Curve'
                }
              ]}
              layout={{
                autosize: true,
                margin: { l: 40, r: 20, t: 20, b: 40 },
                xaxis: { title: 'Recall' },
                yaxis: { title: 'Precision' }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Confusion Matrix</CardTitle>
          </CardHeader>
          <CardContent className="h-[400px] flex justify-center items-center">
             <Plot
              data={[
                {
                  z: charts.confusion_matrix,
                  x: ['Predicted 0', 'Predicted 1'],
                  y: ['Actual 0', 'Actual 1'],
                  type: 'heatmap',
                  colorscale: 'Blues',
                  texttemplate: "%{z}",
                  showscale: true
                }
              ]}
              layout={{
                autosize: true,
                margin: { l: 60, r: 20, t: 20, b: 60 },
                yaxis: { autorange: 'reversed' }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Calibration Curve</CardTitle>
          </CardHeader>
          <CardContent className="h-[400px]">
             <Plot
              data={[
                {
                  x: charts.calibration.prob_pred,
                  y: charts.calibration.prob_true,
                  type: 'scatter',
                  mode: 'lines+markers',
                  line: { color: 'green' },
                  name: 'Model'
                },
                {
                  x: [0, 1],
                  y: [0, 1],
                  type: 'scatter',
                  mode: 'lines',
                  line: { color: 'grey', dash: 'dash' },
                  name: 'Perfectly Calibrated'
                }
              ]}
              layout={{
                autosize: true,
                margin: { l: 40, r: 20, t: 20, b: 40 },
                xaxis: { title: 'Mean Predicted Probability' },
                yaxis: { title: 'Fraction of Positives' }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
