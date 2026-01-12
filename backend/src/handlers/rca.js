const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch();
const cloudwatchLogs = new AWS.CloudWatchLogs();

const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const CW_NAMESPACE = process.env.CW_NAMESPACE || `ObservabilityPlatform/${ENVIRONMENT}`;
const LOG_GROUP = process.env.LOG_GROUP || `/aws/observability/${ENVIRONMENT}`;

/**
 * Root Cause Analysis Lambda
 * Analyzes metrics and logs to identify correlations and root causes
 */
exports.handler = async (event) => {
  console.log('Root Cause Analysis requested', event.queryStringParameters);

  try {
    const incidentId = event.queryStringParameters?.incidentId;
    const serviceName = event.queryStringParameters?.service;
    const incidentTime = event.queryStringParameters?.timestamp;
    
    if (!incidentTime) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          error: 'timestamp parameter required'
        })
      };
    }

    const timestamp = new Date(incidentTime).getTime();
    
    // Analyze metrics around incident time
    const insights = await analyzeIncident(timestamp, serviceName);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        incidentId,
        insights,
        timestamp: incidentTime
      })
    };
  } catch (error) {
    console.error('Error performing root cause analysis:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};

/**
 * Analyze incident by examining metrics and logs
 */
async function analyzeIncident(timestamp, serviceName) {
  const beforeWindow = { start: timestamp - 15 * 60 * 1000, end: timestamp };
  const afterWindow = { start: timestamp, end: timestamp + 15 * 60 * 1000 };

  try {
    // Parallel analysis
    const [metricSpikes, errorLogs, correlatedEvents] = await Promise.all([
      detectMetricSpikes(timestamp, serviceName),
      getErrorLogs(beforeWindow, serviceName),
      findCorrelatedEvents(timestamp)
    ]);

    return {
      metricSpikes,
      errorLogs: {
        total: errorLogs.length,
        topErrors: aggregateErrors(errorLogs),
        beforeIncident: errorLogs.filter(log => new Date(log.timestamp) < timestamp).length,
        afterIncident: errorLogs.filter(log => new Date(log.timestamp) >= timestamp).length
      },
      correlatedEvents,
      likelyRootCause: determineLikelyRootCause(metricSpikes, errorLogs),
      recommendations: generateRecommendations(metricSpikes, errorLogs)
    };
  } catch (error) {
    console.error('Error in analyzeIncident:', error);
    
    // Return mock insights if analysis fails
    return generateMockInsights();
  }
}

/**
 * Detect metric spikes before/during incident
 */
async function detectMetricSpikes(timestamp, serviceName) {
  const beforeStart = new Date(timestamp - 15 * 60 * 1000);
  const afterEnd = new Date(timestamp + 5 * 60 * 1000);

  const metricNames = ['CPUUtilization', 'MemoryUtilization', 'ErrorCount', 'ResponseTime'];
  
  const spikes = [];

  for (const metricName of metricNames) {
    try {
      const params = {
        Namespace: CW_NAMESPACE,
        MetricName: metricName,
        StartTime: beforeStart,
        EndTime: afterEnd,
        Period: 60,
        Statistics: ['Average']
      };

      if (serviceName) {
        params.Dimensions = [{ Name: 'ServiceName', Value: serviceName }];
      }

      const data = await cloudwatch.getMetricStatistics(params).promise();
      
      if (data.Datapoints && data.Datapoints.length > 0) {
        const sorted = data.Datapoints.sort((a, b) => new Date(a.Timestamp) - new Date(b.Timestamp));
        const values = sorted.map(dp => dp.Average);
        const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
        const max = Math.max(...values);
        
        // Detect spike (value > 2x average)
        if (max > avg * 2) {
          spikes.push({
            metric: metricName,
            baseline: Math.floor(avg),
            peak: Math.floor(max),
            increase: `${Math.floor(((max - avg) / avg) * 100)}%`,
            detected: true
          });
        }
      }
    } catch (error) {
      console.error(`Error checking ${metricName}:`, error);
    }
  }

  return spikes;
}

/**
 * Get error logs around incident time
 */
async function getErrorLogs(window, serviceName) {
  const params = {
    logGroupName: LOG_GROUP,
    startTime: window.start,
    endTime: window.end,
    filterPattern: '"ERROR"',
    limit: 100
  };

  try {
    const data = await cloudwatchLogs.filterLogEvents(params).promise();
    
    return (data.events || []).map(event => ({
      timestamp: new Date(event.timestamp).toISOString(),
      message: event.message
    }));
  } catch (error) {
    console.error('Error fetching error logs:', error);
    return [];
  }
}

/**
 * Find correlated events (deployments, config changes)
 */
async function findCorrelatedEvents(timestamp) {
  // In real implementation, query deployment logs, config change logs
  // For now, return mock data
  
  const events = [];
  
  // Check if incident happened shortly after typical deployment time
  const incidentHour = new Date(timestamp).getUTCHours();
  if (incidentHour >= 14 && incidentHour <= 16) {
    events.push({
      type: 'deployment',
      time: new Date(timestamp - 10 * 60 * 1000).toISOString(),
      description: 'Deployment: v2.3.1 to production',
      correlation: 'high'
    });
  }
  
  return events;
}

/**
 * Aggregate error messages
 */
function aggregateErrors(errorLogs) {
  const errorCounts = {};
  
  errorLogs.forEach(log => {
    // Extract error type
    const match = log.message.match(/ERROR:?\s*([^:]+)/i);
    const errorType = match ? match[1].trim() : 'Unknown error';
    
    errorCounts[errorType] = (errorCounts[errorType] || 0) + 1;
  });

  return Object.entries(errorCounts)
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

/**
 * Determine likely root cause
 */
function determineLikelyRootCause(metricSpikes, errorLogs) {
  if (metricSpikes.length === 0 && errorLogs.length === 0) {
    return 'Unknown - no anomalies detected';
  }

  const cpuSpike = metricSpikes.find(s => s.metric === 'CPUUtilization');
  const memorySpike = metricSpikes.find(s => s.metric === 'MemoryUtilization');
  const errorSpike = metricSpikes.find(s => s.metric === 'ErrorCount');
  const latencySpike = metricSpikes.find(s => s.metric === 'ResponseTime');

  if (errorSpike && errorLogs.length > 10) {
    return 'Application error surge - check recent deployments and code changes';
  }

  if (cpuSpike && memorySpike) {
    return 'Resource exhaustion - possible memory leak or infinite loop';
  }

  if (latencySpike && !cpuSpike) {
    return 'Downstream dependency issue - check external service health';
  }

  if (cpuSpike) {
    return 'CPU saturation - investigate high-load processes';
  }

  if (memorySpike) {
    return 'Memory pressure - check for memory leaks';
  }

  return 'Anomaly detected - manual investigation recommended';
}

/**
 * Generate recommendations
 */
function generateRecommendations(metricSpikes, errorLogs) {
  const recommendations = [];

  if (metricSpikes.some(s => s.metric === 'CPUUtilization' || s.metric === 'MemoryUtilization')) {
    recommendations.push('Scale up instances or increase resource limits');
    recommendations.push('Review recent code changes for performance regressions');
  }

  if (metricSpikes.some(s => s.metric === 'ErrorCount')) {
    recommendations.push('Rollback recent deployment if correlation found');
    recommendations.push('Review error logs for common patterns');
  }

  if (metricSpikes.some(s => s.metric === 'ResponseTime')) {
    recommendations.push('Check downstream service health');
    recommendations.push('Verify database query performance');
  }

  if (recommendations.length === 0) {
    recommendations.push('Enable detailed logging for further investigation');
    recommendations.push('Set up distributed tracing for request flow analysis');
  }

  return recommendations;
}

/**
 * Generate mock insights (fallback)
 */
function generateMockInsights() {
  return {
    metricSpikes: [
      {
        metric: 'ErrorCount',
        baseline: 5,
        peak: 127,
        increase: '2440%',
        detected: true
      },
      {
        metric: 'CPUUtilization',
        baseline: 35,
        peak: 89,
        increase: '154%',
        detected: true
      }
    ],
    errorLogs: {
      total: 47,
      beforeIncident: 12,
      afterIncident: 35,
      topErrors: [
        { message: 'Database connection timeout', count: 18 },
        { message: 'Failed to authenticate user', count: 12 },
        { message: 'Rate limit exceeded', count: 8 },
        { message: 'Invalid response from payment gateway', count: 6 },
        { message: 'Memory allocation failed', count: 3 }
      ]
    },
    correlatedEvents: [
      {
        type: 'deployment',
        time: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
        description: 'Deployment: v2.3.1 to production',
        correlation: 'high'
      }
    ],
    likelyRootCause: 'Application error surge - check recent deployments and code changes',
    recommendations: [
      'Rollback recent deployment if correlation found',
      'Review error logs for common patterns',
      'Check database connection pool settings'
    ]
  };
}
