# ISP-Uptime

A Node.js/Express service for monitoring ISP connectivity and uptime status. Track network reliability with scheduled probes, caching, and historical data storage.

## Features

- Real-time ISP connectivity monitoring via ICMP ping
- Scheduled probe checks with configurable intervals
- Redis caching for fast status retrieval
- PostgreSQL storage for historical data
- RESTful API with Swagger documentation
- Status evaluation and reporting

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express 5
- **Database:** PostgreSQL
- **Cache:** Redis (ioredis)
- **Scheduler:** node-cron
- **Docs:** Swagger UI

## Installation

```bash
# Clone the repository
git clone https://github.com/Jeschwazermann/ISP-uptime.git
cd ISP-uptime

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your database and Redis credentials
```

## Usage

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `GET /status` | Current ISP status |
| `GET /evaluate` | Status evaluation |
| `GET /api-docs` | Swagger documentation |

## Environment Variables

Create a `.env` file with the following:

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/isp_uptime
REDIS_URL=redis://localhost:6379
```

## License

ISC
