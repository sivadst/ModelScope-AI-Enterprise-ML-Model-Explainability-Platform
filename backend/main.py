from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import upload, preprocess, train, explain, bias, drift, reviewer

app = FastAPI(title="ModelScope AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api")
app.include_router(preprocess.router, prefix="/api")
app.include_router(train.router, prefix="/api")
app.include_router(explain.router, prefix="/api")
app.include_router(bias.router, prefix="/api")
app.include_router(drift.router, prefix="/api")
app.include_router(reviewer.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Welcome to ModelScope AI API"}
