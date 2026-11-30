
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, when, avg, count, max as spark_max,
    exp, lit, greatest, least
)

spark = (
    SparkSession.builder
    .appName("AdaptiveEngagementAnalytics")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Load cleaned dataset
df = spark.read.parquet(
    base + "processed/interactions"
)

# Watch completion ratio
df = df.withColumn(
    "completion_rate",
    when(
        col("duration_ms") > 0,
        least(
            col("play_time_ms") / col("duration_ms"),
            lit(1.0)
        )
    ).otherwise(0.0)
)

# Engagement score
df = df.withColumn(
    "engagement_score",
    0.40 * col("completion_rate") +
    0.20 * col("is_like") +
    0.15 * col("is_forward") +
    0.10 * col("is_comment") +
    0.15 * col("long_view") -
    0.30 * col("is_hate")
)

# Interest decay based on recency
# Assumes time_ms is a Unix timestamp in milliseconds
latest = df.agg(
    spark_max("time_ms").alias("latest")
).first()["latest"]

days_old = (
    (lit(latest) - col("time_ms")) /
    lit(86400000.0)
)

df = df.withColumn(
    "recency_weight",
    exp(-0.05 * greatest(days_old, lit(0.0)))
)

df = df.withColumn(
    "adaptive_score",
    col("engagement_score") * col("recency_weight")
)

print("Sample Engagement Scores:")
df.select(
    "user_id",
    "video_id",
    "completion_rate",
    "engagement_score",
    "recency_weight",
    "adaptive_score"
).show(10, truncate=False)

# Overall user engagement
user_engagement = df.groupBy("user_id").agg(
    count("*").alias("total_interactions"),
    avg("completion_rate").alias("avg_completion"),
    avg("engagement_score").alias("avg_engagement"),
    avg("adaptive_score").alias("avg_adaptive_score")
)

print("Top Users by Adaptive Engagement:")
user_engagement.orderBy(
    col("avg_adaptive_score").desc()
).show(10)

# Save results to Hadoop
df.select(
    "user_id",
    "video_id",
    "time_ms",
    "completion_rate",
    "engagement_score",
    "recency_weight",
    "adaptive_score"
).write.mode("overwrite").parquet(
    base + "processed/engagement_scores"
)

user_engagement.write.mode("overwrite").parquet(
    base + "output/user_engagement"
)

print("Engagement analysis completed successfully!")

spark.stop()
