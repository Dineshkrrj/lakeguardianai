from fastapi import FastAPI, HTTPException, Body, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import random

# Load environment variables FIRST
load_dotenv()

from simulator import generate_sensor_data
from local_service import analyze_water_quality

# Try to import and initialize GEE
try:
    from gee_service import initialize_gee, get_all_lakes_data as get_gee_data
    GEE_AVAILABLE = initialize_gee()
    if GEE_AVAILABLE:
        print("[GEE] Google Earth Engine initialized - using real satellite data!")
    else:
        print("[GEE] Initialization failed - using simulator fallback")
except Exception as e:
    print(f"Warning: GEE not available: {e}. Using simulator fallback.")
    GEE_AVAILABLE = False

from fastapi.staticfiles import StaticFiles

app = FastAPI(title="LakeGuardian AI Backend")

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# CORS configuration
origins = [
    "http://localhost:3000",
    "http://localhost:5173", # Vite default port
    "http://localhost:8000", # Self
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.responses import FileResponse

@app.get("/")
def read_root():
    return FileResponse('static/index.html')

@app.get("/api/config")
def get_config():
    return {"googleMapsApiKey": os.getenv("GOOGLE_MAPS_API_KEY")}

@app.get("/api/sensors")
def get_sensors():
    """
    Fetch sensor data - uses GEE satellite data if available, otherwise simulator
    """
    if GEE_AVAILABLE:
        try:
            print("[SATELLITE] Fetching real data from Google Earth Engine...")
            data = get_gee_data()
            if data:
                return data
        except Exception as e:
            print(f"[ERROR] GEE fetch failed: {e}. Falling back to simulator.")
    
    print("[SIMULATOR] Using simulated sensor data...")
    return generate_sensor_data()

from typing import List, Dict, Any

@app.post("/api/analyze")
def get_analysis(data: List[Dict[str, Any]] = Body(None)):
    # If no data provided, generate fresh data
    if not data:
        sensor_data = generate_sensor_data()
    else:
        sensor_data = data
    
    analysis = analyze_water_quality(sensor_data)
    return {
        "sensor_data": sensor_data,
        "analysis": analysis
    }


