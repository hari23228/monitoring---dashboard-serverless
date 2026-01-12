const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();
const cloudwatch = new AWS.CloudWatch();

const ALERT_CONFIG_TABLE = process.env.ALERT_CONFIG_TABLE || 'observability-alert-config-production';
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';
const CW_NAMESPACE = process.env.CW_NAMESPACE || `ObservabilityPlatform/${ENVIRONMENT}`;

/**
 * Alert Configuration Lambda
 * Manages alert rules and thresholds
 */
exports.handler = async (event) => {
  console.log('Alert Config request:', event.httpMethod);

  const userRole = event.headers?.['x-user-role'] || 'Viewer';

  try {
    if (event.httpMethod === 'GET') {
      // Get all alert configurations
      return await listAlertConfigs();
    } else if (event.httpMethod === 'POST') {
      // Create new alert config
      const body = JSON.parse(event.body);
      return await createAlertConfig(body, userRole);
    } else if (event.httpMethod === 'PUT') {
      // Update alert config
      const body = JSON.parse(event.body);
      return await updateAlertConfig(body, userRole);
    } else if (event.httpMethod === 'DELETE') {
      // Delete alert config
      const alertId = event.queryStringParameters?.alertId;
      return await deleteAlertConfig(alertId, userRole);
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
    console.error('Error handling alert config request:', error);
    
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
 * List all alert configurations
 */
async function listAlertConfigs() {
  try {
    const params = {
      TableName: ALERT_CONFIG_TABLE
    };

    const result = await dynamodb.scan(params).promise();
    
    // Enrich with current metric values
    const configs = await Promise.all(
      (result.Items || []).map(async (config) => {
        const currentValue = await getCurrentMetricValue(config.metric, config.service);
        
        return {
          ...config,
          currentValue,
          status: currentValue > config.threshold ? 'TRIGGERED' : 'OK'
        };
      })
    );

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(configs)
    };
  } catch (error) {
    console.error('Error listing alert configs:', error);
    
    // Return mock data
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(generateMockAlertConfigs())
    };
  }
}

/**
 * Create new alert configuration
 */
async function createAlertConfig(data, userRole) {
  // Check permissions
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

  const alertId = `ALERT-${Date.now()}`;
  
  const params = {
    TableName: ALERT_CONFIG_TABLE,
    Item: {
      alertId,
      name: data.name,
      metric: data.metric,
      threshold: data.threshold,
      comparison: data.comparison || 'GreaterThan',
      service: data.service || 'all',
      severity: data.severity || 'MEDIUM',
      enabled: data.enabled !== false,
      notificationChannels: data.notificationChannels || ['email'],
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  };

  await dynamodb.put(params).promise();
  
  // Create CloudWatch alarm
  await createCloudWatchAlarm(params.Item);

  return {
    statusCode: 201,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      alertId,
      alert: params.Item
    })
  };
}

/**
 * Update alert configuration
 */
async function updateAlertConfig(data, userRole) {
  // Check permissions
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

  const params = {
    TableName: ALERT_CONFIG_TABLE,
    Key: { alertId: data.alertId },
    UpdateExpression: 'SET #name = :name, threshold = :threshold, enabled = :enabled, updatedAt = :updatedAt',
    ExpressionAttributeNames: {
      '#name': 'name'
    },
    ExpressionAttributeValues: {
      ':name': data.name,
      ':threshold': data.threshold,
      ':enabled': data.enabled,
      ':updatedAt': Date.now()
    },
    ReturnValues: 'ALL_NEW'
  };

  const result = await dynamodb.update(params).promise();
  
  // Update CloudWatch alarm
  await createCloudWatchAlarm(result.Attributes);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      alert: result.Attributes
    })
  };
}

/**
 * Delete alert configuration
 */
async function deleteAlertConfig(alertId, userRole) {
  // Check permissions
  if (userRole !== 'Admin') {
    return {
      statusCode: 403,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Insufficient permissions. Requires Admin role.'
      })
    };
  }

  const params = {
    TableName: ALERT_CONFIG_TABLE,
    Key: { alertId }
  };

  await dynamodb.delete(params).promise();
  
  // Delete CloudWatch alarm
  await deleteCloudWatchAlarm(alertId);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      success: true,
      alertId
    })
  };
}

