import React, { useState, useEffect } from 'react';
import { useJob } from '../contexts/JobContext';
import { useNavigate } from 'react-router-dom';
import { 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  FileText,
  Download,
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

const JobHistory = () => {
  const { jobs, fetchJobs, isLoading } = useJob();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return 'status-completed';
      case 'manually_approved':
        return 'status-completed';
      case 'completed_with_errors':
        return 'status-review';
      case 'failed':
        return 'status-error';
      case 'processing':
      case 'queued':
        return 'status-processing';
      default:
        return 'status-processing';
    }
  };

  const formatStatus = (status) => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const filteredJobs = jobs
    .filter(job => {
      const matchesSearch = job.fileName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'name':
          return a.fileName.localeCompare(b.fileName);
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });

  const handleJobClick = (job) => {
    navigate(`/results/${job.job_id}`);
  };

  const handleRefresh = () => {
    fetchJobs();
    toast.success('Job history refreshed');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Job History</h1>
          <p className="text-gray-400">View and manage your document processing jobs</p>
        </div>
        <button
          onClick={handleRefresh}
          className="btn-secondary flex items-center space-x-2"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by filename..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 w-full"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="manually_approved">Manually Approved</option>
            <option value="completed_with_errors">Needs Review</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
            <option value="queued">Queued</option>
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">By Name</option>
            <option value="status">By Status</option>
          </select>
        </div>
      </div>

      {/* Job List */}
      <div className="glass-card">
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400 mx-auto"></div>
            <p className="text-gray-400 mt-2">Loading jobs...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">No jobs found</p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredJobs.map((job) => {
              const StatusIcon = getStatusIcon(job.status);
              return (
                <div
                  key={job.job_id}
                  onClick={() => handleJobClick(job)}
                  className="p-6 hover:bg-white/5 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <StatusIcon className={`h-6 w-6 ${getStatusColor(job.status)}`} />
                      <div>
                        <h3 className="text-white font-medium">{job.fileName}</h3>
                        <p className="text-gray-400 text-sm">
                          {formatDate(job.createdAt)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <span className={`status-badge ${getStatusBadge(job.status)}`}>
                        {formatStatus(job.status)}
                      </span>
                      
                      {job.processing_time && (
                        <span className="text-gray-400 text-sm">
                          {job.processing_time}s
                        </span>
                      )}
                      
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/results/${job.job_id}`);
                        }}
                        className="btn-secondary text-sm px-3 py-1"
                      >
                        View
                      </button>
                    </div>
                  </div>
                  
                  {job.progress !== undefined && job.status === 'processing' && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-sm text-gray-400 mb-1">
                        <span>Processing...</span>
                        <span>{Math.round(job.progress)}%</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${job.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">{jobs.length}</p>
            <p className="text-gray-400 text-sm">Total Jobs</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-green-400">
              {jobs.filter(j => j.status === 'completed' || j.status === 'manually_approved').length}
            </p>
            <p className="text-gray-400 text-sm">Completed</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-400">
              {jobs.filter(j => j.status === 'completed_with_errors').length}
            </p>
            <p className="text-gray-400 text-sm">Needs Review</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-red-400">
              {jobs.filter(j => j.status === 'failed').length}
            </p>
            <p className="text-gray-400 text-sm">Failed</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobHistory;
