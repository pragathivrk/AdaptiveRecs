
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, count, avg, desc
)

spark = (
    SparkSession.builder
    .appName("UserBehaviorAnalytics")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

path = "hdfs://namenode:9000/recommendation/processed/interactions"

df = spark.read.parquet(path)

print("Available Columns:")
print(df.columns)

# 1. Most active users
print("\nTop 10 Most Active Users:")
df.groupBy("user_id") \
    .agg(count("*").alias("interactions")) \
    .orderBy(desc("interactions")) \
    .show(10)

# 2. Most popular videos
print("\nTop 10 Most Popular Videos:")
df.groupBy("video_id") \
    .agg(count("*").alias("views")) \
    .orderBy(desc("views")) \
    .show(10)

# 3. Average watch time
if "play_time_ms" in df.columns:
    print("\nAverage Watch Time:")
    df.select(
        avg("play_time_ms").alias("avg_watch_time_ms")
    ).show()

# 4. Like analysis
if "is_like" in df.columns:
    print("\nLike Distribution:")
    df.groupBy("is_like").count().show()

# 5. Save user activity results
activity = df.groupBy("user_id").agg(
    count("*").alias("total_interactions")
)

activity.write.mode("overwrite").parquet(
    "hdfs://namenode:9000/recommendation/output/user_activity"
)

print("Behavior Analytics Completed!")

spark.stop()
