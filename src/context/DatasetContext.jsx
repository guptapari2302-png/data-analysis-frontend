import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { datasetAPI, uploadAPI } from '../services/api';

const DatasetContext = createContext(null);

export const DatasetProvider = ({ children }) => {
  const [activeDatasetId, setActiveDatasetId] = useState(null);
  const [datasetSummary, setDatasetSummary] = useState(null);
  const [datasetPreview, setDatasetPreview] = useState(null);
  const [datasetsList, setDatasetsList] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  // Fetch all active sessions
  const refreshDatasetsList = useCallback(async () => {
    try {
      const res = await datasetAPI.list();
      if (res.data?.success) {
        setDatasetsList(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to list datasets:', err);
    }
  }, []);

  // Refresh active dataset details
  const refreshActiveDataset = useCallback(async (datasetId = activeDatasetId) => {
    if (!datasetId) return;
    setIsLoading(true);
    try {
      const [infoRes, prevRes] = await Promise.all([
        datasetAPI.getInfo(datasetId),
        datasetAPI.getPreview(datasetId, { page: 1, page_size: 20 })
      ]);
      if (infoRes.data?.success) {
        setDatasetSummary(infoRes.data.data);
      }
      if (prevRes.data?.success) {
        setDatasetPreview(prevRes.data.data);
      }
      await refreshDatasetsList();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeDatasetId, refreshDatasetsList, showToast]);

  // Set active dataset
  const setActiveDataset = useCallback((id, summaryData = null, previewData = null) => {
    setActiveDatasetId(id);
    if (summaryData) setDatasetSummary(summaryData);
    if (previewData) setDatasetPreview(previewData);
    if (!summaryData || !previewData) {
      refreshActiveDataset(id);
    }
    refreshDatasetsList();
  }, [refreshActiveDataset, refreshDatasetsList]);

  // Load a sample dataset
  const loadSample = useCallback(async (sampleId) => {
    setIsLoading(true);
    try {
      const res = await uploadAPI.loadSample(sampleId);
      if (res.data?.success) {
        const { dataset_id, summary, preview } = res.data.data;
        setActiveDataset(dataset_id, summary, preview);
        showToast(`Loaded sample dataset '${summary.filename}' successfully!`, 'success');
        return dataset_id;
      }
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [setActiveDataset, showToast]);

  // Clear current active dataset
  const clearActiveDataset = useCallback(() => {
    setActiveDatasetId(null);
    setDatasetSummary(null);
    setDatasetPreview(null);
  }, []);

  return (
    <DatasetContext.Provider
      value={{
        activeDatasetId,
        datasetSummary,
        datasetPreview,
        datasetsList,
        isLoading,
        toast,
        showToast,
        hideToast,
        setActiveDataset,
        refreshActiveDataset,
        refreshDatasetsList,
        loadSample,
        clearActiveDataset,
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
};

export const useDataset = () => {
  const context = useContext(DatasetContext);
  if (!context) {
    throw new Error('useDataset must be used within a DatasetProvider');
  }
  return context;
};
