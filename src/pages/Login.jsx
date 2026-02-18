import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/Login.css';

function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('M@M@5t3r_1234_!@#$');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/users/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Invalid username or password');
      } else {
        login({
          id: data.user.id,
          username: data.user.username,
          type: data.user.type,
          auth_type: data.user.auth_type
        });
      }
    } catch (err) {
      setError('Login failed: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-video-bg">
        <video 
          autoPlay 
          muted 
          loop 
          playsInline
          className="login-background-video"
        >
          <source 
            src="https://videos.pexels.com/video-files/3195386/3195386-sd_640_360_30fps.mp4" 
            type="video/mp4"
          />
        </video>
        <div className="login-overlay"></div>
      </div>

      <div className="login-form-container">
        <div className="login-card">
          <div className="login-header">
            <h1>💪 GymFit Admin</h1>
            <p>Admin Portal</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                disabled={isLoading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                disabled={isLoading}
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button 
              type="submit" 
              className="login-button"
              disabled={isLoading}
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="login-footer">
            <p>Demo Credentials:</p>
            <p className="demo-text">
              Username: <code>admin</code><br/>
              Password: <code>M@M@5t3r_1234_!@#$</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
