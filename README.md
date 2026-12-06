# AdaptiveRecs

AdaptiveRecs is a video recommendation project built with PySpark, Hadoop HDFS, FastAPI, React, and Tailwind CSS. It compares two tag-profile recommenders with a learned logistic regression ranker using KuaiRand-1K interaction data.

## What is implemented

- A traditional user/tag profile that averages engagement over earlier interactions.
- An adaptive user/tag profile that gives recent interactions more weight.
- A Spark ML logistic regression ranker trained from temporal training data.
- Precision@10, recall@10, and NDCG@10 evaluation on shared sampled candidates.
- Paired user-level sign-flip tests, bootstrap confidence intervals, and Holm correction.
- Descriptive mean watch-time and completion-rate summaries for observed held-out interactions.
- A FastAPI service for scores, significance summaries, users, interests, and recommendations.
- A React dashboard with model charts and a user profile explorer.

The interactive profile lab includes a radar from the exported interest tags and a local feedback preview. Boost, dismiss, and “more like this” reorder only the browser preview; they do not update the Spark model or call a live ranking service. Match percentages are relative to the top exported score, not calibrated confidence probabilities. The UI response number is local frame timing, not API latency. Recommendation cards use generated abstract art because video thumbnails are not in the export.

Explicit skip feedback and real-time profile updates are future work. KuaiRand provides dislike and watch-time signals, but does not provide a dedicated skip field. Any skip-rate proxy needs a documented definition and validation.

## Current evaluation snapshot

The current exported results cover 991 users. The candidate set contains up to 10 observed positive videos and up to 50 sampled videos with no recorded user interaction. Those unobserved videos are treated as negatives, so these results are sampled-candidate results, not full-catalog performance.

| Model | Precision@10 | Recall@10 | NDCG@10 |
| --- | ---: | ---: | ---: |
| Traditional | 0.2185 | 0.2187 | 0.2268 |
| Adaptive | 0.2189 | 0.2192 | 0.2298 |
| ML ranker | 0.3030 | 0.3043 | 0.3298 |

The ML ranker was higher than both profile baselines on all three metrics in this evaluation; each ML comparison remained significant after Holm correction (adjusted p = 0.0009). The traditional-versus-adaptive differences were not significant after correction. The watch-time and completion figures are averages over observed interactions in the held-out log period; they are not model-attributed outcomes.

The evaluation labels an observed interaction positive when it has a like, forward, or long-view signal and no hate signal. The ML model uses earlier profile features and later labels within the training period, then scores the same held-out candidate set as the baselines. Training negatives are observed interactions that do not meet the positive rule; test negatives are sampled unobserved videos. Keep this difference in mind when interpreting the results.

## Requirements

- Windows 10/11 or another OS that supports Docker Compose.
- Docker Desktop with Compose v2 and enough memory for Spark (the Spark container limit is 3 GB).
- Node.js 22.12 or newer for the frontend. The project was built with Node 22.14.
- KuaiRand-1K data files downloaded separately. They are not stored in this repository.

Python does not need to be installed on the host; Spark and the API run in containers.

## Dataset setup

