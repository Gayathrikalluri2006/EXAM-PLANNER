import React from 'react';
import { ExamStoreProvider, useExamStore } from './store/useExamStore';
import { PortalShell } from './components/PortalShell';
import { LandingPage } from './pages/LandingPage';
import { CollegeDashboard } from './pages/CollegeDashboard';
import { StudentDashboard } from './pages/StudentDashboard';

const ActivePortal: React.FC = () => {
  const { userRole } = useExamStore();

  if (userRole === 'guest') {
    return <LandingPage />;
  }

  return (
    <PortalShell>
      {userRole === 'college' ? <CollegeDashboard /> : <StudentDashboard />}
    </PortalShell>
  );
};

export function App() {
  return (
    <ExamStoreProvider>
      <ActivePortal />
    </ExamStoreProvider>
  );
}

export default App;
