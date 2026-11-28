import axios from 'axios';

// In production (Netlify), use relative /api (proxied by netlify.toml to Render).
// In local dev, use the Vite proxy to localhost:8000.
// VITE_API_URL can override both if explicitly set.
const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api`
  : '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor for friendly error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

export const uploadAPI = {
  uploadFile: (formData, onProgress) =>
    api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    }),
  getSamples: () => api.get('/upload/samples'),
  loadSample: (sampleId) => api.post(`/upload/sample/${sampleId}`),
};

export const datasetAPI = {
  list: () => api.get('/dataset/list'),
  getInfo: (datasetId) => api.get(`/dataset/${datasetId}/info`),
  getPreview: (datasetId, params) => api.get(`/dataset/${datasetId}/preview`, { params }),
  getSheets: (datasetId) => api.get(`/dataset/${datasetId}/sheets`),
  selectSheet: (datasetId, sheetName) =>
    api.post(`/dataset/${datasetId}/select-sheet`, { sheet_name: sheetName }),
  activate: (datasetId) => api.post(`/dataset/${datasetId}/activate`),
  delete: (datasetId) => api.delete(`/dataset/${datasetId}`),
};

export const cleaningAPI = {
  getProfile: (datasetId) => api.get(`/cleaning/${datasetId}/profile`),
  handleMissingValues: (datasetId, payload) => api.post(`/cleaning/${datasetId}/missing-values`, payload),
  handleDuplicates: (datasetId, payload) => api.post(`/cleaning/${datasetId}/duplicates`, payload),
  handleOutliers: (datasetId, payload) => api.post(`/cleaning/${datasetId}/outliers`, payload),
  convertTypes: (datasetId, payload) => api.post(`/cleaning/${datasetId}/convert-types`, payload),
  cleanText: (datasetId, payload) => api.post(`/cleaning/${datasetId}/text`, payload),
  operateColumns: (datasetId, payload) => api.post(`/cleaning/${datasetId}/columns`, payload),
  getHistory: (datasetId) => api.get(`/cleaning/${datasetId}/history`),
  undo: (datasetId) => api.post(`/cleaning/${datasetId}/undo`),
  reset: (datasetId) => api.post(`/cleaning/${datasetId}/reset`),
};

export const edaAPI = {
  getOverview: (datasetId) => api.get(`/eda/${datasetId}/overview`),
  getStatistics: (datasetId, columnType = 'all') =>
    api.get(`/eda/${datasetId}/statistics`, { params: { column_type: columnType } }),
  getMissingValues: (datasetId) => api.get(`/eda/${datasetId}/missing-values`),
  getCorrelation: (datasetId, method = 'pearson') =>
    api.get(`/eda/${datasetId}/correlation`, { params: { method } }),
  getOutliers: (datasetId) => api.get(`/eda/${datasetId}/outliers`),
  generateVisualization: (datasetId, config) =>
    api.post(`/visualization/${datasetId}/generate`, config),
};

export const hypothesisAPI = {
  generate: (datasetId) => api.post(`/hypothesis/${datasetId}/generate`),
  create: (datasetId, payload) => api.post(`/hypothesis/${datasetId}/create`, payload),
  test: (datasetId, payload) => api.post(`/hypothesis/${datasetId}/test`, payload),
  getResults: (datasetId) => api.get(`/hypothesis/${datasetId}/results`),
  deleteResult: (datasetId, hypothesisId) =>
    api.delete(`/hypothesis/${datasetId}/results/${hypothesisId}`),
};

export const featuresAPI = {
  getSummary: (datasetId) => api.get(`/features/${datasetId}/summary`),
  transform: (datasetId, payload) => api.post(`/features/${datasetId}/transform`, payload),
  select: (datasetId, payload) => api.post(`/features/${datasetId}/select`, payload),
  split: (datasetId, payload) => api.post(`/features/${datasetId}/split`, payload),
};

export const modelsAPI = {
  getTargets: (datasetId) => api.get(`/models/${datasetId}/targets`),
  recommend: (datasetId, payload) => api.post(`/models/${datasetId}/recommend`, payload),
  getAvailable: () => api.get('/models/available'),
};

export const trainingAPI = {
  train: (datasetId, payload) => api.post(`/training/${datasetId}/train`, payload),
  getModels: (datasetId) => api.get(`/training/${datasetId}/models`),
  getModelDetails: (datasetId, modelId) => api.get(`/training/${datasetId}/models/${modelId}`),
  deleteModel: (datasetId, modelId) => api.delete(`/training/${datasetId}/models/${modelId}`),
  predict: (datasetId, modelId, payload) => api.post(`/training/${datasetId}/models/${modelId}/predict`, payload),
};

export default api;
