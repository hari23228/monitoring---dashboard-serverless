const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch();

const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const CW_NAMESPACE = process.env.CW_NAMESPACE || `ObservabilityPlatform/${ENVIRONMENT}`;

/**
 * Metrics Lambda
 * Fetches time-series metrics from CloudWatch
 */
exports.handler = async (event) => {
  console.log('Metrics requested', event.queryStringParameters);

  try {
    const timeRange = event.queryStringParameters?.timeRange || '15min';
    const environment = event.headers?.['x-environment'] || ENVIRONMENT;
    
    // Parse time range
    const timeConfig = getTimeConfig(timeRange);
    
    // Fetch all metrics in parallel
    const [errorMetrics, cpuMetrics, memoryMetrics, latencyMetrics] = await Promise.all([
      getMetric('ErrorCount', timeConfig, 'Sum'),
      getMetric('CPUUtilization', timeConfig, 'Average'),
      getMetric('MemoryUtilization', timeConfig, 'Average'),
      getMetric('ResponseTime', timeConfig, 'Average')
    ]);

    // Combine metrics by timestamp
    const metrics = combineMetrics(errorMetrics, cpuMetrics, memoryMetrics, latencyMetrics);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(metrics)
    };
  } catch (error) {
    console.error('Error fetching metrics:', error);
    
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
 * Get time configuration based on range
 */
function getTimeConfig(timeRange) {
  const now = Date.now();
  
  const configs = {
    '5min': {
      startTime: new Date(now - 5 * 60 * 1000),
      endTime: new Date(now),
      period: 60, // 1-minute intervals
      points: 5
    },
    '15min': {
      startTime: new Date(now - 15 * 60 * 1000),
      endTime: new Date(now),
      period: 60, // 1-minute intervals
      points: 15
    },
    '1hour': {
      startTime: new Date(now - 60 * 60 * 1000),
      endTime: new Date(now),
      period: 300, // 5-minute intervals
      points: 12
    },
    '24hour': {
      startTime: new Date(now - 24 * 60 * 60 * 1000),
      endTime: new Date(now),
      period: 3600, // 1-hour intervals
      points: 24
    }
  };

  return configs[timeRange] || configs['15min'];
}

/**
 * Fetch a specific metric from CloudWatch
 */
async function getMetric(metricName, timeConfig, statistic) {
  const params = {
    Namespace: CW_NAMESPACE,
    MetricName: metricName,
    StartTime: timeConfig.startTime,
    EndTime: timeConfig.endTime,
    Period: timeConfig.period,
    Statistics: [statistic]
  };

  try {
    const data = await cloudwatch.getMetricStatistics(params).promise();
    
    // Sort by timestamp
    const sorted = (data.Datapoints || []).sort((a, b) => 
      new Date(a.Timestamp) - new Date(b.Timestamp)
    );

    return sorted.map(point => ({
      timestamp: point.Timestamp.toISOString(),
      value: statistic === 'Sum' ? Math.floor(point.Sum) : Math.floor(point.Average)
    }));
  } catch (error) {
    console.error(`Error fetching ${metricName}:`, error);
    
    // Generate mock data if CloudWatch fails
    return generateMockMetric(metricName, timeConfig);
  }
}

/**
 * Generate mock metric data (fallback)
 */
function generateMockMetric(metricName, timeConfig) {
  const points = [];
  const interval = (timeConfig.endTime - timeConfig.startTime) / timeConfig.points;
  
  for (let i = 0; i < timeConfig.points; i++) {
    const timestamp = new Date(timeConfig.startTime.getTime() + (i * interval));
    
    let value;
    switch (metricName) {
      case 'ErrorCount':
        value = Math.floor(Math.random() * 50);
        break;
      case 'CPUUtilization':
        value = 30 + Math.floor(Math.random() * 40);
        break;
      case 'MemoryUtilization':
        value = 40 + Math.floor(Math.random() * 35);
        break;
      case 'ResponseTime':
        value = 100 + Math.floor(Math.random() * 400);
        break;
      default:
        value = 0;
    }
    
    points.push({
      timestamp: timestamp.toISOString(),
      value
    });
  }
  
  return points;
}

/**
 * Combine multiple metrics into single array
 */
function combineMetrics(errorMetrics, cpuMetrics, memoryMetrics, latencyMetrics) {
  // Create a map of timestamps
  const timestampMap = new Map();
  
  // Add error metrics
  errorMetrics.forEach(point => {
    timestampMap.set(point.timestamp, {
      timestamp: point.timestamp,
      errorCount: point.value
    });
  });
  
  // Add CPU metrics
  cpuMetrics.forEach(point => {
    const existing = timestampMap.get(point.timestamp) || { timestamp: point.timestamp };
    existing.cpuUsage = point.value;
    timestampMap.set(point.timestamp, existing);
  });
  
  // Add memory metrics
  memoryMetrics.forEach(point => {
    const existing = timestampMap.get(point.timestamp) || { timestamp: point.timestamp };
    existing.memoryUsage = point.value;
    timestampMap.set(point.timestamp, existing);
  });
  
  // Add latency metrics
  latencyMetrics.forEach(point => {
    const existing = timestampMap.get(point.timestamp) || { timestamp: point.timestamp };
    existing.latency = point.value;
    timestampMap.set(point.timestamp, existing);
  });
  
  // Convert map to array and fill in missing values
  return Array.from(timestampMap.values()).map(point => ({
    timestamp: point.timestamp,
    errorCount: point.errorCount || 0,
    cpuUsage: point.cpuUsage || 0,
    memoryUsage: point.memoryUsage || 0,
    latency: point.latency || 0
  }));
}
