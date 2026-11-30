
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, count, countDistinct

spark = (
    SparkSession.builder
    .appName("KuaiRandPreprocessing")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .getOrCreate()
)

path = "hdfs://namenode:9000/recommendation/kuairand/"

# Read interaction logs
df1 = spark.read.csv(
    path + "log_standard_4_08_to_4_21_1k.csv",
    header=True,
    inferSchema=True
)

df2 = spark.read.csv(
    path + "log_standard_4_22_to_5_08_1k.csv",
    header=True,
    inferSchema=True
)

# Combine both datasets
df = df1.unionByName(df2)

print("Total Interactions:", df.count())

print("\nDataset Columns:")
print(df.columns)

print("\nDataset Schema:")
df.printSchema()

print("\nSample Records:")
df.show(5, truncate=False)

# Check missing values in important columns
required_columns = [
    "user_id", "video_id", "time_ms"
]

for name in required_columns:
    if name not in df.columns:
        raise ValueError(f"Missing column: {name}")

for name in required_columns:
    missing = df.filter(col(name).isNull()).count()
    print(f"Missing {name}: {missing}")

# Remove records with missing IDs or timestamps
df = df.dropna(subset=required_columns)

# Count users and videos
df.select(
    countDistinct("user_id").alias("Total Users"),
    countDistinct("video_id").alias("Total Videos"),
    count("*").alias("Total Interactions")
).show()

# Save cleaned data in HDFS
df.write.mode("overwrite").parquet(
    "hdfs://namenode:9000/recommendation/processed/interactions"
)

print("Preprocessing completed successfully!")

spark.stop()
