import random
import time
from datetime import datetime

LAKES = [
    {"id": "pichola", "name": "Lake Pichola", "lat": 24.5764, "lng": 73.6782},
    {"id": "fatehsagar", "name": "Fatehsagar Lake", "lat": 24.601738, "lng": 73.675321},
    {"id": "udaisagar", "name": "Udaisagar Lake", "lat": 24.569243, "lng": 73.814409}
]

def generate_sensor_data():
    data = []
    for lake in LAKES:
        # Simulate realistic ranges
        ph = round(random.uniform(6.5, 8.5), 2)
        turbidity = round(random.uniform(5.0, 50.0), 2) # NTU
        dissolved_oxygen = round(random.uniform(4.0, 10.0), 2) # mg/L
        temperature = round(random.uniform(20.0, 30.0), 1) # Celsius
        
        data.append({
            "lake_id": lake["id"],
            "lake_name": lake["name"],
            "location": {"lat": lake["lat"], "lng": lake["lng"]},
            "timestamp": datetime.now().isoformat(),
            "sensors": {
                "ph": ph,
                "turbidity": turbidity,
                "dissolved_oxygen": dissolved_oxygen,
                "temperature": temperature
            }
        })
    return data

if __name__ == "__main__":
    print(generate_sensor_data())
