"""
Google Earth Engine Service for Satellite Water Quality Monitoring
Fetches Sentinel-2 imagery and calculates Chlorophyll-a and Total Suspended Matter
"""

import ee
import os
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

def initialize_gee():
    """Initialize Google Earth Engine with service account credentials"""
    try:
        print("[GEE Debug] Attempting to initialize GEE...")
        key_file = os.getenv("GEE_SERVICE_ACCOUNT_KEY")
        print(f"[GEE Debug] Key file from env: {key_file}")
        
        if not key_file:
            print("[GEE Debug] Warning: GEE_SERVICE_ACCOUNT_KEY not found in .env file")
            return False
        
        # Get the full path to the key file
        base_dir = os.path.dirname(os.path.abspath(__file__))
        key_path = os.path.join(base_dir, key_file)
        print(f"[GEE Debug] Full key path: {key_path}")
        
        if not os.path.exists(key_path):
            print(f"[GEE Debug] Warning: Service account key file not found at: {key_path}")
            # Try listing dir contents to help debug
            print(f"[GEE Debug] Contents of {base_dir}: {os.listdir(base_dir)}")
            return False
        
        # Initialize with service account
        print("[GEE Debug] Creating credentials object...")
        credentials = ee.ServiceAccountCredentials(None, key_path)
        print("[GEE Debug] Credentials created. Initializing ee...")
        ee.Initialize(credentials)
        print("[GEE Debug] Google Earth Engine initialized successfully with service account!")
        return True
    except Exception as e:
        print(f"[GEE Debug] GEE initialization failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False


def get_lake_geometry(lake_id):
    """Get geometry for a specific lake"""
    geometries = {
        "pichola": ee.Geometry.Rectangle([73.670, 24.570, 73.686, 24.583]),
        "fatehsagar": ee.Geometry.Rectangle([73.668, 24.595, 73.682, 24.608]), # Adjusted for new center
        "udaisagar": ee.Geometry.Rectangle([73.808, 24.563, 73.821, 24.575])
    }
    return geometries.get(lake_id)


def get_lake_info(lake_id):
    """Get name and center coordinates for a lake"""
    info = {
        "pichola": {"name": "Lake Pichola", "lat": 24.5764, "lng": 73.6782},
        "fatehsagar": {"name": "Fatehsagar Lake", "lat": 24.601738, "lng": 73.675321},
        "udaisagar": {"name": "Udaisagar Lake", "lat": 24.569243, "lng": 73.814409}
    }
    return info.get(lake_id)


def calculate_water_quality(lake_id: str, days_back: int = 180):
    """
    Calculate water quality metrics from Sentinel-2 imagery.
    Fetches the MOST RECENT valid image from the last 6 months.
    """
    try:
        lake_info = get_lake_info(lake_id)
        if not lake_info:
            raise ValueError(f"Unknown lake_id: {lake_id}")
        
        geometry = get_lake_geometry(lake_id)
        
        # Define date range (Last 6 months to find enough cloud-free images)
        end_date = datetime.now()
        start_date = end_date - timedelta(days=days_back)
        
        # Fetch Sentinel-2 Surface Reflectance
        collection = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
                     .filterBounds(geometry)
                     .filterDate(start_date.strftime('%Y-%m-%d'), end_date.strftime('%Y-%m-%d'))
                     .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
                     .sort('system:time_start', False))  # Sort by time descending (newest first)
        
        # Get the most recent cloud-free image
        image = collection.first()
        
        if image is None:
            raise Exception(f"No imagery found for {lake_info['name']}")
        
        # Get image date
        image_date = ee.Date(image.get('system:time_start')).format('YYYY-MM-dd').getInfo()
        
        # Calculate water quality indices
        green = image.select('B3')
        red = image.select('B4')
        
        # Chlorophyll-a estimation
        chl_a_ratio = green.divide(red)
        chl_a = chl_a_ratio.log10().multiply(-1.5).add(0.5).exp().multiply(10)
        
        # Total Suspended Matter
        rho_red = red.divide(10000)
        tsm = rho_red.multiply(289.29).divide(ee.Image(1).subtract(rho_red.divide(0.1686)))
        
        # Calculate mean values
        chl_a_mean = chl_a.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=geometry,
            scale=10,
            maxPixels=1e9
        ).get('B3').getInfo()
        
        tsm_mean = tsm.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=geometry,
            scale=10,
            maxPixels=1e9
        ).get('B4').getInfo()
        
        chl_a_mean = max(0, min(chl_a_mean or 0, 100))
        tsm_mean = max(0, min(tsm_mean or 0, 200))
        
        return {
            "lake_id": lake_id,
            "lake_name": lake_info["name"],
            "location": {"lat": lake_info["lat"], "lng": lake_info["lng"]},
            "image_date": image_date,
            "sensors": {
                "chlorophyll_a": round(chl_a_mean, 2),
                "total_suspended_matter": round(tsm_mean, 2),
                "data_source": "Sentinel-2"
            }
        }
        
    except Exception as e:
        print(f"Error for {lake_id}: {e}")
        return None


def get_all_lakes_data():
    """Fetch water quality data for all lakes"""
    results = []
    for lake_id in ["pichola", "fatehsagar", "udaisagar"]:
        data = calculate_water_quality(lake_id)
        if data:
            results.append(data)
    return results
