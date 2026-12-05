"""Shared event and interest scoring formulas for the Spark pipeline."""

from pyspark.sql import functions as F

COMPLETION_WEIGHT = 0.40
LIKE_WEIGHT = 0.20
FORWARD_WEIGHT = 0.15
COMMENT_WEIGHT = 0.10
LONG_VIEW_WEIGHT = 0.15
HATE_WEIGHT = -0.30
RECENCY_DECAY_PER_DAY = 0.05
MILLISECONDS_PER_DAY = 86_400_000.0


def add_engagement_features(df, reference_time_ms):
    """Add completion, engagement and exponentially decayed recency columns."""
    completion_rate = F.when(
        F.col("duration_ms") > 0,
        F.least(
            F.greatest(F.col("play_time_ms") / F.col("duration_ms"), F.lit(0.0)),
            F.lit(1.0),
        ),
    ).otherwise(F.lit(0.0))

    result = df.withColumn("completion_rate", completion_rate)
    result = result.withColumn(
        "engagement_score",
        COMPLETION_WEIGHT * F.col("completion_rate")
        + LIKE_WEIGHT * F.col("is_like")
        + FORWARD_WEIGHT * F.col("is_forward")
        + COMMENT_WEIGHT * F.col("is_comment")
        + LONG_VIEW_WEIGHT * F.col("long_view")
        + HATE_WEIGHT * F.col("is_hate"),
    )
    days_old = F.greatest(
        (F.lit(reference_time_ms) - F.col("time_ms")) / F.lit(MILLISECONDS_PER_DAY),
        F.lit(0.0),
    )
    result = result.withColumn("days_old", days_old)
    result = result.withColumn(
        "recency_weight",
        F.exp(-RECENCY_DECAY_PER_DAY * F.col("days_old")),
    )
    return result.withColumn(
        "adaptive_score",
        F.col("engagement_score") * F.col("recency_weight"),
    )


def adaptive_interest_aggregation():
    """Normalized recency-weighted mean used for every adaptive tag profile."""
    weighted_sum = F.sum(F.col("engagement_score") * F.col("recency_weight"))
    weight_sum = F.sum(F.col("recency_weight"))
    return (weighted_sum / weight_sum).alias("interest_score")
