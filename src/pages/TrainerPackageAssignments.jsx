import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/currencyFormatter';
import '../styles/TrainerPackageAssignments.css';

function TrainerPackageAssignments() {
  const { token } = useAuth();
  const [trainers, setTrainers] = useState([]);
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [formData, setFormData] = useState({
    packageId: '',
    commissionOverride: ''
  });
  const [packages, setPackages] = useState([]);
  const recordsPerPage = 20;

  useEffect(() => {
    if (token) {
      fetchTrainersWithPackages();
      fetchPackages();
    }
  }, [token]);

  const fetchTrainersWithPackages = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('http://localhost:5000/api/packages/trainers/assignments/list', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch trainers');
      const data = await response.json();
      setTrainers(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/packages', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch packages');
      const data = await response.json();
      setPackages((data.data || []).filter(pkg => pkg.status !== 'terminated'));
    } catch (err) {
      console.error('Error fetching packages:', err);
    }
  };

  const handleTrainerSelect = (e) => {
    const trainerId = e.target.value;
    setSelectedTrainerId(trainerId);
    setCurrentPage(1);
    if (trainerId) {
      const trainer = trainers.find(t => t.id === parseInt(trainerId));
      setSelectedTrainer(trainer);
    } else {
      setSelectedTrainer(null);
    }
    setError('');
    setMessage('');
  };

  const handleAssignPackage = async (e) => {
    e.preventDefault();
    if (!formData.packageId) {
      setError('Please select a package');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/packages/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trainerId: parseInt(selectedTrainerId),
          packageId: parseInt(formData.packageId),
          commissionOverride: formData.commissionOverride ? parseFloat(formData.commissionOverride) : null
        })
      });

      if (!response.ok) throw new Error('Failed to assign package');

      setMessage('Package assigned successfully!');
      setShowModal(false);
      setFormData({ packageId: '', commissionOverride: '' });
      setCurrentPage(1);
      fetchTrainersWithPackages();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleAssignment = async (assignmentId, currentStatus) => {
    try {
      const response = await fetch(`http://localhost:5000/api/packages/assignment/${assignmentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ is_available: !currentStatus })
      });

      if (!response.ok) throw new Error('Failed to update assignment');

      setMessage(`Package assignment marked as ${!currentStatus ? 'active' : 'inactive'}`);
      fetchTrainersWithPackages();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!token) {
    return (
      <div className="trainer-assignments">
        <div className="assignments-header">
          <h1>📦 Trainer Package Assignments</h1>
        </div>
        <div className="alert alert-info">
          ℹ️ Please <strong>log in as an Admin or Manager</strong> to manage trainer packages
        </div>
      </div>
    );
  }

  // Calculate pagination
  const paginatedPackages = selectedTrainer ? selectedTrainer.packages.slice(
    (currentPage - 1) * recordsPerPage,
    currentPage * recordsPerPage
  ) : [];
  const totalPages = selectedTrainer ? Math.ceil(selectedTrainer.packages.length / recordsPerPage) : 0;

  return (
    <div className="trainer-assignments">
      <div className="assignments-header">
        <h1>📦 Trainer Package Assignments</h1>
        <p>Manage packages assigned to trainers</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="assignments-controls">
        <div className="filter-group">
          <label htmlFor="trainer-select">Select Trainer:</label>
          <select
            id="trainer-select"
            value={selectedTrainerId}
            onChange={handleTrainerSelect}
            disabled={loading || trainers.length === 0}
          >
            <option value="">Choose a trainer...</option>
            {trainers.map(trainer => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.username} ({trainer.packages.length} packages)
              </option>
            ))}
          </select>
        </div>

        {selectedTrainer && (
          <button
            className="btn-assign-new"
            onClick={() => {
              setError('');
              setMessage('');
              setShowModal(true);
            }}
          >
            ➕ Assign Package
          </button>
        )}
      </div>

      {selectedTrainer ? (
        <div className="assignments-table-container">
          {selectedTrainer.packages.length === 0 ? (
            <p className="no-packages">No packages assigned to {selectedTrainer.username}</p>
          ) : (
            <>
              <table className="assignments-table">
                <thead>
                  <tr>
                    <th>Package Name</th>
                    <th>Hours</th>
                    <th>Base Price</th>
                    <th>Commission</th>
                    <th>Override Commission</th>
                    <th>Status</th>
                    <th className="actions-col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPackages.map(pkg => (
                    <tr key={pkg.assignment_id}>
                      <td className="package-name">{pkg.name}</td>
                      <td>{pkg.total_hours}</td>
                      <td>{formatPrice(pkg.price)}</td>
                      <td>{formatPrice(pkg.default_affiliate_commission)}</td>
                      <td>
                        {pkg.commission_override !== null ? (
                          <span className="override-badge">
                            {formatPrice(pkg.commission_override)}
                          </span>
                        ) : (
                          <span className="no-override">-</span>
                        )}
                      </td>
                      <td>
                        <span className={`status-badge ${pkg.is_available ? 'active' : 'inactive'}`}>
                          {pkg.is_available ? '✓ Active' : '✗ Inactive'}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button
                          className={`btn-toggle ${pkg.is_available ? 'btn-deactivate' : 'btn-activate'}`}
                          onClick={() => handleToggleAssignment(pkg.assignment_id, pkg.is_available)}
                          title={pkg.is_available ? 'Click to deactivate' : 'Click to activate'}
                        >
                          {pkg.is_available ? '✓ Deactivate' : '✓ Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {totalPages > 1 && (
                <div className="pagination-controls">
                  <button
                    className="btn-pagination"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    ← Previous
                  </button>
                  <span className="pagination-info">
                    Page {currentPage} of {totalPages} ({selectedTrainer.packages.length} total records)
                  </span>
                  <button
                    className="btn-pagination"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="no-selection">
          <p>👈 Select a trainer from the dropdown to view and manage their package assignments</p>
        </div>
      )}

      {/* Assign Package Modal */}
      {showModal && selectedTrainer && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Assign Package to {selectedTrainer.username}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            <form onSubmit={handleAssignPackage} className="assignment-form">
              <div className="form-group">
                <label htmlFor="package">Select Package *</label>
                <select
                  id="package"
                  value={formData.packageId}
                  onChange={(e) => setFormData({ ...formData, packageId: e.target.value })}
                >
                  <option value="">Choose a package...</option>
                  {packages.map(pkg => {
                    const isAlreadyAssigned = selectedTrainer.packages.some(
                      p => p.package_id === pkg.id
                    );
                    return (
                      <option key={pkg.id} value={pkg.id} disabled={isAlreadyAssigned}>
                        {pkg.name} - {formatPrice(pkg.price)} {isAlreadyAssigned ? '(Already assigned)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="commission">Commission Override (R) - Optional</label>
                <input
                  id="commission"
                  type="number"
                  step="0.01"
                  placeholder="Leave blank to use default commission"
                  value={formData.commissionOverride}
                  onChange={(e) => setFormData({ ...formData, commissionOverride: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="submit" className="btn-primary">
                  Assign Package
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainerPackageAssignments;
