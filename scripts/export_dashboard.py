
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("DashboardExport")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

# Export evaluation results
for name in ["traditional", "adaptive", "ml"]:
    df = spark.read.parquet(
        base + "evaluation/final_" + name
    )

    summary = df.agg(
        F.avg("precision").alias("precision"),
        F.avg("recall").alias("recall"),
        F.avg("ndcg").alias("ndcg"),
        F.countDistinct("user_id").alias("n_users")
    ).withColumn("model", F.lit(name))

    summary.coalesce(1).write.mode("overwrite") \
        .option("header", True).csv(
            base + "dashboard/" + name
        )

# Descriptive feedback metrics over observed held-out interactions. These are
# dataset-level outcomes, not model-attributed watch-time estimates.
test = spark.read.parquet(base + "evaluation/test")
completion = F.when(
    F.col("duration_ms") > 0,
    F.least(
        F.greatest(F.col("play_time_ms") / F.col("duration_ms"), F.lit(0.0)),
        F.lit(1.0),
    ),
)
behavior = test.agg(
    (F.avg("play_time_ms") / F.lit(1000.0)).alias("mean_watch_time_seconds"),
    F.avg(completion).alias("mean_completion_rate"),
    F.count("*").alias("n_interactions"),
    F.count(F.when(F.col("duration_ms") > 0, 1)).alias("valid_duration_interactions"),
)
behavior.coalesce(1).write.mode("overwrite").option("header", True).csv(
    base + "dashboard/behavior"
)

# Export recommendations for every user in the generated dashboard cohort
recommendations = spark.read.parquet(
    base + "output/recommendations"
)

recommendations.coalesce(1).write.mode("overwrite") \
    .option("header", True).csv(
        base + "dashboard/recommendations"
    )
print(
    "Recommendation rows:", recommendations.count(),
    "across", recommendations.select("user_id").distinct().count(), "users."
)

# Export user interest scores
interests = spark.read.parquet(
    base + "output/user_interests"
)

interests.coalesce(1).write.mode("overwrite") \
    .option("header", True).csv(
        base + "dashboard/interests"
    )

print("Dashboard datasets exported successfully!")

spark.stop()
