
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("CandidateEvaluationCheck")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

train = spark.read.parquet(base + "evaluation/train")
test = spark.read.parquet(base + "evaluation/test")

# Select positive test interactions
positive = test.filter(
    (
        (F.col("is_like") == 1) |
        (F.col("is_forward") == 1) |
        (F.col("long_view") == 1)
    ) &
    (F.col("is_hate") != 1)
).select("user_id", "video_id").distinct()

# Select 50 evaluation users
users = positive.select("user_id").distinct() \
    .orderBy("user_id").limit(50)

positive = positive.join(users, "user_id")

# Exclude videos seen in training
watched = train.select(
    "user_id", "video_id"
).distinct()

positive = positive.join(
    watched, ["user_id", "video_id"], "left_anti"
)

# Select a limited number of positives per user
window = __import__(
    "pyspark.sql.window", fromlist=["Window"]
).Window.partitionBy("user_id").orderBy("video_id")

positive = positive.withColumn(
    "rank", F.row_number().over(window)
).filter(
    F.col("rank") <= 10
).drop("rank")

print("Eligible Positive Interactions:", positive.count())
print("Users with Eligible Positives:",
      positive.select("user_id").distinct().count())

positive.write.mode("overwrite").parquet(
    base + "evaluation/positive_candidates"
)

print("Positive candidate dataset saved!")

spark.stop()
