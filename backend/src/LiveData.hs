module LiveData where

-- Utility functions for handling live data transformations if needed.
-- Open-Meteo fetching happens mostly on the frontend, but this represents
-- placeholder logic for backend streaming capabilities in Haskell.

mockLiveStream :: [String] -> [String]
mockLiveStream [] = []
mockLiveStream (x:xs) = ("Processed: " ++ x) : mockLiveStream xs
