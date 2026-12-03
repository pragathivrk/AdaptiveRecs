import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Research from './components/Research.jsx';
import ScoreView from './components/ScoreView.jsx';
import Results from './components/Results.jsx';
import UserExplorer from './components/UserExplorer.jsx';
import Pipeline from './components/Pipeline.jsx';
import Footer from './components/Footer.jsx';
import { useScores } from './data/load.js';

export default function App() {
  const scores = useScores();
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Research scores={scores} />
        <ScoreView />
        <Results scores={scores} />
        <UserExplorer />
        <Pipeline scores={scores} />
      </main>
      <Footer />
    </>
  );
}