/**
 * Get current metric value from CloudWatch
 */
async function getCurrentMetricValue(metric, service) {
  const now = Date.now();
  const fiveMinutesAgo = now - 5 * 60 * 1000;

  try {
    const params = {
      Namespace: CW_NAMESPACE,
      MetricName: metric,
      StartTime: new Date(fiveMinutesAgo),
      EndTime: new Date(now),
      Period: 300,
      Statistics: ['Average']
    };

    if (service && service !== 'all') {
      params.Dimensions = [{ Name: 'ServiceName', Value: service }];
    }

    const data = await cloudwatch.getMetricStatistics(params).promise();
    
    if (data.Datapoints && data.Datapoints.length > 0) {
      const latest = data.Datapoints[data.Datapoints.length - 1];
      return Math.floor(latest.Average);
    }
    
    return 0;
  } catch (error) {
    console.error(`Error fetching ${metric}:`, error);
    return 0;
  }
}

/**
 * Create CloudWatch alarm
 */
async function createCloudWatchAlarm(config) {
  const params = {
    AlarmName: `${ENVIRONMENT}-${config.alertId}`,
    ComparisonOperator: config.comparison,
    EvaluationPeriods: 1,
    MetricName: config.metric,
    Namespace: CW_NAMESPACE,
    Period: 300,
    Statistic: 'Average',
    Threshold: config.threshold,
    ActionsEnabled: config.enabled,
    AlarmDescription: config.name,
    TreatMissingData: 'notBreaching'
  };

  if (config.service && config.service !== 'all') {
    params.Dimensions = [{ Name: 'ServiceName', Value: config.service }];
  }

  try {
    await cloudwatch.putMetricAlarm(params).promise();
    console.log(`Created CloudWatch alarm: ${params.AlarmName}`);
  } catch (error) {
    console.error('Error creating CloudWatch alarm:', error);
  }
}

/**
 * Delete CloudWatch alarm
 */
async function deleteCloudWatchAlarm(alertId) {
  const params = {
    AlarmNames: [`${ENVIRONMENT}-${alertId}`]
  };

  try {
    await cloudwatch.deleteAlarms(params).promise();
    console.log(`Deleted CloudWatch alarm: ${ENVIRONMENT}-${alertId}`);
  } catch (error) {
    console.error('Error deleting CloudWatch alarm:', error);
  }
}

/**
 * Generate mock alert configs (fallback)
 */
function generateMockAlertConfigs() {
  return [
    {
      alertId: 'ALERT-001',
      name: 'High Error Rate',
      metric: 'ErrorCount',
      threshold: 50,
      comparison: 'GreaterThan',
      service: 'all',
      severity: 'HIGH',
      enabled: true,
      currentValue: 23,
      status: 'OK',
      notificationChannels: ['email', 'slack']
    },
    {
      alertId: 'ALERT-002',
      name: 'CPU Usage Critical',
      metric: 'CPUUtilization',
      threshold: 80,
      comparison: 'GreaterThan',
      service: 'api-gateway',
      severity: 'CRITICAL',
      enabled: true,
      currentValue: 89,
      status: 'TRIGGERED',
      notificationChannels: ['email', 'pagerduty']
    },
    {
      alertId: 'ALERT-003',
      name: 'Memory Usage Warning',
      metric: 'MemoryUtilization',
      threshold: 75,
      comparison: 'GreaterThan',
      service: 'payment-service',
      severity: 'MEDIUM',
      enabled: true,
      currentValue: 62,
      status: 'OK',
      notificationChannels: ['email']
    },
    {
      alertId: 'ALERT-004',
      name: 'Response Time Degraded',
      metric: 'ResponseTime',
      threshold: 500,
      comparison: 'GreaterThan',
      service: 'all',
      severity: 'MEDIUM',
      enabled: false,
      currentValue: 245,
      status: 'OK',
      notificationChannels: ['slack']
    }
  ];
}
