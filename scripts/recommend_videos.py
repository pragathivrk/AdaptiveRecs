
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, split, explode, trim, sum as spark_sum,
    row_number, desc
)
from pyspark.sql.window import Window

spark = (
    SparkSession.builder
    .appName("PersonalizedVideoRecommendations")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Select a user
user_id = 186

# Load user interest scores
interests = spark.read.parquet(
    base + "output/user_interests"
).filter(col("user_id") == user_id)

# Load video metadata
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
    (col("tag").isNotNull()) &
    (col("tag") != "")
).dropDuplicates(["video_id", "tag"])

# Match videos with user's preferred tags
matches = video_tags.join(
    interests.select("tag", "interest_score"),
    on="tag",
    how="inner"
)

# Calculate recommendation scores
recommendations = matches.groupBy(
    "video_id"
).agg(
    spark_sum("interest_score").alias("recommendation_score")
)

# Remove videos already watched
interactions = spark.read.parquet(
    base + "processed/interactions"
)

watched = interactions.filter(
    col("user_id") == user_id
).select("video_id").distinct()

recommendations = recommendations.join(
    watched,
    on="video_id",
    how="left_anti"
)

# Get Top 10 videos
top10 = recommendations.orderBy(
    desc("recommendation_score"),
    col("video_id")
).limit(10)

print(f"\nTop 10 Recommendations for User {user_id}:")
top10.show(truncate=False)

# Save recommendations to Hadoop
top10.write.mode("overwrite").parquet(
    base + f"output/recommendations_user_{user_id}"
)

print("Recommendations generated successfully!")

spark.stop()
