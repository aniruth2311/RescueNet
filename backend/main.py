
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from app.auth import router as auth_router

from app.database import engine, test_database_connection, SessionLocal
from app import models
from app.incident_routes import router as incident_router
from app.rescue_routes import router as rescue_router
from app.ai.routes import router as ai_router

# ==================================================
# FASTAPI APPLICATION
# ==================================================

app = FastAPI(
    title="RescueNet API",
    description="AI-Powered Virtual Disaster Management & Emergency Response Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)


# ==================================================
# CORS CONFIGURATION
# ==================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================================================
# AUTHENTICATION ROUTER
# ==================================================

app.include_router(auth_router)
app.include_router(incident_router)
app.include_router(rescue_router)
app.include_router(ai_router)

# ==================================================
# HOME ENDPOINT
# ==================================================

@app.get("/")
def home():
    return {
        "application": "RescueNet",
        "title": "AI-Powered Virtual Disaster Management Platform",
        "status": "Running",
        "version": "1.0.0",
        "message": "Welcome to RescueNet API",
        "documentation": "/docs"
    }


# ==================================================
# BACKEND HEALTH CHECK
# ==================================================

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "RescueNet",
        "backend": "FastAPI",
        "message": "Backend is running successfully"
    }


# ==================================================
# MYSQL DATABASE CONNECTION CHECK
# ==================================================

@app.get("/db-health")
def database_health():
    try:
        database_name = test_database_connection()

        return {
            "status": "connected",
            "application": "RescueNet",
            "database": database_name,
            "message": "MySQL connection successful"
        }

    except SQLAlchemyError as error:
        print(f"MySQL Connection Error: {error}")

        raise HTTPException(
            status_code=503,
            detail="Unable to connect to MySQL. Check the database configuration and backend terminal."
        )


# ==================================================
# DATABASE STATISTICS
# ==================================================

@app.get("/db-stats")
def database_stats():
    try:
        with engine.connect() as connection:

            # Get current database name
            database_name = connection.execute(
                text("SELECT DATABASE()")
            ).scalar()

            # Count total database tables
            table_count = connection.execute(
                text("""
                    SELECT COUNT(*)
                    FROM information_schema.tables
                    WHERE table_schema = DATABASE()
                    AND table_type = 'BASE TABLE'
                """)
            ).scalar()

            # Count incidents
            incident_count = connection.execute(
                text("SELECT COUNT(*) FROM incidents")
            ).scalar()

            # Count simulation scenarios
            simulation_count = connection.execute(
                text("SELECT COUNT(*) FROM simulation_scenarios")
            ).scalar()

            return {
                "status": "success",
                "application": "RescueNet",
                "database": database_name,
                "statistics": {
                    "total_tables": table_count,
                    "total_incidents": incident_count,
                    "total_simulations": simulation_count
                },
                "message": "Database statistics retrieved successfully"
            }

    except SQLAlchemyError as error:
        print(f"Database Statistics Error: {error}")

        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve database statistics. Check the backend terminal."
        )


# ==================================================
# DATABASE TABLE VERIFICATION
# ==================================================

@app.get("/db-tables")
def database_tables():
    try:
        with engine.connect() as connection:

            result = connection.execute(
                text("""
                    SELECT table_name
                    FROM information_schema.tables
                    WHERE table_schema = DATABASE()
                    AND table_type = 'BASE TABLE'
                    ORDER BY table_name
                """)
            )

            tables = [row[0] for row in result.fetchall()]

            return {
                "status": "success",
                "database": connection.execute(
                    text("SELECT DATABASE()")
                ).scalar(),
                "total_tables": len(tables),
                "tables": tables
            }

    except SQLAlchemyError as error:
        print(f"Database Table Verification Error: {error}")

        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve database tables."
        )


# ==================================================
# API INFORMATION
# ==================================================

@app.get("/api-info")
def api_info():
    return {
        "application": "RescueNet",
        "backend": "FastAPI",
        "database": "MySQL",
        "api_version": "1.0.0",
        "available_endpoints": [
            "/",
            "/health",
            "/db-health",
            "/db-stats",
            "/db-tables",
            "/api-info",
            "/ai/health",
            "/ai/classify-incident",
            "/ai/predict-severity",
            "/ai/predict-risk",
            "/docs",
            "/redoc"
        ]
    }

# ==================================================
# SQLALCHEMY ORM DATABASE STATISTICS
# ==================================================

@app.get("/orm-stats")
def orm_statistics():

    db = SessionLocal()

    try:
        statistics = {
            "users": db.query(models.Users).count(),
            "incidents": db.query(models.Incidents).count(),
            "disaster_types": db.query(models.DisasterTypes).count(),
            "rescue_teams": db.query(models.RescueTeams).count(),
            "rescue_missions": db.query(models.RescueMissions).count(),
            "resources": db.query(models.Resources).count(),
            "shelters": db.query(models.Shelters).count(),
            "simulation_scenarios": db.query(
                models.SimulationScenarios
            ).count(),
            "simulation_events": db.query(
                models.SimulationEvents
            ).count()
        }

        return {
            "status": "success",
            "application": "RescueNet",
            "method": "SQLAlchemy ORM",
            "statistics": statistics,
            "message": "ORM database records retrieved successfully"
        }

    except SQLAlchemyError as error:
        print(f"ORM Database Error: {error}")

        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve ORM database statistics."
        )

    finally:
        db.close()