import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DatasetProvider } from './context/DatasetContext';
import { AppLayout } from './components/layout/AppLayout';

// Module Pages
import { DataInsertion } from './pages/DataInsertion';
import { DataOverview } from './pages/DataOverview';
import { DataCleaning } from './pages/DataCleaning';
import { EDA } from './pages/EDA';
import { HypothesisTesting } from './pages/HypothesisTesting';
import { FeatureEngineering } from './pages/FeatureEngineering';
import { ModelSelection } from './pages/ModelSelection';
import { ModelTraining } from './pages/ModelTraining';
import {
  ModelEvaluation,
  AIAssistant,
  Reports,
  Settings,
} from './pages/RemainingPages';

export function App() {
  return (
    <DatasetProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            {/* FIRST PAGE IS DATA INSERTION WORKSPACE */}
            <Route index element={<DataInsertion />} />
            <Route path="overview" element={<DataOverview />} />
            <Route path="cleaning" element={<DataCleaning />} />
            <Route path="eda" element={<EDA />} />
            <Route path="hypothesis" element={<HypothesisTesting />} />
            <Route path="features" element={<FeatureEngineering />} />
            <Route path="model-selection" element={<ModelSelection />} />
            <Route path="model-training" element={<ModelTraining />} />
            <Route path="model-evaluation" element={<ModelEvaluation />} />
            <Route path="ai-assistant" element={<AIAssistant />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DatasetProvider>
  );
}

export default App;
