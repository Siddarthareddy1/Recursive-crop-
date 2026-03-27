{-# LANGUAGE DataKinds #-}
{-# LANGUAGE TypeOperators #-}
{-# LANGUAGE DeriveGeneric #-}
{-# LANGUAGE OverloadedStrings #-}

module API where

import Servant
import Data.Aeson
import GHC.Generics
import Analytics
import Historical

type CropAPI = 
       "api" :> "historical" :> QueryParam "crop" String :> QueryParam "from" Int :> QueryParam "to" Int :> Get '[JSON] [CropData]
  :<|> "api" :> "projection" :> ReqBody '[JSON] ProjRequest :> Post '[JSON] ProjResponse
  :<|> "api" :> "live-projection" :> QueryParam "region" String :> QueryParam "crop" String :> Get '[JSON] LiveResponse
  :<|> "api" :> "compare" :> QueryParam "crops" String :> QueryParam "from" Int :> QueryParam "to" Int :> Get '[JSON] CompareResponse
  :<|> "api" :> "summary" :> Get '[JSON] SummaryResponse

data ProjRequest = ProjRequest
    { reqCrop :: String
    , reqYears :: Int
    , reqTempChange :: Float
    , reqStress :: String
    } deriving (Show, Generic)
    
instance FromJSON ProjRequest where
    parseJSON = withObject "ProjRequest" $ \v -> ProjRequest
        <$> v .: "crop"
        <*> v .: "years"
        <*> v .: "tempChange"
        <*> v .: "stress"

data ProjResponse = ProjResponse
    { yieldCurve :: [Float]
    , finalResilience :: Float
    } deriving (Show, Generic)
instance ToJSON ProjResponse

data LiveResponse = LiveResponse { liveStatus :: String } deriving (Show, Generic)
instance ToJSON LiveResponse

data CompareResponse = CompareResponse { compMessage :: String } deriving (Show, Generic)
instance ToJSON CompareResponse

data SummaryResponse = SummaryResponse { summaryOk :: Bool } deriving (Show, Generic)
instance ToJSON SummaryResponse

server :: Server CropAPI
server = handleHistorical :<|> handleProjection :<|> handleLive :<|> handleCompare :<|> handleSummary
  where
    handleHistorical mCrop mFrom mTo = return $ 
        let allData = getHistoricalData
            c = case mCrop of Just x -> x; Nothing -> ""
            f = case mFrom of Just x -> x; Nothing -> 2000
            t = case mTo of Just x -> x; Nothing -> 2024
        in filter (\d -> Historical.crop d == c && year d >= f && year d <= t) allData

    handleProjection req = return $
        let baseTemp = 25.0
            tempOffset = reqTempChange req
            currTemp = baseTemp + tempOffset
            yields = recursiveYieldProjection (reqCrop req) (reqYears req) currTemp 1000 400
            res = recursiveResilienceScore yields 80.0
        in ProjResponse yields res

    handleLive _ _ = return $ LiveResponse "Live projection placeholder"
    handleCompare _ _ _ = return $ CompareResponse "Compare OK"
    handleSummary = return $ SummaryResponse True

api :: Proxy CropAPI
api = Proxy
