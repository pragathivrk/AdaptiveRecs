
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
for name in ["traditional", "adaptive"]:
    df = spark.read.parquet(
        base + "evaluation/final_" + name
    )

    summary = df.agg(
        F.avg("precision").alias("precision"),
        F.avg("recall").alias("recall"),
        F.avg("ndcg").alias("ndcg")
    ).withColumn("model", F.lit(name))

    summary.coalesce(1).write.mode("overwrite") \
        .option("header", True).csv(
            base + "dashboard/" + name
        )

# Export existing user recommendations
recommendations = spark.read.parquet(
    base + "output/recommendations_user_186"
)

recommendations.coalesce(1).write.mode("overwrite") \
    .option("header", True).csv(
        base + "dashboard/recommendations"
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
