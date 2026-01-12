const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch();
const { v4: uuidv4 } = require('uuid');

const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const CW_NAMESPACE = process.env.CW_NAMESPACE || `ObservabilityPlatform/${ENVIRONMENT}`;

/**
 * Simulate Error Lambda
 * Generates synthetic errors and metrics for testing
 */
exports.handler = async (event) => {
  console.log('Error simulation requested', event.body);

  const userRole = event.headers?.['x-user-role'] || 'Viewer';

  try {
    // Check permissions - only Admin/DevOps can simulate errors
    if (!['Admin', 'DevOps'].includes(userRole)) {
      return {
        statusCode: 403,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        },
        body: JSON.stringify({
          error: 'Insufficient permissions. Requires Admin or DevOps role.'
        })
      };
    }

    const body = JSON.parse(event.body);
    const errorType = body.errorType || 'spike';
    const duration = body.duration || 5; // minutes
    const severity = body.severity || 'MEDIUM';

    // Simulate error based on type
    const result = await simulateError(errorType, duration, severity);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        simulationId: result.simulationId,
        message: result.message,
        metricsPublished: result.metricsPublished
      })
    };
  } catch (error) {
    console.error('Error during simulation:', error);
    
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
 * Simulate error scenarios
 */
async function simulateError(errorType, duration, severity) {
  const simulationId = uuidv4();
  const metricsPublished = [];

  switch (errorType) {
    case 'spike':
      await publishErrorSpike(duration, severity, metricsPublished);
      break;
    case 'cpu':
      await publishCPUSpike(duration, metricsPublished);
      break;
    case 'memory':
      await publishMemorySpike(duration, metricsPublished);
      break;
    case 'latency':
      await publishLatencySpike(duration, metricsPublished);
      break;
    case 'all':
      await publishErrorSpike(duration, severity, metricsPublished);
      await publishCPUSpike(duration, metricsPublished);
      await publishMemorySpike(duration, metricsPublished);
      break;
    default:
      throw new Error(`Unknown error type: ${errorType}`);
  }

  return {
    simulationId,
    message: `Simulated ${errorType} for ${duration} minutes`,
    metricsPublished
  };
}

/**
 * Publish error count spike
 */
async function publishErrorSpike(duration, severity, metricsPublished) {
  const errorCount = severity === 'CRITICAL' ? 150 : severity === 'HIGH' ? 80 : 40;
  
  await publishMetric('ErrorCount', errorCount, 'Count');
  metricsPublished.push({
    metric: 'ErrorCount',
    value: errorCount,
    unit: 'Count'
  });

  console.log(`Published error spike: ${errorCount} errors`);
}

/**
 * Publish CPU spike
 */
async function publishCPUSpike(duration, metricsPublished) {
  const cpuValue = 92; // High CPU
  
  await publishMetric('CPUUtilization', cpuValue, 'Percent');
  metricsPublished.push({
    metric: 'CPUUtilization',
    value: cpuValue,
    unit: 'Percent'
  });

  console.log(`Published CPU spike: ${cpuValue}%`);
}

/**
 * Publish memory spike
 */
async function publishMemorySpike(duration, metricsPublished) {
  const memoryValue = 88; // High memory
  
  await publishMetric('MemoryUtilization', memoryValue, 'Percent');
  metricsPublished.push({
    metric: 'MemoryUtilization',
    value: memoryValue,
    unit: 'Percent'
  });

  console.log(`Published memory spike: ${memoryValue}%`);
}

/**
 * Publish latency spike
 */
async function publishLatencySpike(duration, metricsPublished) {
  const latencyValue = 850; // High latency
  
  await publishMetric('ResponseTime', latencyValue, 'Milliseconds');
  metricsPublished.push({
    metric: 'ResponseTime',
    value: latencyValue,
    unit: 'Milliseconds'
  });

  console.log(`Published latency spike: ${latencyValue}ms`);
}

/**
 * Publish metric to CloudWatch
 */
async function publishMetric(metricName, value, unit) {
  const params = {
    Namespace: CW_NAMESPACE,
    MetricData: [
      {
        MetricName: metricName,
        Value: value,
        Unit: unit,
        Timestamp: new Date()
      }
    ]
  };

  try {
    await cloudwatch.putMetricData(params).promise();
  } catch (error) {
    console.error(`Error publishing ${metricName}:`, error);
    throw error;
  }
}
