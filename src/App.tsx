import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppStoreProvider } from './hooks/useAppStore';
import { DashboardPage } from './pages/DashboardPage';
import { SessionPage } from './pages/SessionPage';

export const App: React.FC = () => {
  return (
    <AppStoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/session" element={<SessionPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppStoreProvider>
  );
};

export default App;
