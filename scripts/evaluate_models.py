
from pyspark.sql import SparkSession, Window
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("RecommendationEvaluation")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

train = spark.read.parquet(base + "evaluation/train")
test = spark.read.parquet(base + "evaluation/test")

traditional = spark.read.parquet(
    base + "models/traditional"
)
adaptive = spark.read.parquet(
    base + "models/adaptive"
)

# Select users with positive test interactions
positive = test.filter(
    (
        (F.col("is_like") == 1) |
        (F.col("is_forward") == 1) |
        (F.col("long_view") == 1)
    ) &
    (F.col("is_hate") != 1)
).select("user_id", "video_id").distinct()

# Choose 50 users for initial evaluation
users = positive.select("user_id").distinct() \
    .orderBy("user_id").limit(50)

positive = positive.join(users, "user_id")

# Candidate pool: future interacted videos
candidates = test.select("video_id").distinct() \
    .orderBy("video_id").limit(1000)

# Load video tags
videos = spark.read.csv(
    base + "kuairand/video_features_basic_1k.csv",
    header=True,
    inferSchema=True
)

tags = videos.select(
    "video_id",
    F.explode(F.split("tag", ",")).alias("tag")
).withColumn(
    "tag", F.trim("tag")
).filter(
    F.col("tag").isNotNull() &
    (F.col("tag") != "")
).dropDuplicates(["video_id", "tag"])

candidate_tags = candidates.join(tags, "video_id")

# Remove previously watched videos
watched = train.select(
    "user_id", "video_id"
).distinct()

def evaluate(model, name):
    # Match candidate video tags to user interests
    scores = model.join(
        candidate_tags, "tag"
    ).groupBy(
        "user_id", "video_id"
    ).agg(
        F.sum("interest_score").alias("score")
    )

    scores = scores.join(
        watched, ["user_id", "video_id"], "left_anti"
    ).join(users, "user_id")

    window = Window.partitionBy("user_id") \
        .orderBy(F.desc("score"), F.asc("video_id"))

    top10 = scores.withColumn(
        "rank", F.row_number().over(window)
    ).filter(F.col("rank") <= 10)

    # Identify relevant recommendations
    results = top10.join(
        positive.withColumn("relevant", F.lit(1)),
        ["user_id", "video_id"], "left"
    ).fillna({"relevant": 0})

    # Precision@10
    precision = results.groupBy("user_id").agg(
        (F.sum("relevant") / F.lit(10.0))
        .alias("precision")
    )

    # NDCG@10
    results = results.withColumn(
        "dcg",
        F.col("relevant") /
        F.log2(F.col("rank") + 1)
    )

    dcg = results.groupBy("user_id").agg(
        F.sum("dcg").alias("dcg")
    )

    # Relevant items available in the candidate pool
    eligible = positive.join(
        candidates, "video_id"
    ).join(
        watched, ["user_id", "video_id"], "left_anti"
    ).groupBy("user_id").agg(
        F.count("*").alias("relevant_count")
    )

    metrics = precision.join(dcg, "user_id") \
        .join(eligible, "user_id", "left") \
        .fillna({"relevant_count": 0})

    metrics = metrics.withColumn(
        "recall",
        F.when(
            F.col("relevant_count") > 0,
            F.col("precision") * 10 /
            F.col("relevant_count")
        ).otherwise(0.0)
    )

    # Ideal DCG for up to 10 relevant items
    ideal = spark.range(1, 11).select(
        F.col("id").alias("position"),
        (1 / F.log2(F.col("id") + 1)).alias("gain")
    )

    metrics = metrics.crossJoin(ideal).withColumn(
        "ideal_gain",
        F.when(
            F.col("position") <= F.col("relevant_count"),
            F.col("gain")
        ).otherwise(0.0)
    ).groupBy(
        "user_id", "precision", "recall",
        "dcg", "relevant_count"
    ).agg(
        F.sum("ideal_gain").alias("idcg")
    )

    metrics = metrics.withColumn(
        "ndcg",
        F.when(
            F.col("idcg") > 0,
            F.col("dcg") / F.col("idcg")
        ).otherwise(0.0)
    )

    print("\n", name, "Evaluation Results:")

    metrics.select(
        F.avg("precision").alias("Precision@10"),
        F.avg("recall").alias("Recall@10"),
        F.avg("ndcg").alias("NDCG@10")
    ).show(truncate=False)

    metrics.write.mode("overwrite").parquet(
        base + "evaluation/results_" + name.lower()
    )

evaluate(traditional, "Traditional")
evaluate(adaptive, "Adaptive")

spark.stop()
