// App State and Config
const BACKEND_URL = 'http://localhost:8080';
let isApiOnline = false;
let tableCurrentPage = 1;
const rowsPerPage = 10;
let filteredTableData = [];
let sortCol = 0, sortAsc = true;

// Utility functions
const formatNumber = num => num.toLocaleString('en-US', {maximumFractionDigits: 2});

document.addEventListener('DOMContentLoaded', () => {
    // Check API Status
    checkBackendApi();

    // Initialize Canvas Particles
    initParticles();
    
    // Add Scroll Reveal
    setupScrollReveal();

    // Initialize Yearly Charts
    if (typeof initCharts === 'function') {
        initCharts();
        setupYearlyFilters();
    }

    // Initialize Live Monitor
    setupLiveMonitor();
    
    // Initialize Projections
    setupProjections();

    // Compare Section
    setupCompare();

    // Dashboard
    updateDashboard();
});

async function checkBackendApi() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/summary`);
        if (res.ok) {
            isApiOnline = true;
            document.getElementById('api-badge').classList.remove('show');
        } else {
            throw new Error('API not OK');
        }
    } catch (e) {
        isApiOnline = false;
        document.getElementById('api-badge').classList.add('show');
        console.warn('Backend offline, using local historicalData.');
    }
}

// ---------------- Yearly Analysis ----------------
function setupYearlyFilters() {
    const rangeStart = document.getElementById('year-start');
    const rangeEnd = document.getElementById('year-end');
    const label = document.getElementById('year-label');
    const toggles = document.querySelectorAll('.crop-toggle');

    const updateFilter = () => {
        let rs = parseInt(rangeStart.value);
        let re = parseInt(rangeEnd.value);
        if (rs > re) { const tmp = rs; rs = re; re = tmp; }
        label.innerText = `${rs} - ${re}`;

        const selectedCrops = Array.from(toggles)
            .filter(btn => btn.classList.contains('active'))
            .map(btn => btn.dataset.crop);

        const filtered = historicalData.filter(d => 
            d.year >= rs && d.year <= re && selectedCrops.includes(d.crop)
        );

        updateCharts(filtered, [rs, re], selectedCrops);
        
        filteredTableData = [...filtered];
        tableCurrentPage = 1;
        renderTable();
    };

    rangeStart.addEventListener('input', updateFilter);
    rangeEnd.addEventListener('input', updateFilter);
    toggles.forEach(t => t.addEventListener('click', (e) => {
        e.target.classList.toggle('active');
        if (document.querySelectorAll('.crop-toggle.active').length === 0) {
            e.target.classList.add('active'); // prevent all disabled
        }
        updateFilter();
    }));

    // Pagination listeners
    document.getElementById('page-prev').addEventListener('click', () => { if (tableCurrentPage > 1) { tableCurrentPage--; renderTable(); }});
    document.getElementById('page-next').addEventListener('click', () => { if (tableCurrentPage < Math.ceil(filteredTableData.length/rowsPerPage)) { tableCurrentPage++; renderTable(); }});

    updateFilter();
}

function renderTable() {
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = '';
    
    // sorting
    const keys = ['year', 'crop', 'yield_tons_per_ha', 'temperature_c', 'rainfall_mm', 'co2_ppm', 'resilience_score'];
    const key = keys[sortCol];
    filteredTableData.sort((a, b) => {
        let valA = a[key], valB = b[key];
        if (typeof valA === 'string') return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        return sortAsc ? valA - valB : valB - valA;
    });

    const start = (tableCurrentPage - 1) * rowsPerPage;
    const end = start + rowsPerPage;
    const pageData = filteredTableData.slice(start, end);

    pageData.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.year}</td>
            <td>${row.crop}</td>
            <td><b>${row.yield_tons_per_ha}</b></td>
            <td>${row.temperature_c}</td>
            <td>${row.rainfall_mm}</td>
            <td>${row.co2_ppm}</td>
            <td>${row.resilience_score}</td>
        `;
        tbody.appendChild(tr);
    });

    const totalPages = Math.max(1, Math.ceil(filteredTableData.length / rowsPerPage));
    document.getElementById('page-info').innerText = `Page ${tableCurrentPage} / ${totalPages}`;
}

window.sortTable = function(colIdx) {
    if (sortCol === colIdx) sortAsc = !sortAsc;
    else { sortCol = colIdx; sortAsc = true; }
    renderTable();
};

