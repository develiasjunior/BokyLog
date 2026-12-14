import { Routes, Route } from 'react-router-dom';
import { useData } from './context/DataProvider';
import Layout from './components/layout/Layout';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import LogWorkout from './pages/LogWorkout';
import Templates from './pages/Templates';
import History from './pages/History';
import Progress from './pages/Progress';
import NextWorkout from './pages/NextWorkout';
import Cardio from './pages/Cardio';
import Comparison from './pages/Comparison';

export default function App() {
  const { profile } = useData();
  if (!profile) return <Onboarding />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="registrar" element={<LogWorkout />} />
        <Route path="treinos" element={<Templates />} />
        <Route path="historico" element={<History />} />
        <Route path="evolucao" element={<Progress />} />
        <Route path="proximo" element={<NextWorkout />} />
        <Route path="cardio" element={<Cardio />} />
        <Route path="comparacao" element={<Comparison />} />
      </Route>
    </Routes>
  );
}
