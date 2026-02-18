import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PackageManager from './PackageManager';
import '../styles/AdminDashboard.css';

function AdminDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    type: 'user',
    auth_type: 'local'
  });

  // Fetch users on component mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost:5000/api/users');
      const data = await response.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (error) {
      setMessage(`Error fetching users: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('');

    // Validation
    if (!formData.username || !formData.password) {
      setMessage('Username and password are required');
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 8) {
      setMessage('Password must be at least 8 characters');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        setMessage(`✅ User "${formData.username}" created successfully!`);
        setFormData({
          username: '',
          password: '',
          email: '',
          type: 'user',
          auth_type: 'local'
        });
        setShowForm(false);
        fetchUsers(); // Refresh user list
      } else {
        setMessage(`❌ ${data.message}`);
      }
    } catch (error) {
      setMessage(`Error creating user: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: 'DELETE'
      });

      const data = await response.json();

      if (data.success) {
        setMessage(`✅ User deleted successfully!`);
        fetchUsers();
      } else {
        setMessage(`❌ ${data.message}`);
      }
    } catch (error) {
      setMessage(`Error deleting user: ${error.message}`);
    }
  };

  return (
    <div className="admin-dashboard">
      {/* Navigation Bar */}
      <nav className="admin-navbar">
        <div className="admin-navbar-container">
          <div className="admin-brand">
            <h1>⚙️ Admin Panel</h1>
          </div>
          <div className="admin-user-info">
            <span>Welcome, <strong>{user?.username}</strong></span>
            <button className="logout-btn" onClick={logout}>Logout</button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="admin-container">
        {/* Admin Tabs */}
        <div className="admin-tabs">
          <button 
            className={`tab-button ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            👥 User Management
          </button>
          <button 
            className={`tab-button ${activeTab === 'packages' ? 'active' : ''}`}
            onClick={() => setActiveTab('packages')}
          >
            📦 Package Management
          </button>
        </div>

        {/* User Management Section */}
        {activeTab === 'users' && (
          <div className="tab-content">
        {/* Header */}
        <div className="admin-header">
          <h2>User Management</h2>
          <button 
            className="add-user-btn"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? '❌ Cancel' : '➕ Add New User'}
          </button>
        </div>

        {/* Messages */}
        {message && (
          <div className="admin-message">
            {message}
          </div>
        )}

        {/* Add User Form */}
        {showForm && (
          <div className="add-user-form-container">
            <h3>Create New User</h3>
            <form onSubmit={handleSubmit} className="add-user-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="username">Username *</label>
                  <input
                    id="username"
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    placeholder="Enter username"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password *</label>
                  <input
                    id="password"
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter password (min 8 chars)"
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter email (optional)"
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="type">User Type *</label>
                  <select
                    id="type"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    required
                    disabled={isLoading}
                  >
                    <option value="user">User</option>
                    <option value="manager">Manager</option>
                    <option value="affiliate">Affiliate</option>
                    <option value="agent">Agent</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="auth_type">Authentication Type</label>
                <select
                  id="auth_type"
                  name="auth_type"
                  value={formData.auth_type}
                  onChange={handleInputChange}
                  disabled={isLoading}
                >
                  <option value="local">Local</option>
                </select>
                <small>Currently only local authentication is supported</small>
              </div>

              <button 
                type="submit" 
                className="submit-btn"
                disabled={isLoading}
              >
                {isLoading ? 'Creating...' : 'Create User'}
              </button>
            </form>
          </div>
        )}

        {/* Users Table */}
        {!showForm && (
        <div className="users-table-container">
          <h3>Registered Users ({users.length})</h3>
          
          {isLoading && !users.length ? (
            <div className="loading">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="no-users">No users found</div>
          ) : (
            <div className="table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Type</th>
                    <th>Auth Type</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td className="username-cell">{u.username}</td>
                      <td>{u.email || '-'}</td>
                      <td>
                        <span className={`type-badge type-${u.type}`}>
                          {u.type}
                        </span>
                      </td>
                      <td>{u.auth_type}</td>
                      <td>
                        <span className={`status-badge ${u.is_active ? 'active' : 'inactive'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="date-cell">
                        {new Date(u.created_date).toLocaleDateString()}
                      </td>
                      <td className="actions-cell">
                        {u.id !== 1 && (
                          <button 
                            className="delete-btn"
                            onClick={() => handleDeleteUser(u.id)}
                            title="Delete user"
                          >
                            🗑️
                          </button>
                        )}
                        {u.id === 1 && <span className="protected">Protected</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}
        </div>
        )}

        {/* Package Management Section */}
        {activeTab === 'packages' && (
          <div className="tab-content">
            <PackageManager />
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;