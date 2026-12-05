
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, split, explode, trim,
    avg, max as spark_max
)
from scoring import add_engagement_features, adaptive_interest_aggregation

spark = (
    SparkSession.builder
    .appName("RecommendationModelComparison")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Load TRAINING data only
train = spark.read.parquet(
    base + "evaluation/train"
)

# Load video metadata
videos = spark.read.csv(
    base + "kuairand/video_features_basic_1k.csv",
    header=True,
    inferSchema=True
)

# Prepare video tags
tags = videos.select(
    "video_id",
    explode(split(col("tag"), ",")).alias("tag")
).withColumn(
    "tag", trim(col("tag"))
).filter(
    (col("tag") != "") &
    col("tag").isNotNull()
).dropDuplicates(["video_id", "tag"])

# Find latest training timestamp
latest = train.agg(
    spark_max("time_ms")
).first()[0]
train = add_engagement_features(train, latest)

# Join interactions with video tags
joined = train.select(
    "user_id", "video_id",
    "engagement_score", "recency_weight"
).join(
    tags, "video_id", "inner"
)

# Traditional model
traditional = joined.groupBy(
    "user_id", "tag"
).agg(
    avg("engagement_score").alias("interest_score")
)

# Adaptive model
adaptive = joined.groupBy(
    "user_id", "tag"
).agg(
    adaptive_interest_aggregation()
)

# Save both models
traditional.write.mode("overwrite").parquet(
    base + "models/traditional"
)

adaptive.write.mode("overwrite").parquet(
    base + "models/adaptive"
)

print("Traditional Model Sample:")
traditional.show(5)

print("Adaptive Model Sample:")
adaptive.show(5)

print("Both models created successfully!")

spark.stop()
