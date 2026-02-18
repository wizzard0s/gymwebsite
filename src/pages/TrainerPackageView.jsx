import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/currencyFormatter';
import '../styles/TrainerPackageView.css';

function TrainerPackageView() {
  const { token } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (token) {
      fetchSoldPackages();
    }
  }, [token]);

  const fetchSoldPackages = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/packages/trainer/sold', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch sold packages');
      const data = await response.json();
      setSales(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async (saleId) => {
    if (!window.confirm('Mark this package sale as paid?')) return;

    try {
      setError('');
      const response = await fetch(`http://localhost:5000/api/packages/sales/${saleId}/mark-paid`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'paid' })
      });

      if (!response.ok) throw new Error('Failed to update sale');

      setMessage('Sale marked as paid successfully');
      fetchSoldPackages();
    } catch (err) {
      setError(err.message);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc107',
      sold: '#28a745',
      paid: '#17a2b8',
      used: '#6c757d',
      expired: '#dc3545'
    };
    return colors[status] || '#6c757d';
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: '⏳ Pending Payment',
      sold: '✓ Sale Confirmed',
      paid: '💰 Paid',
      used: '✓ Used',
      expired: '❌ Expired'
    };
    return labels[status] || status;
  };

  const filteredSales = sales.filter(sale => {
    if (filter === 'all') return true;
    return sale.status === filter;
  });

  const stats = {
    total: sales.length,
    pending: sales.filter(s => s.status === 'pending').length,
    sold: sales.filter(s => s.status === 'sold').length,
    paid: sales.filter(s => s.status === 'paid').length,
    revenue: sales
      .filter(s => s.status === 'paid')
      .reduce((sum, s) => sum + parseFloat(s.sale_price), 0)
  };

  // Show login prompt if not authenticated
  if (!token) {
    return (
      <div className="trainer-packages">
        <div className="packages-header">
          <h1>📦 Sold Packages</h1>
          <p>View and manage packages sold on your behalf by affiliates</p>
        </div>
        <div className="alert alert-info">
          ℹ️ Please <strong>log in as a Trainer</strong> to view packages sold on your behalf
        </div>
      </div>
    );
  }

  return (
    <div className="trainer-packages">
      <div className="packages-header">
        <h1>📦 Sold Packages</h1>
        <p>View and manage packages sold on your behalf by affiliates</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {!loading && sales.length > 0 && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="label">Total Sales</span>
            <span className="value">{stats.total}</span>
          </div>
          <div className="stat-card pending">
            <span className="label">Pending Payment</span>
            <span className="value">{stats.pending}</span>
          </div>
          <div className="stat-card confirmed">
            <span className="label">Confirmed Sales</span>
            <span className="value">{stats.sold}</span>
          </div>
          <div className="stat-card paid">
            <span className="label">Received Payment</span>
            <span className="value">{stats.paid}</span>
          </div>
          <div className="stat-card revenue">
            <span className="label">Revenue (Paid)</span>
            <span className="value">{formatPrice(stats.revenue)}</span>
          </div>
        </div>
      )}

      <div className="filter-buttons">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({sales.length})
        </button>
        <button
          className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          Pending ({stats.pending})
        </button>
        <button
          className={`filter-btn ${filter === 'sold' ? 'active' : ''}`}
          onClick={() => setFilter('sold')}
        >
          Confirmed ({stats.sold})
        </button>
        <button
          className={`filter-btn ${filter === 'paid' ? 'active' : ''}`}
          onClick={() => setFilter('paid')}
        >
          Paid ({stats.paid})
        </button>
      </div>

      {loading ? (
        <p className="loading">Loading packages...</p>
      ) : filteredSales.length === 0 ? (
        <p className="no-data">
          {filter === 'all'
            ? 'No packages have been sold yet'
            : `No ${filter} sales to display`}
        </p>
      ) : (
        <div className="sales-list">
          {filteredSales.map(sale => (
            <div key={sale.id} className="sale-card">
              <div className="card-header">
                <div className="header-left">
                  <h3>{sale.package_name}</h3>
                  <p className="affiliate">Sold by: <strong>{sale.affiliate_name}</strong></p>
                </div>
                <span
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(sale.status) }}
                >
                  {getStatusLabel(sale.status)}
                </span>
              </div>

              <div className="card-body">
                <div className="detail-row">
                  <span className="label">Customer:</span>
                  <span className="value">{sale.customer_name}</span>
                </div>
                <div className="detail-row">
                  <span className="label">Phone:</span>
                  <span className="value">{sale.customer_phone}</span>
                </div>
                {sale.customer_email && (
                  <div className="detail-row">
                    <span className="label">Email:</span>
                    <span className="value">{sale.customer_email}</span>
                  </div>
                )}
                <div className="detail-row">
                  <span className="label">Package Size:</span>
                  <span className="value">{sale.total_hours} hours</span>
                </div>

                <div className="financial-row">
                  <div className="financial-item">
                    <span className="label">Sale Price:</span>
                    <span className="value">{formatPrice(sale.sale_price)}</span>
                  </div>
                  <div className="financial-item">
                    <span className="label">Date:</span>
                    <span className="value">{new Date(sale.created_date).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              <div className="card-actions">
                {sale.status === 'sold' && (
                  <button
                    className="btn-mark-paid"
                    onClick={() => handleMarkAsPaid(sale.id)}
                  >
                    ✓ Mark as Paid
                  </button>
                )}
                {sale.status === 'paid' && (
                  <span className="paid-confirmation">
                    ✓ Payment confirmed on {new Date(sale.payment_received_date).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TrainerPackageView;
