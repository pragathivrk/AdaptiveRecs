
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    min as spark_min,
    max as spark_max,
    avg,
    count
)

spark = (
    SparkSession.builder
    .appName("EvaluationCheck")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

path = (
    "hdfs://namenode:9000/"
    "recommendation/processed/interactions"
)

df = spark.read.parquet(path)

print("\nTimestamp Range:")
df.select(
    spark_min("time_ms").alias("minimum"),
    spark_max("time_ms").alias("maximum")
).show(truncate=False)

print("\nSample Dates and Timestamps:")
df.select("date", "time_ms").show(5, truncate=False)

print("\nFeedback Statistics:")
df.select(
    count("*").alias("total_interactions"),
    avg("is_like").alias("like_rate"),
    avg("is_forward").alias("share_rate"),
    avg("is_hate").alias("negative_rate"),
    avg("long_view").alias("long_view_rate")
).show(truncate=False)

print("\nVideo Duration Range:")
df.select(
    spark_min("duration_ms").alias("minimum_duration"),
    spark_max("duration_ms").alias("maximum_duration")
).show()

spark.stop()
