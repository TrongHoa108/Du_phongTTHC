# PM_TTHC2 — Electronic Administrative Procedure Management System

Hệ thống quản lý thủ tục hành chính điện tử tích hợp chữ ký số.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, Vite, TailwindCSS, Ant Design, Redux Toolkit, React Router, Axios |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT, Multer, Nodemailer, PDFKit, Docxtemplater |
| Database | MongoDB Atlas |
| DevOps | Docker, Docker Compose |

## Project Structure

```
PM_TTHC2/
├── client/          # React frontend (Vite)
├── server/          # Express backend API
├── docs/            # Architecture & API documentation
├── docker/          # Docker configuration files
├── .github/         # CI/CD workflows
└── docker-compose.yml
```

## System Roles

- Student
- Academic Advisor
- Faculty Assistant
- Faculty Manager
- Student Affairs Department
- Principal
- Office Staff
- Admin

## Getting Started

### Prerequisites

- Node.js >= 18
- Docker & Docker Compose (optional)
- MongoDB Atlas account

### 1. Clone & Install

```bash
# Backend
cd server
cp .env.example .env
npm install

# Frontend
cd ../client
cp .env.example .env
npm install
```

### 2. Configure Environment

Edit `server/.env` with your MongoDB Atlas URI, JWT secrets, and SMTP settings.

Edit `client/.env` with the API base URL.

### 3. Run with Docker

```bash
docker-compose up -d
```

### 4. Run Locally

```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api/v1
- Health check: http://localhost:5000/api/v1/health

## API Base URL

```
/api/v1
```

## License

Graduation Project — Academic Use Only
