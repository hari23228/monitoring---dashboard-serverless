# Observability Backend - AWS SAM Application

Serverless backend for the Enterprise Observability Console, built with AWS Lambda, API Gateway, DynamoDB, and CloudWatch.

## 🏗️ Architecture

This SAM application creates:
- **12 Lambda Functions** (Node.js 18.x)
- **REST API** (API Gateway)
- **4 DynamoDB Tables** (Incidents, Alerts Config, Audit Logs, Service Health)
- **3 SNS Topics** (Critical Alerts, Warnings, CloudWatch Alarms)
- **4 CloudWatch Alarms** (Error Rate, CPU, Memory, Latency)
- **IAM Roles** (Auto-generated with least privilege)

## 📋 Prerequisites

- AWS CLI configured
- AWS SAM CLI installed
- Node.js 18.x
- IAM permissions for Lambda, API Gateway, DynamoDB, SNS, CloudWatch, IAM

## 🚀 Quick Deploy

```bash
# Install dependencies
npm install
cd src/handlers && npm install && cd ../..

# Build
sam build

# Deploy (first time)
sam deploy --guided

# Deploy (subsequent)
sam deploy
```

## 📁 Project Structure

```
backend/
├── src/handlers/              # Lambda function handlers
│   ├── health.js             # Health check endpoint
│   ├── metrics.js            # CloudWatch metrics API
│   ├── alerts.js             # Alerts and alarms
│   ├── logs.js               # CloudWatch logs API
│   ├── incidents.js          # Incident management
│   ├── services.js           # Service health tracking
│   ├── business-impact.js    # Business impact analysis
│   ├── rca.js                # Root cause analysis
│   ├── alert-config.js       # Alert configuration
│   ├── audit.js              # Audit logging
│   ├── alarm-handler.js      # CloudWatch alarm processor
│   ├── simulate-error.js     # Error simulation
│   └── package.json          # Handler dependencies
│
├── template.yaml             # SAM/CloudFormation template
├── samconfig.toml           # SAM deployment configuration
└── package.json             # Backend build dependencies
```

## 🔧 Configuration

### Environment Variables (Auto-configured by SAM)
- `ENVIRONMENT` - Deployment environment (production/staging/development)
- `CW_NAMESPACE` - CloudWatch metrics namespace
- `LOG_GROUP` - CloudWatch log group name
- `INCIDENTS_TABLE` - DynamoDB incidents table name
- `ALERT_CONFIG_TABLE` - DynamoDB alert config table name
- `AUDIT_LOG_TABLE` - DynamoDB audit log table name
- `SERVICE_HEALTH_TABLE` - DynamoDB service health table name
- `SNS_CRITICAL_TOPIC` - SNS topic ARN for critical alerts
- `SNS_WARNING_TOPIC` - SNS topic ARN for warnings

### Parameters
Set during deployment in `samconfig.toml`:
- `Environment` - Deployment environment (default: production)
- `CloudWatchNamespace` - Metrics namespace prefix (default: ObservabilityPlatform)

## 📊 API Endpoints

After deployment, get your API URL from outputs:
```bash
sam deploy --no-confirm-changeset | grep ApiGatewayUrl
```

### Endpoints

| Path | Method | Description |
|------|--------|-------------|
| `/health` | GET | System health check |
| `/metrics` | GET | CloudWatch metrics (error count, CPU, memory, latency) |
| `/alerts` | GET | List active CloudWatch alarms |
| `/logs` | GET | Query CloudWatch logs |
| `/incidents` | GET | List incidents |
| `/incidents/{id}/acknowledge` | POST | Acknowledge incident |
| `/incidents/{id}/resolve` | POST | Resolve incident |
| `/incidents/{id}/notes` | POST | Add note to incident |
| `/services` | GET/POST | Service health management |
| `/business-impact` | GET | Business impact metrics |
| `/rca/{id}` | GET | Root cause analysis for incident |
| `/audit` | GET | Audit log entries |
| `/alert-config` | GET/PUT | Alert configuration |
| `/simulate-error` | POST | Trigger test error |

## 🔍 Testing

### Test Health Endpoint
```bash
curl https://YOUR-API-URL/production/health
```

### View Logs
```bash
sam logs --stack-name YOUR-STACK-NAME --tail
```

### Specific Function Logs
```bash
aws logs tail /aws/lambda/observability-health-production --follow
```

## 📈 Monitoring

### View Metrics
```bash
aws cloudwatch get-metric-data \
  --namespace ObservabilityPlatform/production \
  --metric-name ErrorCount
```

### Publish Test Metric
```bash
aws cloudwatch put-metric-data \
  --namespace ObservabilityPlatform/production \
  --metric-name ErrorCount \
  --value 50
```

## 🔔 SNS Topics

### Subscribe to Alerts
```bash
# Critical alerts
aws sns subscribe \
  --topic-arn arn:aws:sns:REGION:ACCOUNT:observability-critical-alerts-production \
  --protocol email \
  --notification-endpoint your-email@example.com

# Warnings
aws sns subscribe \
  --topic-arn arn:aws:sns:REGION:ACCOUNT:observability-warnings-production \
  --protocol email \
  --notification-endpoint your-email@example.com
```

### Test Notification
```bash
aws sns publish \
  --topic-arn arn:aws:sns:REGION:ACCOUNT:observability-critical-alerts-production \
  --subject "Test Alert" \
  --message "Testing notification system"
```

## 🗄️ DynamoDB Tables

- **Incidents Table**: Track system incidents with status, severity, timeline
- **Alert Config Table**: Store alert threshold configurations
- **Audit Log Table**: Record all user actions (with TTL enabled)
- **Service Health Table**: Monitor service health status

## 🔄 Updates

To update the stack:
```bash
# Make changes to handlers or template.yaml
sam build
sam deploy
```

## 🗑️ Cleanup

To delete all resources:
```bash
aws cloudformation delete-stack --stack-name YOUR-STACK-NAME
```

This removes:
- All Lambda functions
- API Gateway
- DynamoDB tables
- SNS topics
- CloudWatch alarms
- IAM roles

## 📝 Notes

- **Runtime**: Node.js 18.x
- **Memory**: 512 MB per function
- **Timeout**: 30 seconds per function
- **Billing**: PAY_PER_REQUEST for DynamoDB (no provisioned capacity)
- **CORS**: Enabled for all origins (configure in template.yaml for production)

## 🔐 Security

- IAM roles auto-generated with least privilege
- API key authentication disabled by default (enable in template.yaml if needed)
- CORS configured (restrict origins for production)
- DynamoDB encryption at rest enabled by default
- SNS topic policies restrict access

## 🆘 Troubleshooting

**Build fails:**
- Check Node.js version (requires 18.x)
- Verify dependencies in `src/handlers/package.json`

**Deployment fails:**
- Check IAM permissions
- Verify stack name uniqueness
- Review CloudFormation events for specific errors

**Runtime errors:**
- Check CloudWatch logs
- Verify environment variables
- Test Lambda functions individually using `sam local invoke`

## 📚 Resources

- [AWS SAM Documentation](https://docs.aws.amazon.com/serverless-application-model/)
- [Lambda Node.js Documentation](https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html)
- [API Gateway Documentation](https://docs.aws.amazon.com/apigateway/)

---

**Part of the Enterprise Observability Console**
