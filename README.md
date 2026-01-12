# Enterprise Observability Console

A modern, real-time monitoring and observability platform built with React and AWS serverless technologies. This enterprise-grade dashboard provides comprehensive system monitoring, alerting, incident management, and business impact analysis.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![AWS](https://img.shields.io/badge/AWS-Lambda%20%7C%20API%20Gateway%20%7C%20DynamoDB-orange.svg)
![React](https://img.shields.io/badge/React-18.x-61dafb.svg)

## 🚀 Features

### Core Monitoring
- **Real-time Health Dashboard** - Live system status, error rates, CPU/memory usage
- **Advanced Metrics Explorer** - Interactive CloudWatch metrics visualization
- **Log Viewer** - Centralized log aggregation with filtering and search
- **Service Health Map** - Visual service dependency and health tracking

### Alerting & Incidents
- **Smart Alerting** - Configurable thresholds with SNS notifications
- **Incident Management** - Track, acknowledge, and resolve incidents
- **Root Cause Analysis** - AI-powered insights and correlation
- **Business Impact Tracking** - Real-time revenue and user impact metrics

### Enterprise Features
- **Multi-Environment Support** - Production, staging, and development
- **Role-Based Access Control** - Admin, DevOps, and Viewer roles
- **Audit Logging** - Complete activity tracking and compliance
- **Alert Configuration** - Custom thresholds and notification rules

## 🏗️ Architecture

```
Frontend (React + Vite)
    ↓
API Gateway (REST API)
    ↓
Lambda Functions (Node.js 18.x)
    ↓
├── DynamoDB (Incidents, Config, Audit)
├── CloudWatch (Metrics, Logs, Alarms)
└── SNS (Alert Notifications)
```

## 📋 Prerequisites

- **Node.js** 18.x or higher
- **AWS Account** with appropriate permissions
- **AWS CLI** configured with credentials
- **AWS SAM CLI** for backend deployment
- **npm** or **yarn** package manager

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd monitoring-dashboard
```

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Install Backend Dependencies
```bash
cd backend
npm install
cd src/handlers
npm install
cd ../..
```

### 4. Configure Environment
Update API endpoint in `src/services/api.js`:
```javascript
const API_BASE_URL = 'https://your-api-gateway-url/production';
```

### 5. Run Development Server
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 📦 Project Structure

```
monitoring-dashboard/
├── src/                          # Frontend source code
│   ├── components/              # React components
│   │   ├── DashboardPage.jsx   # Main dashboard
│   │   ├── AlertFeed.jsx       # Alert notifications
│   │   ├── LogViewer.jsx       # Log browser
│   │   ├── IncidentManagement.jsx
│   │   └── ...
│   ├── contexts/               # React contexts
│   │   ├── AuthContext.jsx    # Authentication
│   │   └── EnvironmentContext.jsx
│   ├── services/               # API services
│   │   └── api.js             # Backend integration
│   └── hooks/                  # Custom React hooks
│
├── backend/                     # AWS SAM backend
│   ├── src/handlers/           # Lambda functions
│   │   ├── health.js          # Health check
│   │   ├── metrics.js         # Metrics API
│   │   ├── alerts.js          # Alerts API
│   │   ├── logs.js            # Logs API
│   │   ├── incidents.js       # Incident management
│   │   └── ...
│   ├── template.yaml          # SAM/CloudFormation template
│   ├── samconfig.toml         # SAM deployment config
│   └── package.json           # Backend dependencies
│
├── dist/                       # Production build output
├── package.json               # Frontend dependencies
├── vite.config.js            # Vite configuration
├── tailwind.config.js        # Tailwind CSS config
└── README.md                 # This file
```

## 🔧 Configuration

### Environment Variables
No frontend environment variables required. API endpoint is configured in `src/services/api.js`.

### Backend Configuration
See `backend/README.md` for AWS resource configuration.

## 🎨 UI Components

- **Tailwind CSS** - Utility-first styling
- **Recharts** - Interactive data visualizations
- **Lucide Icons** - Modern icon library
- **Responsive Design** - Mobile and desktop optimized

## 📊 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | System health status |
| `/metrics` | GET | CloudWatch metrics |
| `/alerts` | GET | Active alarms |
| `/logs` | GET | CloudWatch logs |
| `/incidents` | GET/POST | Incident management |
| `/services` | GET | Service health |
| `/audit` | GET | Audit logs |
| `/rca/{id}` | GET | Root cause analysis |

See `backend/README.md` for complete API documentation.

## 🚀 Deployment

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md)

### Quick Deploy
```bash
# Build frontend
npm run build

# Deploy backend
cd backend
sam build
sam deploy --guided

# Deploy frontend to S3
aws s3 sync ../dist/ s3://your-bucket-name
```

## 🧪 Development

### Run Tests
```bash
npm test
```

### Build for Production
```bash
npm run build
```

### Lint Code
```bash
npm run lint
```

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📞 Support

For issues and questions, please open a GitHub issue.

## 🙏 Acknowledgments

- Built with [React](https://reactjs.org/)
- Powered by [AWS Serverless](https://aws.amazon.com/serverless/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Charts by [Recharts](https://recharts.org/)

---

**Made with ❤️ for DevOps and SRE teams**
