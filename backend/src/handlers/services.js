const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();
const cloudwatch = new AWS.CloudWatch();

const API_BASE_URL = process.env.VITE_API_URL || 'https://YOUR-API-ID.execute-api.REGION.amazonaws.com/production';

const SERVICE_HEALTH_TABLE = process.env.SERVICE_HEALTH_TABLE || 'observability-service-health-production';
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const CW_NAMESPACE = process.env.CW_NAMESPACE || `ObservabilityPlatform/${ENVIRONMENT}`;

/**
 * Services Lambda
 * Manages service health status and dependency mapping
 */
exports.handler = async (event) => {
  console.log('Services request:', event.httpMethod);

  try {
    const environment = event.headers?.['x-environment'] || ENVIRONMENT;

    if (event.httpMethod === 'GET') {
      // Fetch all services with health status
      return await listServices(environment);
    } else if (event.httpMethod === 'POST') {
      // Update service health (typically called by health check system)
      const body = JSON.parse(event.body);
      return await updateServiceHealth(body, environment);
    } else {
      return {
        statusCode: 405,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({ error: 'Method not allowed' })
      };
    }
  } catch (error) {
    console.error('Error handling services request:', error);
    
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
 * List all services with health status
 */
async function listServices(environment) {
  try {
    // Fetch from DynamoDB
    const params = {
      TableName: SERVICE_HEALTH_TABLE
    };

    const result = await dynamodb.scan(params).promise();
    
    // Enrich with real-time metrics
    const services = await Promise.all(
      (result.Items || []).map(async (service) => {
        const metrics = await getServiceMetrics(service.serviceName);
        
        return {
          ...service,
          errorRate: metrics.errorRate,
          responseTime: metrics.responseTime,
          uptime: calculateUptime(service.lastHealthCheck)
        };
      })
    );

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(services)
    };
  } catch (error) {
    console.error('Error listing services:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: error.message })
    };
  }
}

/**
 * Update service health status
 */
async function updateServiceHealth(data, environment) {
  const params = {
    TableName: SERVICE_HEALTH_TABLE,
    Item: {
      serviceName: data.serviceName,
      status: data.status,
      lastHealthCheck: new Date().toISOString(),
      environment,
      dependencies: data.dependencies || [],
      version: data.version || '1.0.0',
      instances: data.instances || 1,
      errorCount: data.errorCount || 0,
      requestCount: data.requestCount || 0,
      updatedAt: Date.now()
    }
  };

  await dynamodb.put(params).promise();

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      serviceName: data.serviceName,
      status: data.status
    })
  };
}

/**
 * Get service metrics from CloudWatch
 */
async function getServiceMetrics(serviceName) {
  const now = Date.now();
  const fiveMinutesAgo = now - 5 * 60 * 1000;

  try {
    const [errorData, latencyData] = await Promise.all([
      cloudwatch.getMetricStatistics({
        Namespace: CW_NAMESPACE,
        MetricName: 'ErrorCount',
        Dimensions: [{ Name: 'ServiceName', Value: serviceName }],
        StartTime: new Date(fiveMinutesAgo),
        EndTime: new Date(now),
        Period: 300,
        Statistics: ['Sum']
      }).promise(),
      cloudwatch.getMetricStatistics({
        Namespace: CW_NAMESPACE,
        MetricName: 'ResponseTime',
        Dimensions: [{ Name: 'ServiceName', Value: serviceName }],
        StartTime: new Date(fiveMinutesAgo),
        EndTime: new Date(now),
        Period: 300,
        Statistics: ['Average']
      }).promise()
    ]);

    const errorCount = errorData.Datapoints.reduce((sum, point) => sum + (point.Sum || 0), 0);
    const avgLatency = latencyData.Datapoints.length > 0
      ? latencyData.Datapoints.reduce((sum, point) => sum + (point.Average || 0), 0) / latencyData.Datapoints.length
      : 0;

    return {
      errorRate: errorCount,
      responseTime: Math.floor(avgLatency)
    };
  } catch (error) {
    console.error(`Error fetching metrics for ${serviceName}:`, error);
    return {
      errorRate: 0,
      responseTime: 0
    };
  }
}

/**
 * Calculate uptime percentage
 */
function calculateUptime(lastHealthCheck) {
  if (!lastHealthCheck) return 0;
  
  const lastCheck = new Date(lastHealthCheck).getTime();
  const now = Date.now();
  const diffMinutes = (now - lastCheck) / (1000 * 60);
  
  // If last check was less than 5 minutes ago, assume healthy
  if (diffMinutes < 5) return 99.9;
  
  // Otherwise degrade uptime
  return Math.max(0, 99.9 - diffMinutes * 0.1);
}
