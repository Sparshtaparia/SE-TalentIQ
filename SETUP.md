# SE-TalentIQ Complete System Setup Guide

This document guides you through setting up and running the complete TalentIQ system locally and in production.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite)                       │
│              http://localhost:5173                               │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                    HTTP REST API
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              Backend (Node.js + Express)                         │
│              http://localhost:5000                               │
├──────────────────────────────────────────────────────────────────┤
│ • Session Management                                             │
│ • Code Execution (Judge0)                                        │
│ • Stream.io Integration (Video/Chat)                            │
│ • Inngest for Async Jobs                                        │
│ • Analytics & Leaderboard                                        │
└──────────────────────────┬──────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐ ┌──────▼────────┐ ┌──────▼────────┐
│    MongoDB     │ │   Stream.io   │ │   Judge0 API  │
│    Database    │ │ Video/Chat    │ │ Code Exec     │
└────────────────┘ └───────────────┘ └───────────────┘
        │
┌───────▼──────────────────────────────────────────────┐
│        Python AI Server (FastAPI)                    │
│        http://localhost:8000                         │
├──────────────────────────────────────────────────────┤
│ • Code Evaluation                                    │
│ • Hint Generation                                    │
│ • Interview Orchestration                           │
│ • Problem Recommendation                             │
└──────────────────────────────────────────────────────┘
```

## Prerequisites

- Node.js 20+ ([Download](https://nodejs.org/))
- Python 3.11+ ([Download](https://www.python.org/downloads/))
- Docker & Docker Compose ([Download](https://www.docker.com/products/docker-desktop))
- Git

## API Keys Required

You'll need to obtain API keys from:

1. **Clerk** - Authentication
   - Sign up: https://dashboard.clerk.com
   - Get your Secret Key and Publishable Key

2. **Stream.io** - Video & Chat
   - Sign up: https://getstream.io
   - Get API Key and Secret

3. **Judge0 CE** - Code Execution
   - Free API: https://judge0.com (via RapidAPI)
   - Sign up and get your API key

4. **Google Gemini** - AI Code Review
   - Get API key: https://aistudio.google.com/app/apikey
   - Free tier available

5. **Inngest** - Async Job Processing (Optional)
   - Sign up: https://www.inngest.com
   - Create a signing key

## Local Development Setup

### 1. Clone and Install Dependencies

```bash
# Clone repository
git clone https://github.com/Sparshtaparia/SE-TalentIQ.git
cd SE-TalentIQ

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install Python AI server dependencies (optional)
cd ai-server
pip install -r requirements.txt
cd ..
```

### 2. Configure Environment Variables

#### Backend Setup

```bash
# Copy template
cp backend/.env.example backend/.env

# Edit backend/.env with your API keys
MONGODB_URI=mongodb://localhost:27017/talentiq
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
CLERK_SECRET_KEY=your_clerk_secret_key
JUDGE0_API_KEY=your_judge0_api_key
STREAM_API_KEY=your_stream_api_key
STREAM_API_SECRET=your_stream_api_secret
GOOGLE_GEMINI_API_KEY=your_gemini_api_key
AI_SERVER_URL=http://localhost:8000
```

#### Frontend Setup

```bash
# Copy template
cp frontend/.env.example frontend/.env

# Edit frontend/.env with your API keys
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_API_URL=http://localhost:5000/api
VITE_STREAM_API_KEY=your_stream_api_key
```

### 3. Start MongoDB (Local)

```bash
# Option A: Using Docker
docker run -d \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  --name talentiq-mongo \
  mongo:7.0

# Option B: Using Docker Compose (full stack)
docker-compose up -d
```

### 4. Start Services (Non-Docker)

#### Terminal 1 - Backend

```bash
cd backend
npm start
# Should output: "Server is running on port: 5000"
```

#### Terminal 2 - Frontend

```bash
cd frontend
npm run dev
# Should output: "VITE v... ready in ... ms"
# Open http://localhost:5173
```

#### Terminal 3 - Python AI Server (Optional)

```bash
cd ai-server
python app.py
# Should output: "Uvicorn running on http://0.0.0.0:8000"
```

## Docker Compose Setup (Recommended)

For full stack with all services:

```bash
# Copy environment variables template
cp backend/.env.example .env.local

# Edit .env.local with your API keys
# JUDGE0_API_KEY=...
# STREAM_API_KEY=...
# etc.

# Build and start all services
docker-compose up --build

# The services will be available at:
# Frontend: http://localhost:5173
# Backend: http://localhost:5000
# AI Server: http://localhost:8000
# MongoDB: localhost:27017
```

To stop services:

```bash
docker-compose down
```

## Database Setup

### Initialize MongoDB Collections

The application will auto-create collections. For manual setup:

```bash
mongosh "mongodb://admin:password@localhost:27017"

# Switch to talentiq database
use talentiq

