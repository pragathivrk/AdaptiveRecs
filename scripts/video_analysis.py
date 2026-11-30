
from pyspark.sql import SparkSession

spark = (
    SparkSession.builder
    .appName("VideoFeatureAnalysis")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

path = (
    "hdfs://namenode:9000/"
    "recommendation/kuairand/"
)

# Read video metadata
videos = spark.read.csv(
    path + "video_features_basic_1k.csv",
    header=True,
    inferSchema=True
)

print("\nVIDEO DATASET COLUMNS:")
print(videos.columns)

print("\nVIDEO DATASET SCHEMA:")
videos.printSchema()

print("\nSAMPLE VIDEO RECORDS:")
videos.show(5, truncate=False)

print("\nTOTAL VIDEO RECORDS:")
print(videos.count())

# Check video IDs
if "video_id" in videos.columns:
    print("\nUNIQUE VIDEOS:")
    print(videos.select("video_id").distinct().count())

spark.stop()
