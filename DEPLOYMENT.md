# Deployment Guide

This document summarizes the steps required to deploy the ContaPlus stack. It covers shared prerequisites, MongoDB Atlas setup, backend deployment (Render and Railway), and frontend delivery with Vercel.

## 1. Prerequisites

- Node.js 18 LTS or 20 LTS
- NPM 9+
- GitHub repository access with CI enabled
- MongoDB Atlas project (M0+ cluster)
- Custom domain(s) (optional but recommended)

### Required Environment Variables

| Variable | Service | Description |
|----------|---------|-------------|
| `MONGODB_URI` | Backend | Full MongoDB connection string (see Atlas section) |
| `JWT_SECRET` | Backend | Random secret used to sign API tokens |
| `DEFAULT_VAT_PERCENTAGE` | Backend | Default VAT value applied during company bootstrap (e.g. `18`) |
| `PORT` | Backend | Optional. Render/Railway supplies it automatically; keep for local overrides |
| `FRONTEND_URL` | Backend | Public URL for the React app (used for CORS + absolute links) |
| `VITE_API_BASE_URL` | Frontend | HTTPS URL pointing at the deployed API (e.g. `https://api.example.com/api`) |

> Keep secrets out of version control. Use the hosting provider’s secret manager for each environment (preview, staging, production).

## 2. MongoDB Atlas Setup

1. **Create Cluster**
   - Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas/database) and create a new project.
   - Provision a cluster (M0 is sufficient for MVP).

2. **Configure Network Access**
   - Go to *Network Access* → *IP Access List*.
   - Add the outbound IP addresses for Render / Railway and your CI runners. For dynamic ranges:
     - Render: allow `0.0.0.0/0` temporarily or configure a [private service connection](https://render.com/docs/private-services) with Atlas VPC peering.
     - Railway: enable [Static Outbound IPs](https://docs.railway.app/reference/static-ip) for the project or allow `0.0.0.0/0` during testing.
   - Tighten rules once you can assign a static egress IP or a peered VPC.

3. **Create Database User**
   - Navigate to *Database Access* → *Add new database user*.
   - Choose `SCRAM` authentication, generate a strong password, and copy it to a safe place.
   - Limit privileges to the `contaplus` database (or the name you chose) with `readWrite`.

4. **Capture Connection String**
   - From *Database* → *Connect* → *Drivers*, select Node.js and copy the SRV URI, e.g.
     ```
     mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/contaplus?retryWrites=true&w=majority
     ```
   - Replace `USER`/`PASSWORD` with the database user credentials.
   - Store the completed URI as the `MONGODB_URI` secret for all platforms (Render, Railway, CI).

## 3. Backend Deployment

The backend is an Express + Mongoose API. Two hosting options are summarized below.

### 3.1 Render

1. **Provision Service**
   - Create a new Web Service from the GitHub repository.
   - Select `Node 20` runtime and set the build command to `npm install` (installs root + workspace dependencies). Set the start command to `npm --prefix backend run start`.

2. **Environment Variables**
   - Add the variables listed in the table above. Render injects `PORT`; ensure the service listens on it (already handled via `env.port`).
   - Paste the `MONGODB_URI` from Atlas.

3. **Scaling & Health Checks**
   - Keep the free tier instance if usage is light. Configure a `/health` endpoint if needed.
   - Enable automatic deploys on push to `main`.

4. **Networking**
   - If you enabled Atlas IP allow-listing, add Render outbound IPs. For stricter networking, use Render Private Service + Atlas VPC peering.

### 3.2 Railway

1. **Create Project**
   - Link the GitHub repository and add a Node.js service.
   - Railway automatically runs `npm install`; set the start command to `npm --prefix backend run start`.

2. **Environment Variables**
   - Define all required variables (`MONGODB_URI`, `JWT_SECRET`, etc.). Railway auto-assigns `PORT`.
   - Consider adding a `RAILWAY_STATIC_URL` for logs or cross-origin references.

3. **Static Outbound IP (Optional)**
   - Enable Static IP add-on if you want to restrict Atlas access without using `0.0.0.0/0`.

4. **Monitoring**
   - Use the Railway metrics tab to watch memory usage and restart policies.

## 4. Frontend Deployment (Vercel)

1. **Create Project**
   - Import the repository into Vercel and select the `frontend` directory as the root.
   - Framework preset: *Vite* (Vercel detects automatically).

2. **Build Settings**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

3. **Environment Variables**
   - Add `VITE_API_BASE_URL` pointing to the deployed backend (`https://YOUR-API-HOST/api`).
   - Optionally set additional marketing metadata variables if needed later.

4. **Post-Deployment**
   - Set up domain aliases in Vercel for production (e.g. `app.example.com`).
   - Configure analytics/monitoring (Vercel Insights) if desired.

## 5. Validating Deployments

- Run `npm install` at the repository root once (installs Husky hooks).
- Before pushing, execute `npm run lint` and `npm run test` to mirror CI.
- GitHub Actions workflow (`.github/workflows/ci.yml`) mirrors deploy checks: installs dependencies, lints both apps, runs backend Jest + frontend Vitest suites, and builds the Vite app.
- Once deployments are live, verify:
  1. Backend `/api/health` (if implemented) or `/api/auth/me` with a valid token.
  2. Frontend environment value `import.meta.env.VITE_API_BASE_URL` resolves to the deployed API.
  3. MongoDB Atlas shows incoming connections from the hosting platform.

## 6. Troubleshooting

| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| `MongoNetworkError` on startup | IP not whitelisted or credentials wrong | Update Atlas IP Access List, confirm `MONGODB_URI` encoding |
| 401 responses from API in production | Missing `JWT_SECRET` or mismatched `FRONTEND_URL` causing cookie issues | Re-issue tokens after setting consistent secrets |
| Vercel build fails due to tests | The CI workflow runs tests; adjust Vercel to skip tests or ensure they pass locally |
| Husky hook slow | Tests run on every commit | Run `HUSKY=0 git commit ...` for emergency bypass (documented in team guidelines) |

## 7. Next Steps

- Automate staging deployments with branch-based environments.
- Consider infrastructure as code (Terraform) for Atlas IP rules and hosting provider settings.
- Enable auto-scaling or queue-based workloads on the backend if traffic patterns grow.
