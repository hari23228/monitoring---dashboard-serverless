import React, { useState, useEffect, useCallback } from 'react';
import StatCard from './StatCard';
import AlertFeed from './AlertFeed';
import MetricsChart from './MetricsChart';
import LogViewer from './LogViewer';
import apiService from '../services/api';

const DashboardPage = () => {
  const [systemHealth, setSystemHealth] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [logFilter, setLogFilter] = useState('all');

  // Fetch all data
  const fetchData = useCallback(async () => {
    try {
      const [healthData, alertsData, metricsData, logsData] = await Promise.all([
        apiService.getSystemHealth(),
        apiService.getAlerts(),
        apiService.getMetrics(),
        apiService.getLogs(logFilter === 'all' ? 'all' : logFilter),
      ]);

      setSystemHealth(healthData);
      setAlerts(alertsData);
      setMetrics(metricsData);
      setLogs(logsData);
      setLastUpdate(new Date());
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setIsLoading(false);
    }
  }, [logFilter]);

  // Initial load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchData]);

  // Handle simulate error
  const handleSimulateError = async () => {
    try {
      await apiService.simulateError();
      // Refresh data immediately after simulating error
      setTimeout(() => fetchData(), 500);
    } catch (error) {
      console.error('Error simulating error:', error);
    }
  };

  // Handle log filter change
  const handleLogFilterChange = (newFilter) => {
    setLogFilter(newFilter);
  };

  const getServerStatus = () => {
    if (!systemHealth) return { value: '---', status: null };
    const isRunning = systemHealth.serverStatus === 'Running';
    return {
      value: systemHealth.serverStatus,
      status: isRunning ? 'running' : 'down',
    };
  };

  const getErrorRate = () => {
    if (!systemHealth) return { value: '---', status: null };
    const isHigh = systemHealth.errorRate > 50;
    return {
      value: systemHealth.errorRate,
      status: isHigh ? 'critical' : 'healthy',
    };
  };

  const getCpuUsage = () => {
    if (!systemHealth) return { value: '---', status: null };
    const isHigh = systemHealth.cpuUsage > 70;
    return {
      value: `${systemHealth.cpuUsage}%`,
      status: isHigh ? 'warning' : 'healthy',
    };
  };

  const getLastAlertTime = () => {
    if (!systemHealth) return '---';
    const date = new Date(systemHealth.lastAlertTime);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const serverStatus = getServerStatus();
  const errorRate = getErrorRate();
  const cpuUsage = getCpuUsage();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">AWS Monitoring Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={handleSimulateError}
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors shadow-sm"
            >
              Simulate Error
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* System Health Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Server Status"
            value={serverStatus.value}
            status={serverStatus.status}
            isLoading={isLoading}
          />
          <StatCard
            title="Error Rate (5 min)"
            value={errorRate.value}
            status={errorRate.status}
            isLoading={isLoading}
          />
          <StatCard
            title="CPU Usage"
            value={cpuUsage.value}
            status={cpuUsage.status}
            isLoading={isLoading}
          />
          <StatCard
            title="Last Alert"
            value={getLastAlertTime()}
            isLoading={isLoading}
          />
        </section>

        {/* Alerts and Metrics */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <AlertFeed alerts={alerts} isLoading={isLoading} />
          <MetricsChart
            data={metrics}
            title="Error Count Over Time"
            dataKey="errorCount"
            color="#DC2626"
            isLoading={isLoading}
          />
        </section>

        {/* CPU Metrics */}
        <section className="mb-8">
          <MetricsChart
            data={metrics}
            title="CPU Usage Over Time"
            dataKey="cpuUsage"
            color="#3B82F6"
            isLoading={isLoading}
          />
        </section>

        {/* Log Viewer */}
        <section>
          <LogViewer 
            logs={logs} 
            isLoading={isLoading}
            onFilterChange={handleLogFilterChange}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-gray-500">
            AWS Monitoring Dashboard v1.0.0 | Production Environment
          </p>
        </div>
      </footer>
    </div>
  );
};

export default DashboardPage;
