{{ config(materialized='table', file_format='delta') }}
WITH base AS (
    SELECT * FROM {{ ref('stg_daily_logs') }}
    WHERE log_date >= DATE_SUB(CURRENT_DATE(), 90)
),
agg AS (
    SELECT
        user_id,
        COUNT(*) AS logged_days_90d,
        ROUND(AVG(energy_level), 2) AS avg_energy_score,
        ROUND(AVG(bbt_celsius), 2) AS avg_bbt_celsius,
        SUM(CASE WHEN flow_intensity IN ('light', 'medium', 'heavy') THEN 1 ELSE 0 END) AS bleeding_days,
        SUM(CASE WHEN flow_intensity = 'heavy' THEN 1 ELSE 0 END) AS heavy_flow_days,
        COUNT(DISTINCT _source_cloud) AS cloud_sources_count,
        MAX(log_date) AS last_logged_date
    FROM base
    GROUP BY user_id
)
SELECT
    user_id, logged_days_90d, avg_energy_score, avg_bbt_celsius, bleeding_days,
    heavy_flow_days, cloud_sources_count, last_logged_date,
    CASE
        WHEN heavy_flow_days >= 3 THEN 'Worth an OB/GYN Check'
        WHEN avg_energy_score <= 2.5 THEN 'Watch & Track'
        ELSE 'Steady Rhythm'
    END AS triage_status
FROM agg