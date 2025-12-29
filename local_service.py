def analyze_water_quality(sensor_data_list):
    """
    Local Expert System AI to analyze water quality without external APIs.
    Based on standard water quality indices.
    """
    lakes_analysis = {}
    total_lakes = len(sensor_data_list)
    critical_count = 0
    fair_count = 0
    
    for lake in sensor_data_list:
        lake_id = lake.get("lake_id", "unknown")
        sensors = lake.get("sensors", {})
        data_source = sensors.get("data_source", "simulated")
        
        # --- SATELLITE DATA ANALYSIS (Sentinel-2) ---
        if data_source == "Sentinel-2":
            chl_a = sensors.get("chlorophyll_a", 0.0)
            tsm = sensors.get("total_suspended_matter", 0.0)
            
            # Health defaults
            health_status = "Good"
            risk_summary = "Satellite imagery indicates stable ecosystem."
            action_plan = "Continue remote monitoring."

            # Chlorophyll-a Rules (Algae/Eutrophication)
            # < 10: Oligotrophic (Clear)
            # 10-25: Mesotrophic
            # > 25: Eutrophic (Algal Bloom Risk)
            if chl_a > 25:
                health_status = "Poor"
                critical_count += 1
                risk_summary = f"High Algal Bloom risk (Chl-a: {chl_a} µg/L). Eutrophication likely."
                action_plan = "Collect physical samples to check for toxic cyanobacteria."
            elif chl_a > 10:
                health_status = "Fair"
                fair_count += 1
                risk_summary = f"Moderate algal presence (Chl-a: {chl_a} µg/L)."
                action_plan = "Monitor for potential bloom development."

            # Total Suspended Matter Rules (Turbidity/Sediment)
            if tsm > 50:
                 if health_status == "Good": health_status = "Fair"
                 risk_summary += f" High turbidity detected from space (TSM: {tsm} mg/L)."
                 action_plan += " Investigate upstream erosion or runoff."

            lakes_analysis[lake_id] = {
                "status": health_status,
                "risk": risk_summary,
                "action": action_plan
            }
            continue

        # --- SIMULATOR DATA ANALYSIS (IoT Sensors) ---
        ph = sensors.get("ph", 7.0)
        turbidity = sensors.get("turbidity", 0.0)
        do = sensors.get("dissolved_oxygen", 0.0)
        
        # Expert Rules Logic (Simulator)
        
        # 1. pH Analysis
        ph_risk = ""
        if ph < 6.5:
            ph_risk = "High acidity affects fish gills."
        elif ph > 8.5:
            ph_risk = "High alkalinity reduces nutrient availability."
            
        # 3. Overall Lake Health Calculation
        health_status = "Good"
        risk_summary = "Conditions are stable."
        action_plan = "Continue routine monitoring."
        
        # Logic Tree
        if (ph < 6.5 or ph > 8.5) or turbidity > 40 or do < 5.0:
            health_status = "Poor"
            critical_count += 1
            risk_summary = f"Water quality compromised. {ph_risk}"
            action_plan = "Investigate pollution sources immediately."
            
            if do < 4.0:
                 health_status = "Critical"
                 risk_summary += " Severe Hypoxia risk (Low Oxygen)."
                 action_plan = "URGENT: Aeration required to prevent fish kill."
            
        elif turbidity > 20 or do < 6.0:
            health_status = "Fair"
            fair_count += 1
            risk_summary = "Slight turbidity or lower oxygen levels detected."
            action_plan = "Increase sampling frequency."

        # Construct Lake Report
        lakes_analysis[lake_id] = {
            "status": health_status,
            "risk": risk_summary,
            "action": action_plan
        }

    # --- Regional Summary Generator ---
    if critical_count > 0:
        general_summary = f"ALERT: {critical_count} lakes are in Critical/Poor condition. Immediate environmental intervention required."
    elif fair_count > 0:
        general_summary = "Regional water quality is generally acceptable, but some lakes show signs of stress."
    else:
        general_summary = "All monitored lakes are in Good condition. Ecosystem balance is stable."

    return {
        "lakes": lakes_analysis,
        "general_summary": general_summary
    }