# Create indexes for better performance
db.sessions.createIndex({ "host": 1, "status": 1 })
db.sessions.createIndex({ "createdAt": -1 })
db.users.createIndex({ "clerkId": 1 }, { unique: true })
db.feedbacks.createIndex({ "sessionId": 1 })
db.feedbacks.createIndex({ "evaluatedForUserId": 1 })
db.analyticsmetrics.createIndex({ "userId": 1, "createdAt": -1 })
db.analyticsmetrics.createIndex({ "metricType": 1, "createdAt": -1 })
```

## API Endpoints Reference

### Sessions
- `POST /api/sessions` - Create session
- `GET /api/sessions/active` - Get active sessions
- `GET /api/sessions/my-recent` - Get user's recent sessions
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions/:id/join` - Join session
- `POST /api/sessions/:id/end` - End session

### Code Execution & Evaluation
- `POST /api/sessions/:id/execute` - Execute code
- `POST /api/sessions/:id/evaluate` - AI code evaluation
- `POST /api/sessions/:id/hints` - Generate hints
- `POST /api/sessions/:id/next-problem` - Suggest next problem

### Analytics
- `GET /api/analytics/user-stats/:userId` - User statistics
- `GET /api/analytics/leaderboard` - Global leaderboard
- `GET /api/analytics/session-replay/:sessionId` - Session replay data
- `POST /api/analytics/log-event` - Log analytics event

## Testing the System

### 1. Test Authentication

```bash
# Login via UI at http://localhost:5173
# Should redirect to dashboard after login
```

### 2. Test Session Creation

```bash
# From Dashboard
# Click "Create Session"
# Select a problem
# Create session
# You should be redirected to /session/:id
```

### 3. Test Code Execution

```bash
# In SessionPage
# Write or paste code
# Click "Run Code"
# See output in OutputPanel
```

### 4. Test AI Evaluation

```bash
# After running code
# Click "Evaluate Code" (if host)
# See AI feedback in AIFeedbackPanel
```

### 5. Test Problems Practice

```bash
# Navigate to /problems
# Click on a problem
# Write solution
# Run tests
# Celebrate if tests pass!
```

## Production Deployment

### Deploy to Vercel (Frontend)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy from frontend directory
cd frontend
vercel --prod
```

### Deploy to Railway (Backend)

1. Connect GitHub repository to Railway
2. Create new project
3. Add MongoDB plugin
4. Set environment variables in Railway dashboard
5. Connect to `backend` directory
6. Deploy

Or using Railway CLI:

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Deploy backend
cd backend
railway up
```

### Deploy AI Server

```bash
# Using Railway, Heroku, or Google Cloud Run

# For Google Cloud Run:
gcloud run deploy talentiq-ai-server \
  --source . \
  --platform managed \
  --region us-central1 \
  --set-env-vars GOOGLE_GEMINI_API_KEY=xxx

# Update backend .env:
AI_SERVER_URL=https://your-deployed-ai-server.run.app
```

## Environment Variables Summary

### Backend
| Variable | Description | Required |
|----------|-------------|----------|
| MONGODB_URI | MongoDB connection string | Yes |
| CLERK_SECRET_KEY | Clerk authentication secret | Yes |
| JUDGE0_API_KEY | Judge0 API key for code execution | Yes |
| STREAM_API_KEY | Stream.io API key | Yes |
| STREAM_API_SECRET | Stream.io API secret | Yes |
| GOOGLE_GEMINI_API_KEY | Google Gemini API key | Yes |
| NODE_ENV | production/development | Yes |
| PORT | Server port | No (default: 5000) |
| CLIENT_URL | Frontend URL | Yes |

### Frontend
| Variable | Description | Required |
|----------|-------------|----------|
| VITE_CLERK_PUBLISHABLE_KEY | Clerk public key | Yes |
| VITE_API_URL | Backend API URL | Yes |
| VITE_STREAM_API_KEY | Stream.io API key | Yes |

## Troubleshooting

### MongoDB Connection Error
```
// Check if MongoDB is running
docker ps | grep mongo

// Restart MongoDB
docker restart talentiq-mongo
```

### Judge0 API Key Invalid
```
// Verify API key from RapidAPI dashboard
// Check if key is added to .env
// Restart backend: npm start
```

### Stream.io Connection Failed
```
// Verify API credentials
// Check network/firewall settings
// Clear browser cache and reload
```

### Port Already in Use
```bash
# Kill process on port
lsof -ti:5000 | xargs kill -9  # Backend (5000)
lsof -ti:5173 | xargs kill -9  # Frontend (5173)
lsof -ti:8000 | xargs kill -9  # AI Server (8000)
```

## Performance Optimization

### Frontend
- Enable code splitting in Vite config
- Use lazy loading for routes
- Optimize Monaco Editor bundle size
- Implement virtual scrolling for long lists

### Backend
- Add database indexes (already included)
- Implement caching with Redis (optional)
- Use connection pooling
- Add rate limiting

### AI Server
- Cache common evaluations
- Implement request queuing
- Use async processing

## Contributing

1. Create feature branch: `git checkout -b feature/name`
2. Make changes and commit: `git commit -am "Add feature"`
3. Push to branch: `git push origin feature/name`
4. Create Pull Request

## License

MIT License - See LICENSE file

## Support

For issues and questions:
- GitHub Issues: https://github.com/Sparshtaparia/SE-TalentIQ/issues
- Email: support@talentiq.dev
