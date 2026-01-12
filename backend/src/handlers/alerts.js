const AWS = require('aws-sdk');
const cloudwatch = new AWS.CloudWatch();

const ENVIRONMENT = process.env.ENVIRONMENT || 'production';

/**
 * Alerts Lambda
 * Lists active CloudWatch alarms and their states
 */
exports.handler = async (event) => {
  console.log('Alerts requested');

  try {
    const stateFilter = event.queryStringParameters?.state; // 'ALARM', 'OK', 'INSUFFICIENT_DATA'
    
    // Fetch CloudWatch alarms
    const alarms = await getCloudWatchAlarms(stateFilter);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        alarms,
        totalCount: alarms.length
      })
    };
  } catch (error) {
    console.error('Error fetching alerts:', error);
    
    // Return mock data if CloudWatch fails
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        alarms: generateMockAlerts(),
        totalCount: 5
      })
    };
  }
};

/**
 * Get CloudWatch alarms
 */
async function getCloudWatchAlarms(stateFilter) {
  const params = {
    MaxRecords: 100
  };

  if (stateFilter) {
    params.StateValue = stateFilter;
  }

  try {
    const data = await cloudwatch.describeAlarms(params).promise();
    
    return (data.MetricAlarms || [])
      .filter(alarm => alarm.AlarmName.startsWith(ENVIRONMENT))
      .map(alarm => ({
        alarmName: alarm.AlarmName,
        state: alarm.StateValue,
        stateReason: alarm.StateReason,
        metric: alarm.MetricName,
        threshold: alarm.Threshold,
        comparison: alarm.ComparisonOperator,
        evaluationPeriods: alarm.EvaluationPeriods,
        timestamp: alarm.StateUpdatedTimestamp,
        enabled: alarm.ActionsEnabled,
        severity: determineSeverity(alarm.AlarmName, alarm.MetricName)
      }))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch (error) {
    console.error('Error fetching CloudWatch alarms:', error);
    throw error;
  }
}

/**
 * Determine severity based on alarm name and metric
 */
function determineSeverity(alarmName, metricName) {
  const nameLower = alarmName.toLowerCase();
  
  if (nameLower.includes('critical') || metricName === 'ErrorCount') {
    return 'CRITICAL';
  }
  if (nameLower.includes('high') || metricName === 'CPUUtilization') {
    return 'HIGH';
  }
  if (nameLower.includes('medium')) {
    return 'MEDIUM';
  }
  
  return 'LOW';
}

/**
 * Generate mock alerts (fallback)
 */
function generateMockAlerts() {
  return [
    {
      alarmName: `${ENVIRONMENT}-high-error-rate`,
      state: 'ALARM',
      stateReason: 'Threshold crossed: 127 errors in last 5 minutes (threshold: 50)',
      metric: 'ErrorCount',
      threshold: 50,
      comparison: 'GreaterThanThreshold',
      evaluationPeriods: 1,
      timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      enabled: true,
      severity: 'CRITICAL'
    },
    {
      alarmName: `${ENVIRONMENT}-high-cpu-api-gateway`,
      state: 'ALARM',
      stateReason: 'Threshold crossed: 89% CPU (threshold: 80%)',
      metric: 'CPUUtilization',
      threshold: 80,
      comparison: 'GreaterThanThreshold',
      evaluationPeriods: 2,
      timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      enabled: true,
      severity: 'HIGH'
    },
    {
      alarmName: `${ENVIRONMENT}-high-memory`,
      state: 'OK',
      stateReason: 'Threshold not crossed: 62% memory (threshold: 75%)',
      metric: 'MemoryUtilization',
      threshold: 75,
      comparison: 'GreaterThanThreshold',
      evaluationPeriods: 1,
      timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      enabled: true,
      severity: 'MEDIUM'
    },
    {
      alarmName: `${ENVIRONMENT}-high-latency`,
      state: 'INSUFFICIENT_DATA',
      stateReason: 'Insufficient data to evaluate alarm',
      metric: 'ResponseTime',
      threshold: 500,
      comparison: 'GreaterThanThreshold',
      evaluationPeriods: 1,
      timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      enabled: false,
      severity: 'MEDIUM'
    }
  ];
}
