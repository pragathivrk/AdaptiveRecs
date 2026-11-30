
from pyspark.sql import SparkSession
from pyspark.sql.functions import avg, count, sum as spark_sum

# Create Spark session
spark = (
    SparkSession.builder
    .appName("VideoRecommendationAnalytics")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.hadoop.fs.defaultFS", "hdfs://namenode:9000")
    .getOrCreate()
)

# Read CSV from Hadoop HDFS
df = spark.read.csv(
    "hdfs://namenode:9000/recommendation/data/user_interactions.csv",
    header=True,
    inferSchema=True
)

print("Original Dataset:")
df.show()

print("Total Interactions:", df.count())

# Analyze video engagement
result = df.groupBy("category").agg(
    count("*").alias("total_views"),
    avg("watch_time").alias("avg_watch_time"),
    spark_sum("liked").alias("total_likes"),
    spark_sum("skipped").alias("total_skips")
)

print("Category Engagement Analysis:")
result.show()

# Save analytics results to HDFS
result.write.mode("overwrite").parquet(
    "hdfs://namenode:9000/recommendation/output/category_analytics"
)

spark.stop()
