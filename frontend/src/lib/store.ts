import { create } from 'zustand';

interface StoreState {
  fileId: string | null;
  setFileId: (id: string) => void;
  
  targetColumn: string | null;
  setTargetColumn: (col: string) => void;
  
  modelId: string | null;
  setModelId: (id: string) => void;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  modelMetrics: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setModelMetrics: (metrics: any) => void;
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  modelCharts: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setModelCharts: (charts: any) => void;
}

export const useStore = create<StoreState>((set) => ({
  fileId: null,
  setFileId: (id) => set({ fileId: id }),
  
  targetColumn: null,
  setTargetColumn: (col) => set({ targetColumn: col }),
  
  modelId: null,
  setModelId: (id) => set({ modelId: id }),
  
  modelMetrics: null,
  setModelMetrics: (metrics) => set({ modelMetrics: metrics }),
  
  modelCharts: null,
  setModelCharts: (charts) => set({ modelCharts: charts })
}));
