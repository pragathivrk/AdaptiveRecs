import argparse

from pyspark.sql import SparkSession, Window
from pyspark.sql.functions import (
    col, desc, explode, row_number, split, sum as spark_sum, trim
)


parser = argparse.ArgumentParser(
    description="Generate top-ten recommendations for the most active user profiles."
)
parser.add_argument(
    "--max-users",
    type=int,
    default=10,
    help="Maximum number of profiles to recommend for (default: 10).",
)
args = parser.parse_args()
if args.max_users < 1:
    parser.error("--max-users must be at least 1")

spark = (
    SparkSession.builder
    .appName("PersonalizedVideoRecommendations")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Choose a reproducible dashboard cohort by profile interaction coverage.
interests = spark.read.parquet(base + "output/user_interests")
user_ids = (
    interests.groupBy("user_id")
    .agg(spark_sum("interaction_count").alias("profile_interactions"))
    .orderBy(desc("profile_interactions"), col("user_id").asc())
    .limit(args.max_users)
    .select("user_id")
)
selected_ids = [row.user_id for row in user_ids.collect()]
if not selected_ids:
    raise ValueError("No user profiles were found in output/user_interests")
print(f"Generating recommendations for {len(selected_ids)} users: {selected_ids}")

selected_interests = interests.join(user_ids, on="user_id", how="inner")

# Load video metadata and split each video's tags.
videos = spark.read.csv(
    base + "kuairand/video_features_basic_1k.csv",
    header=True,
    inferSchema=True,
)
video_tags = (
    videos.select(
        "video_id",
        explode(split(col("tag"), ",")).alias("tag"),
    )
    .withColumn("tag", trim(col("tag")))
    .filter(col("tag").isNotNull() & (col("tag") != ""))
    .dropDuplicates(["video_id", "tag"])
)

# Sum the selected user's interest scores for each tagged video.
matches = video_tags.join(
    selected_interests.select("user_id", "tag", "interest_score"),
    on="tag",
    how="inner",
)
recommendations = matches.groupBy("user_id", "video_id").agg(
    spark_sum("interest_score").alias("recommendation_score")
)

# Exclude videos each user has already watched.
interactions = spark.read.parquet(base + "processed/interactions")
watched = (
    interactions.filter(col("user_id").isin(selected_ids))
    .select("user_id", "video_id")
    .distinct()
)
recommendations = recommendations.join(
    watched,
    on=["user_id", "video_id"],
    how="left_anti",
)

# Keep each user's top ten, with an explicit rank for the dashboard.
rank_window = Window.partitionBy("user_id").orderBy(
    desc("recommendation_score"), col("video_id").asc()
)
top10 = (
    recommendations.withColumn("rank", row_number().over(rank_window))
    .filter(col("rank") <= 10)
    .select("user_id", "video_id", "recommendation_score", "rank")
)

print("Top Recommendations by User:")
top10.orderBy("user_id", "rank").show(len(selected_ids) * 10, truncate=False)

top10.write.mode("overwrite").parquet(base + "output/recommendations")

print(
    "Recommendations generated for",
    top10.select("user_id").distinct().count(),
    "users.",
)

spark.stop()
