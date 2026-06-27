'use client';

import { useState } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { useStore } from '@/lib/store';
import axios from 'axios';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [uploadData, setUploadData] = useState<any>(null);
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [isPreprocessing, setIsPreprocessing] = useState(false);
  
  const setFileId = useStore((state) => state.setFileId);
  const setTargetColumn = useStore((state) => state.setTargetColumn);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setUploadData(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await axios.post('http://localhost:8000/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadData(res.data);
      setFileId(res.data.file_id);
      toast.success('Dataset uploaded successfully');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to upload dataset');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePreprocess = async () => {
    if (!selectedTarget || !uploadData) return;
    setIsPreprocessing(true);
    
    try {
      await axios.post('http://localhost:8000/api/preprocess', {
        file_id: uploadData.file_id,
        target_column: selectedTarget
      });
      setTargetColumn(selectedTarget);
      toast.success('Preprocessing complete');
      router.push('/train');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Preprocessing failed');
    } finally {
      setIsPreprocessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Dataset Setup</h2>
        <p className="text-muted-foreground mt-2">Upload your data and configure preprocessing steps.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>1. Upload Dataset</CardTitle>
          <CardDescription>Upload a CSV file containing your tabular data.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="grid w-full max-w-sm items-center gap-1.5">
              <input 
                type="file" 
                accept=".csv" 
                onChange={handleFileChange} 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            <Button onClick={handleUpload} disabled={!file || isUploading}>
              {isUploading ? 'Uploading...' : <><UploadCloud className="mr-2 h-4 w-4" /> Upload</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {uploadData && (
        <Card>
          <CardHeader>
            <CardTitle>2. Configure Preprocessing</CardTitle>
            <CardDescription>
              We detected {uploadData.rows} rows and {uploadData.columns.length} columns. 
              Select the target column for binary classification.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Target Column</label>
              <Select onValueChange={(val) => setSelectedTarget(val || '')} value={selectedTarget}>
                <SelectTrigger className="w-[300px]">
                  <SelectValue placeholder="Select target variable..." />
                </SelectTrigger>
                <SelectContent>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {uploadData.columns.map((col: any) => (
                    <SelectItem key={col.name} value={col.name}>
                      {col.name} <span className="text-muted-foreground ml-2">({col.type})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Column Name</TableHead>
                    <TableHead>Data Type</TableHead>
                    <TableHead>Missing Values</TableHead>
                    <TableHead>Unique Values</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {uploadData.columns.slice(0, 5).map((col: any) => (
                    <TableRow key={col.name}>
                      <TableCell className="font-medium">{col.name}</TableCell>
                      <TableCell>
                        <Badge variant={col.type === 'numerical' ? 'default' : 'secondary'}>
                          {col.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {col.missing > 0 ? (
                          <span className="flex items-center text-amber-500">
                            <AlertCircle className="mr-1 h-4 w-4" /> {col.missing}
                          </span>
                        ) : (
                          <span className="flex items-center text-green-500">
                            <CheckCircle2 className="mr-1 h-4 w-4" /> 0
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{col.unique}</TableCell>
                    </TableRow>
                  ))}
                  {uploadData.columns.length > 5 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        ... and {uploadData.columns.length - 5} more columns
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-md text-sm text-slate-600 dark:text-slate-400 space-y-2">
              <p><strong>Preprocessing Pipeline:</strong></p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Missing values will be imputed (Mean for numerical, Mode for categorical).</li>
                <li>Categorical features will be One-Hot Encoded.</li>
                <li>Numerical features will be Standard Scaled.</li>
                <li>Dataset will be split 80% / 20% for Train/Test sets.</li>
              </ul>
            </div>

            <Button onClick={handlePreprocess} disabled={!selectedTarget || isPreprocessing} className="w-full">
              {isPreprocessing ? 'Running Pipeline...' : 'Preprocess & Continue to Training'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
