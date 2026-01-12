import axios from 'axios';

// Base API URL - replace with actual AWS API Gateway endpoint
const API_BASE_URL = 'https://r61uflnhd1.execute-api.us-east-1.amazonaws.com/production/';

// Mock data generator for development
const generateMockData = () => {
  const now = Date.now();
  const errorRate = Math.floor(Math.random() * 100);
  const cpuUsage = Math.floor(Math.random() * 100);
  const isServerRunning = Math.random() > 0.1; // 90% uptime

  return {
    serverStatus: isServerRunning ? 'Running' : 'Down',
    errorRate,
    cpuUsage,
    lastAlertTime: new Date(now - Math.floor(Math.random() * 3600000)).toISOString(),
  };
};

const generateMockAlerts = () => {
  const severities = ['INFO', 'WARNING', 'CRITICAL'];
  const messages = [
    'System operating normally',
    'API latency increased',
    'High error rate detected in production',
    'Database connection pool exhausted',
    'Memory usage at 85%',
    'Failed health check on instance i-0abc123',
    'Auto-scaling triggered: adding 2 instances',
    'SSL certificate expiring in 7 days',
    'Unusual traffic pattern detected',
    'Deployment completed successfully'
  ];

  return Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    severity: severities[Math.floor(Math.random() * severities.length)],
    timestamp: new Date(Date.now() - i * 300000).toISOString(),
    message: messages[Math.floor(Math.random() * messages.length)]
  }));
};

const generateMockMetrics = () => {
  const now = Date.now();
  return Array.from({ length: 20 }, (_, i) => ({
    timestamp: new Date(now - (19 - i) * 60000).toISOString(),
    errorCount: Math.floor(Math.random() * 50),
    cpuUsage: 30 + Math.floor(Math.random() * 40),
    memoryUsage: 40 + Math.floor(Math.random() * 35),
    latency: 100 + Math.floor(Math.random() * 400)
  }));
};

const generateMockLogs = () => {
  const levels = ['INFO', 'ERROR', 'WARN', 'DEBUG'];
  const messages = [
    'Server started on port 8080',
    'Database connection established',
    'API request received: GET /api/users',
    'Cache miss for key: user_123',
    'Payment processing completed',
    'Email notification sent',
    'Database connection failed',
    'API timeout: external service unavailable',
    'Invalid authentication token',
    'Rate limit exceeded for IP 192.168.1.1'
  ];

  return Array.from({ length: 50 }, (_, i) => {
    const level = levels[Math.floor(Math.random() * levels.length)];
    return {
      id: i + 1,
      timestamp: new Date(Date.now() - i * 10000).toISOString(),
      level,
      message: messages[Math.floor(Math.random() * messages.length)]
    };
  });
};

const generateMockIncidents = () => {
  const severities = ['INFO', 'WARNING', 'CRITICAL'];
  const statuses = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'];
  const services = ['Auth Service', 'Payment Service', 'Booking Service', 'Notification Service'];
  const descriptions = [
    'High error rate detected in production',
    'Database connection pool exhausted',
    'API latency spike detected',
    'Memory leak in worker process',
    'SSL certificate expiring soon',
    'Distributed system partition detected',
    'Cache invalidation failing',
    'Message queue backlog growing'
  ];

  return Array.from({ length: 15 }, (_, i) => ({
    id: `INC-${String(i + 1).padStart(5, '0')}`,
    severity: severities[Math.floor(Math.random() * severities.length)],
    service: services[Math.floor(Math.random() * services.length)],
    description: descriptions[Math.floor(Math.random() * descriptions.length)],
    status: i < 3 ? 'OPEN' : i < 7 ? 'ACKNOWLEDGED' : 'RESOLVED',
    startTime: new Date(Date.now() - (15 - i) * 3600000).toISOString(),
    endTime: i >= 7 ? new Date(Date.now() - (15 - i - 2) * 3600000).toISOString() : null,
    assignee: i < 10 ? 'DevOps Team' : null,
    notes: []
  }));
};

const generateMockServices = () => {
  const services = ['Auth Service', 'Payment Service', 'Booking Service', 'Notification Service'];
  const statuses = ['healthy', 'degraded', 'down'];
  
  return services.map((name, i) => {
    const random = Math.random();
    let status = 'healthy';
    if (random < 0.1) status = 'down';
    else if (random < 0.25) status = 'degraded';
    
    return {
      id: `svc-${i + 1}`,
      name,
      status,
      errorCount: status === 'down' ? Math.floor(Math.random() * 100) + 50 : 
                  status === 'degraded' ? Math.floor(Math.random() * 20) : 
                  Math.floor(Math.random() * 5),
      uptime: status === 'down' ? 85.5 : status === 'degraded' ? 95.2 : 99.9,
      responseTime: status === 'down' ? 5000 : status === 'degraded' ? 850 : 145
    };
  });
};

const generateMockBusinessImpact = () => {
  return {
    failedRequests: Math.floor(Math.random() * 1000),
    estimatedUsersImpacted: Math.floor(Math.random() * 5000),
    errorPercentage: (Math.random() * 5).toFixed(2),
    transactionsAffected: Math.floor(Math.random() * 500),
    revenueImpact: (Math.random() * 50000).toFixed(2)
  };
};

const generateMockAuditLogs = () => {
  const actions = [
    'Alert triggered',
    'Incident acknowledged',
    'Incident resolved',
    'Configuration changed',
    'Alert threshold updated',
    'User logged in',
    'Environment switched',
    'Service restarted'
  ];
  const users = ['admin@company.com', 'devops@company.com', 'sre@company.com'];

  return Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    timestamp: new Date(Date.now() - i * 600000).toISOString(),
    action: actions[Math.floor(Math.random() * actions.length)],
    user: users[Math.floor(Math.random() * users.length)],
    details: 'Action completed successfully',
    severity: 'INFO'
  }));
};

