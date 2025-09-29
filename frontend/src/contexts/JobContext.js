import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const JobContext = createContext();

export const useJob = () => {
  const context = useContext(JobContext);
  if (!context) {
    throw new Error('useJob must be used within a JobProvider');
  }
  return context;
};

export const JobProvider = ({ children }) => {
  const [jobs, setJobs] = useState([]);
  const [currentJob, setCurrentJob] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    total_processed: 0,
    successful: 0,
    needs_review: 0,
    failed: 0,
    doc_types: {},
    processing_time_avg: 0,
    accuracy_rate: 0
  });

  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

  useEffect(() => {
    fetchJobs();
    fetchStats();
    
    // Listen for WebSocket job progress updates
    const handleJobProgress = (event) => {
      const data = event.detail;
      updateJobProgress(data);
    };

    window.addEventListener('jobProgress', handleJobProgress);
    return () => window.removeEventListener('jobProgress', handleJobProgress);
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/jobs/`);
      setJobs(response.data.jobs);
    } catch (error) {
      console.error('Failed to fetch jobs:', error);
      toast.error('Failed to load job history');
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/dashboard-stats/`);
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const updateJobProgress = (progressData) => {
    setJobs(prevJobs => 
      prevJobs.map(job => 
        job.job_id === progressData.job_id 
          ? { ...job, status: progressData.status, progress: progressData.progress }
          : job
      )
    );

    if (currentJob && currentJob.job_id === progressData.job_id) {
      setCurrentJob(prev => ({ ...prev, status: progressData.status, progress: progressData.progress }));
    }
  };

  const uploadDocument = async (file) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API_BASE_URL}/process-document-async/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const newJob = {
        job_id: response.data.job_id,
        fileName: file.name,
        status: 'queued',
        createdAt: new Date().toISOString(),
        result: null,
        progress: 0
      };

      setJobs(prev => [newJob, ...prev]);
      setCurrentJob(newJob);
      
      toast.success('Document uploaded successfully');
      return response.data.job_id;
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(error.response?.data?.detail || 'Upload failed');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const uploadBatchDocuments = async (files) => {
    setIsLoading(true);
    try {
      const fileData = [];
      const fileNames = [];
      const fileTypes = [];

      for (const file of files) {
        const base64 = await fileToBase64(file);
        fileData.push(base64);
        fileNames.push(file.name);
        fileTypes.push(file.type);
      }

      const response = await axios.post(`${API_BASE_URL}/batch-process/`, {
        files: fileData,
        file_names: fileNames,
        file_types: fileTypes
      });

      const newJobs = response.data.map(job => ({
        job_id: job.job_id,
        fileName: fileNames[response.data.indexOf(job)],
        status: 'queued',
        createdAt: new Date().toISOString(),
        result: null,
        progress: 0
      }));

      setJobs(prev => [...newJobs, ...prev]);
      toast.success(`${files.length} documents uploaded successfully`);
      return response.data.map(job => job.job_id);
    } catch (error) {
      console.error('Batch upload failed:', error);
      toast.error(error.response?.data?.detail || 'Batch upload failed');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchJobDetails = async (jobId) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/job-status/${jobId}`);
      const job = response.data;
      setCurrentJob(job);
      
      // Update jobs list
      setJobs(prev => 
        prev.map(j => j.job_id === jobId ? job : j)
      );
      
      return job;
    } catch (error) {
      console.error('Failed to fetch job details:', error);
      toast.error('Failed to load job details');
      throw error;
    }
  };

  const updateJobResult = async (jobId, result) => {
    try {
      await axios.put(`${API_BASE_URL}/job-update/${jobId}`, { result });
      
      // Update local state
      const updatedJob = { ...currentJob, result, status: 'manually_approved' };
      setCurrentJob(updatedJob);
      
      setJobs(prev => 
        prev.map(job => job.job_id === jobId ? updatedJob : job)
      );
      
      toast.success('Corrections saved successfully');
      fetchStats(); // Refresh stats
    } catch (error) {
      console.error('Failed to update job:', error);
      toast.error('Failed to save corrections');
      throw error;
    }
  };

  const exportJobResults = async (jobId, format = 'json') => {
    try {
      const response = await axios.get(`${API_BASE_URL}/export-results/${jobId}?format=${format}`, {
        responseType: format === 'csv' ? 'blob' : 'json'
      });

      if (format === 'csv') {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `job_${jobId}_results.csv`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      } else {
        const dataStr = JSON.stringify(response.data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `job_${jobId}_results.json`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }

      toast.success(`Results exported as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export results');
    }
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const value = {
    jobs,
    currentJob,
    isLoading,
    stats,
    uploadDocument,
    uploadBatchDocuments,
    fetchJobDetails,
    updateJobResult,
    exportJobResults,
    fetchJobs,
    fetchStats,
    setCurrentJob
  };

  return (
    <JobContext.Provider value={value}>
      {children}
    </JobContext.Provider>
  );
};
