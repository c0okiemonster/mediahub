import React, { useEffect, useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileNav from './components/MobileNav';
import Notifications from './components/Notifications';
import Dashboard from './pages/Dashboard';
import Torrents from './pages/Torrents';
import Series from './pages/Series';
import Movies from './pages/Movies';
import Requests from './pages/Requests';
import Search from './pages/Search';
import Subtitles from './pages/Subtitles';
import Activity from './pages/Activity';
import Login from './pages/Login';
import { useStore } from './services/store';

function App() {
  const { isAuthenticated, checkHealth, fetchDashboard, connectWebSocket } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      // Initial data fetch
      checkHealth();
      fetchDashboard();
      // Connect WebSocket for real-time updates
      connectWebSocket();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <Header onMenuToggle={() => setSidebarOpen(prev => !prev)} />
        <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/torrents" element={<Torrents />} />
            <Route path="/series" element={<Series />} />
            <Route path="/movies" element={<Movies />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/search" element={<Search />} />
            <Route path="/subtitles" element={<Subtitles />} />
            <Route path="/activity" element={<Activity />} />
          </Routes>
        </main>
      </div>
      <MobileNav onMoreClick={() => setSidebarOpen(true)} />
      <Notifications />
    </div>
  );
}

export default App;
