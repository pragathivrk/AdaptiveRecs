# AdaptiveRecs Project Report

**Project:** Adaptive video recommendation system  
**Dataset:** KuaiRand-1K  
**Repository state reviewed:** `main` at `5ec05f4` (`Restore previous editorial frontend`)  
**Report date:** 8 December 2026

## 1. Executive summary

AdaptiveRecs is an end-to-end big data analytics project that processes KuaiRand-1K viewing interactions with Apache Spark and Hadoop HDFS, compares two tag-profile recommenders with a learned logistic regression ranker, and presents exported results in a React dashboard served by a FastAPI service. The pipeline uses interaction timing and feedback signals to build recency-aware interest profiles, recommends videos a user has not already watched, evaluates models on a temporal holdout, and calculates paired-user statistical comparisons.

The current checked-in evaluation covers **991 users**. The recency-weighted profile model is marginally higher than the traditional profile baseline on the three reported mean ranking metrics, but none of those differences remains statistically significant after Holm correction. The Spark ML logistic regression ranker is higher than both profile baselines on all three metrics in the current evaluation snapshot, with corrected p-values no greater than 0.0009.

The current frontend is the earlier editorial-style React dashboard. A later dark interaction-lab redesign was tried, but was reverted in commit `5ec05f4`. The earlier React dashboard, FastAPI API, Spark pipeline, exported dashboard CSVs, Docker setup, and Render Blueprint remain in the repository. The old Streamlit dashboard also remains as a legacy app.

## 2. Goals and scope

The project set out to:

- Process KuaiRand-1K event logs and video metadata at scale using Spark and HDFS.
- Represent user interests from video tags and observed engagement.
- Compare a traditional profile, a recency-weighted profile, and an ML ranker.
- Evaluate rankings with Precision@10, Recall@10, and NDCG@10 on a temporal test period.
- Show aggregate results, profile signals, recommendations, and scoring behavior in a dashboard.
- Serve dashboard data through an API and provide a public deployment configuration.

The repository does not include the raw KuaiRand download. Those input CSVs must be obtained separately and uploaded to HDFS before rerunning the Spark pipeline.

## 3. System architecture

| Layer | Technology | Role |
| --- | --- | --- |
| Data storage | Hadoop HDFS | Stores source logs, processed interactions, model outputs, evaluation artifacts, and exports. |
| Batch analytics | Apache Spark / PySpark | Cleans logs, computes engagement and profiles, trains the ML ranker, evaluates models, and exports CSVs. |
| API | FastAPI + Uvicorn | Serves model scores, significance summaries, behavior summaries, users, interests, and recommendations. |
| Frontend | React, Vite, Tailwind CSS | Displays research context, an interactive scoring explanation, metrics/charts, user profiles, recommendations, and pipeline commands. |
| Local orchestration | Docker Compose | Runs Hadoop, Spark, and the API services. |
| Public deployment | Render Blueprint + Docker | Builds the React app and packages it with the FastAPI service for same-origin serving. |

The core files are `docker-compose.yml`, `Dockerfile.spark`, `Dockerfile.public`, `backend/main.py`, `scripts/`, `frontend/`, and `dashboard/data/`.

## 4. Data preparation and recommendation methods

### Input data and preprocessing

The pipeline expects two KuaiRand interaction logs and the basic video-feature file under `/recommendation/kuairand/` in HDFS. `scripts/preprocessing.py` unions the two log periods, checks for required user, video, and timestamp columns, removes rows with missing identifiers or timestamps, and writes Parquet interactions to HDFS.

### Engagement and recency scoring

The shared formula in `scripts/scoring.py` computes completion as watched time divided by video duration, clipped to the range 0–1. The engagement score is:

```text
0.40 × completion
+ 0.20 × like
+ 0.15 × forward
+ 0.10 × comment
+ 0.15 × long-view
− 0.30 × hate
```

The recency weight is `exp(-0.05 × days_old)`, which has an approximate 14-day half-life. The adaptive interest score for each user/tag pair is the recency-weighted mean engagement. The traditional profile uses the unweighted mean engagement. Both profile models share this implementation in the evaluation path, so the adaptive comparison uses one consistent formula.

### Models

1. **Traditional profile:** average engagement for a user's interactions with each video tag.
2. **Adaptive profile:** recency-weighted average engagement for each user/tag pair.
3. **ML ranker:** Spark ML logistic regression trained on temporally earlier interaction labels and profile-derived candidate features. The checked-in model code uses tag affinity, average tag interest, tag-match ratio, user activity, and video popularity features. It balances the training classes with a seeded negative downsample.

