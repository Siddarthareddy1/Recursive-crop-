module Analytics where

-- | Projects future yields recursively without loops
recursiveYieldProjection :: String -> Int -> Float -> Float -> Float -> [Float]
recursiveYieldProjection _ 0 _ _ _ = []
recursiveYieldProjection crop years temp rain co2 =
    let (baseTemp, baseRain) = case crop of
            "Rice" -> (25.0, 1200.0)
            "Wheat" -> (15.0, 500.0)
            "Maize" -> (22.0, 800.0)
            "Soybean" -> (26.0, 900.0)
            _ -> (20.0, 1000.0)
        
        tempDiff = temp - baseTemp
        rainDiff = (rain - baseRain) / baseRain
        
        -- Calculate current yield with simple climatic model
        yield = 5.0 - (abs tempDiff * 0.1) + (rainDiff * 0.5) + ((co2 - 400) * 0.001)
        current = max 0 yield
        
    in current : recursiveYieldProjection crop (years - 1) (temp + 0.05) rain (co2 + 2.0)

-- | Calculates resilience score recursively based on yield variance
recursiveResilienceScore :: [Float] -> Float -> Float
recursiveResilienceScore [] base = base
recursiveResilienceScore (x:xs) base =
    let penalty = if x < 2.0 then 5.0 else if x > 5.0 then -1.0 else 0.0
    in recursiveResilienceScore xs (max 0 (min 100 (base - penalty)))

-- | Calculates moving average recursively
recursiveMovingAverage :: [Float] -> Int -> [Float]
recursiveMovingAverage [] _ = []
recursiveMovingAverage lst window =
    if length lst < window
    then []
    else (sum (take window lst) / fromIntegral window) : recursiveMovingAverage (tail lst) window

-- | Calculates trend slope recursively (simplified difference method)
recursiveTrendSlope :: [Float] -> Float
recursiveTrendSlope [] = 0
recursiveTrendSlope [_] = 0
recursiveTrendSlope (x:y:xs) = 
    let diff = y - x 
        restSlope = recursiveTrendSlope (y:xs)
    in (diff + restSlope) / 2

-- | Calculates weighted average recursively
recursiveWeightedAverage :: [Float] -> [Float] -> Float
recursiveWeightedAverage values weights =
    let recSum :: [Float] -> [Float] -> Float
        recSum [] _ = 0
        recSum _ [] = 0
        recSum (v:vs) (w:ws) = (v * w) + recSum vs ws
        
        totalWeight = sum weights
    in if totalWeight == 0 then 0 else recSum values weights / totalWeight
