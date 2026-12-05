"""Paired user-level tests for every model pair and ranking metric."""
import random
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

spark = (
    SparkSession.builder
    .appName("PairedRecommendationSignificance")
    .master("local[2]")
    .config("spark.driver.memory", "1g")
    .config("spark.sql.shuffle.partitions", "8")
    .getOrCreate()
)
base = "hdfs://namenode:9000/recommendation/"
metrics = ("precision", "recall", "ndcg")
models = ("traditional", "adaptive", "ml")
permutations = 10000
bootstraps = 10000
rng = random.Random(20261205)

paired = None
for model in models:
    df = spark.read.parquet(base + "evaluation/final_" + model).select(
        "user_id", *[F.col(metric).alias(model + "_" + metric) for metric in metrics]
    )
    paired = df if paired is None else paired.join(df, "user_id", "inner")
rows = paired.orderBy("user_id").collect()
n = len(rows)
if n < 2:
    raise RuntimeError(f"Need at least two paired evaluation users; found {n}.")

results = []
for left, right in (("traditional", "adaptive"), ("traditional", "ml"), ("adaptive", "ml")):
    for metric in metrics:
        differences = [row[right + "_" + metric] - row[left + "_" + metric] for row in rows]
        mean_difference = sum(differences) / n
        observed = abs(mean_difference)
        extreme = 0
        for _ in range(permutations):
            permuted = sum(value if rng.getrandbits(1) else -value for value in differences) / n
            if abs(permuted) >= observed - 1e-15:
                extreme += 1
        p_value = (extreme + 1) / (permutations + 1)

        samples = []
        for _ in range(bootstraps):
            samples.append(sum(differences[rng.randrange(n)] for _ in range(n)) / n)
        samples.sort()
        results.append({
            "model_a": left,
            "model_b": right,
            "metric": metric,
            "n_users": n,
            "model_a_mean": sum(row[left + "_" + metric] for row in rows) / n,
            "model_b_mean": sum(row[right + "_" + metric] for row in rows) / n,
            "mean_difference": mean_difference,
            "ci_low": samples[int(0.025 * bootstraps)],
            "ci_high": samples[min(int(0.975 * bootstraps), bootstraps - 1)],
            "p_value": p_value,
        })

# Holm correction controls family-wise error over all nine pairwise tests.
ordered = sorted(range(len(results)), key=lambda i: results[i]["p_value"])
running_max = 0.0
for rank, index in enumerate(ordered):
    adjusted = min(1.0, (len(ordered) - rank) * results[index]["p_value"])
    running_max = max(running_max, adjusted)
    results[index]["p_adjusted"] = running_max

for result in results:
    result["significant_05"] = result["p_adjusted"] < 0.05
    print(
        f'{result["model_b"]} - {result["model_a"]} {result["metric"]}: '
        f'n={n}, diff={result["mean_difference"]:+.6f}, '
        f'95% bootstrap CI=[{result["ci_low"]:+.6f}, {result["ci_high"]:+.6f}], '
        f'p={result["p_value"]:.5f}, Holm p={result["p_adjusted"]:.5f}, '
        f'significant={result["significant_05"]}'
    )

spark.createDataFrame(results).coalesce(1).write.mode("overwrite").option("header", True).csv(
    base + "dashboard/significance"
)
print(f"Pairwise significance summary saved for {n} users across {len(results)} comparisons.")
spark.stop()
