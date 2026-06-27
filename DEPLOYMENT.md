# Deployment Guide

ModelScope AI consists of two components: a Next.js frontend and a FastAPI backend. 

## Local Development

### 1. Start the Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
The API will be available at `http://localhost:8000`. Swagger documentation is available at `http://localhost:8000/docs`.

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```
The frontend will be available at `http://localhost:3000`.

## Docker Deployment (Production)

To deploy using Docker, create a `docker-compose.yml` file with the following configuration:

```yaml
version: '3.8'

services:
  backend:
    build: 
      context: ./backend
    ports:
      - "8000:8000"
    volumes:
      - ./backend/uploads:/app/uploads
      - ./backend/processed:/app/processed
      - ./backend/models:/app/models

  frontend:
    build:
      context: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend
```

Ensure you have a `Dockerfile` in both the `frontend` and `backend` directories.
