import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useJob } from '../contexts/JobContext';
import { 
  ArrowLeft, 
  Download, 
  Save, 
  Edit3, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Clock,
  FileText,
  Image,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

const ResultsViewer = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { currentJob, fetchJobDetails, updateJobResult, exportJobResults, setCurrentJob } = useJob();
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (jobId) {
      fetchJobDetails(jobId);
    }
  }, [jobId, fetchJobDetails]);

  useEffect(() => {
    if (currentJob?.result) {
      setEditedData([...currentJob.result]);
    }
  }, [currentJob]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
      case 'manually_approved':
        return CheckCircle;
      case 'completed_with_errors':
        return AlertTriangle;
      case 'failed':
        return XCircle;
      case 'processing':
      case 'queued':
        return Clock;
      default:
        return FileText;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
      case 'manually_approved':
        return 'text-green-400';
      case 'completed_with_errors':
        return 'text-yellow-400';
      case 'failed':
        return 'text-red-400';
      case 'processing':
      case 'queued':
        return 'text-blue-400';
      default:
        return 'text-gray-400';
    }
  };

  const formatStatus = (status) => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateJobResult(jobId, editedData);
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedData([...currentJob.result]);
    setIsEditing(false);
  };

  const handleFieldChange = (index, value) => {
    const newData = [...editedData];
    newData[index] = { ...newData[index], value };
    setEditedData(newData);
  };

  const handleExport = (format) => {
    exportJobResults(jobId, format);
  };

  const getFileIcon = (fileName) => {
    if (fileName.toLowerCase().endsWith('.pdf')) {
      return FileText;
    } else if (fileName.match(/\.(jpg|jpeg|png|gif)$/i)) {
      return Image;
    }
    return FileText;
  };

  if (!currentJob) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="glass-card p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-400 mx-auto mb-4" />
          <p className="text-gray-400">Loading job details...</p>
        </div>
      </div>
    );
  }

  const StatusIcon = getStatusIcon(currentJob.status);
  const FileIcon = getFileIcon(currentJob.fileName);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold gradient-text">{currentJob.fileName}</h1>
            <p className="text-gray-400">Job ID: {currentJob.job_id}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <StatusIcon className={`h-6 w-6 ${getStatusColor(currentJob.status)}`} />
          <span className={`font-medium ${getStatusColor(currentJob.status)}`}>
            {formatStatus(currentJob.status)}
          </span>
        </div>
      </div>

      {/* File Preview */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <FileIcon className="h-5 w-5 text-purple-400 mr-2" />
          Document Preview
        </h3>
        <div className="bg-gray-800/50 rounded-lg p-8 text-center border border-white/10">
          <FileIcon className="h-16 w-16 text-purple-400 mx-auto mb-4" />
          <p className="text-white font-medium">{currentJob.fileName}</p>
          <p className="text-gray-400 text-sm">
            Uploaded: {formatDate(currentJob.createdAt)}
          </p>
          {currentJob.processing_time && (
            <p className="text-gray-400 text-sm">
              Processing time: {currentJob.processing_time}s
            </p>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white">Extracted Data</h3>
          
          <div className="flex items-center space-x-2">
            {currentJob.status === 'completed_with_errors' && !isEditing && (
              <button
                onClick={handleEdit}
                className="btn-secondary flex items-center space-x-2"
              >
                <Edit3 className="h-4 w-4" />
                <span>Edit</span>
              </button>
            )}
            
            {isEditing && (
              <>
                <button
                  onClick={handleCancel}
                  className="btn-secondary"
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="btn-primary flex items-center space-x-2"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Save</span>
                </button>
              </>
            )}
            
            <div className="relative">
              <button className="btn-secondary flex items-center space-x-2">
                <Download className="h-4 w-4" />
                <span>Export</span>
              </button>
              <div className="absolute right-0 mt-2 w-32 bg-gray-800 rounded-lg shadow-lg border border-white/10 z-10">
                <button
                  onClick={() => handleExport('json')}
                  className="block w-full text-left px-4 py-2 text-sm text-white hover:bg-white/10 rounded-t-lg"
                >
                  Export JSON
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="block w-full text-left px-4 py-2 text-sm text-white hover:bg-white/10 rounded-b-lg"
                >
                  Export CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {currentJob.result && currentJob.result.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 font-medium text-gray-400">Field Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-400">Value</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-400">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {editedData.map((field, index) => (
                  <tr key={index} className="border-b border-white/5">
                    <td className="py-3 px-4 text-white font-medium">
                      {field.field_name}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing && !['Document Type', 'Validation Errors', 'Processing Time'].includes(field.field_name) ? (
                        <input
                          type="text"
                          value={field.value || ''}
                          onChange={(e) => handleFieldChange(index, e.target.value)}
                          className="input-field w-full"
                        />
                      ) : (
                        <span className="text-gray-300">{field.value || 'N/A'}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {field.confidence ? (
                        <span className={`text-sm ${
                          field.confidence > 0.8 ? 'text-green-400' :
                          field.confidence > 0.6 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {(field.confidence * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">No data extracted yet</p>
          </div>
        )}
      </div>

      {/* Processing Progress */}
      {currentJob.status === 'processing' && currentJob.progress !== undefined && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Processing Progress</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm text-gray-400">
              <span>Processing document...</span>
              <span>{Math.round(currentJob.progress)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-purple-500 to-blue-500 h-3 rounded-full transition-all duration-300"
                style={{ width: `${currentJob.progress}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsViewer;
