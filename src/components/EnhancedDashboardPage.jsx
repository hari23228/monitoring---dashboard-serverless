import React, { useState, useEffect, useCallback } from 'react';
import StatCard from './StatCard';
import AlertFeed from './AlertFeed';
import MetricsChart from './MetricsChart';
import LogViewer from './LogViewer';
import IncidentManagement from './IncidentManagement';
import ServiceHealthMap from './ServiceHealthMap';
import AdvancedMetricsExplorer from './AdvancedMetricsExplorer';
import RootCauseInsights from './RootCauseInsights';
import BusinessImpact from './BusinessImpact';
import AlertConfiguration from './AlertConfiguration';
import AuditLog from './AuditLog';
import EnvironmentSwitcher from './EnvironmentSwitcher';
import RoleSwitcher from './RoleSwitcher';
import apiService from '../services/api';
import usePolling from '../hooks/usePolling';
import { useAuth } from '../contexts/AuthContext';
import { useEnvironment } from '../contexts/EnvironmentContext';

const EnhancedDashboardPage = () => {
  const { hasPermission } = useAuth();
  const { currentEnvironment } = useEnvironment();
  
  const [activeView, setActiveView] = useState('overview');
  const [systemHealth, setSystemHealth] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [logs, setLogs] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [businessImpact, setBusinessImpact] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [alertConfig, setAlertConfig] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [rootCauseInsights, setRootCauseInsights] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [logFilter, setLogFilter] = useState('all');

  // Fetch all data
  const fetchData = useCallback(async () => {
    try {
      const [
        healthData,
        alertsData,
        metricsData,
        logsData,
        incidentsData,
        servicesData,
        businessImpactData,
        auditLogsData,
        alertConfigData
      ] = await Promise.all([
        apiService.getSystemHealth(),
        apiService.getAlerts(),
        apiService.getMetrics(),
        apiService.getLogs(logFilter === 'all' ? 'all' : logFilter),
        apiService.getIncidents(),
        apiService.getServices(),
        apiService.getBusinessImpact(),
        apiService.getAuditLogs(),
        apiService.getAlertConfig()
      ]);

      setSystemHealth(healthData);
      setAlerts(alertsData);
      setMetrics(metricsData);
      setLogs(logsData);
      setIncidents(incidentsData);
      setServices(servicesData);
      setBusinessImpact(businessImpactData);
      setAuditLogs(auditLogsData);
      setAlertConfig(alertConfigData);
      setLastUpdate(new Date());
      setIsLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setIsLoading(false);
    }
  }, [logFilter]);

  // Use polling hook
  usePolling(fetchData, 15000, true);

  // Refetch when environment changes
  useEffect(() => {
    setIsLoading(true);
    fetchData();
  }, [currentEnvironment, fetchData]);

  // Handle incident actions
  const handleAcknowledgeIncident = async (incidentId) => {
    try {
      await apiService.acknowledgeIncident(incidentId);
      await fetchData();
    } catch (error) {
      console.error('Error acknowledging incident:', error);
    }
  };

  const handleResolveIncident = async (incidentId, resolution) => {
    try {
      await apiService.resolveIncident(incidentId, resolution);
      await fetchData();
    } catch (error) {
      console.error('Error resolving incident:', error);
    }
  };

  const handleAddIncidentNote = async (incidentId, note) => {
    try {
      await apiService.addIncidentNote(incidentId, note);
      await fetchData();
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  // Handle service click
  const handleServiceClick = (service) => {
    setSelectedService(service.name);
    setActiveView('logs');
  };

  // Handle alert config update
  const handleUpdateAlertConfig = async (configId, updates) => {
    try {
      await apiService.updateAlertConfig(configId, updates);
      await fetchData();
    } catch (error) {
      console.error('Error updating alert config:', error);
    }
  };

  // Fetch root cause insights when incident is selected
  useEffect(() => {
    if (selectedIncident) {
      apiService.getRootCauseInsights(selectedIncident.id)
        .then(setRootCauseInsights)
        .catch(console.error);
    } else {
      setRootCauseInsights(null);
    }
  }, [selectedIncident]);

  const handleSimulateError = async () => {
    try {
      await apiService.simulateError();
      setTimeout(() => fetchData(), 500);
    } catch (error) {
      console.error('Error simulating error:', error);
    }
  };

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

  const navItems = [
    { id: 'overview', label: 'Overview', icon: '[DASH]', permission: 'read' },
    { id: 'incidents', label: 'Incidents', icon: '[WARN]', permission: 'read' },
    { id: 'services', label: 'Services', icon: '[SERV]', permission: 'read' },
    { id: 'metrics', label: 'Metrics', icon: '[METR]', permission: 'read' },
    { id: 'logs', label: 'Logs', icon: '[LOGS]', permission: 'read' },
    { id: 'business', label: 'Business Impact', icon: '[BUSI]', permission: 'read' },
    { id: 'config', label: 'Configuration', icon: '[CONF]', permission: 'view_config' },
    { id: 'audit', label: 'Audit Log', icon: '[AUDT]', permission: 'read' },
  ];

  const visibleNavItems = navItems.filter(item => hasPermission(item.permission));

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Enterprise Observability Console
                </h1>
                <p className="text-sm text-gray-600 mt-1">
                  Last updated: {lastUpdate.toLocaleTimeString()}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <EnvironmentSwitcher />
              <RoleSwitcher />
              {hasPermission('write') && (
                <button
                  onClick={handleSimulateError}
                  className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors shadow-sm"
                >
                  Simulate Error
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="border-t border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex space-x-1 overflow-x-auto">
              {visibleNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 ${
                    activeView === item.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview */}
        {activeView === 'overview' && (
          <div className="space-y-8">
            {/* System Health Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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

            {/* Business Impact */}
            <BusinessImpact data={businessImpact} isLoading={isLoading} />

            {/* Service Health Map */}
            <ServiceHealthMap
              services={services}
              isLoading={isLoading}
              onServiceClick={handleServiceClick}
            />

            {/* Alerts and Quick Metrics */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <AlertFeed alerts={alerts} isLoading={isLoading} />
              <MetricsChart
                data={metrics}
                title="Error Count Over Time"
                dataKey="errorCount"
                color="#DC2626"
                isLoading={isLoading}
              />
            </section>
          </div>
        )}

        {/* Incidents */}
        {activeView === 'incidents' && (
          <div className="space-y-6">
            <IncidentManagement
              incidents={incidents}
              onAcknowledge={handleAcknowledgeIncident}
              onResolve={handleResolveIncident}
              onAddNote={handleAddIncidentNote}
              isLoading={isLoading}
            />
            {selectedIncident && (
              <RootCauseInsights
                insights={rootCauseInsights}
                incident={selectedIncident}
                isLoading={!rootCauseInsights}
              />
            )}
          </div>
        )}

        {/* Services */}
        {activeView === 'services' && (
          <ServiceHealthMap
            services={services}
            isLoading={isLoading}
            onServiceClick={handleServiceClick}
          />
        )}

        {/* Metrics */}
        {activeView === 'metrics' && (
          <div className="space-y-6">
            <AdvancedMetricsExplorer data={metrics} isLoading={isLoading} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MetricsChart
                data={metrics}
                title="CPU Usage Over Time"
                dataKey="cpuUsage"
                color="#3B82F6"
                isLoading={isLoading}
              />
              <MetricsChart
                data={metrics}
                title="Memory Usage Over Time"
                dataKey="memoryUsage"
                color="#10B981"
                isLoading={isLoading}
              />
            </div>
          </div>
        )}

        {/* Logs */}
        {activeView === 'logs' && (
          <LogViewer
            logs={logs}
            isLoading={isLoading}
            onFilterChange={handleLogFilterChange}
            selectedService={selectedService}
          />
        )}

        {/* Business Impact */}
        {activeView === 'business' && (
          <BusinessImpact data={businessImpact} isLoading={isLoading} />
        )}

        {/* Configuration */}
        {activeView === 'config' && (
          <AlertConfiguration
            configs={alertConfig}
            onUpdate={handleUpdateAlertConfig}
            isLoading={isLoading}
          />
        )}

        {/* Audit Log */}
        {activeView === 'audit' && (
          <AuditLog logs={auditLogs} isLoading={isLoading} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <p>
              Enterprise Observability Console v2.0.0 | {currentEnvironment.charAt(0).toUpperCase() + currentEnvironment.slice(1)} Environment
            </p>
            <div className="flex items-center space-x-4">
              <span>{incidents.filter(i => i.status === 'OPEN').length} open incidents</span>
              <span>•</span>
              <span>{services.filter(s => s.status === 'healthy').length}/{services.length} services healthy</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default EnhancedDashboardPage;
