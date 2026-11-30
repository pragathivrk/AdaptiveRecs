
from pyspark.sql import SparkSession
from pyspark.sql.functions import (
    col, count, countDistinct
)

spark = (
    SparkSession.builder
    .appName("VideoTagAnalysis")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

base = "hdfs://namenode:9000/recommendation/"

videos = spark.read.csv(
    base + "kuairand/video_features_basic_1k.csv",
    header=True,
    inferSchema=True
)

print("\nSample Video Tags:")
videos.select(
    "video_id", "tag"
).show(20, truncate=False)

print("\nTotal Videos:")
print(videos.count())

print("\nUnique Tags:")
videos.select(
    countDistinct("tag").alias("unique_tags")
).show()

print("\nMost Common Tags:")
videos.groupBy("tag").agg(
    count("*").alias("video_count")
).orderBy(
    col("video_count").desc()
).show(20, truncate=False)

print("\nMissing Tags:")
videos.filter(
    col("tag").isNull()
).count()

spark.stop()
