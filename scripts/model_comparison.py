
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, lit, when, least, greatest, exp,
    split, explode, trim,
    sum as spark_sum, max as spark_max
)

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

# Calculate completion rate
train = train.withColumn(
    "completion_rate",
    when(
        col("duration_ms") > 0,
        least(
            greatest(
                col("play_time_ms") /
                col("duration_ms"),
                lit(0.0)
            ),
            lit(1.0)
        )
    ).otherwise(0.0)
)

# Engagement score
train = train.withColumn(
    "engagement_score",
    0.40 * col("completion_rate") +
    0.20 * col("is_like") +
    0.15 * col("is_forward") +
    0.10 * col("is_comment") +
    0.15 * col("long_view") -
    0.30 * col("is_hate")
)

# Find latest training timestamp
latest = train.agg(
    spark_max("time_ms")
).first()[0]

# Apply exponential interest decay
train = train.withColumn(
    "days_old",
    greatest(
        (lit(latest) - col("time_ms")) /
        lit(86400000.0),
        lit(0.0)
    )
)

train = train.withColumn(
    "recency_weight",
    exp(-0.05 * col("days_old"))
)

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
    (
        spark_sum("engagement_score") /
        spark_sum(lit(1.0))
    ).alias("interest_score")
)

# Adaptive model
adaptive = joined.groupBy(
    "user_id", "tag"
).agg(
    (
        spark_sum(
            col("engagement_score") *
            col("recency_weight")
        ) /
        spark_sum("recency_weight")
    ).alias("interest_score")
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
