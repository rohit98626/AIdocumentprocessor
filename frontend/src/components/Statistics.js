import React from 'react';
import { useJob } from '../contexts/JobContext';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  Target,
  FileText,
  CheckCircle,
  AlertTriangle,
  XCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';

const Statistics = () => {
  const { stats, jobs } = useJob();

  // Process data for charts
  const docTypeData = Object.entries(stats.doc_types).map(([type, count]) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' '),
    value: count
  }));

  const statusData = [
    { name: 'Completed', value: stats.successful, color: '#10b981' },
    { name: 'Needs Review', value: stats.needs_review, color: '#f59e0b' },
    { name: 'Failed', value: stats.failed, color: '#ef4444' }
  ];

  // Process jobs for timeline data
  const timelineData = jobs
    .filter(job => job.createdAt)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .reduce((acc, job) => {
      const date = new Date(job.createdAt).toLocaleDateString();
      const existing = acc.find(item => item.date === date);
      
      if (existing) {
        existing.count += 1;
        if (job.status === 'completed' || job.status === 'manually_approved') {
          existing.completed += 1;
        } else if (job.status === 'failed') {
          existing.failed += 1;
        }
      } else {
        acc.push({
          date,
          count: 1,
          completed: (job.status === 'completed' || job.status === 'manually_approved') ? 1 : 0,
          failed: job.status === 'failed' ? 1 : 0
        });
      }
      
      return acc;
    }, [])
    .slice(-7); // Last 7 days

  const COLORS = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

  const performanceMetrics = [
    {
      title: 'Total Documents Processed',
      value: stats.total_processed,
      icon: FileText,
      color: 'text-blue-400',
      change: '+12%',
      changeType: 'positive'
    },
    {
      title: 'Success Rate',
      value: `${((stats.successful / Math.max(stats.total_processed, 1)) * 100).toFixed(1)}%`,
      icon: CheckCircle,
      color: 'text-green-400',
      change: '+5%',
      changeType: 'positive'
    },
    {
      title: 'Average Processing Time',
      value: `${stats.processing_time_avg}s`,
      icon: Clock,
      color: 'text-purple-400',
      change: '-2s',
      changeType: 'positive'
    },
    {
      title: 'Accuracy Rate',
      value: `${(stats.accuracy_rate * 100).toFixed(1)}%`,
      icon: Target,
      color: 'text-green-400',
      change: '+3%',
      changeType: 'positive'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold gradient-text mb-4">Statistics & Analytics</h1>
        <p className="text-gray-400 text-lg">Comprehensive insights into your document processing</p>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {performanceMetrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div key={index} className="glass-card p-6 hover:scale-105 transition-transform duration-200">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-white/10`}>
                  <Icon className={`h-6 w-6 ${metric.color}`} />
                </div>
                <span className={`text-sm font-medium ${
                  metric.changeType === 'positive' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {metric.change}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-400 mb-1">{metric.title}</p>
                <p className={`text-2xl font-bold ${metric.color}`}>{metric.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Document Types Distribution */}
        <div className="glass-card p-6">
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
            <BarChart3 className="h-5 w-5 text-purple-400 mr-2" />
            Document Types Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={docTypeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis 
                dataKey="name" 
                stroke="#9ca3af"
                fontSize={12}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Processing Status */}
        <div className="glass-card p-6">
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
            <TrendingUp className="h-5 w-5 text-purple-400 mr-2" />
            Processing Status Overview
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Timeline Chart */}
      <div className="glass-card p-6">
        <h3 className="text-xl font-semibold text-white mb-4 flex items-center">
          <Clock className="h-5 w-5 text-purple-400 mr-2" />
          Processing Timeline (Last 7 Days)
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={timelineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis 
              dataKey="date" 
              stroke="#9ca3af"
              fontSize={12}
            />
            <YAxis stroke="#9ca3af" fontSize={12} />
            <Tooltip 
              contentStyle={{
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#fff'
              }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stackId="1"
              stroke="#8b5cf6"
              fill="#8b5cf6"
              fillOpacity={0.6}
            />
            <Area
              type="monotone"
              dataKey="completed"
              stackId="2"
              stroke="#10b981"
              fill="#10b981"
              fillOpacity={0.6}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6">
          <h4 className="text-lg font-semibold text-white mb-4">Success Metrics</h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Success Rate</span>
              <span className="text-green-400 font-semibold">
                {((stats.successful / Math.max(stats.total_processed, 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Review Rate</span>
              <span className="text-yellow-400 font-semibold">
                {((stats.needs_review / Math.max(stats.total_processed, 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Failure Rate</span>
              <span className="text-red-400 font-semibold">
                {((stats.failed / Math.max(stats.total_processed, 1)) * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h4 className="text-lg font-semibold text-white mb-4">Performance</h4>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Avg Processing Time</span>
              <span className="text-purple-400 font-semibold">
                {stats.processing_time_avg}s
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Accuracy Rate</span>
              <span className="text-green-400 font-semibold">
                {(stats.accuracy_rate * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Total Documents</span>
              <span className="text-blue-400 font-semibold">
                {stats.total_processed}
              </span>
            </div>
          </div>
        </div>

        <div className="glass-card p-6">
          <h4 className="text-lg font-semibold text-white mb-4">Document Types</h4>
          <div className="space-y-2">
            {Object.entries(stats.doc_types).map(([type, count]) => (
              <div key={type} className="flex justify-between items-center">
                <span className="text-gray-400 capitalize">
                  {type.replace('_', ' ')}
                </span>
                <span className="text-white font-semibold">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Statistics;