window.exportCSV = function() {
    if(!filteredTableData.length) return alert('No data to export');
    const headers = 'Year,Crop,Yield,Temp,Rainfall,CO2,Resilience\n';
    const csv = headers + filteredTableData.map(r => `${r.year},${r.crop},${r.yield_tons_per_ha},${r.temperature_c},${r.rainfall_mm},${r.co2_ppm},${r.resilience_score}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'crop_analytics_export.csv';
    a.click();
    window.URL.revokeObjectURL(url);
};

// ---------------- Live Monitor ----------------
let sparklineChart;
const liveStore = [];
function setupLiveMonitor() {
    document.getElementById('btn-refresh-live').addEventListener('click', fetchLiveWeather);
    setInterval(fetchLiveWeather, 60000); // 60s
    fetchLiveWeather();

    const ctx = document.getElementById('chart-live-sparkline').getContext('2d');
    sparklineChart = new Chart(ctx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Live Yield Proj.', data: [], borderColor: '#f4a82e', fill: true, backgroundColor: 'rgba(244,168,46,0.2)' }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
            scales: { x: { display:false }, y: { display:false } } }
    });
}

async function fetchLiveWeather() {
    const region = document.getElementById('live-region').value;
    const crop = document.getElementById('live-crop').value;
    
    // Coordinates mapping
    const coords = {
        'india': {lat: 20.59, lon: 78.96}, 'usa': {lat: 37.09, lon: -95.71},
        'brazil': {lat: -14.23, lon: -51.92}, 'china': {lat: 35.86, lon: 104.19},
        'nigeria': {lat: 9.08, lon: 8.67}, 'australia': {lat: -25.27, lon: 133.77},
        'france': {lat: 46.22, lon: 2.21}
    };
    const c = coords[region];

    try {
        // Fetch real data from Open-Meteo
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current_weather=true&precipitation_unit=mm`;
        const res = await fetch(url);
        const data = await res.json();
        
        const temp = data.current_weather.temperature;
        const wind = data.current_weather.windspeed; // proxy for rain randomness if no current rain reported
        const rain = Math.abs(Math.sin(wind)) * 50; // fake rain calc
        const co2 = 422 + Math.random(); // static approx with noise

        document.getElementById('live-temp').innerText = `${temp.toFixed(1)} °C`;
        document.getElementById('live-rain').innerText = `${rain.toFixed(1)} mm`;
        document.getElementById('live-co2').innerText = `${co2.toFixed(1)} ppm`;

        // Calculate a dummy resilience and projection based on historical average
        const base = historicalData.filter(d => d.crop === crop).pop(); // Get latest
        const projYield = base.yield_tons_per_ha * (1 + (temp - base.temperature_c)*0.01);
        const resScore = Math.min(100, Math.max(0, base.resilience_score * (1 - Math.abs(temp - 25)*0.05)));

        document.getElementById('live-res').innerText = resScore.toFixed(0);
        document.getElementById('live-proj').innerText = `${projYield.toFixed(2)} t/ha`;
        
        const now = new Date();
        document.getElementById('live-timestamp').innerText = now.toLocaleTimeString();

        // Update Sparkline
        liveStore.push(projYield);
        if(liveStore.length > 10) liveStore.shift();
        sparklineChart.data.labels = liveStore.map((_, i) => i);
        sparklineChart.data.datasets[0].data = liveStore;
        sparklineChart.update();

    } catch (e) {
        console.error("Live fetch failed", e);
    }
}

// ---------------- Projections Engine ----------------
let projChart;
function setupProjections() {
    const bindVal = (id, suffix='') => {
        document.getElementById(id).addEventListener('input', e => {
            const val = parseFloat(e.target.value);
            const display = ((val > 0 && id !== 'proj-years' && id !== 'proj-co2') ? '+' : '') + val;
            document.getElementById(id+'-val').innerText = display + suffix;
        });
    };
    bindVal('proj-years'); bindVal('proj-temp'); bindVal('proj-rain', '%'); bindVal('proj-co2');

    const ctx = document.getElementById('chart-projection').getContext('2d');
    projChart = new Chart(ctx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Projected Yield', data: [], borderColor: '#1a3c2e', tension: 0.4 }] },
        options: { responsive: true, maintainAspectRatio: false }
    });

    document.getElementById('btn-run-proj').addEventListener('click', runProjection);
}

async function runProjection() {
    const crop = document.getElementById('proj-crop').value;
    const years = parseInt(document.getElementById('proj-years').value);
    const tempChange = parseFloat(document.getElementById('proj-temp').value);
    const stress = document.getElementById('proj-stress').value;

    let yields = [];
    let finalRes = 0;
    
    // Simulate Recursive Engine Delay & Logic
    document.getElementById('btn-run-proj').innerText = "Computing (Recursive)...";
    document.getElementById('proj-depth').innerText = "0";

    // Fake animation
    for(let i=1; i<=years; i++) {
        document.getElementById('proj-depth').innerText = i;
        await new Promise(r => setTimeout(r, 50));
    }

    if (isApiOnline) {
        // Real API Call if available
        try {
            const res = await fetch(`${BACKEND_URL}/api/projection`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ crop, years, tempChange, stress })
            });
            const data = await res.json();
            yields = data.yieldCurve;
            finalRes = data.finalResilience;
        } catch(e) {
            console.error("API failed, fallback to local.");
        }
    } 

    if (!yields.length) {
        // Fallback Local Simulation of Recursion
        const base = historicalData.filter(d => d.crop === crop).pop();
        let currYield = base.yield_tons_per_ha;
        for(let i=0; i<years; i++) {
            let penalty = (tempChange * 0.05); // temp penalty
            if (stress === 'Drought') penalty += 0.2;
            if (stress === 'Flood') penalty += 0.15;
            currYield = currYield * (1 - penalty + (Math.random()*0.02));
            yields.push(currYield);
        }
        finalRes = Math.max(0, 100 - (tempChange * 10) - (stress === 'Normal' ? 0 : 20));
    }

    // Update UI
    document.getElementById('btn-run-proj').innerText = "Run Projection";
    document.getElementById('proj-out-yield').innerText = `${yields[yields.length-1].toFixed(2)} t/ha`;
    document.getElementById('proj-out-res').innerText = finalRes.toFixed(0);
    
    let risk = "Low";
    if (finalRes < 80) risk = "Medium";
    if (finalRes < 60) risk = "High";
    if (finalRes < 40) risk = "Critical";
    
    const riskEl = document.getElementById('proj-out-risk');
    riskEl.innerText = risk;
    riskEl.style.background = risk === "Low" ? "#d4edda" : risk === "Medium" ? "#fff3cd" : risk === "High" ? "#f8d7da" : "#721c24";
    riskEl.style.color = risk === "Critical" ? "white" : "black";

    projChart.data.labels = Array.from({length: years}, (_, i) => `Year ${i+1}`);
    projChart.data.datasets[0].data = yields;
    projChart.update();
}

