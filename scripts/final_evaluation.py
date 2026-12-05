from pyspark.sql import SparkSession, Window
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("FinalRecommendationEvaluation")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)
base = "hdfs://namenode:9000/recommendation/"

positive = spark.read.parquet(base + "evaluation/positive_candidates").withColumn("relevant", F.lit(1))
negative = spark.read.parquet(base + "evaluation/negative_candidates").withColumn("relevant", F.lit(0))
candidates = positive.unionByName(negative).dropDuplicates(["user_id", "video_id"])
relevant_counts = candidates.groupBy("user_id").agg(F.sum("relevant").alias("relevant_count"))
positions = spark.range(1, 11).select(
    F.col("id").alias("position"),
    (F.lit(1.0) / F.log2(F.col("id") + F.lit(1.0))).alias("ideal_gain"),
)
idcg = relevant_counts.crossJoin(positions).filter(
    F.col("position") <= F.col("relevant_count")
).groupBy("user_id").agg(F.sum("ideal_gain").alias("idcg"))


def evaluate_scores(scores, model_name):
    scores = candidates.join(scores.select("user_id", "video_id", "score"), ["user_id", "video_id"], "left").fillna(
        0.0, subset=["score"]
    )
    rank_window = Window.partitionBy("user_id").orderBy(F.desc("score"), F.asc("video_id"))
    ranked = scores.withColumn("rank", F.row_number().over(rank_window)).filter(F.col("rank") <= 10)
    ranked = ranked.withColumn("gain", F.col("relevant") / F.log2(F.col("rank") + F.lit(1.0)))
    metrics = ranked.groupBy("user_id").agg(
        (F.sum("relevant") / F.lit(10.0)).alias("precision"),
        F.sum("relevant").alias("hits"),
        F.sum("gain").alias("dcg"),
    ).join(relevant_counts, "user_id")
    metrics = metrics.withColumn(
        "recall",
        F.when(F.col("relevant_count") > 0, F.col("hits") / F.col("relevant_count")).otherwise(0.0),
    ).join(idcg, "user_id").withColumn(
        "ndcg",
        F.when(F.col("idcg") > 0, F.col("dcg") / F.col("idcg")).otherwise(0.0),
    )
    print("\n" + model_name + " Evaluation Results:")
    metrics.agg(
        F.avg("precision").alias("Precision@10"),
        F.avg("recall").alias("Recall@10"),
        F.avg("ndcg").alias("NDCG@10"),
    ).show(truncate=False)
    metrics.write.mode("overwrite").parquet(base + "evaluation/final_" + model_name.lower())


videos = spark.read.csv(base + "kuairand/video_features_basic_1k.csv", header=True, inferSchema=True)
tags = videos.select("video_id", F.explode(F.split("tag", ",")).alias("tag")).withColumn(
    "tag", F.trim("tag")
).filter(F.col("tag").isNotNull() & (F.col("tag") != "")).dropDuplicates(["video_id", "tag"])
candidate_tags = candidates.join(tags, "video_id", "left")


def evaluate_profile_model(model_path, model_name):
    model = spark.read.parquet(model_path)
    matched = candidate_tags.join(model.select("user_id", "tag", "interest_score"), ["user_id", "tag"], "left")
    scores = matched.groupBy("user_id", "video_id").agg(
        F.coalesce(F.sum("interest_score"), F.lit(0.0)).alias("score")
    )
    evaluate_scores(scores, model_name)


evaluate_profile_model(base + "models/traditional", "Traditional")
evaluate_profile_model(base + "models/adaptive", "Adaptive")
ml_scores = spark.read.parquet(base + "evaluation/ml_candidate_scores")
evaluate_scores(ml_scores, "ML")

print("Final evaluation completed successfully!")
spark.stop()
