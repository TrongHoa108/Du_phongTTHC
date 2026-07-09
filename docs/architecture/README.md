# Architecture Documentation

## Overview

PM_TTHC2 follows **Feature-Based Clean Architecture** with separated frontend (`client/`) and backend (`server/`).

## Layers

| Layer | Frontend | Backend |
|-------|----------|---------|
| Presentation | `pages/`, `components/`, `router/` | `routes/`, `controllers/` |
| Application | `hooks/`, `store/` | `services/` |
| Domain | `types/` | `engines/`, business rules in services |
| Infrastructure | `services/api/` | `repositories/`, `models/`, `integrations/` |

## Feature Modules

### Frontend
- auth, dashboard, forms, workflows, notifications, reports, users, settings

### Backend
- auth, users, forms, workflows, signatures, notifications, dashboard, reports, auditLogs

## Database

MongoDB Atlas — see `docs/api/database-collections.md`
