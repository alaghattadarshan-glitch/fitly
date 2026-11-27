# FITLY Python AI Fit Intelligence & Optimization Engine

Standalone FastAPI microservice providing NumPy/Pandas measurement normalization, RapidFuzz header matching, weighted fit-distance scoring, PuLP MILP size optimization, and an experimental Scikit-learn fit-feedback pipeline.

## Local Development

```bash
cd python-fit-engine
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Docker

```bash
docker build -t fitly-python-engine .
docker run -p 8000:8000 -e PYTHON_FIT_ENGINE_KEY=dev-secret fitly-python-engine
```

## Running Tests

```bash
pytest -v
```

## Environment Variables

- `PYTHON_FIT_ENGINE_KEY`: Optional shared secret checked against `X-Fitly-Internal-Key`.
- `FITLY_ENV`: `development` | `staging` | `production`.
- `FITLY_MODEL_DIR`: Directory for `joblib` ML artifacts.

## API Endpoints

- `GET /api/v1/health`
- `POST /api/v1/fit/analyze`
- `POST /api/v1/fit/optimize`
- `POST /api/v1/fit/compare-brands`
- `POST /api/v1/fit/feedback`

## Production Note

This Python service must be hosted on a Python-capable container runtime (e.g., Railway, Fly.io, Cloud Run, or ECS) rather than Next.js edge/serverless functions. Next.js calls it server-side via `PYTHON_FIT_ENGINE_URL` with automatic fallback to the built-in deterministic TypeScript engine.
