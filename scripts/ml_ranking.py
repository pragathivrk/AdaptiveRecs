"""Train and score a leakage-aware Spark logistic ranking model."""
from pyspark.ml import Pipeline
from pyspark.ml.classification import LogisticRegression
from pyspark.ml.feature import VectorAssembler
from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.functions import col, explode, split, trim
from pyspark.sql.types import DoubleType
from scoring import add_engagement_features, adaptive_interest_aggregation


spark = (
    SparkSession.builder
    .appName("OfflineMLRecommendationRanker")
    .master("local[2]")
    .config("spark.driver.memory", "2g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)
base = "hdfs://namenode:9000/recommendation/"
feature_columns = ["tag_affinity", "tag_match_ratio", "mean_tag_interest", "video_popularity", "user_activity"]


def positive_label(frame):
    return F.when(
        ((col("is_like") == 1) | (col("is_forward") == 1) | (col("long_view") == 1))
        & (col("is_hate") != 1),
        F.lit(1.0),
    ).otherwise(F.lit(0.0))


videos = spark.read.csv(base + "kuairand/video_features_basic_1k.csv", header=True, inferSchema=True)
video_tags = (
    videos.select("video_id", explode(split(col("tag"), ",")).alias("tag"))
    .withColumn("tag", trim(col("tag")))
    .filter(col("tag").isNotNull() & (col("tag") != ""))
    .dropDuplicates(["video_id", "tag"])
)
train = spark.read.parquet(base + "evaluation/train")

# Use an inner chronological split: early training events form user profiles;
# later training events provide labels for fitting the ranker.
profile_cutoff = train.approxQuantile("time_ms", [0.8], 0.001)[0]
profile_events = train.filter(col("time_ms") <= F.lit(profile_cutoff))
ranker_events = train.filter(col("time_ms") > F.lit(profile_cutoff))
latest_profile_time = profile_events.agg(F.max("time_ms")).first()[0]
profile_events = add_engagement_features(profile_events, latest_profile_time)

profiles = (
    profile_events.join(video_tags, "video_id", "inner")
    .groupBy("user_id", "tag")
    .agg(adaptive_interest_aggregation())
)
user_stats = profile_events.groupBy("user_id").agg(
    F.log1p(F.count("*").cast("double")).alias("user_activity")
)
video_stats = profile_events.groupBy("video_id").agg(
    F.log1p(F.sum(positive_label(profile_events)).cast("double")).alias("video_popularity")
)


def candidate_features(pairs):
    tagged = pairs.join(video_tags, "video_id", "left").join(
        profiles, ["user_id", "tag"], "left"
    )
    per_video = tagged.groupBy("user_id", "video_id").agg(
        F.coalesce(F.sum("interest_score"), F.lit(0.0)).alias("tag_affinity"),
        F.coalesce(F.avg("interest_score"), F.lit(0.0)).alias("mean_tag_interest"),
        F.when(
            F.count("tag") > 0,
            F.sum(F.when(col("interest_score").isNotNull(), 1).otherwise(0)) / F.count("tag"),
        ).otherwise(F.lit(0.0)).alias("tag_match_ratio"),
    )
    return (
        per_video.join(video_stats, "video_id", "left")
        .join(user_stats, "user_id", "left")
        .fillna(0.0, subset=feature_columns)
    )


train_pairs = ranker_events.withColumn("label", positive_label(ranker_events)).groupBy(
    "user_id", "video_id"
).agg(F.max("label").alias("label"))
training = candidate_features(train_pairs).join(
    train_pairs.select("user_id", "video_id", "label"), ["user_id", "video_id"]
).select("user_id", "video_id", "label", *feature_columns).cache()

counts = {row["label"]: row["count"] for row in training.groupBy("label").count().collect()}
positive_count = counts.get(1.0, 0)
negative_count = counts.get(0.0, 0)
if positive_count == 0 or negative_count == 0:
    raise RuntimeError(f"Ranker training requires both labels; got positive={positive_count}, negative={negative_count}.")

# Balance the training classes using a reproducible negative downsample.
negative_fraction = min(1.0, positive_count / negative_count)
balanced = training.sampleBy("label", {0.0: negative_fraction, 1.0: 1.0}, seed=42)
assembler = VectorAssembler(inputCols=feature_columns, outputCol="features", handleInvalid="error")
classifier = LogisticRegression(
    featuresCol="features", labelCol="label", predictionCol="prediction",
    probabilityCol="probability", maxIter=50, regParam=0.01,
)
ranker = Pipeline(stages=[assembler, classifier]).fit(balanced)
ranker.write().overwrite().save(base + "models/ml_ranker")
print(
    f"ML ranker trained on {training.count()} temporally held-out training pairs "
    f"({positive_count} positive, {negative_count} negative before seeded balancing)."
)

# Build test candidate features from the complete outer training period only.
positive_candidates = spark.read.parquet(base + "evaluation/positive_candidates").select("user_id", "video_id")
negative_candidates = spark.read.parquet(base + "evaluation/negative_candidates").select("user_id", "video_id")
evaluation_pairs = positive_candidates.unionByName(negative_candidates).dropDuplicates(["user_id", "video_id"])

all_train_latest = train.agg(F.max("time_ms")).first()[0]
all_train_features = add_engagement_features(train, all_train_latest)
profiles = (
    all_train_features.join(video_tags, "video_id", "inner")
    .groupBy("user_id", "tag")
    .agg(adaptive_interest_aggregation())
)
user_stats = all_train_features.groupBy("user_id").agg(
    F.log1p(F.count("*").cast("double")).alias("user_activity")
)
video_stats = all_train_features.groupBy("video_id").agg(
    F.log1p(F.sum(positive_label(all_train_features)).cast("double")).alias("video_popularity")
)
positive_probability = F.udf(lambda vector: float(vector[1]), DoubleType())
scored = ranker.transform(candidate_features(evaluation_pairs)).select(
    "user_id", "video_id", positive_probability("probability").alias("score")
)
scored.write.mode("overwrite").parquet(base + "evaluation/ml_candidate_scores")
print(
    "ML candidate scores written for",
    scored.select("user_id").distinct().count(), "users and", scored.count(), "candidate pairs."
)
training.unpersist()
spark.stop()
