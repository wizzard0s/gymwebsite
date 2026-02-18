import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/currencyFormatter';
import TrainerPackageAssignments from './TrainerPackageAssignments';
import '../styles/PackageManager.css';

function PackageManager() {
  const { token } = useAuth();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Form states
  const [newPackage, setNewPackage] = useState({
    name: '',
    description: '',
    totalHours: '',
    price: '',
    defaultAffiliateCommission: ''
  });

  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (token) {
      fetchPackages();
    }
  }, [token]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('http://localhost:5000/api/packages', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch packages');
      const data = await response.json();
      const packageList = (data.data || []).filter(pkg => pkg.status !== 'terminated');
      setPackages(packageList);
    } catch (err) {
      setError(`❌ ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!newPackage.name || !newPackage.totalHours || !newPackage.price || newPackage.defaultAffiliateCommission === '') {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/packages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newPackage.name,
          description: newPackage.description,
          totalHours: parseFloat(newPackage.totalHours),
          price: parseFloat(newPackage.price),
          defaultAffiliateCommission: parseFloat(newPackage.defaultAffiliateCommission)
        })
      });

      if (!response.ok) throw new Error('Failed to create package');

      setMessage('Package created successfully!');
      setNewPackage({
        name: '',
        description: '',
        totalHours: '',
        price: '',
        defaultAffiliateCommission: ''
      });
      setShowCreateModal(false);
      fetchPackages();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePackage = async (packageId) => {
    if (!window.confirm('Are you sure you want to terminate this package?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/packages/${packageId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'terminated' })
      });
      if (!response.ok) throw new Error('Failed to terminate package');
      setMessage('Package terminated successfully');
      fetchPackages();
    } catch (err) {
      setError(err.message);
    }
  };

  // Show login prompt if not authenticated
  if (!token) {
    return (
      <div className="package-manager">
        <div className="package-header">
          <h1>📦 Package Management</h1>
          <p>Create and assign training packages for affiliates to sell</p>
        </div>
        <div className="alert alert-info">
          ℹ️ Please <strong>log in as an Admin or Manager</strong> to view and manage packages
        </div>
      </div>
    );
  }

  return (
    <div className="package-manager">
      <div className="package-header">
        <div className="header-top">
          <h1>📦 Package Management</h1>
          <p>Create and assign training packages for affiliates to sell</p>
        </div>

        <div className="package-tabs">
          <button
            className={`tab-button ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            📋 Package List
          </button>
          <button
            className="tab-button btn-create-pkg"
            onClick={() => {
              setError('');
              setMessage('');
              setShowCreateModal(true);
            }}
          >
            ➕ Create Package
          </button>
          <button
            className={`tab-button ${activeTab === 'assign' ? 'active' : ''}`}
            onClick={() => setActiveTab('assign')}
          >
            � Trainer Assignments
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {/* Package List Tab */}
      {activeTab === 'list' && (
        <div className="package-section">
          <h2>Active Packages</h2>
          {loading ? (
            <p>Loading packages...</p>
          ) : packages.length === 0 ? (
            <p className="no-data">No packages available</p>
          ) : (
            <div className="table-wrapper">
              <table className="package-grid">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Hours</th>
                    <th>Price</th>
                    <th>Commission</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map(pkg => (
                    <tr key={pkg.id}>
                      <td className="package-name">{pkg.name}</td>
                      <td className="package-description">{pkg.description || '-'}</td>
                      <td>{pkg.total_hours}</td>
                      <td className="package-price">{formatPrice(pkg.price)}</td>
                      <td className="package-commission">{formatPrice(pkg.default_affiliate_commission)}</td>
                      <td className="status-cell">
                        <span className={`status-badge status-${pkg.status || 'active'}`}>
                          {(pkg.status || 'active').charAt(0).toUpperCase() + (pkg.status || 'active').slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create Package Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Package</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={(e) => {
              handleCreatePackage(e);
            }} className="package-form">
              <div className="form-group">
                <label htmlFor="name">Package Name *</label>
                <input
                  id="name"
                  type="text"
                  placeholder="e.g., Gold Bundle - 20 Hours"
                  value={newPackage.name}
                  onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  placeholder="Describe what's included in this package"
                  rows="3"
                  value={newPackage.description}
                  onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="hours">Total Hours *</label>
                  <input
                    id="hours"
                    type="number"
                    step="0.5"
                    placeholder="e.g., 20"
                    value={newPackage.totalHours}
                    onChange={(e) => setNewPackage({ ...newPackage, totalHours: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="price">Price (R) *</label>
                  <input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 500.00"
                    value={newPackage.price}
                    onChange={(e) => setNewPackage({ ...newPackage, price: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="commission">Affiliate Commission (R) *</label>
                  <input
                    id="commission"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 50.00"
                    value={newPackage.defaultAffiliateCommission}
                    onChange={(e) => setNewPackage({ ...newPackage, defaultAffiliateCommission: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  Create Package
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Trainer Assignments Tab */}
      {activeTab === 'assign' && <TrainerPackageAssignments />}
    </div>
  );
}

export default PackageManager;
