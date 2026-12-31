"""
OvaLoop Medallion Transformation Pipeline (Bronze -> Silver Delta MERGE -> Gold OPD Brief Mart)
"""
from delta.tables import DeltaTable
from pyspark.sql import SparkSession, Window
from pyspark.sql import functions as F

def build_silver_logs(spark, catalog="ovaloop_prod"):
    bronze_table = f"{catalog}.bronze.raw_daily_logs"
    silver_table = f"{catalog}.silver.daily_logs_clean"
    dedup_window = Window.partitionBy("user_id", "log_date").orderBy(F.col("_ingested_at").desc())

    silver_df = (
        spark.table(bronze_table)
        .withColumn("log_date", F.to_date("log_date"))
        .withColumn("flow_intensity", F.lower(F.coalesce(F.col("flow_intensity"), F.lit("none"))))
        .withColumn("bbt_celsius", F.when(F.col("bbt_celsius").between(35.0, 39.0), F.col("bbt_celsius")))
        .withColumn("energy_level", F.coalesce(F.col("energy_level").cast("int"), F.lit(3)))
        .withColumn("rn", F.row_number().over(dedup_window))
        .filter(F.col("rn") == 1)
        .drop("rn")
        .withColumn("_processed_at", F.current_timestamp())
    )
    if spark.catalog.tableExists(silver_table):
        dt = DeltaTable.forName(spark, silver_table)
        dt.alias("tgt").merge(
            silver_df.alias("src"), "tgt.user_id = src.user_id AND tgt.log_date = src.log_date"
        ).whenMatchedUpdateAll().whenNotMatchedInsertAll().execute()
    else:
        silver_df.write.format("delta").mode("overwrite").saveAsTable(silver_table)
    print(f"[OK] Silver Delta table updated: {silver_table}")

def build_gold_opd_briefs(spark, catalog="ovaloop_prod"):
    silver_table = f"{catalog}.silver.daily_logs_clean"
    gold_table = f"{catalog}.gold.opd_30min_briefs"
    gold_df = (
        spark.table(silver_table)
        .groupBy("user_id")
        .agg(
            F.count("*").alias("logged_days_90d"),
            F.round(F.avg("energy_level"), 2).alias("avg_energy_score"),
            F.round(F.avg("bbt_celsius"), 2).alias("avg_bbt_celsius"),
            F.sum(F.when(F.col("flow_intensity").isin("light", "medium", "heavy"), 1).otherwise(0)).alias("bleeding_days"),
            F.sum(F.when(F.col("flow_intensity") == "heavy", 1).otherwise(0)).alias("heavy_flow_days"),
            F.max("log_date").alias("last_logged_date"),
        )
        .withColumn(
            "triage_status",
            F.when(F.col("heavy_flow_days") >= 3, F.lit("Worth an OB/GYN Check"))
            .when(F.col("avg_energy_score") <= 2.5, F.lit("Watch & Track"))
            .otherwise(F.lit("Steady Rhythm")),
        )
        .withColumn("_gold_updated_at", F.current_timestamp())
    )
    gold_df.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(gold_table)
    print(f"[OK] Gold OPD Brief Mart updated: {gold_table}")

if __name__ == "__main__":
    spark_session = SparkSession.builder.appName("OvaLoop_Medallion_Transforms").getOrCreate()
    build_silver_logs(spark_session)
    build_gold_opd_briefs(spark_session)