const generateMockAlertConfig = () => {
  return [
    {
      id: 1,
      metric: 'Error Rate',
      warningThreshold: 5,
      criticalThreshold: 20,
      timeWindow: '5 minutes',
      enabled: true
    },
    {
      id: 2,
      metric: 'CPU Usage',
      warningThreshold: 70,
      criticalThreshold: 90,
      timeWindow: '5 minutes',
      enabled: true
    },
    {
      id: 3,
      metric: 'Memory Usage',
      warningThreshold: 80,
      criticalThreshold: 95,
      timeWindow: '5 minutes',
      enabled: true
    },
    {
      id: 4,
      metric: 'Response Time',
      warningThreshold: 500,
      criticalThreshold: 1000,
      timeWindow: '1 minute',
      enabled: false
    }
  ];
};

// API Service
export const apiService = {
  // System Health
  async getSystemHealth() {
    try {
      // In production, replace with actual API call:
      // const response = await axios.get(`${API_BASE_URL}/health`);
      // return response.data;
      
      // Mock implementation
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockData()), 300);
      });
    } catch (error) {
      console.error('Error fetching system health:', error);
      throw error;
    }
  },

  // Alerts
  async getAlerts() {
    try {
      // In production:
      // const response = await axios.get(`${API_BASE_URL}/alerts`);
      // return response.data;
      
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockAlerts()), 300);
      });
    } catch (error) {
      console.error('Error fetching alerts:', error);
      throw error;
    }
  },

  // Metrics
  async getMetrics() {
    try {
      // In production:
      // const response = await axios.get(`${API_BASE_URL}/metrics`);
      // return response.data;
      
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockMetrics()), 300);
      });
    } catch (error) {
      console.error('Error fetching metrics:', error);
      throw error;
    }
  },

  // Logs
  async getLogs(level = 'all') {
    try {
      // In production:
      // const response = await axios.get(`${API_BASE_URL}/logs`, { params: { level } });
      // return response.data;
      
      return new Promise((resolve) => {
        setTimeout(() => {
          const logs = generateMockLogs();
          if (level === 'all') {
            resolve(logs);
          } else {
            resolve(logs.filter(log => log.level === level));
          }
        }, 300);
      });
    } catch (error) {
      console.error('Error fetching logs:', error);
      throw error;
    }
  },

  // Simulate Error
  async simulateError() {
    try {
      // In production:
      // const response = await axios.post(`${API_BASE_URL}/simulate-error`);
      // return response.data;
      
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            success: true,
            message: 'Error simulation triggered'
          });
        }, 300);
      });
    } catch (error) {
      console.error('Error simulating error:', error);
      throw error;
    }
  },

  // Incidents
  async getIncidents(status = 'all') {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          const incidents = generateMockIncidents();
          if (status === 'all') {
            resolve(incidents);
          } else {
            resolve(incidents.filter(inc => inc.status === status));
          }
        }, 300);
      });
    } catch (error) {
      console.error('Error fetching incidents:', error);
      throw error;
    }
  },

  async acknowledgeIncident(incidentId) {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ success: true, incidentId, status: 'ACKNOWLEDGED' });
        }, 300);
      });
    } catch (error) {
      console.error('Error acknowledging incident:', error);
      throw error;
    }
  },

  async resolveIncident(incidentId, resolution) {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ success: true, incidentId, status: 'RESOLVED', resolution });
        }, 300);
      });
    } catch (error) {
      console.error('Error resolving incident:', error);
      throw error;
    }
  },

  async addIncidentNote(incidentId, note) {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ success: true, incidentId, note });
        }, 300);
      });
    } catch (error) {
      console.error('Error adding incident note:', error);
      throw error;
    }
  },

  // Services
  async getServices() {
    try {
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockServices()), 300);
      });
    } catch (error) {
      console.error('Error fetching services:', error);
      throw error;
    }
  },

  // Business Impact
  async getBusinessImpact() {
    try {
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockBusinessImpact()), 300);
      });
    } catch (error) {
      console.error('Error fetching business impact:', error);
      throw error;
    }
  },

  // Audit Logs
  async getAuditLogs() {
    try {
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockAuditLogs()), 300);
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      throw error;
    }
  },

  // Alert Configuration
  async getAlertConfig() {
    try {
      return new Promise((resolve) => {
        setTimeout(() => resolve(generateMockAlertConfig()), 300);
      });
    } catch (error) {
      console.error('Error fetching alert config:', error);
      throw error;
    }
  },

  async updateAlertConfig(configId, updates) {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ success: true, configId, updates });
        }, 300);
      });
    } catch (error) {
      console.error('Error updating alert config:', error);
      throw error;
    }
  },

  // Root Cause Analysis
  async getRootCauseInsights(incidentId) {
    try {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            incidentId,
            errorRateBefore: Math.floor(Math.random() * 10),
            errorRateAfter: Math.floor(Math.random() * 50) + 20,
            cpuSpike: Math.random() > 0.5,
            memorySpike: Math.random() > 0.5,
            topErrors: [
              'NullPointerException in PaymentController',
              'Database connection timeout',
              'Invalid JWT token signature'
            ],
            correlatedEvents: [
              'Deployment started 5 minutes before incident',
              'Database backup running during incident window'
            ]
          });
        }, 300);
      });
    } catch (error) {
      console.error('Error fetching root cause insights:', error);
      throw error;
    }
  }
};

export default apiService;
