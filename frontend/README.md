# AdaptiveRecs frontend

A React and Tailwind CSS page for the recommendation project. It shows the same results,
recommendations and interests as the Streamlit dashboard in `../dashboard`, which is
left unchanged.

## Run it

Needs Node.js 20.19 or newer (22.12 or newer on the 22 line).

```sh
cd frontend
npm install
npm run dev     # http://localhost:5173
npm test        # scoring, data and pipeline checks
npm run build   # static site in frontend/dist
```

## Data

The page reads the CSV files in `../dashboard/data` when the dev server starts or the
site is built.

| File                  | In the repo | If missing                  |
| --------------------- | ----------- | --------------------------- |
| `traditional.csv`     | yes         | the results show an error   |
| `adaptive.csv`        | yes         | the results show an error   |
| `recommendations.csv` | no          | labelled sample rows appear |
| `interests.csv`       | no          | labelled sample rows appear |

The sample rows in `src/data/sample` are made up. They only show the layout.

`export_dashboard.py` writes each file as a folder in HDFS. Something like this should
bring one across (not yet tried against a running cluster):

```sh
docker compose exec namenode hdfs dfs -getmerge /recommendation/dashboard/interests /tmp/interests.csv
docker compose cp namenode:/tmp/interests.csv dashboard/data/interests.csv
```

Restart the dev server, or rebuild, after adding a file.

## Components

- `src/components/gradient-ascii` is the free GradientASCII component from
  [React Bits](https://reactbits.dev), used for the sky behind the headline.
- `src/components/standins` holds three original stand-ins for paid React Bits Pro
  components. Its README explains how to swap in the real ones.

## Keeping it in step with the pipeline

- `src/lib/scoring.js` repeats the weights in `scripts/engagement_analysis.py`; a test
  fails if they drift apart.
- `RECOMMENDATION_USER` in `src/data/transform.js` matches the user hard-coded in
  `scripts/recommend_videos.py`.
- The "Built today" and "Still proposed" lists in `src/components/Research.jsx` are
  written by hand. Update them when features land.
