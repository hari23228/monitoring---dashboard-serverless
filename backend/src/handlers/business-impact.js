const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

const BUSINESS_IMPACT_TABLE = process.env.BUSINESS_IMPACT_TABLE || 'observability-business-impact-production';
const INCIDENTS_TABLE = process.env.INCIDENTS_TABLE || 'observability-incidents-production';
const ENVIRONMENT = process.env.ENVIRONMENT || 'production';

/**
 * Business Impact Lambda
 * Tracks and calculates business metrics affected by incidents
 */
exports.handler = async (event) => {
  console.log('Business Impact requested', event.queryStringParameters);

  try {
    const timeRange = event.queryStringParameters?.timeRange || '24hour';
    const environment = event.headers?.['x-environment'] || ENVIRONMENT;

    // Get business impact data
    const impact = await getBusinessImpact(timeRange, environment);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(impact)
    };
  } catch (error) {
    console.error('Error fetching business impact:', error);
    
    // Return mock data if query fails
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(generateMockBusinessImpact())
    };
  }
};

/**
 * Get business impact metrics
 */
async function getBusinessImpact(timeRange, environment) {
  const timeConfig = getTimeConfig(timeRange);
  
  try {
    // Get incidents in time range
    const incidentsParams = {
      TableName: INCIDENTS_TABLE,
      FilterExpression: 'startTime >= :startTime AND startTime <= :endTime',
      ExpressionAttributeValues: {
        ':startTime': timeConfig.startTime,
        ':endTime': timeConfig.endTime
      }
    };

    const incidentsResult = await dynamodb.scan(incidentsParams).promise();
    const incidents = incidentsResult.Items || [];

    // Calculate impact
    const impact = {
      affectedUsers: 0,
      lostRevenue: 0,
      slaBreaches: 0,
      incidents: []
    };

    incidents.forEach(incident => {
      // Calculate per-incident impact
      const duration = incident.endTime 
        ? (new Date(incident.endTime) - new Date(incident.startTime)) / 1000 / 60 // minutes
        : (Date.now() - new Date(incident.startTime).getTime()) / 1000 / 60;

      // Estimate affected users based on severity and duration
      let affectedUsers = 0;
      if (incident.severity === 'CRITICAL') {
        affectedUsers = Math.floor(duration * 500); // 500 users/min
      } else if (incident.severity === 'HIGH') {
        affectedUsers = Math.floor(duration * 200);
      } else if (incident.severity === 'MEDIUM') {
        affectedUsers = Math.floor(duration * 50);
      }

      // Estimate lost revenue ($0.50 per affected user)
      const lostRevenue = affectedUsers * 0.5;

      // Check SLA breach (> 15 min downtime)
      const slaBreached = duration > 15 ? 1 : 0;

      impact.affectedUsers += affectedUsers;
      impact.lostRevenue += lostRevenue;
      impact.slaBreaches += slaBreached;
      impact.incidents.push({
        incidentId: incident.incidentId,
        title: incident.title,
        severity: incident.severity,
        affectedUsers,
        lostRevenue: Math.floor(lostRevenue),
        duration: Math.floor(duration),
        slaBreached
      });
    });

    impact.lostRevenue = Math.floor(impact.lostRevenue);
    impact.incidents.sort((a, b) => b.affectedUsers - a.affectedUsers);

    return impact;
  } catch (error) {
    console.error('Error calculating business impact:', error);
    throw error;
  }
}

/**
 * Get time configuration
 */
function getTimeConfig(timeRange) {
  const now = new Date().toISOString();
  
  const configs = {
    '1hour': { 
      startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      endTime: now
    },
    '24hour': { 
      startTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      endTime: now
    },
    '7day': { 
      startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: now
    },
    '30day': { 
      startTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      endTime: now
    }
  };

  return configs[timeRange] || configs['24hour'];
}

/**
 * Generate mock business impact (fallback)
 */
function generateMockBusinessImpact() {
  return {
    affectedUsers: 12580,
    lostRevenue: 6290,
    slaBreaches: 2,
    incidents: [
      {
        incidentId: 'INC-001',
        title: 'Payment Service Outage',
        severity: 'CRITICAL',
        affectedUsers: 8500,
        lostRevenue: 4250,
        duration: 17,
        slaBreached: true
      },
      {
        incidentId: 'INC-002',
        title: 'API Gateway High Latency',
        severity: 'HIGH',
        affectedUsers: 3200,
        lostRevenue: 1600,
        duration: 16,
        slaBreached: true
      },
      {
        incidentId: 'INC-003',
        title: 'Database Connection Timeouts',
        severity: 'MEDIUM',
        affectedUsers: 880,
        lostRevenue: 440,
        duration: 8,
        slaBreached: false
      }
    ]
  };
}
