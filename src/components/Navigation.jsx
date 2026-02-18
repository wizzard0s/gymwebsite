import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/Navigation.css';

function Navigation({ onLoginClick, onLogoutClick, onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const handleLogout = () => {
    logout();
    onLogoutClick?.();
    setIsOpen(false);
  };

  const handleLoginClick = () => {
    onLoginClick?.();
    setIsOpen(false);
  };

  const handleNavigate = (page) => {
    onNavigate?.(page);
    setIsOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <h1>💪 GymFit</h1>
        </div>
        
        <button className="menu-toggle" onClick={toggleMenu}>
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul className={`navbar-menu ${isOpen ? 'active' : ''}`}>
          <li><a href="#home" onClick={() => setIsOpen(false)}>Home</a></li>
          <li><a href="#about" onClick={() => setIsOpen(false)}>About</a></li>
          <li><a href="#classes" onClick={() => setIsOpen(false)}>Classes</a></li>
          <li><a href="#pricing" onClick={() => setIsOpen(false)}>Pricing</a></li>
          <li><a href="#contact" onClick={() => setIsOpen(false)}>Contact</a></li>

          {/* Admin/Manager Navigation */}
          {user && ['admin', 'manager'].includes(user.type) && (
            <li><a href="#admin" onClick={() => { setIsOpen(false); }}>⚙️ Admin Panel</a></li>
          )}

          {/* Trainer Navigation */}
          {user && user.type === 'trainer' && (
            <li><a href="#trainer" onClick={() => { handleNavigate('packages'); }}>📦 Sold Packages</a></li>
          )}
        </ul>

        <div className="navbar-auth">
          {user ? (
            <div className="user-menu">
              <span className="user-name">{user.username}</span>
              <span className="user-type">{user.type}</span>
              <button className="logout-link" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <button className="login-link" onClick={handleLoginClick}>
              Login
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navigation;
