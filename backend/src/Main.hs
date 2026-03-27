module Main where

import Network.Wai.Handler.Warp (run)
import Network.Wai.Middleware.Cors (simpleCors)
import Servant
import API

main :: IO ()
main = do
    putStrLn "Starting Capstone Backend on port 8080..."
    run 8080 (simpleCors (serve api server))
