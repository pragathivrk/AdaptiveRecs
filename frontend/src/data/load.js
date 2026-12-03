import { useEffect, useState } from 'react';
import { parseCsv } from './csv.js';
import { toInterestsByUser, toModelScores, toRecommendations } from './transform.js';

// Files written by the pipeline. Vite only lists the ones that exist.
const exported = import.meta.glob('../../../dashboard/data/*.csv', {
  query: '?url',
  import: 'default',
  eager: true
});

// Made-up rows, used only for the two files that are not committed to the repo.
const samples = import.meta.glob('./sample/*.csv', { query: '?url', import: 'default', eager: true });

async function read(name) {
  const real = exported[`../../../dashboard/data/${name}.csv`];
  const url = real ?? samples[`./sample/${name}.csv`];
  if (!url) {
    throw new Error(`dashboard/data/${name}.csv is missing. Run export_dashboard.py and copy the file there.`);
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${name}.csv (HTTP ${response.status}).`);
  return { rows: parseCsv(await response.text()), isSample: !real };
}

async function loadScores() {
  const [traditional, adaptive] = await Promise.all([read('traditional'), read('adaptive')]);
  return {
    traditional: toModelScores(traditional.rows, 'traditional.csv'),
    adaptive: toModelScores(adaptive.rows, 'adaptive.csv')
  };
}

async function loadRecommendations() {
  const { rows, isSample } = await read('recommendations');
  return { items: toRecommendations(rows), isSample };
}

async function loadInterests() {
  const { rows, isSample } = await read('interests');
  return { byUser: toInterestsByUser(rows), isSample };
}

function useResource(loader) {
  const [state, setState] = useState({ status: 'loading' });
  useEffect(() => {
    let active = true;
    loader().then(
      data => active && setState({ status: 'ready', data }),
      error => active && setState({ status: 'error', message: error.message })
    );
    return () => {
      active = false;
    };
  }, [loader]);
  return state;
}

export const useScores = () => useResource(loadScores);
export const useRecommendations = () => useResource(loadRecommendations);
export const useInterests = () => useResource(loadInterests);
