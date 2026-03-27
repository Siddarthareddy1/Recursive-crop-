// Global Chart Instances
window.appCharts = {};

const chartColors = {
    "Rice": "rgba(26, 60, 46, 0.8)",    // deep-forest-green
    "Wheat": "rgba(244, 168, 46, 0.8)",  // gold
    "Maize": "rgba(102, 187, 106, 0.8)", // light green
    "Soybean": "rgba(239, 83, 80, 0.8)"  // redish
};

function initCharts() {
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.color = "#1a3c2e";

    // 1. Yield Trend (Line Chart)
    const ctxTrend = document.getElementById('chart-yield-trend').getContext('2d');
    window.appCharts.trend = new Chart(ctxTrend, {
        type: 'line',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'Yield Trend per Crop' } },
            scales: { y: { title: { display: true, text: 'Yield (t/ha)' } } }
        }
    });

    // 2. Rainfall vs Yield (Bar Chart)
    const ctxRain = document.getElementById('chart-rain-yield').getContext('2d');
    window.appCharts.rain = new Chart(ctxRain, {
        type: 'bar',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'Avg Yield vs Rainfall Pattern' } },
            scales: {
                y: { type: 'linear', display: true, position: 'left', title: {display: true, text: 'Yield (t/ha)'} },
                y1: { type: 'linear', display: true, position: 'right', title: {display: true, text: 'Rainfall (mm)'}, grid: {drawOnChartArea: false} }
            }
        }
    });

    // 3. Temperature vs Yield (Area Chart)
    const ctxTemp = document.getElementById('chart-temp-yield').getContext('2d');
    window.appCharts.temp = new Chart(ctxTemp, {
        type: 'line',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'Temperature Correlation (Area)' }, filler: { propagate: false } },
            scales: { y: { title: { display: true, text: 'Temp (°C)' } } }
        }
    });

    // 4. Yield Share (Donut Chart)
    const ctxDonut = document.getElementById('chart-donut-yield').getContext('2d');
    window.appCharts.donut = new Chart(ctxDonut, {
        type: 'doughnut',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'Average Yield Share' } }
        }
    });

    // 5. CO2 vs Yield (Scatter Plot)
    const ctxScatter = document.getElementById('chart-scatter-co2').getContext('2d');
    window.appCharts.scatter = new Chart(ctxScatter, {
        type: 'scatter',
        data: { datasets: [] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { title: { display: true, text: 'CO₂ vs Yield' } },
            scales: {
                x: { title: { display: true, text: 'CO₂ (ppm)' } },
                y: { title: { display: true, text: 'Yield (t/ha)' } }
            }
        }
    });
}

function updateCharts(filteredData, selectedYears, selectedCrops) {
    if (!window.appCharts.trend) return;

    // Prepare data
    const labels = Array.from({length: selectedYears[1] - selectedYears[0] + 1}, (_, i) => selectedYears[0] + i);
    
    // 1. Line Chart
    window.appCharts.trend.data.labels = labels;
    window.appCharts.trend.data.datasets = selectedCrops.map(crop => {
        return {
            label: crop,
            data: labels.map(y => {
                const row = filteredData.find(d => d.year === y && d.crop === crop);
                return row ? row.yield_tons_per_ha : null;
            }),
            borderColor: chartColors[crop],
            tension: 0.3,
            fill: false
        };
    });
    window.appCharts.trend.update();

    // 2. Bar Chart (Average Yield and Rainfall per Year)
    window.appCharts.rain.data.labels = labels;
    window.appCharts.rain.data.datasets = [
        {
            label: 'Avg Yield',
            type: 'bar',
            yAxisID: 'y',
            backgroundColor: 'rgba(244, 168, 46, 0.7)',
            data: labels.map(y => {
                const rows = filteredData.filter(d => d.year === y);
                if (!rows.length) return 0;
                return rows.reduce((s, d) => s + d.yield_tons_per_ha, 0) / rows.length;
            })
        },
        {
            label: 'Avg Rainfall',
            type: 'line',
            yAxisID: 'y1',
            borderColor: 'rgba(54, 162, 235, 0.8)',
            data: labels.map(y => {
                const rows = filteredData.filter(d => d.year === y);
                if (!rows.length) return 0;
                return rows.reduce((s, d) => s + d.rainfall_mm, 0) / rows.length;
            })
        }
    ];
    window.appCharts.rain.update();

    // 3. Area Chart
    window.appCharts.temp.data.labels = labels;
    window.appCharts.temp.data.datasets = selectedCrops.map(crop => ({
        label: `${crop} Temp Exposure`,
        data: labels.map(y => {
            const row = filteredData.find(d => d.year === y && d.crop === crop);
            return row ? row.temperature_c : null;
        }),
        borderColor: chartColors[crop],
        backgroundColor: chartColors[crop].replace('0.8', '0.2'),
        fill: true,
        tension: 0.4
    }));
    window.appCharts.temp.update();

    // 4. Donut Chart
    const yieldTotals = selectedCrops.map(crop => {
        const rows = filteredData.filter(d => d.crop === crop);
        return rows.reduce((s, d) => s + d.yield_tons_per_ha, 0);
    });
    window.appCharts.donut.data.labels = selectedCrops;
    window.appCharts.donut.data.datasets = [{
        data: yieldTotals,
        backgroundColor: selectedCrops.map(c => chartColors[c])
    }];
    window.appCharts.donut.update();

    // 5. Scatter Plot
    window.appCharts.scatter.data.datasets = selectedCrops.map(crop => ({
        label: crop,
        data: filteredData.filter(d => d.crop === crop).map(d => ({
            x: d.co2_ppm,
            y: d.yield_tons_per_ha
        })),
        backgroundColor: chartColors[crop]
    }));
    window.appCharts.scatter.update();

    // 6. Heatmap View
    renderHeatmap(filteredData, selectedYears, selectedCrops);
}

function renderHeatmap(data, selectedYears, crops) {
    const container = document.getElementById('heatmapGrid');
    if (!container) return;

    const yrs = Array.from({length: selectedYears[1] - selectedYears[0] + 1}, (_, i) => selectedYears[0] + i);
    container.style.gridTemplateColumns = `auto repeat(${yrs.length}, 1fr)`;
    container.innerHTML = '<div></div>' + yrs.map(y => `<div>${y}</div>`).join('');

    crops.forEach(crop => {
        container.innerHTML += `<div style="font-weight:bold; align-self:center;">${crop}</div>`;
        yrs.forEach(y => {
            const row = data.find(d => d.year === y && d.crop === crop);
            let color = '#eee', text = '';
            if (row) {
                // simple color mapping based on yield 2.0 - 7.0
                const intensity = Math.min(1, Math.max(0, (row.yield_tons_per_ha - 2) / 5));
                const r = Math.round(250 - intensity * 200);
                const g = Math.round(200 + intensity * 50);
                const b = Math.round(200 - intensity * 150);
                color = `rgb(${r},${g},${b})`;
                text = row.yield_tons_per_ha.toFixed(1);
            }
            container.innerHTML += `<div class="heatmap-cell" style="background:${color}" title="${crop} ${y}: ${text} t/ha">${text}</div>`;
        });
    });
}
