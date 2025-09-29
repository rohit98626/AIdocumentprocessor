import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useJob } from '../contexts/JobContext';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, 
  FileText, 
  Image, 
  File, 
  X, 
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

const FileUpload = () => {
  const { uploadDocument, uploadBatchDocuments, isLoading } = useJob();
  const navigate = useNavigate();
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isBatchMode, setIsBatchMode] = useState(false);

  const onDrop = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: 'ready',
      progress: 0
    }));
    
    setUploadedFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/pdf': ['.pdf']
    },
    multiple: true
  });

  const removeFile = (fileId) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const handleSingleUpload = async (fileData) => {
    try {
      const jobId = await uploadDocument(fileData.file);
      navigate(`/results/${jobId}`);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleBatchUpload = async () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please select files to upload');
      return;
    }

    try {
      const files = uploadedFiles.map(f => f.file);
      const jobIds = await uploadBatchDocuments(files);
      navigate('/history');
    } catch (error) {
      console.error('Batch upload failed:', error);
    }
  };

  const getFileIcon = (fileType) => {
    if (fileType.startsWith('image/')) {
      return Image;
    } else if (fileType === 'application/pdf') {
      return FileText;
    }
    return File;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold gradient-text mb-4">Upload Documents</h1>
        <p className="text-gray-400">Upload images or PDFs for AI-powered document processing</p>
      </div>

      {/* Mode Toggle */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-center space-x-4 mb-6">
          <button
            onClick={() => setIsBatchMode(false)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              !isBatchMode
                ? 'bg-purple-600 text-white'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            Single Upload
          </button>
          <button
            onClick={() => setIsBatchMode(true)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              isBatchMode
                ? 'bg-purple-600 text-white'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            Batch Upload
          </button>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
            isDragActive
              ? 'border-purple-400 bg-purple-500/10'
              : 'border-white/20 hover:border-purple-400 hover:bg-purple-500/5'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 text-purple-400 mx-auto mb-4" />
          {isDragActive ? (
            <p className="text-purple-400 font-medium">Drop the files here...</p>
          ) : (
            <div>
              <p className="text-white font-medium mb-2">
                Drag & drop files here, or click to select
              </p>
              <p className="text-gray-400 text-sm">
                Supports PNG, JPG, JPEG, and PDF files
              </p>
            </div>
          )}
        </div>
      </div>

      {/* File List */}
      {uploadedFiles.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Selected Files ({uploadedFiles.length})
          </h3>
          <div className="space-y-3">
            {uploadedFiles.map((fileData) => {
              const FileIcon = getFileIcon(fileData.file.type);
              return (
                <div
                  key={fileData.id}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10"
                >
                  <div className="flex items-center space-x-3">
                    <FileIcon className="h-8 w-8 text-purple-400" />
                    <div>
                      <p className="text-white font-medium">{fileData.file.name}</p>
                      <p className="text-gray-400 text-sm">
                        {formatFileSize(fileData.file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {!isBatchMode && (
                      <button
                        onClick={() => handleSingleUpload(fileData)}
                        disabled={isLoading}
                        className="btn-primary text-sm px-3 py-1"
                      >
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Process'
                        )}
                      </button>
                    )}
                    <button
                      onClick={() => removeFile(fileData.id)}
                      className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {isBatchMode && (
            <div className="mt-6 text-center">
              <button
                onClick={handleBatchUpload}
                disabled={isLoading}
                className="btn-primary px-8 py-3 text-lg"
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Processing...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Upload className="h-5 w-5" />
                    <span>Process All Files</span>
                  </div>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Upload Guidelines */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <AlertCircle className="h-5 w-5 text-yellow-400 mr-2" />
          Upload Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-white mb-2">Supported Formats</h4>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Images: PNG, JPG, JPEG</li>
              <li>• Documents: PDF</li>
              <li>• Max file size: 10MB</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-white mb-2">Best Practices</h4>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Use high-quality images</li>
              <li>• Ensure text is clearly visible</li>
              <li>• Avoid blurry or rotated documents</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
