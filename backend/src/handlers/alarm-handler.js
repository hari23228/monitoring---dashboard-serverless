const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();
const sns = new AWS.SNS();
const { v4: uuidv4 } = require('uuid');

const INCIDENTS_TABLE = process.env.INCIDENTS_TABLE || 'observability-incidents-production';
const AUDIT_LOG_TABLE = process.env.AUDIT_LOG_TABLE || 'observability-audit-log-production';
const SNS_CRITICAL_TOPIC = process.env.SNS_CRITICAL_TOPIC;
const SNS_WARNING_TOPIC = process.env.SNS_WARNING_TOPIC;
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';

/**
 * Alarm Handler Lambda
 * Triggered by CloudWatch alarms via SNS
 * Automatically creates incidents and sends notifications
 */
exports.handler = async (event) => {
  console.log('Alarm event received:', JSON.stringify(event, null, 2));

  try {
    // Parse SNS message
    const snsMessage = JSON.parse(event.Records[0].Sns.Message);
    
    const alarmName = snsMessage.AlarmName;
    const newState = snsMessage.NewStateValue;
    const stateReason = snsMessage.NewStateReason;
    const timestamp = snsMessage.StateChangeTime;
    const metricName = snsMessage.Trigger?.MetricName;
    const threshold = snsMessage.Trigger?.Threshold;

    console.log(`Alarm: ${alarmName}, State: ${newState}, Reason: ${stateReason}`);

    // Only create incidents for ALARM state
    if (newState === 'ALARM') {
      const incident = await createIncident({
        alarmName,
        stateReason,
        timestamp,
        metricName,
        threshold
      });

      // Send notification
      await sendNotification(incident);

      // Create audit log
      await createAuditLog({
        action: 'Incident auto-created from alarm',
        user: 'system',
        role: 'System',
        resourceId: incident.incidentId,
        details: `Alarm ${alarmName} triggered incident ${incident.incidentId}`
      });

      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          incidentId: incident.incidentId
        })
      };
    } else {
      console.log(`Alarm state is ${newState}, no incident created`);
      
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          message: 'Alarm state not ALARM, no action taken'
        })
      };
    }
  } catch (error) {
    console.error('Error handling alarm:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};

/**
 * Create incident from alarm
 */
async function createIncident(alarmData) {
  const incidentId = `INC-${Date.now()}`;
  const severity = determineSeverity(alarmData.metricName, alarmData.threshold);
  
  const incident = {
    incidentId,
    title: formatIncidentTitle(alarmData.alarmName, alarmData.metricName),
    description: alarmData.stateReason,
    severity,
    status: 'OPEN',
    source: 'CloudWatch Alarm',
    alarmName: alarmData.alarmName,
    metric: alarmData.metricName,
    threshold: alarmData.threshold,
    startTime: alarmData.timestamp,
    environment: ENVIRONMENT,
    affectedService: extractServiceName(alarmData.alarmName),
    createdBy: 'system',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  const params = {
    TableName: INCIDENTS_TABLE,
    Item: incident
  };

  await dynamodb.put(params).promise();
  
  console.log(`Created incident: ${incidentId}`);
  
  return incident;
}

/**
 * Determine severity based on metric and threshold
 */
function determineSeverity(metricName, threshold) {
  if (metricName === 'ErrorCount' && threshold > 100) {
    return 'CRITICAL';
  }
  if (metricName === 'ErrorCount' && threshold > 50) {
    return 'HIGH';
  }
  if (metricName === 'CPUUtilization' && threshold > 90) {
    return 'CRITICAL';
  }
  if (metricName === 'CPUUtilization' && threshold > 80) {
    return 'HIGH';
  }
  if (metricName === 'MemoryUtilization' && threshold > 85) {
    return 'HIGH';
  }
  if (metricName === 'ResponseTime' && threshold > 1000) {
    return 'HIGH';
  }
  
  return 'MEDIUM';
}

/**
 * Format incident title
 */
function formatIncidentTitle(alarmName, metricName) {
  // Remove environment prefix
  const cleanName = alarmName.replace(`${ENVIRONMENT}-`, '');
  
  // Convert kebab-case to Title Case
  const titleCase = cleanName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  
  return titleCase;
}

/**
 * Extract service name from alarm name
 */
function extractServiceName(alarmName) {
  // Pattern: production-high-cpu-api-gateway -> api-gateway
  const parts = alarmName.split('-');
  
  // Try to find known service names
  const knownServices = ['api-gateway', 'auth-service', 'payment-service', 'user-service', 'notification-service'];
  
  for (const service of knownServices) {
    if (alarmName.includes(service)) {
      return service;
    }
  }
  
  // Default to last part
  return parts[parts.length - 1] || 'unknown';
}

/**
 * Send notification via SNS
 */
async function sendNotification(incident) {
  const topicArn = incident.severity === 'CRITICAL' ? SNS_CRITICAL_TOPIC : SNS_WARNING_TOPIC;
  
  if (!topicArn) {
    console.log('No SNS topic configured, skipping notification');
    return;
  }

  const message = {
    incidentId: incident.incidentId,
    title: incident.title,
    severity: incident.severity,
    description: incident.description,
    service: incident.affectedService,
    timestamp: incident.startTime,
    environment: ENVIRONMENT
  };

  const params = {
    TopicArn: topicArn,
    Subject: `[${incident.severity}] ${incident.title}`,
    Message: JSON.stringify(message, null, 2)
  };

  try {
    await sns.publish(params).promise();
    console.log(`Sent SNS notification for incident ${incident.incidentId}`);
  } catch (error) {
    console.error('Error sending SNS notification:', error);
  }
}

/**
 * Create audit log entry
 */
async function createAuditLog(logData) {
  const params = {
    TableName: AUDIT_LOG_TABLE,
    Item: {
      logId: uuidv4(),
      timestamp: Date.now(),
      action: logData.action,
      user: logData.user,
      role: logData.role,
      details: logData.details,
      severity: 'INFO',
      resourceId: logData.resourceId,
      environment: ENVIRONMENT
    }
  };

  await dynamodb.put(params).promise();
}
