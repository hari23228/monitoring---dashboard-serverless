import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush
} from 'recharts';

const AdvancedMetricsExplorer = ({ data, isLoading }) => {
  const [timeRange, setTimeRange] = useState('15min');
  const [selectedMetrics, setSelectedMetrics] = useState({
    errorRate: true,
    cpuUsage: true,
    memoryUsage: false,
    latency: false
  });

  const timeRanges = [
    { id: '5min', label: '5 Minutes', minutes: 5 },
    { id: '15min', label: '15 Minutes', minutes: 15 },
    { id: '1hour', label: '1 Hour', minutes: 60 },
    { id: '24hour', label: '24 Hours', minutes: 1440 }
  ];

  const metrics = [
    { id: 'errorRate', label: 'Error Rate', color: '#DC2626', key: 'errorCount' },
    { id: 'cpuUsage', label: 'CPU Usage', color: '#3B82F6', key: 'cpuUsage' },
    { id: 'memoryUsage', label: 'Memory Usage', color: '#10B981', key: 'memoryUsage' },
    { id: 'latency', label: 'Latency (ms)', color: '#F59E0B', key: 'latency' }
  ];

  const toggleMetric = (metricId) => {
    setSelectedMetrics(prev => ({
      ...prev,
      [metricId]: !prev[metricId]
    }));
  };

  const formatXAxis = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  const formatTooltip = (value, name) => {
    const metric = metrics.find(m => m.key === name);
    if (metric) {
      return [`${value}${metric.id === 'cpuUsage' || metric.id === 'memoryUsage' ? '%' : ''}`, metric.label];
    }
    return [value, name];
  };

  // Filter data based on time range
  const getFilteredData = () => {
    if (!data || data.length === 0) return [];
    
    const range = timeRanges.find(r => r.id === timeRange);
    const cutoffTime = Date.now() - (range.minutes * 60 * 1000);
    
    return data.filter(d => new Date(d.timestamp).getTime() > cutoffTime);
  };

  const filteredData = getFilteredData();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Advanced Metrics Explorer</h2>
        <p className="text-sm text-gray-500 mt-1">
          Multi-metric visualization with time range controls
        </p>
      </div>

      {/* Controls */}
      <div className="mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Time Range Selector */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-2">
            TIME RANGE
          </label>
          <div className="flex space-x-2">
            {timeRanges.map((range) => (
              <button
                key={range.id}
                onClick={() => setTimeRange(range.id)}
                className={`px-4 py-2 text-xs font-medium rounded transition-colors ${
                  timeRange === range.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>

        {/* Metric Toggles */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-2">
            METRICS
          </label>
          <div className="flex flex-wrap gap-2">
            {metrics.map((metric) => (
              <button
                key={metric.id}
                onClick={() => toggleMetric(metric.id)}
                className={`px-3 py-2 text-xs font-medium rounded border-2 transition-all ${
                  selectedMetrics[metric.id]
                    ? 'border-current opacity-100'
                    : 'border-gray-300 opacity-50 hover:opacity-75'
                }`}
                style={{
                  color: selectedMetrics[metric.id] ? metric.color : '#6B7280',
                  backgroundColor: selectedMetrics[metric.id] ? `${metric.color}15` : 'white'
                }}
              >
                {metric.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      {isLoading ? (
        <div className="h-96 flex items-center justify-center">
          <div className="animate-pulse text-gray-400">Loading metrics...</div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={400}>
          <LineChart
            data={filteredData}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="timestamp"
              tickFormatter={formatXAxis}
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
            />
            <YAxis
              stroke="#6b7280"
              style={{ fontSize: '12px' }}
            />
            <Tooltip
              formatter={formatTooltip}
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: '12px'
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px' }}
            />
            <Brush
              dataKey="timestamp"
              height={30}
              stroke="#3B82F6"
              tickFormatter={formatXAxis}
            />
            {metrics.map((metric) => 
              selectedMetrics[metric.id] && (
                <Line
                  key={metric.id}
                  type="monotone"
                  dataKey={metric.key}
                  stroke={metric.color}
                  strokeWidth={2}
                  dot={{ r: 2 }}
                  activeDot={{ r: 5 }}
                  name={metric.label}
                />
              )
            )}
          </LineChart>
        </ResponsiveContainer>
      )}

      {/* Stats Summary */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric) => {
          if (!selectedMetrics[metric.id]) return null;
          
          const values = filteredData.map(d => d[metric.key] || 0);
          const avg = values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : 0;
          const max = values.length > 0 ? Math.max(...values) : 0;
          
          return (
            <div key={metric.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
              <p className="text-xs font-medium text-gray-600 uppercase">{metric.label}</p>
              <div className="flex items-baseline space-x-2 mt-1">
                <p className="text-lg font-bold" style={{ color: metric.color }}>
                  {avg}{metric.id === 'cpuUsage' || metric.id === 'memoryUsage' ? '%' : ''}
                </p>
                <p className="text-xs text-gray-500">avg</p>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Peak: {max}{metric.id === 'cpuUsage' || metric.id === 'memoryUsage' ? '%' : ''}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AdvancedMetricsExplorer;
