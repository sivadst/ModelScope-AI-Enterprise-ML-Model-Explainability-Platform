'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { useStore } from '@/lib/store';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { Brain, Settings2, Play } from 'lucide-react';

export default function TrainModel() {
  const fileId = useStore((state) => state.fileId);
  const setModelId = useStore((state) => state.setModelId);
  const setModelMetrics = useStore((state) => state.setModelMetrics);
  const setModelCharts = useStore((state) => state.setModelCharts);
  const router = useRouter();

  const [modelType, setModelType] = useState<string>('Random Forest');
  const [isTraining, setIsTraining] = useState(false);

  // Hyperparameters
  const [rfParams, setRfParams] = useState({ n_estimators: 100, max_depth: 10 });
  const [xgbParams, setXgbParams] = useState({ n_estimators: 100, max_depth: 6, learning_rate: 0.1 });
  const [lrParams, setLrParams] = useState({ C: 1.0, max_iter: 100 });

  const handleTrain = async () => {
    if (!fileId) {
      toast.error('No dataset found. Please upload and preprocess a dataset first.');
      router.push('/');
      return;
    }

    setIsTraining(true);
    
    let hyperparameters = {};
    if (modelType === 'Random Forest') hyperparameters = rfParams;
    else if (modelType === 'XGBoost') hyperparameters = xgbParams;
    else if (modelType === 'Logistic Regression') hyperparameters = lrParams;

    try {
      const res = await axios.post('http://localhost:8000/api/train', {
        file_id: fileId,
        model_type: modelType,
        hyperparameters
      });
      
      setModelId(res.data.model_id);
      setModelMetrics(res.data.metrics);
      setModelCharts(res.data.charts);
      
      toast.success('Model trained successfully!');
      router.push('/dashboard');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Training failed');
    } finally {
      setIsTraining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Train Model</h2>
        <p className="text-muted-foreground mt-2">Select an algorithm and configure hyperparameters to train your model.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Brain className="h-5 w-5"/> Algorithm</CardTitle>
            </CardHeader>
            <CardContent>
              <Select onValueChange={(val) => setModelType(val || 'Random Forest')} value={modelType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select algorithm" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Random Forest">Random Forest</SelectItem>
                  <SelectItem value="XGBoost">XGBoost</SelectItem>
                  <SelectItem value="Logistic Regression">Logistic Regression</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Settings2 className="h-5 w-5"/> Parameters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {modelType === 'Random Forest' && (
                <>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Number of Estimators</label>
                      <span className="text-sm text-muted-foreground">{rfParams.n_estimators}</span>
                    </div>
                    <Slider 
                      value={[rfParams.n_estimators]} 
                      min={10} max={500} step={10}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setRfParams({...rfParams, n_estimators: newVal as number})
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Max Depth</label>
                      <span className="text-sm text-muted-foreground">{rfParams.max_depth}</span>
                    </div>
                    <Slider 
                      value={[rfParams.max_depth]} 
                      min={1} max={50} step={1}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setRfParams({...rfParams, max_depth: newVal as number})
                      }}
                    />
                  </div>
                </>
              )}

              {modelType === 'XGBoost' && (
                <>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Number of Estimators</label>
                      <span className="text-sm text-muted-foreground">{xgbParams.n_estimators}</span>
                    </div>
                    <Slider 
                      value={[xgbParams.n_estimators]} 
                      min={10} max={500} step={10}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setXgbParams({...xgbParams, n_estimators: newVal as number})
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Max Depth</label>
                      <span className="text-sm text-muted-foreground">{xgbParams.max_depth}</span>
                    </div>
                    <Slider 
                      value={[xgbParams.max_depth]} 
                      min={1} max={20} step={1}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setXgbParams({...xgbParams, max_depth: newVal as number})
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Learning Rate</label>
                      <span className="text-sm text-muted-foreground">{xgbParams.learning_rate}</span>
                    </div>
                    <Slider 
                      value={[xgbParams.learning_rate]} 
                      min={0.01} max={1.0} step={0.01}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setXgbParams({...xgbParams, learning_rate: newVal as number})
                      }}
                    />
                  </div>
                </>
              )}

              {modelType === 'Logistic Regression' && (
                <>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Inverse Regularization (C)</label>
                      <span className="text-sm text-muted-foreground">{lrParams.C}</span>
                    </div>
                    <Slider 
                      value={[lrParams.C]} 
                      min={0.1} max={10.0} step={0.1}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setLrParams({...lrParams, C: newVal as number})
                      }}
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <label className="text-sm font-medium">Max Iterations</label>
                      <span className="text-sm text-muted-foreground">{lrParams.max_iter}</span>
                    </div>
                    <Slider 
                      value={[lrParams.max_iter]} 
                      min={50} max={1000} step={50}
                      onValueChange={(val) => {
                        const newVal = Array.isArray(val) ? val[0] : val;
                        setLrParams({...lrParams, max_iter: newVal as number})
                      }}
                    />
                  </div>
                </>
              )}
            </CardContent>
            <CardFooter>
              <Button onClick={handleTrain} disabled={isTraining} className="w-full">
                {isTraining ? 'Training Model...' : <><Play className="mr-2 h-4 w-4"/> Start Training</>}
              </Button>
            </CardFooter>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="h-full bg-slate-50 dark:bg-slate-900 border-dashed flex flex-col items-center justify-center min-h-[400px] text-center p-8">
            <Brain className="h-16 w-16 text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Ready to Train</h3>
            <p className="text-sm text-slate-500 max-w-sm mt-2">
              Configure your parameters on the left and start training. 
              The resulting model will automatically be evaluated on the 20% holdout set.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