For the dashboard feed, the Spark recommendation job sums matching tag-interest scores for each video, excludes videos the user has already watched, and keeps each user's top ten. Recommendations are generated for a reproducible cohort selected by profile interaction coverage; the script accepts `--max-users` and defaults to 10.

## 5. Evaluation design and findings

### Evaluation design

`scripts/train_test_split.py` creates a chronological train/test split. Evaluation compares models on shared candidate sets using per-user Precision@10, Recall@10, and NDCG@10. Test candidates include observed positive videos and sampled videos with no recorded interaction. These are **sampled-candidate results**, not full-catalog retrieval results.

The positive label is based on a like, forward, or long-view signal with no hate signal. The ML model is trained on earlier observed interactions; training negatives are observed interactions that do not satisfy the positive rule, while test negatives are sampled unobserved videos. The difference in negative construction should be considered when interpreting the comparison.

The paired significance analysis uses 10,000 two-sided user-level sign-flip draws, 10,000 paired-user bootstrap samples for 95% intervals, and Holm correction across all nine model-pair/metric comparisons.

### Current exported metric snapshot

| Model | Precision@10 | Recall@10 | NDCG@10 |
| --- | ---: | ---: | ---: |
| Traditional profile | 0.2185 | 0.2187 | 0.2268 |
| Adaptive profile | 0.2189 | 0.2192 | 0.2298 |
| ML ranker | 0.3030 | 0.3043 | 0.3298 |

The paired analysis covers 991 users. Traditional versus adaptive is **not statistically significant after correction**: adjusted p-values are 1.0000 for precision and recall, and 0.1488 for NDCG. The ML ranker is significantly higher than both profile models across the three metrics after Holm correction (adjusted p-values at or below 0.0009).

The exported behavior summary reports a mean watch time of about **14.51 seconds** and mean completion rate of about **31.59%** over **2,347,271** held-out interactions. These are descriptive averages of observed test-log interactions, not outcomes attributed to any recommendation model. The pipeline does not yet provide a model-specific watch-time, completion, or skip-rate experiment.

## 6. Application features

The current React dashboard includes:

- A project introduction and research hypothesis.
- A score simulator with controls for watch completion, age of the interaction, and engagement events, plus a recency-decay curve.
- Model metric charts and a significance summary.
- Descriptive watch-time and completion metrics.
- A profile explorer with user selection, interest-tag scores, activity counts, and ranked recommendations.
- A pipeline section that explains Spark stages and exposes the corresponding command sequence.

The frontend's data loader requests data through the API where available and transforms CSV or JSON responses for the charts and explorer. A set of sample recommendation and interest CSVs is also available as a labelled fallback.

The older Streamlit implementation is still at `dashboard/app.py`; the primary user-facing application is the React frontend.

## 7. API and deployment

`backend/main.py` provides these endpoints:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Health check and data-directory status. |
| `GET /api/models/scores` | Traditional, adaptive, and ML aggregate ranking metrics. |
| `GET /api/significance` | Pairwise significance results. |
| `GET /api/metrics/behavior` | Held-out watch-time and completion summaries. |
| `GET /api/users` | User IDs and profile/recommendation availability. |
| `GET /api/users/{user_id}/interests` | One user's exported interest tags. |
| `GET /api/users/{user_id}/recommendations` | One user's ranked recommendation list. |

The FastAPI app also serves the built frontend for the public image. `render.yaml` describes a Render web service, and `Dockerfile.public` builds the frontend before packaging its static files with the API. The repository was pushed to `main` with the restored frontend in commit `5ec05f4`. The repository contains deployment configuration, but this report does not independently verify the live Render deployment or its URL.

## 8. Work completed over the project

