import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Research from './components/Research.jsx';
import ScoreView from './components/ScoreView.jsx';
import Results from './components/Results.jsx';
import UserExplorer from './components/UserExplorer.jsx';
import Pipeline from './components/Pipeline.jsx';
import Footer from './components/Footer.jsx';
import { useBehaviorMetrics, useScores, useSignificance } from './data/load.js';

export default function App() {
  const scores = useScores();
  const significance = useSignificance();
  const behavior = useBehaviorMetrics();
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Research scores={scores} />
        <ScoreView />
        <Results scores={scores} significance={significance} behavior={behavior} />
        <UserExplorer />
        <Pipeline scores={scores} />
      </main>
      <Footer />
    </>
  );
}
