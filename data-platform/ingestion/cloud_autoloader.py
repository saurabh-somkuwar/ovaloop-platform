"""
OvaLoop Multi-Cloud Ingestion Pipeline (AWS S3 / GCP GCS -> Databricks Unity Catalog Bronze Delta)
"""
import argparse
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

CLOUD_URIS = {
    "aws": "s3://ovaloop-raw-landing/daily_logs/",
    "gcp": "gs://ovaloop-raw-landing/daily_logs/",
}

def ingest_to_bronze(spark, cloud, source_format="json", catalog="ovaloop_prod", schema="bronze", table="raw_daily_logs"):
    if cloud not in CLOUD_URIS:
        raise ValueError(f"Unsupported cloud '{cloud}'. Choose from: {list(CLOUD_URIS.keys())}")
    source_path = CLOUD_URIS[cloud]
    checkpoint_path = f"/Volumes/{catalog}/{schema}/_checkpoints/{cloud}_{table}"
    schema_location = f"/Volumes/{catalog}/{schema}/_schemas/{cloud}_{table}"
    target_table = f"{catalog}.{schema}.{table}"

    df = (
        spark.readStream.format("cloudFiles")
        .option("cloudFiles.format", source_format)
        .option("cloudFiles.inferColumnTypes", "true")
        .option("cloudFiles.schemaEvolutionMode", "rescue")
        .option("cloudFiles.schemaLocation", schema_location)
        .load(source_path)
        .withColumn("_source_cloud", F.lit(cloud))
        .withColumn("_source_file", F.col("_metadata.file_path"))
        .withColumn("_ingested_at", F.current_timestamp())
    )
    query = (
        df.writeStream.format("delta")
        .option("checkpointLocation", checkpoint_path)
        .option("mergeSchema", "true")
        .trigger(availableNow=True)
        .toTable(target_table)
    )
    query.awaitTermination()
    print(f"[OK] Incremental Auto Loader run complete: {source_path} -> {target_table}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cloud", choices=["aws", "gcp"], default="aws")
    parser.add_argument("--format", choices=["json", "csv", "parquet"], default="json")
    parser.add_argument("--catalog", default="ovaloop_prod")
    args = parser.parse_args()
    spark_session = SparkSession.builder.appName(f"OvaLoop_AutoLoader_{args.cloud}").getOrCreate()
    ingest_to_bronze(spark_session, cloud=args.cloud, source_format=args.format, catalog=args.catalog)