1. **Established the Hadoop/Spark project:** created PySpark jobs and Docker Compose services for HDFS and Spark.
2. **Built the initial recommendation pipeline:** added preprocessing, engagement analysis, adaptive tag-profile aggregation, recommendation generation, train/test split, model comparison, candidate checks, negative candidates, and dashboard export.
3. **Added the React dashboard:** merged the frontend into `main`, with visual metrics, score explanation, filters/profile selection, and a pipeline walkthrough. The legacy Streamlit dashboard remained in the repository.
4. **Expanded evaluation:** added an ML logistic-regression ranker, shared evaluation candidates, per-user ranking metrics, paired significance tests, bootstrap intervals, and Holm correction.
5. **Added the FastAPI data service:** exposed scores, users, interests, recommendations, statistical summaries, and behavior summaries from exported data.
6. **Prepared public deployment:** added a Render Blueprint and a Docker build that serves the frontend and API together.
7. **Refined project documentation and interface:** updated the README with setup, pipeline, API, evaluation caveats, and deployment instructions; revised dashboard copy and visual styling.
8. **Tried and reverted a second visual direction:** a dark interaction lab with a radar visualization, local feedback preview, and telemetry panel was tried. A React data-path error caused a blank page and was fixed in `a718361`; then the design was reverted to the earlier editorial frontend in `5ec05f4` at the user's request.

## 9. Repository data and reproducibility

The current repository tracks seven dashboard exports under `dashboard/data/`: `traditional.csv`, `adaptive.csv`, `ml.csv`, `behavior.csv`, `significance.csv`, `recommendations.csv`, and `interests.csv`. The recommendation export contains 100 rows for 10 users; the interest export contains 46,127 rows covering 1,000 users. These exports allow the dashboard/API to show current results without shipping the raw KuaiRand files.

The README documents the full setup: download the three KuaiRand source files, upload them to HDFS, start the Hadoop/Spark containers, run the Spark scripts in order, copy exported CSVs from HDFS into `dashboard/data/`, then start the API and frontend. The evaluation sequence includes `ml_ranking.py` and `significance_test.py` in addition to the original profile-model pipeline.

## 10. Current status, limitations, and next work

### Current status

- The project code reviewed for this report is at `main` / `origin/main`, commit `5ec05f4`.
- The checked-in evaluation and dashboard exports cover 991 evaluation users.
- The current frontend source is the restored editorial version, not the later dark interaction-lab design.
- The old Streamlit app remains alongside the React app.

### Limitations and remaining work

- KuaiRand raw input files are not stored in the repository; rerunning the full Spark pipeline requires downloading and loading them.
- Test negatives are sampled unobserved items, which are not guaranteed true negatives. Results should not be presented as full-catalog ranking quality.
- Adaptive-profile gains over the traditional profile are small and not significant after multiple-comparison correction. The results do not support claiming the adaptive profile wins.
- Watch-time and completion summaries are descriptive. There is no controlled online experiment or model-attributed behavior measurement.
- The dataset has dislike and watch-time signals but no dedicated skip field. A skip-rate metric needs a documented proxy and validation before being reported.
- The current interaction design does not implement live online learning or real-time profile updates. Any browser-only control in a previous prototype was a local preview, not a model update.
- The current checkout's latest local `npm ci` attempt failed with Windows `EPERM` while unlinking the Lightning CSS native module; the subsequent Vite command could not start because the install was incomplete. This is a local dependency/file-lock issue. The restored package manifest and lockfile remain in the repository; close the process holding that file and rerun `npm ci` before starting Vite.
- A clean post-rollback frontend build and the live Render service were not verified during preparation of this report.

### Suggested next steps

1. Resolve the Windows dependency lock, run `npm ci`, `npm test`, and `npm run build` against the restored frontend.
2. Confirm that Render has completed deployment of `5ec05f4`, then open the public URL and health endpoint.
3. If the evaluation is to be refreshed, rerun the documented Spark pipeline against a documented dataset split and regenerate all exports together.
4. Decide whether the final research scope includes a justified skip proxy and online updates; otherwise describe them as future work.
5. Keep the README and report aligned with any changed exports or deployment state.

## 11. Main project references

- `README.md` — setup, pipeline commands, evaluation snapshot, API, and deployment steps.
- `scripts/scoring.py` — shared engagement and recency scoring definitions.
- `scripts/model_comparison.py`, `scripts/ml_ranking.py`, and `scripts/final_evaluation.py` — profile comparison, ML ranker, and held-out evaluation.
- `scripts/significance_test.py` — paired testing, bootstrap intervals, and multiple-comparison correction.
- `backend/main.py` — FastAPI endpoints and static frontend serving.
- `frontend/src/App.jsx` and `frontend/src/components/` — current React dashboard.
- `dashboard/data/` — current exported model, behavior, significance, recommendation, and interest data.
- `docker-compose.yml`, `Dockerfile.public`, `Dockerfile.spark`, and `render.yaml` — local and public runtime configuration.
