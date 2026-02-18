import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navigation from './components/Navigation';
import VideoBackground from './components/VideoBackground';
import ContentScroll from './components/ContentScroll';
import AdminDashboard from './pages/AdminDashboard';
import TrainerDashboard from './pages/TrainerDashboard';
import BookingSystem from './components/BookingSystem';
import LoginModal from './components/LoginModal';
import AffiliatePackageSales from './pages/AffiliatePackageSales';
import TrainerPackageView from './pages/TrainerPackageView';
import './styles/App.css';

function AppContent() {
  const { user, isLoading } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [currentPage, setCurrentPage] = useState('home');

  if (isLoading) {
    return <div className="loading-screen">Loading...</div>;
  }

  // If user is admin/manager, show admin dashboard
  if (user && ['admin', 'manager'].includes(user.type)) {
    return (
      <div className="app">
        <Navigation 
          onLoginClick={() => setShowLoginModal(true)} 
          onLogoutClick={() => setShowLoginModal(false)}
          onNavigate={setCurrentPage}
        />
        <AdminDashboard />
        <LoginModal 
          isOpen={showLoginModal} 
          onClose={() => setShowLoginModal(false)} 
        />
      </div>
    );
  }

  // If user is trainer, show trainer dashboard or package view
  if (user && user.type === 'trainer') {
    return (
      <div className="app">
        <Navigation 
          onLoginClick={() => setShowLoginModal(true)} 
          onLogoutClick={() => setShowLoginModal(false)}
          onNavigate={setCurrentPage}
        />
        {currentPage === 'packages' ? (
          <TrainerPackageView />
        ) : (
          <TrainerDashboard />
        )}
        <LoginModal 
          isOpen={showLoginModal} 
          onClose={() => setShowLoginModal(false)} 
        />
      </div>
    );
  }

  // If user is affiliate, show package sales
  if (user && user.type === 'affiliate') {
    return (
      <div className="app">
        <Navigation 
          onLoginClick={() => setShowLoginModal(true)} 
          onLogoutClick={() => setShowLoginModal(false)}
        />
        <AffiliatePackageSales />
        <LoginModal 
          isOpen={showLoginModal} 
          onClose={() => setShowLoginModal(false)} 
        />
      </div>
    );
  }

  // Always show home page with navigation
  return (
    <div className="app">
      <VideoBackground />
      <Navigation 
        onLoginClick={() => setShowLoginModal(true)} 
        onLogoutClick={() => setShowLoginModal(false)}
      />
      <ContentScroll />
      <LoginModal 
        isOpen={showLoginModal} 
        onClose={() => setShowLoginModal(false)} 
      />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
