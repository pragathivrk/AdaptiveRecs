
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("CheckEvaluation")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

train = spark.read.parquet(base + "evaluation/train")
test = spark.read.parquet(base + "evaluation/test")

positive = test.filter(
    (
        (F.col("is_like") == 1) |
        (F.col("is_forward") == 1) |
        (F.col("long_view") == 1)
    ) &
    (F.col("is_hate") != 1)
).select("user_id", "video_id").distinct()

users = positive.select("user_id").distinct() \
    .orderBy("user_id").limit(50)

positive = positive.join(users, "user_id")

candidates = test.select("video_id").distinct() \
    .orderBy("video_id").limit(1000)

eligible = positive.join(
    candidates, "video_id"
)

print("Positive Test Interactions:", positive.count())
print("Candidate Videos:", candidates.count())
print("Relevant Videos in Candidate Pool:", eligible.count())

print("Users with Relevant Candidate Videos:")
eligible.select("user_id").distinct().count()

spark.stop()
