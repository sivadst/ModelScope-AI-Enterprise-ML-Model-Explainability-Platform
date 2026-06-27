# Contributing to ModelScope AI

First off, thanks for taking the time to contribute!

## Development Setup

1. Fork the repo and clone it locally.
2. Install frontend dependencies (`cd frontend && npm install`).
3. Setup Python virtual environment for the backend (`cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt`).

## Submitting Pull Requests

1. Create a new branch for your feature (`git checkout -b feature/amazing-feature`).
2. Make your changes.
3. Ensure backend tests pass (`cd backend && pytest`).
4. Ensure frontend builds properly (`cd frontend && npm run build`).
5. Commit your changes (`git commit -m 'Add amazing feature'`).
6. Push to the branch (`git push origin feature/amazing-feature`).
7. Open a Pull Request.

## Code Style

- Frontend: Use standard TypeScript/Next.js linting (`npm run lint`).
- Backend: Follow PEP 8 standards. Type hints are encouraged for all FastAPI endpoints.