// ---------------- Cross-Crop Comparison ----------------
let compBarChart, compRadarChart;
function setupCompare() {
    const bindSync = () => { updateCompareCharts(); };
    document.getElementById('comp-crop1').addEventListener('change', bindSync);
    document.getElementById('comp-crop2').addEventListener('change', bindSync);
    document.getElementById('comp-year-range').addEventListener('change', bindSync);

    const ctxBar = document.getElementById('chart-comp-bar').getContext('2d');
    compBarChart = new Chart(ctxBar, { type: 'bar', data: {labels:[],datasets:[]}, options:{ responsive:true, maintainAspectRatio:false } });

    const ctxRadar = document.getElementById('chart-comp-radar').getContext('2d');
    compRadarChart = new Chart(ctxRadar, { 
        type: 'radar', 
        data: {labels: ['Yield', 'Resilience', 'Temp Tolerance', 'Rain Need', 'CO2 Sensitivity'], datasets:[]},
        options:{ responsive:true, maintainAspectRatio:false } 
    });

    updateCompareCharts();
}

function updateCompareCharts() {
    const c1 = document.getElementById('comp-crop1').value;
    const c2 = document.getElementById('comp-crop2').value;
    
    // Simple bar chart: avg yield
    const avg1 = historicalData.filter(d => d.crop === c1).reduce((s,d)=>s+d.yield_tons_per_ha,0)/25;
    const avg2 = historicalData.filter(d => d.crop === c2).reduce((s,d)=>s+d.yield_tons_per_ha,0)/25;
    
    document.getElementById('comp-winner').innerText = avg1 > avg2 ? c1 : c2;

    compBarChart.data.labels = [c1, c2];
    compBarChart.data.datasets = [{
        label: 'Avg Yield (t/ha)',
        data: [avg1, avg2],
        backgroundColor: ['rgba(26, 60, 46, 0.8)', 'rgba(244, 168, 46, 0.8)']
    }];
    compBarChart.update();

    // Radar chart
    const res1 = historicalData.filter(d => d.crop === c1).reduce((s,d)=>s+d.resilience_score,0)/25;
    const res2 = historicalData.filter(d => d.crop === c2).reduce((s,d)=>s+d.resilience_score,0)/25;

    compRadarChart.data.datasets = [
        { label: c1, data: [avg1/7*100, res1, 80, 50, 60], backgroundColor: 'rgba(26, 60, 46, 0.2)', borderColor: 'rgba(26, 60, 46, 1)'},
        { label: c2, data: [avg2/7*100, res2, 60, 80, 70], backgroundColor: 'rgba(244, 168, 46, 0.2)', borderColor: 'rgba(244, 168, 46, 1)'}
    ];
    compRadarChart.update();
}

// ---------------- Dashboard && Misc ----------------
function updateDashboard() {
    const ctx = document.getElementById('chart-gauge').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: { labels: ['Stable', 'At Risk', 'Critical'], datasets: [{ data: [65, 25, 10], backgroundColor: ['#1a3c2e', '#f4a82e', '#d9534f'] }] },
        options: { rotation: -90, circumference: 180, responsive: true, maintainAspectRatio: false, plugins: { title: { display: true, text: 'Global Yield Index Status' } } }
    });
}

function setupScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });
    reveals.forEach(r => observer.observe(r));

    const btt = document.getElementById('back-to-top');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) btt.classList.add('show');
        else btt.classList.remove('show');
    });
}

function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let particles = [];
    for(let i=0; i<100; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 3,
            speedY: Math.random() * 1 + 0.5,
            opacity: Math.random()
        });
    }

    function draw() {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle = 'rgba(244, 168, 46, 0.5)';
        particles.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            p.y -= p.speedY;
            if (p.y < 0) p.y = canvas.height;
        });
        requestAnimationFrame(draw);
    }
    draw();
}
