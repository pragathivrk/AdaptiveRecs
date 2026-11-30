
import streamlit as st
import pandas as pd
import plotly.express as px
from pathlib import Path

st.set_page_config(
    page_title="Adaptive Recommendation Dashboard",
    page_icon="📊",
    layout="wide"
)

DATA = Path(__file__).parent / "data"

st.title("Adaptive Video Recommendation System")
st.caption("Big Data Analytics | Hadoop HDFS | Apache Spark | KuaiRand")

# Load data
traditional = pd.read_csv(DATA / "traditional.csv")
adaptive = pd.read_csv(DATA / "adaptive.csv")
recommendations = pd.read_csv(DATA / "recommendations.csv")
interests = pd.read_csv(DATA / "interests.csv")

# Model comparison
comparison = pd.concat(
    [traditional, adaptive],
    ignore_index=True
)

st.header("Model Performance")

metrics = comparison.melt(
    id_vars="model",
    value_vars=["precision", "recall", "ndcg"],
    var_name="Metric",
    value_name="Score"
)

fig = px.bar(
    metrics,
    x="Metric",
    y="Score",
    color="model",
    barmode="group",
    title="Traditional vs Adaptive Recommendation"
)

st.plotly_chart(fig, use_container_width=True)

# Model summary
col1, col2, col3 = st.columns(3)

with col1:
    st.metric(
        "Traditional Precision@10",
        f"{traditional['precision'].iloc[0]:.2%}"
    )

with col2:
    st.metric(
        "Adaptive Precision@10",
        f"{adaptive['precision'].iloc[0]:.2%}"
    )

with col3:
    improvement = (
        (adaptive["precision"].iloc[0] -
         traditional["precision"].iloc[0]) /
        traditional["precision"].iloc[0] * 100
    )
    st.metric(
        "Adaptive Precision Change",
        f"{improvement:+.2f}%"
    )

st.divider()

# Recommendations
st.header("Personalized Video Recommendations")
st.subheader("Top 10 Videos for User 186")

st.dataframe(
    recommendations.sort_values(
        "recommendation_score",
        ascending=False
    ),
    use_container_width=True,
    hide_index=True
)

st.divider()

# User interests
st.header("User Interest Analysis")

user_ids = sorted(interests["user_id"].unique())

selected_user = st.selectbox(
    "Select User",
    user_ids,
    index=user_ids.index(186) if 186 in user_ids else 0
)

user_data = interests[
    interests["user_id"] == selected_user
].sort_values(
    "interest_score",
    ascending=False
).head(10)

fig2 = px.bar(
    user_data,
    x="tag",
    y="interest_score",
    title=f"Top Interests for User {selected_user}",
    labels={
        "tag": "Video Tag ID",
        "interest_score": "Interest Score"
    }
)

st.plotly_chart(fig2, use_container_width=True)

st.caption(
    "Evaluation uses sampled candidates and "
    "unobserved videos as assumed negatives. "
    "Results are not full-catalog performance."
)
