
from pyspark.sql import SparkSession, Window
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("NegativeCandidateSampling")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

train = spark.read.parquet(base + "evaluation/train")
test = spark.read.parquet(base + "evaluation/test")

positive = spark.read.parquet(
    base + "evaluation/positive_candidates"
)

users = positive.select("user_id").distinct()

# Candidate videos observed in the test period
pool = test.select("video_id").distinct()

# Sample 100 shared video candidates
pool = pool.orderBy(F.rand(seed=42)).limit(100)

# Create user-video candidate pairs
candidates = users.crossJoin(pool)

# Exclude videos previously seen in training
watched = train.select(
    "user_id", "video_id"
).distinct()

candidates = candidates.join(
    watched, ["user_id", "video_id"], "left_anti"
)

# Exclude all observed test interactions for each user
# so sampled negatives are not known positives
observed_test = test.select(
    "user_id", "video_id"
).distinct()

candidates = candidates.join(
    observed_test,
    ["user_id", "video_id"],
    "left_anti"
)

# Keep up to 50 sampled negatives per user
window = Window.partitionBy("user_id").orderBy(
    F.rand(seed=42)
)

negative = candidates.withColumn(
    "rank", F.row_number().over(window)
).filter(
    F.col("rank") <= 50
).drop("rank")

print("Sampled Negative Candidates:", negative.count())

negative.write.mode("overwrite").parquet(
    base + "evaluation/negative_candidates"
)

print("Negative candidate dataset saved!")

spark.stop()