Download KuaiRand from the [official KuaiRand repository](https://github.com/chongminggao/KuaiRand). Place these files under `dataset/kuairand/` in the project root:

- `log_standard_4_08_to_4_21_1k.csv`
- `log_standard_4_22_to_5_08_1k.csv`
- `video_features_basic_1k.csv`

Start HDFS and Spark from the project root:

```powershell
docker compose up -d namenode datanode spark
```

Create the HDFS directory and upload the files from PowerShell in the project root:

```powershell
docker exec namenode hdfs dfs -mkdir -p /recommendation/kuairand
$datasetFiles = @(
  'log_standard_4_08_to_4_21_1k.csv',
  'log_standard_4_22_to_5_08_1k.csv',
  'video_features_basic_1k.csv'
)
foreach ($file in $datasetFiles) {
  docker cp ".\dataset\kuairand\$file" "namenode:/tmp/$file"
  docker exec namenode hdfs dfs -put -f "/tmp/$file" "/recommendation/kuairand/$file"
  if ($LASTEXITCODE -ne 0) { throw "Upload failed for $file" }
}
docker exec namenode hdfs dfs -ls /recommendation/kuairand
```

## Run the Spark pipeline

Run each command from the project root. Keep the order because later scripts depend on earlier outputs:

```powershell
docker compose exec spark python3 preprocessing.py
docker compose exec spark python3 engagement_analysis.py
docker compose exec spark python3 adaptive_recommendation.py
docker compose exec spark python3 recommend_videos.py --max-users 10
docker compose exec spark python3 train_test_split.py
docker compose exec spark python3 model_comparison.py
docker compose exec spark python3 candidate_check.py
docker compose exec spark python3 negative_candidates.py
docker compose exec spark python3 ml_ranking.py
docker compose exec spark python3 final_evaluation.py
docker compose exec spark python3 significance_test.py
docker compose exec spark python3 export_dashboard.py
```

`Dockerfile.spark` installs NumPy for PySpark ML. Rebuild the Spark service after changing that image:

```powershell
docker compose build spark
docker compose up -d spark
```

## Copy dashboard exports from HDFS

The API reads CSV files from `dashboard/data/`. Exported files are first written to HDFS by `export_dashboard.py`; copy them to the local folder from the project root:

```powershell
$dashboardFiles = @('traditional', 'adaptive', 'ml', 'behavior', 'significance', 'recommendations', 'interests')
foreach ($name in $dashboardFiles) {
  docker exec namenode hdfs dfs -getmerge "/recommendation/dashboard/$name" "/tmp/$name.csv"
  if ($LASTEXITCODE -ne 0) { throw "HDFS export missing for $name" }
  docker cp "namenode:/tmp/$name.csv" ".\dashboard\data\$name.csv"
  if ($LASTEXITCODE -ne 0) { throw "Local copy failed for $name" }
}
```

The current real `recommendations.csv` and `interests.csv` exports are included in the repository. The API serves labelled sample files from `frontend/src/data/sample/` when either export is absent.

In a source-only checkout, missing ML scores, significance, and behavior summaries are shown as unavailable until the Spark pipeline exports them. The baseline score CSVs are needed to populate the model comparison chart; run the pipeline and copy the exported scores if those files are absent.

## Run the API and frontend

From the project root, start the API in the background:

```powershell
docker compose up -d --build api
```

Install frontend packages once, then start Vite from a second PowerShell window:

```powershell
cd .\frontend
npm ci
npm run dev -- --host=127.0.0.1 --port=5175
```

Open [http://localhost:5175/](http://localhost:5175/). The API health endpoint is [http://localhost:8000/api/health](http://localhost:8000/api/health), and interactive API docs are at [http://localhost:8000/docs](http://localhost:8000/docs).

If Vite reports that another dev server already owns port 5175, use the existing Vite terminal and refresh the page. Do not start a second server for the same frontend folder.

## Publish a public demo on Render

The repository includes a Render Blueprint and `Dockerfile.public` for a single public service. The service builds the React frontend, serves it from FastAPI, and includes the committed dashboard exports. This keeps the site and its `/api` endpoints on the same HTTPS origin.

1. Sign in to [Render](https://render.com/) and choose **New > Blueprint**.
2. Connect `pragathivrk/AdaptiveRecs` and select the `main` branch.
3. Review the `adaptiverecs` web service from `render.yaml` and create it.
4. Wait for the Docker build and deploy to finish, then open the `onrender.com` URL shown on the service page. `/api/health` checks API availability.

The free web service may take a short time to wake after inactivity. The deployed image contains the current CSV exports at build time; push changed exports to GitHub and redeploy to publish updated data. KuaiRand raw files are not included and are not needed to serve the existing dashboard exports.

This is a public demo: anyone with the URL can view the dashboard and its published aggregate/profile data. Do not deploy private or identifying data in the CSV exports.

## API endpoints

| Method and path | Returns |
| --- | --- |
| `GET /api/health` | API status |
| `GET /api/models/scores` | Traditional, adaptive, and available ML metrics |
| `GET /api/significance` | Pairwise significance summary |
| `GET /api/metrics/behavior` | Observed test-log watch-time and completion summaries |
| `GET /api/users` | Available profile and recommendation user IDs |
| `GET /api/users/{user_id}/interests` | One user's tag interests |
| `GET /api/users/{user_id}/recommendations` | One user's ranked videos |

## Run frontend checks

From `frontend/`:

```powershell
npm test
npm run build
```

## Project layout

```text
backend/                 FastAPI app and API container
dashboard/data/          Local CSV exports consumed by FastAPI
frontend/                React, Tailwind, Vite app and sample CSVs
scripts/                 PySpark preprocessing, modeling and evaluation jobs
docker-compose.yml       Hadoop, Spark and API services
Dockerfile.spark         Spark image, including PySpark ML dependency
```

## References

- [KuaiRand dataset and data dictionary](https://github.com/chongminggao/KuaiRand)
- [KuaiRand paper](https://doi.org/10.1145/3511808.3557624)
