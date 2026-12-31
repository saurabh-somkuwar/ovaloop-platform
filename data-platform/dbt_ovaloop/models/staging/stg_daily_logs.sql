{{ config(materialized='view') }}
WITH ranked AS (
    SELECT
        user_id,
        CAST(log_date AS DATE) AS log_date,
        LOWER(COALESCE(flow_intensity, 'none')) AS flow_intensity,
        CAST(energy_level AS INT) AS energy_level,
        CASE WHEN bbt_celsius BETWEEN 35.0 AND 39.0 THEN CAST(bbt_celsius AS DOUBLE) ELSE NULL END AS bbt_celsius,
        symptoms,
        _source_cloud,
        _ingested_at,
        ROW_NUMBER() OVER (PARTITION BY user_id, CAST(log_date AS DATE) ORDER BY _ingested_at DESC) AS rn
    FROM {{ source('bronze', 'raw_daily_logs') }}
)
SELECT user_id, log_date, flow_intensity, energy_level, bbt_celsius, symptoms, _source_cloud, _ingested_at
FROM ranked
WHERE rn = 1