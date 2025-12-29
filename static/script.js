let map;
let markers = [];
let currentData = null;

// Initialize Google Map
async function initMap() {
    try {
        const response = await fetch('/api/config');
        const config = await response.json();
        const apiKey = config.googleMapsApiKey;

        // Load Google Maps Script dynamically
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=onMapLoaded`;
        script.async = true;
        document.head.appendChild(script);
    } catch (error) {
        console.error("Failed to load map config:", error);
    }
}

window.onMapLoaded = () => {
    const udaipur = { lat: 24.5854, lng: 73.7125 };
    map = new google.maps.Map(document.getElementById("map"), {
        zoom: 13,
        center: udaipur,
        mapId: "DEMO_MAP_ID", // Use a demo ID or create one in console
        styles: [
            { elementType: "geometry", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.stroke", stylers: [{ color: "#242f3e" }] },
            { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
            {
                featureType: "administrative.locality",
                elementType: "labels.text.fill",
                stylers: [{ color: "#d59563" }],
            },
            {
                featureType: "poi",
                elementType: "labels.text.fill",
                stylers: [{ color: "#d59563" }],
            },
            {
                featureType: "poi.park",
                elementType: "geometry",
                stylers: [{ color: "#263c3f" }],
            },
            {
                featureType: "poi.park",
                elementType: "labels.text.fill",
                stylers: [{ color: "#6b9a76" }],
            },
            {
                featureType: "road",
                elementType: "geometry",
                stylers: [{ color: "#38414e" }],
            },
            {
                featureType: "road",
                elementType: "geometry.stroke",
                stylers: [{ color: "#212a37" }],
            },
            {
                featureType: "road",
                elementType: "labels.text.fill",
                stylers: [{ color: "#9ca5b3" }],
            },
            {
                featureType: "road.highway",
                elementType: "geometry",
                stylers: [{ color: "#746855" }],
            },
            {
                featureType: "road.highway",
                elementType: "geometry.stroke",
                stylers: [{ color: "#1f2835" }],
            },
            {
                featureType: "road.highway",
                elementType: "labels.text.fill",
                stylers: [{ color: "#f3d19c" }],
            },
            {
                featureType: "water",
                elementType: "geometry",
                stylers: [{ color: "#17263c" }],
            },
            {
                featureType: "water",
                elementType: "labels.text.fill",
                stylers: [{ color: "#515c6d" }],
            },
            {
                featureType: "water",
                elementType: "labels.text.stroke",
                stylers: [{ color: "#17263c" }],
            },
        ],
    });

    fetchSensorData();
};

async function fetchSensorData() {
    try {
        const response = await fetch('/api/sensors');
        const data = await response.json();
        currentData = data;
        updateDashboard(data);
    } catch (error) {
        console.error("Error fetching sensor data:", error);
    }
}

function updateDashboard(data) {
    updateMapMarkers(data);
    updateSensorCards(data);
    document.getElementById('last-updated').textContent = new Date().toLocaleTimeString();
}

function updateMapMarkers(data) {
    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    markers = [];

    data.forEach(lake => {
        const marker = new google.maps.Marker({
            position: lake.location,
            map: map,
            title: lake.lake_name,
            animation: google.maps.Animation.DROP
        });

        const isSatellite = lake.sensors.data_source === 'Sentinel-2';
        let infoContent = '';

        if (isSatellite) {
            infoContent = `
                <div style="color: black; padding: 5px;">
                    <h3 style="font-weight: bold;">${lake.lake_name}</h3>
                    <p><strong>Satellite Data:</strong></p>
                    <p>Chlorophyll-a: ${lake.sensors.chlorophyll_a} µg/L</p>
                    <p>Suspended Matter: ${lake.sensors.total_suspended_matter} mg/L</p>
                    <p style="font-size: 10px; color: gray;">${lake.image_date}</p>
                </div>
            `;
        } else {
            infoContent = `
                <div style="color: black; padding: 5px;">
                    <h3 style="font-weight: bold;">${lake.lake_name}</h3>
                    <p>pH: ${lake.sensors.ph}</p>
                    <p>Turbidity: ${lake.sensors.turbidity} NTU</p>
                </div>
            `;
        }

        const infoWindow = new google.maps.InfoWindow({
            content: infoContent
        });

        marker.addListener("click", () => {
            infoWindow.open(map, marker);
        });

        markers.push(marker);
    });
}

function updateSensorCards(data) {
    const container = document.getElementById('sensor-container');
    container.innerHTML = '';

    data.forEach((lake, index) => {
        const card = document.createElement('div');
        card.className = 'glass-panel lake-card rounded-xl p-5 border border-glassBorder hover:bg-white/5 transition-all animate-fade-in';
        card.style.animationDelay = `${index * 100}ms`;

        const isSatellite = lake.sensors.data_source === 'Sentinel-2';

        // Determine status color
        let statusColor = 'bg-emerald-500';
        if (isSatellite) {
            // Satellite logic: High Chlorophyll (>20) or TSM (>50) is bad
            if (lake.sensors.chlorophyll_a > 20 || lake.sensors.total_suspended_matter > 50) statusColor = 'bg-red-500';
            else if (lake.sensors.chlorophyll_a > 10 || lake.sensors.total_suspended_matter > 20) statusColor = 'bg-yellow-500';
        } else {
            // Simulator logic
            if (lake.sensors.ph < 6.5 || lake.sensors.ph > 8.5) statusColor = 'bg-red-500';
            else if (lake.sensors.turbidity > 30) statusColor = 'bg-yellow-500';
        }

        const sourceBadge = isSatellite
            ? '<span class="text-[10px] uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">Satellite Real-Time</span>'
            : '<span class="text-[10px] uppercase tracking-wider text-slate-500 bg-slate-800 px-2 py-0.5 rounded">Simulated</span>';

        let metricsHtml = '';

        if (isSatellite) {
            metricsHtml = `
                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="leaf" class="w-3 h-3 text-emerald-400"></i>
                        <span>Chlorophyll-a</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.chlorophyll_a} <span class="text-xs text-slate-500">µg/L</span></span>
                </div>
                
                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="waves" class="w-3 h-3 text-blue-400"></i>
                        <span>Suspended Matter</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.total_suspended_matter} <span class="text-xs text-slate-500">mg/L</span></span>
                </div>

                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1 col-span-2">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="calendar" class="w-3 h-3"></i>
                        <span>Imagery Date</span>
                    </div>
                    <span class="text-sm font-mono text-slate-300">${lake.image_date || 'N/A'}</span>
                </div>
            `;
        } else {
            metricsHtml = `
                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="droplets" class="w-3 h-3"></i>
                        <span>pH Level</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.ph}</span>
                </div>
                
                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="waves" class="w-3 h-3"></i>
                        <span>Turbidity</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.turbidity}</span>
                </div>

                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="wind" class="w-3 h-3"></i>
                        <span>Dissolved O2</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.dissolved_oxygen}</span>
                </div>

                <div class="bg-slate-900/40 rounded-lg p-3 flex flex-col gap-1">
                    <div class="flex items-center gap-2 text-slate-400 text-xs">
                        <i data-lucide="thermometer" class="w-3 h-3"></i>
                        <span>Temp</span>
                    </div>
                    <span class="text-xl font-mono font-medium text-white">${lake.sensors.temperature}°C</span>
                </div>
            `;
        }

        card.innerHTML = `
            <div class="flex items-center justify-between mb-4">
                <div>
                    <h3 class="font-semibold text-lg text-slate-200">${lake.lake_name}</h3>
                    ${sourceBadge}
                </div>
                <div class="w-2 h-2 rounded-full ${statusColor} shadow-[0_0_10px_rgba(0,0,0,0.5)] shadow-${statusColor.replace('bg-', '')}"></div>
            </div>
            
            <div class="grid grid-cols-2 gap-3">
                ${metricsHtml}
            </div>
        `;
        container.appendChild(card);
    });
    lucide.createIcons();
    applyCardTilt();
}

async function analyzeData() {
    if (!currentData) return;

    const btn = document.getElementById('analyze-btn');
    const content = document.getElementById('ai-content');

    // Loading State
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Analyzing Ecosystem...`;
    lucide.createIcons();

    content.innerHTML = `
        <div class="flex flex-col items-center justify-center h-full gap-4 animate-pulse">
            <div class="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                <i data-lucide="brain-circuit" class="w-6 h-6 text-blue-400"></i>
            </div>
            <p class="text-sm text-blue-300">EcoGuard is analyzing sensor data...</p>
        </div>
    `;
    lucide.createIcons();

    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(currentData)
        });
        const result = await response.json();

        if (result.analysis) {
            renderAnalysis(result.analysis);
        } else {
            content.innerHTML = `<p class="text-red-400">Analysis failed. Please check API keys.</p>`;
        }
    } catch (error) {
        console.error("Analysis error:", error);
        content.innerHTML = `<p class="text-red-400">Connection error.</p>`;
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="zap" class="w-4 h-4"></i> Generate Ecological Report`;
        lucide.createIcons();
    }
}

function renderAnalysis(analysis) {
    const content = document.getElementById('ai-content');
    let html = '';

    // General Summary
    if (analysis.general_summary) {
        html += `
            <div class="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                <h3 class="text-blue-300 flex items-center gap-2 mb-2">
                    <i data-lucide="activity" class="w-4 h-4"></i> Regional Summary
                </h3>
                <p class="text-slate-300 text-sm leading-relaxed">${analysis.general_summary}</p>
            </div>
        `;
    }

    // Per Lake Analysis
    if (analysis.lakes) {
        Object.entries(analysis.lakes).forEach(([lakeId, data]) => {
            // Find lake name from currentData
            const lakeName = currentData.find(l => l.lake_id === lakeId)?.lake_name || lakeId;

            let statusColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
            if (['Poor', 'Critical'].includes(data.status)) statusColor = 'text-red-400 bg-red-500/10 border-red-500/20';
            else if (data.status === 'Fair') statusColor = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';

            html += `
                <div class="mb-4 pb-4 border-b border-glassBorder last:border-0">
                    <div class="flex items-center justify-between mb-2">
                        <h4 class="text-slate-200 font-medium">${lakeName}</h4>
                        <span class="px-2 py-0.5 rounded text-xs border ${statusColor}">${data.status}</span>
                    </div>
                    
                    <div class="space-y-2">
                        <div class="flex gap-2 items-start">
                            <i data-lucide="alert-triangle" class="w-4 h-4 text-yellow-500/70 mt-0.5 shrink-0"></i>
                            <p class="text-xs text-slate-400"><strong class="text-slate-300">Risk:</strong> ${data.risk}</p>
                        </div>
                        <div class="flex gap-2 items-start">
                            <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500/70 mt-0.5 shrink-0"></i>
                            <p class="text-xs text-slate-400"><strong class="text-slate-300">Action:</strong> ${data.action}</p>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    content.innerHTML = html;
    lucide.createIcons();
}



// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    initMap();

    // Custom Cursor Logic
    const cursor = document.querySelector('.custom-cursor');
    const cursorContainer = document.getElementById('cursor-container');
    let lastRippleTime = 0;

    document.addEventListener('mousemove', (e) => {
        if (!cursor) return;

        // Move main cursor with slight lag felt via CSS transition
        cursor.style.left = `${e.clientX}px`;
        cursor.style.top = `${e.clientY}px`;

        // Spawn ripples on movement (throttled)
        const now = Date.now();
        if (now - lastRippleTime > 400) { // Increased throttle to 400ms
            createRipple(e.clientX, e.clientY);
            lastRippleTime = now;
        }

        // Check for interactive elements below cursor
        const target = e.target.closest('button, a, .lake-card, input');
        if (target) {
            cursor.classList.add('active');
            if (now - lastRippleTime > 100) {
                createSonarRing(e.clientX, e.clientY);
            }
        } else {
            cursor.classList.remove('active');
        }
    });

    function createRipple(x, y) {
        if (!cursorContainer) return;
        const ripple = document.createElement('div');
        ripple.className = 'ripple';
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        cursorContainer.appendChild(ripple);
        setTimeout(() => ripple.remove(), 800);
    }

    function createSonarRing(x, y) {
        if (!cursorContainer) return;
        const sonar = document.createElement('div');
        sonar.className = 'sonar-pulse';
        sonar.style.left = `${x}px`;
        sonar.style.top = `${y}px`;
        cursorContainer.appendChild(sonar);
        setTimeout(() => sonar.remove(), 1500);
    }

    // Attach Sidebar Listeners safely
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', fetchSensorData);

    const analyzeBtn = document.getElementById('analyze-btn');
    if (analyzeBtn) analyzeBtn.addEventListener('click', analyzeData);

    // Sidebar Navigation Logic
    const navDashboard = document.getElementById('nav-dashboard');
    const navMap = document.getElementById('nav-map');
    const navReports = document.getElementById('nav-reports');
    const indicator = document.getElementById('nav-indicator');

    function moveIndicator(el) {
        if (!indicator || !el) return;
        indicator.style.top = `${el.offsetTop}px`;
        indicator.style.height = `${el.offsetHeight}px`;
    }

    // Initialize indicator
    setTimeout(() => moveIndicator(navDashboard), 100);

    if (navDashboard) navDashboard.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        updateActiveNav(navDashboard);
        moveIndicator(navDashboard);
    });

    if (navMap) navMap.addEventListener('click', (e) => {
        e.preventDefault();
        const section = document.getElementById('section-map');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        updateActiveNav(navMap);
        moveIndicator(navMap);
    });

    if (navReports) navReports.addEventListener('click', (e) => {
        e.preventDefault();
        const section = document.getElementById('section-reports');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        updateActiveNav(navReports);
        moveIndicator(navReports);

        // Highlight button if visible
        if (analyzeBtn) {
            analyzeBtn.classList.add('ring-4', 'ring-purple-400/50', 'scale-105');
            setTimeout(() => analyzeBtn.classList.remove('ring-4', 'ring-purple-400/50', 'scale-105'), 2000);
        }
    });

    function updateActiveNav(activeEl) {
        [navDashboard, navMap, navReports].forEach(el => {
            if (!el) return;
            el.classList.remove('bg-blue-500/10', 'text-blue-400', 'border-blue-500/20');
            el.classList.add('text-slate-400');
        });
        if (activeEl) {
            activeEl.classList.add('bg-blue-500/10', 'text-blue-400', 'border-blue-500/20');
            activeEl.classList.remove('text-slate-400');
        }
    }

    // Fallback: try attaching again after a short delay in case of slow rendering
    // Removed pollution listeners
});

// Helper for card tilt effect
function applyCardTilt() {
    const cards = document.querySelectorAll('.lake-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = (y - centerY) / 10;
            const rotateY = (centerX - x) / 10;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)`;
        });
    });
}

// Immediate attempt (if script is deferred/at end of body)


// Auto refresh every 30 seconds
setInterval(fetchSensorData, 30000);
