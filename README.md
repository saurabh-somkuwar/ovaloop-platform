# OvaLoop — Women's Reproductive Health Platform & Multi-Cloud Lakehouse

**OvaLoop** is an end-to-end reproductive health platform built for women in India (general wellness, PCOS/irregular cycles, pain/PMS, and fertility/ovulation), paired with a **multi-cloud Data Engineering Lakehouse** (**AWS S3 / GCP GCS -> Databricks Auto Loader -> Unity Catalog Delta Lake -> PySpark & dbt SQL**) powering a structured **30-Minute 1-Page OB/GYN OPD Brief**.

## Architecture Overview

    [Expo React Native / Web App]   [Flo / Clue / Maya CSV]   [Diagnostic Lab Markers]
                  |                           |                          |
                  +---------------------------+--------------------------+
                                              |
                            AWS S3 (s3://)  &  GCP GCS (gs://)
                                              |
                        Databricks Auto Loader (cloudFiles, availableNow)
                                              |
                         Unity Catalog Bronze (raw_daily_logs, Delta)
                                              |
                      PySpark MERGE + dbt SQL (stg_daily_logs, Silver)
                                              |
                      Gold OPD Mart (mart_opd_30min_brief, Delta Lake)
                                              |
                  Next.js OB/GYN Advisor Portal (30-Min Consult Brief)

## Quick Start

### Mobile App (Expo Web)
    pnpm install
    cd apps/mobile
    npx expo start --web --clear

### Generate Excel Findings Workbook
    pip install openpyxl
    python data-platform/analytics/generate_findings_excel.py