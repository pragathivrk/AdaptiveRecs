
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, lit

# Create Spark session
spark = (
    SparkSession.builder
    .appName("RecommendationTrainTestSplit")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)

# Hadoop HDFS path
base = "hdfs://namenode:9000/recommendation/"

# Load preprocessed dataset
df = spark.read.parquet(
    base + "processed/interactions"
)

print("Total Interactions:", df.count())

# Find chronological 80% cutoff
cutoff = df.approxQuantile(
    "time_ms", [0.8], 0.001
)[0]

print("Timestamp Cutoff:", cutoff)

# Split into training and testing
train = df.filter(col("time_ms") <= lit(cutoff))
test = df.filter(col("time_ms") > lit(cutoff))

print("Training Interactions:", train.count())
print("Testing Interactions:", test.count())

# Save training dataset to Hadoop
train.write.mode("overwrite").parquet(
    base + "evaluation/train"
)

# Save testing dataset to Hadoop
test.write.mode("overwrite").parquet(
    base + "evaluation/test"
)

print("Train/Test Split Completed Successfully!")

spark.stop()
