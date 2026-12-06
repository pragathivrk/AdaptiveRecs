import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import Research from './components/Research.jsx';
import ScoreView from './components/ScoreView.jsx';
import Results from './components/Results.jsx';
import UserExplorer from './components/UserExplorer.jsx';
import Pipeline from './components/Pipeline.jsx';
import Footer from './components/Footer.jsx';
import { useBehaviorMetrics, useInterests, useRecommendations, useScores, useSignificance, useUsers } from './data/load.js';

export default function App() {
  const scores = useScores();
  const significance = useSignificance();
  const behavior = useBehaviorMetrics();
  const userResource = useUsers();
  const [userId, setUserId] = useState(null);
  const [bias, setBias] = useState(42);
  const [events, setEvents] = useState([]);
  const [latency, setLatency] = useState(null);
  const [resetKey, setResetKey] = useState(0);
  const priorUser = useRef(null);
  const availableUsers = userResource.status === 'ready'
    ? userResource.data.users.filter(user => user.has_recommendations && user.has_interests).map(user => user.user_id)
    : [];
  const interests = useInterests(userId);
  const recommendations = useRecommendations(userId);

  useEffect(() => {
    if (availableUsers.length && !availableUsers.includes(userId)) setUserId(availableUsers[0]);
    if (!availableUsers.length && userId !== null) setUserId(null);
  }, [availableUsers, userId]);

  useEffect(() => {
    if (priorUser.current === userId) return;
    priorUser.current = userId;
    setEvents([]);
    setLatency(null);
    setResetKey(value => value + 1);
  }, [userId]);

  const recordSignal = signal => {
    const start = performance.now();
    setEvents(previous => [{ ...signal, id: `${Date.now()}-${signal.videoId}` }, ...previous].slice(0, 5));
    requestAnimationFrame(() => setLatency(Math.max(1, Math.round(performance.now() - start))));
  };

  const resetSession = () => {
    setEvents([]);
    setLatency(null);
    setResetKey(value => value + 1);
  };

  return (
    <>
      <Header />
      <main>
        <Hero
          userRecords={userResource}
          users={availableUsers}
          userId={userId}
          onSelectUser={setUserId}
          interests={interests}
          bias={bias}
        />
        <Research scores={scores} />
        <ScoreView />
        <Results scores={scores} significance={significance} behavior={behavior} />
        <UserExplorer
          userRecords={userResource}
          users={availableUsers}
          userId={userId}
          onSelectUser={setUserId}
          interests={interests}
          recommendations={recommendations}
          bias={bias}
          onBiasChange={setBias}
          events={events}
          latency={latency}
          onSignal={recordSignal}
          onReset={resetSession}
          resetKey={resetKey}
        />
        <Pipeline scores={scores} />
      </main>
      <Footer />
    </>
  );
}
