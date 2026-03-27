{-# LANGUAGE DeriveGeneric #-}
{-# LANGUAGE OverloadedStrings #-}

module Historical (CropData(..), getHistoricalData) where

import GHC.Generics
import Data.Aeson

data CropData = CropData
    { year :: Int
    , crop :: String
    , yield_tons_per_ha :: Float
    , temperature_c :: Float
    , rainfall_mm :: Float
    , co2_ppm :: Float
    , resilience_score :: Float
    } deriving (Show, Generic)

instance ToJSON CropData

-- Generates realistic deterministic data using recursion (no loops) matching frontend
getHistoricalData :: [CropData]
getHistoricalData = generateData 2000 ["Rice", "Wheat", "Maize", "Soybean"]

generateData :: Int -> [String] -> [CropData]
generateData y _ | y > 2024 = []
generateData y [] = generateData (y + 1) ["Rice", "Wheat", "Maize", "Soybean"]
generateData y (c:cs) = 
    let co2 = 370 + (fromIntegral (y - 2000) * 2.16)
        noise = sin (fromIntegral y * pi * 1.5) * cos (fromIntegral y * 0.3)
        (baseY, gY, tempB, rainB, resB) = case c of
            "Rice" -> (3.5, 0.05, 25, 1200, 80)
            "Wheat" -> (2.8, 0.04, 15, 500, 70)
            "Maize" -> (4.2, 0.08, 22, 800, 75)
            "Soybean" -> (2.1, 0.03, 26, 900, 65)
            _ -> (0,0,0,0,0)
        yield = baseY + (fromIntegral (y - 2000) * gY) + (noise * 0.3)
        temp = tempB + (fromIntegral (y - 2000) * 0.04) + (noise * 1.5)
        rain = rainB + (noise * 150) + (fromIntegral (y - 2000) * 2)
        resRaw = resB - (fromIntegral (y - 2000) * 0.2) + (noise * 4)
        res = max 0 (min 100 resRaw)
    in CropData y c yield temp rain co2 res : generateData y cs
