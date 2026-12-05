// Stages in dependency order. Each `message` is the line the script prints when it finishes.

export const STAGES = [
  {
    id: 'prepare',
    title: 'Store and clean',
    summary: 'KuaiRand logs sit in Hadoop. Spark joins the two periods and drops rows without an ID or time.',
    scripts: [{ file: 'preprocessing.py', message: 'Preprocessing completed successfully!' }]
  },
  {
    id: 'profile',
    title: 'Score views and build profiles',
    summary: 'Each view gets an engagement score and a recency weight, then rolls up into interest per tag.',
    scripts: [
      { file: 'engagement_analysis.py', message: 'Engagement analysis completed successfully!' },
      { file: 'adaptive_recommendation.py', message: 'Adaptive Interest Tracking Completed!' }
    ]
  },
  {
    id: 'recommend',
    title: 'Recommend',
    summary: 'Unwatched videos are ranked by how well their tags match the profile.',
    scripts: [{ file: 'recommend_videos.py', message: 'Recommendations generated for 10 users.' }]
  },
  {
    id: 'evaluate',
    title: 'Compare three ranking models',
    summary: 'The logs are split by time, three ranking approaches are evaluated on the same held-out candidates.',
    scripts: [
      { file: 'train_test_split.py', message: 'Train/Test Split Completed Successfully!' },
      { file: 'model_comparison.py', message: 'Both models created successfully!' },
      { file: 'candidate_check.py', message: 'Positive candidate dataset saved!' },
      { file: 'negative_candidates.py', message: 'Negative candidate dataset saved!' },
      { file: 'ml_ranking.py', message: 'ML candidate scores written' },
      { file: 'final_evaluation.py', message: 'Final evaluation completed successfully!' },
      { file: 'significance_test.py', message: 'Pairwise significance summary saved' }
    ]
  },
  {
    id: 'export',
    title: 'Export for this page',
    summary: 'Scores, interests and recommendations are written out as CSV files.',
    scripts: [{ file: 'export_dashboard.py', message: 'Dashboard datasets exported successfully!' }]
  }
];

const result = (name, s) =>
  `${name}: precision ${s.precision.toFixed(3)}, recall ${s.recall.toFixed(3)}, NDCG ${s.ndcg.toFixed(3)}`;

/** Terminal steps for one stage. Scores, when given, come from the committed CSV files. */
export function terminalScript(stage, scores) {
  return stage.scripts.flatMap(({ file, message }) => {
    const args = file === 'recommend_videos.py' ? ' --max-users 10' : '';
    const steps = [{ type: 'command', text: `docker compose exec spark python ${file}${args}` }];
    if (file === 'final_evaluation.py' && scores) {
      steps.push(
        { type: 'output', tone: 'strong', text: result('Traditional', scores.traditional) },
        { type: 'output', tone: 'strong', text: result('Adaptive', scores.adaptive) },
        ...(scores.ml ? [{ type: 'output', tone: 'strong', text: result('ML ranker', scores.ml) }] : [])
      );
    }
    steps.push({ type: 'output', tone: 'success', text: message });
    return steps;
  });
}
