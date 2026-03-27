const crops = ["Rice", "Wheat", "Maize", "Soybean"];

const cropProfiles = {
    "Rice": { baseYield: 3.5, yieldGrowth: 0.05, tempBase: 25, rainBase: 1200, resBase: 80 },
    "Wheat": { baseYield: 2.8, yieldGrowth: 0.04, tempBase: 15, rainBase: 500, resBase: 70 },
    "Maize": { baseYield: 4.2, yieldGrowth: 0.08, tempBase: 22, rainBase: 800, resBase: 75 },
    "Soybean": { baseYield: 2.1, yieldGrowth: 0.03, tempBase: 26, rainBase: 900, resBase: 65 }
};

const historicalData = [];

for (let year = 2000; year <= 2024; year++) {
    const co2 = 370 + ((year - 2000) * 2.16);
    
    crops.forEach((crop, i) => {
        const profile = cropProfiles[crop];
        // Deterministic pseudo-random variation using Math.sin
        const noise = Math.sin(year * Math.PI * (i + 1.5)) * Math.cos(year * (i + 0.3));
        
        const yield_tons_per_ha = profile.baseYield + ((year - 2000) * profile.yieldGrowth) + (noise * 0.3);
        const temperature_c = profile.tempBase + ((year - 2000) * 0.04) + (noise * 1.5);
        const rainfall_mm = profile.rainBase + (noise * 150) + ((year - 2000) * 2);
        const resilience_score = Math.max(0, Math.min(100, profile.resBase - ((year - 2000) * 0.2) + (noise * 4)));

        historicalData.push({
            year,
            crop,
            yield_tons_per_ha: parseFloat(yield_tons_per_ha.toFixed(2)),
            temperature_c: parseFloat(temperature_c.toFixed(2)),
            rainfall_mm: parseFloat(rainfall_mm.toFixed(2)),
            co2_ppm: parseFloat(co2.toFixed(2)),
            resilience_score: parseFloat(resilience_score.toFixed(2))
        });
    });
}
