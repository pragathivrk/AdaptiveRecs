
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, split, explode, trim, count, desc
)
from scoring import adaptive_interest_aggregation

spark = (
    SparkSession.builder
    .appName("AdaptiveRecommendation")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Load engagement scores
engagement = spark.read.parquet(
    base + "processed/engagement_scores"
)

# Load video features
videos = spark.read.csv(
    base + "kuairand/video_features_basic_1k.csv",
    header=True,
    inferSchema=True
)

# Split multiple tags
video_tags = videos.select(
    "video_id",
    explode(split(col("tag"), ",")).alias("tag")
).withColumn(
    "tag", trim(col("tag"))
).filter(
    col("tag").isNotNull() &
    (col("tag") != "")
).dropDuplicates(["video_id", "tag"])

# Join user engagement with video tags
user_tags = engagement.join(
    video_tags,
    on="video_id",
    how="inner"
)

# Calculate user interest scores
interests = user_tags.groupBy(
    "user_id", "tag"
).agg(
    adaptive_interest_aggregation(),
    count("*").alias("interaction_count")
)

print("Top User Interests:")
interests.orderBy(
    desc("interest_score")
).show(20)

# Save user interests in HDFS
interests.write.mode("overwrite").parquet(
    base + "output/user_interests"
)

print("Adaptive Interest Tracking Completed!")

spark.stop()

