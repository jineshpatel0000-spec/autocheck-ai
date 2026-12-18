# AutoCheck AI

A runnable full-stack MVP foundation for an AI-assisted used-car inspection platform.

## Included
- Next.js App Router + TypeScript + Tailwind dashboard and vehicle inspection form.
- FastAPI backend with JWT authentication, PostgreSQL models, vehicle CRUD, secure image upload, inspection scoring, maintenance estimates, and PDF report generation.
- Docker Compose for PostgreSQL and API; frontend can run locally.
- Explicit demo-mode adapters for image assessment, OCR, vehicle history, and OBD-II. Demo output is labelled and must not be mistaken for verified vehicle facts.

## Architecture and important limitations
This repository is a functional MVP foundation, not a claim that private vehicle records can be accessed without authorization. Registration/insurance/service/accident history requires contracts and credentials from authorized providers. Configure those providers in `backend/app/providers.py` before production use. The default AI/OCR adapters return clearly labelled demo/unavailable results. Photo analysis cannot establish internal engine or transmission health.

## Run locally

### 1. Backend + PostgreSQL
```bash
cp .env.example .env
docker compose up --build
```
API: http://localhost:8000  
Swagger: http://localhost:8000/docs

Create a user:
```bash
curl -X POST http://localhost:8000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"buyer@example.com","password":"ChangeMe123!"}'
```
Login at `POST /auth/login` with form fields `username` and `password` to receive a bearer token.

### 2. Frontend
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```
Open http://localhost:3000. Set `NEXT_PUBLIC_API_URL=http://localhost:8000`.

## Main API routes
- `POST /auth/register`, `POST /auth/login`
- `GET/POST /vehicles`, `GET /vehicles/{id}`
- `POST /vehicles/{id}/photos` (multipart field `files`)
- `POST /vehicles/{id}/inspect` (creates explainable score + demo findings)
- `GET /vehicles/{id}/report.pdf`
- `GET /health`

## Production hardening checklist
- Replace demo provider adapters with contracted, authorized data sources.
- Replace demo vision/OCR with an approved vision model and OCR service; validate outputs and retain provenance.
- Add malware scanning, image transcoding, object storage (S3-compatible), signed URLs, rate limiting, audit logs, secret management, backups, and retention/deletion workflows.
- Use HTTPS, rotate JWT secrets, add refresh-token/session management, MFA, email verification, and stricter password policy.
- Review Indian DPDP Act obligations and provider terms before processing personal/registration data.
- Add human inspection workflow and calibrated cost datasets by city, vehicle variant, and parts quality.
- Run migrations with Alembic rather than `create_all` for production.

## Health score methodology
The API calculates a weighted score only from categories with supplied data and reports data coverage separately. Unknown categories are not silently treated as healthy. Safety-critical findings remain independent of the numeric score. Current MVP score inputs are explicit inspection category statuses; expand the scoring rubric after validating it against real inspection outcomes.

## Tests
```bash
cd backend
python -m pytest
```
