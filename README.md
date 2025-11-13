# ContaPlus 2.1

## Project Overview
ContaPlus 2.1 is a full-stack accounting platform that helps finance teams manage journals, inventory, purchases, and corporate documentation. The project delivers a secure REST API, a modern React dashboard, and shared tooling for quality gates and deployment automation.

## Architecture & Tech Stack
- **Frontend**: Vite + React 18, React Router, React Query, React Hook Form, Tailwind CSS, lucide-react icons, html2pdf.js for exports, Vitest + Testing Library for unit and component tests.
- **Backend**: Node.js, Express, Mongoose, JWT authentication, multer for uploads, Winston logging, Jest + Supertest for integration tests, MongoDB as the datastore.
- **Shared Tooling**: ESLint + Prettier across packages, Husky pre-commit hooks, GitHub Actions CI matrix (Node 18/20) running lint, test, and build jobs, npm workspaces-style root scripts for orchestration.

## Quick Start
```bash
# 1. Clone the repository
git clone https://github.com/<your-org>/ContaPlus2.1.git
cd ContaPlus2.1

# 2. Prepare environment variables for the backend
cp backend/.env.example backend/.env   # or create manually
# Required keys in backend/.env:
# MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db-name>
# JWT_SECRET=<strong-random-secret>
# FRONTEND_URL=http://localhost:5173
# PORT=4000

# 3. Install dependencies (root, backend, frontend)
npm install
npm --prefix backend install
npm --prefix frontend install

# 4. Seed the database (run from the backend directory)
cd backend
node scripts/seed.js              # npm run seed does the same
# optionally: node seed.js if you add a root script wrapper
cd ..

# 5. Run the applications (use separate terminals)
# Backend API
cd backend
npm run dev
# Frontend web app (new terminal)
cd ../frontend
npm run dev
```
The frontend starts on http://localhost:5173 by default; the backend binds to PORT from the `.env` (default 4000) and serves the API and authentication endpoints.

## Asset Management
To replace the dashboard logo provided by design:
- **Linux / macOS (WSL)**
  ```bash
  cp /mnt/data/3948a2ef-a3aa-4301-995d-561f082e7fcd.png frontend/public/logo.png
  ```
- **Windows PowerShell**
  ```powershell
  Copy-Item -Path "\\wsl$\Ubuntu\mnt\data\3948a2ef-a3aa-4301-995d-561f082e7fcd.png" -Destination "frontend\public\logo.png"
  ```
Ensure the destination file name remains `logo.png`; Vite serves assets from `frontend/public` without additional configuration.

## Branding Adjustments
If you need the logo background to use the brand color `#23C448`:
- Wrap the `<img src="/logo.png" />` element with a container that has a Tailwind utility such as `bg-[#23C448]` and matching padding/rounded classes.
- Example snippet:
  ```jsx
  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#23C448]">
    <img src="/logo.png" alt="ContaPlus" className="h-10 w-10" />
  </div>
  ```
- Without Tailwind, apply inline or CSS module styles: `style={{ backgroundColor: '#23C448' }}`.

## MongoDB Atlas Configuration
1. Sign in to MongoDB Atlas and click **Build a Database** to create a dedicated cluster (M0+ as needed).
2. Define a database user with username/password; enable SCRAM authentication.
3. Under **Network Access**, either whitelist your development IP addresses or configure a private endpoint (VPC peering) for production infrastructure.
4. Grab the connection string from the Atlas dashboard and paste it into `MONGODB_URI` inside `backend/.env` (replace placeholders with the user credentials and database name).
5. Test connectivity locally by running `npm run dev` in `backend` and confirming mongoose connects without errors.

## Testing & Continuous Integration
- **Local commands**
  - `npm run lint` (root): runs backend + frontend ESLint with zero-warning enforcement.
  - `npm run test` (root): runs Jest API tests and Vitest component tests.
  - `npm --prefix backend run test:watch` or `npm --prefix frontend run test:watch` for focused development.
  - `npm --prefix frontend run build` to ensure the SPA bundles correctly before deployment.
- **CI Pipeline**
  - GitHub Actions workflow `.github/workflows/ci.yml` executes on pushes and pull requests.
  - Matrix builds test against Node.js 18 and 20, running lint, unit/integration tests, and producing a production `frontend/dist` artifact on Node 20.
  - Keep the pipeline green by running `npm run lint` and `npm run test` locally before opening a pull request.

## Additional Resources
- `DEPLOYMENT.md` for environment-specific rollout guidance.
- `backend/scripts/seed.js` for sample data bootstrap logic (review before running in production).
- `.husky/pre-commit` ensures staged changes pass lint and tests prior to commit; install Husky hooks via `npm install` at the root.
