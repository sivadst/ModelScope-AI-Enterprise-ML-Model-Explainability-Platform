'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { UploadCloud, Loader2 } from 'lucide-react';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { ssr: false });

export default function BiasDrift() {
  const fileId = useStore((state) => state.fileId);
  const modelId = useStore((state) => state.modelId);
  
  // Bias State
  const [sensitiveAttribute, setSensitiveAttribute] = useState('');
  const [isBiasLoading, setIsBiasLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [biasData, setBiasData] = useState<any>(null);

  // Drift State
  const [driftFile, setDriftFile] = useState<File | null>(null);
  const [isDriftLoading, setIsDriftLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [driftData, setDriftData] = useState<any>(null);

  const handleRunBias = async () => {
    if (!fileId || !modelId || !sensitiveAttribute) return;
    setIsBiasLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/api/bias', {
        file_id: fileId,
        model_id: modelId,
        sensitive_attribute: sensitiveAttribute
      });
      setBiasData(res.data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to evaluate bias');
    } finally {
      setIsBiasLoading(false);
    }
  };

  const handleRunDrift = async () => {
    if (!fileId || !driftFile) return;
    setIsDriftLoading(true);
    
    const formData = new FormData();
    formData.append('base_file_id', fileId);
    formData.append('prod_file', driftFile);

    try {
      const res = await axios.post('http://localhost:8000/api/drift', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setDriftData(res.data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to calculate drift');
    } finally {
      setIsDriftLoading(false);
    }
  };

  if (!fileId || !modelId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">No Model Found</h2>
        <p className="text-muted-foreground">Train a model first to view bias and drift analysis.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Bias & Drift Analysis</h2>
        <p className="text-muted-foreground mt-2">Evaluate model fairness and data distribution shifts.</p>
      </div>

      <Tabs defaultValue="bias">
        <TabsList>
          <TabsTrigger value="bias">Fairness & Bias</TabsTrigger>
          <TabsTrigger value="drift">Data Drift (PSI)</TabsTrigger>
        </TabsList>
        
        <TabsContent value="bias" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Configure Fairness Analysis</CardTitle>
              <CardDescription>Enter the name of the sensitive attribute column to check for disparities.</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4 max-w-xl">
              <Input 
                placeholder="e.g., gender, race, age_group" 
                value={sensitiveAttribute}
                onChange={(e) => setSensitiveAttribute(e.target.value)}
              />
              <Button onClick={handleRunBias} disabled={isBiasLoading || !sensitiveAttribute}>
                {isBiasLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Run Analysis'}
              </Button>
            </CardContent>
          </Card>

          {biasData && (
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Metrics by Group: {biasData.sensitive_attribute}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Group</TableHead>
                        <TableHead>Count</TableHead>
                        <TableHead>Positive Rate</TableHead>
                        <TableHead>Accuracy</TableHead>
                        <TableHead>Precision</TableHead>
                        <TableHead>Recall</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {biasData.metrics_by_group.map((g: any) => (
                        <TableRow key={g.group}>
                          <TableCell className="font-medium">{g.group}</TableCell>
                          <TableCell>{g.count}</TableCell>
                          <TableCell>{(g.positive_rate * 100).toFixed(1)}%</TableCell>
                          <TableCell>{(g.accuracy * 100).toFixed(1)}%</TableCell>
                          <TableCell>{(g.precision * 100).toFixed(1)}%</TableCell>
                          <TableCell>{(g.recall * 100).toFixed(1)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Positive Prediction Rate</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <Plot
                    data={[
                      {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        x: biasData.metrics_by_group.map((g: any) => g.group),
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        y: biasData.metrics_by_group.map((g: any) => g.positive_rate),
                        type: 'bar',
                        marker: { color: 'rgba(55, 128, 191, 0.7)' }
                      }
                    ]}
                    layout={{
                      autosize: true,
                      margin: { l: 40, r: 20, t: 20, b: 40 },
                      yaxis: { range: [0, 1] }
                    }}
                    useResizeHandler={true}
                    style={{ width: '100%', height: '100%' }}
                  />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Accuracy Disparity</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <Plot
                    data={[
                      {
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        x: biasData.metrics_by_group.map((g: any) => g.group),
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        y: biasData.metrics_by_group.map((g: any) => g.accuracy),
                        type: 'bar',
                        marker: { color: 'rgba(50, 171, 96, 0.7)' }
                      }
                    ]}
                    layout={{
                      autosize: true,
                      margin: { l: 40, r: 20, t: 20, b: 40 },
                      yaxis: { range: [0, 1] }
                    }}
                    useResizeHandler={true}
                    style={{ width: '100%', height: '100%' }}
                  />
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="drift" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload Production Data</CardTitle>
              <CardDescription>Upload a new CSV file to compare its distribution against the training dataset using Population Stability Index (PSI).</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-4">
              <Input 
                type="file" 
                accept=".csv" 
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    setDriftFile(e.target.files[0]);
                  }
                }} 
                className="max-w-md"
              />
              <Button onClick={handleRunDrift} disabled={isDriftLoading || !driftFile}>
                {isDriftLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <><UploadCloud className="mr-2 h-4 w-4" /> Calculate Drift</>}
              </Button>
            </CardContent>
          </Card>

          {driftData && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Overall Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${
                      driftData.status === 'Healthy' ? 'text-green-600' :
                      driftData.status === 'Warning' ? 'text-amber-500' : 'text-red-600'
                    }`}>
                      {driftData.status}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">High Drift Features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">{driftData.high_drift_features}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Medium Drift Features</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-amber-500">{driftData.medium_drift_features}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Feature Drift (PSI)</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Feature</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>PSI Score</TableHead>
                        <TableHead>Severity</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {driftData.feature_drift.map((f: any) => (
                        <TableRow key={f.feature}>
                          <TableCell className="font-medium">{f.feature}</TableCell>
                          <TableCell>{f.type}</TableCell>
                          <TableCell>{f.psi.toFixed(4)}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              f.severity === 'High' ? 'bg-red-100 text-red-700' :
                              f.severity === 'Medium' ? 'bg-amber-100 text-amber-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {f.severity}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
