import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/currencyFormatter';
import '../styles/AffiliatePackageSales.css';

function AffiliatePackageSales() {
  const { token, user } = useAuth();
  const [activeTab, setActiveTab] = useState('sell');
  const [trainers, setTrainers] = useState([]);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [packages, setPackages] = useState([]);
  const [mySales, setMySales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Sale form state
  const [saleForm, setSaleForm] = useState({
    packageId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    salePrice: ''
  });

  useEffect(() => {
    if (token) {
      fetchTrainers();
      fetchMySales();
    }
  }, [token]);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/trainers', {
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

  const handleSelectTrainer = async (trainerId) => {
    setSelectedTrainer(trainerId);
    setPackages([]);
    setError('');
    setMessage('');

    try {
      const response = await fetch(
        `http://localhost:5000/api/packages/trainers/${trainerId}/available`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error('Failed to fetch packages');
      const data = await response.json();
      const packageList = data.data || [];
      setPackages(packageList);
      if (packageList.length === 0) {
        setMessage('ℹ️ No packages available for this trainer yet');
      }
    } catch (err) {
      setError(`❌ Error: ${err.message}`);
      setPackages([]);
    }
  };

  const fetchMySales = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/packages/sales/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch sales');
      const data = await response.json();
      setMySales(data.data?.sales || []);
    } catch (err) {
      console.error('Error fetching sales:', err);
    }
  };

  const handleSellPackage = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (
      !saleForm.packageId ||
      !saleForm.customerName ||
      !saleForm.customerPhone ||
      !saleForm.salePrice
    ) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/packages/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          packageId: parseInt(saleForm.packageId),
          trainerId: selectedTrainer,
          customerName: saleForm.customerName,
          customerEmail: saleForm.customerEmail,
          customerPhone: saleForm.customerPhone,
          salePrice: parseFloat(saleForm.salePrice)
        })
      });

      if (!response.ok) throw new Error('Failed to record sale');

      const data = await response.json();
      setMessage(
        `Sale recorded! Commission earned: ${formatPrice(data.data.commissionAmount)}`
      );

      // Reset form
      setSaleForm({
        packageId: '',
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        salePrice: ''
      });

      // Refresh sales
      fetchMySales();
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
      paid: '💰 Paid to Trainer',
      used: '✓ Used',
      expired: '❌ Expired'
    };
    return labels[status] || status;
  };

  // Show login prompt if not authenticated
  if (!token) {
    return (
      <div className="affiliate-sales">
        <div className="sales-header">
          <h1>💼 Package Sales Center</h1>
          <p>Sell training packages on behalf of trainers and track your commissions</p>
        </div>
        <div className="alert alert-info">
          ℹ️ Please <strong>log in as an Affiliate</strong> to sell packages and view your commissions
        </div>
      </div>
    );
  }

  return (
    <div className="affiliate-sales">
      <div className="sales-header">
        <h1>💼 Package Sales Center</h1>
        <p>Sell training packages on behalf of trainers and track your commissions</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="sales-tabs">
        <button
          className={`tab-button ${activeTab === 'sell' ? 'active' : ''}`}
          onClick={() => setActiveTab('sell')}
        >
          💰 Sell Package
        </button>
        <button
          className={`tab-button ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => setActiveTab('sales')}
        >
          📊 My Sales & Commissions
        </button>
      </div>

      {/* Sell Package Tab */}
      {activeTab === 'sell' && (
        <div className="sales-section">
          <h2>Sell a Package</h2>

          {/* Step 1: Select Trainer */}
          <div className="step">
            <h3>Step 1: Select Trainer</h3>
            {loading ? (
              <p>Loading trainers...</p>
            ) : trainers.length === 0 ? (
              <p className="no-data">No trainers available</p>
            ) : (
              <div className="trainer-grid">
                {trainers.map(trainer => (
                  <button
                    key={trainer.id}
                    className={`trainer-card ${selectedTrainer === trainer.id ? 'selected' : ''}`}
                    onClick={() => handleSelectTrainer(trainer.id)}
                  >
                    <span className="trainer-name">{trainer.username}</span>
                    <span className="checkmark">✓</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Select Package */}
          {selectedTrainer && (
            <div className="step">
              <h3>Step 2: Select Package</h3>
              {packages.length === 0 ? (
                <p className="no-data">
                  No packages available for this trainer. Contact admin.
                </p>
              ) : (
                <div className="package-list">
                  {packages.map(pkg => (
                    <div
                      key={pkg.id}
                      className={`package-option ${saleForm.packageId === String(pkg.id) ? 'selected' : ''}`}
                      onClick={() => setSaleForm({ ...saleForm, packageId: String(pkg.id) })}
                    >
                      <div className="option-header">
                        <h4>{pkg.name}</h4>
                        <span className="commission-badge" style={{ backgroundColor: '#28a745' }}>
                          💵 {formatPrice(pkg.commission_override !== null ? pkg.commission_override : pkg.default_affiliate_commission)} Commission
                        </span>
                      </div>
                      <p>{pkg.description}</p>
                      <div className="option-details">
                        <span>{pkg.total_hours} hours</span>
                        <span className="price">{formatPrice(pkg.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Customer Details */}
          {selectedTrainer && saleForm.packageId && (
            <div className="step">
              <h3>Step 3: Customer Details</h3>
              <form onSubmit={handleSellPackage} className="sale-form">
                <div className="form-group">
                  <label htmlFor="name">Customer Name *</label>
                  <input
                    id="name"
                    type="text"
                    placeholder="Full name"
                    value={saleForm.customerName}
                    onChange={(e) => setSaleForm({ ...saleForm, customerName: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Customer Phone *</label>
                  <input
                    id="phone"
                    type="tel"
                    placeholder="Phone number"
                    value={saleForm.customerPhone}
                    onChange={(e) => setSaleForm({ ...saleForm, customerPhone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Customer Email</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="Email address"
                    value={saleForm.customerEmail}
                    onChange={(e) => setSaleForm({ ...saleForm, customerEmail: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="price">Sale Price (R) *</label>
                  <input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="Price customer will pay"
                    value={saleForm.salePrice}
                    onChange={(e) => setSaleForm({ ...saleForm, salePrice: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn-primary">
                  Record Sale
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Sales & Commissions Tab */}
      {activeTab === 'sales' && (
        <div className="sales-section">
          <h2>My Sales & Commissions</h2>

          {mySales.length === 0 ? (
            <p className="no-data">You haven't sold any packages yet</p>
          ) : (
            <>
              <div className="commission-summary">
                <div className="summary-card">
                  <span className="label">Total Sales</span>
                  <span className="value">{mySales.length}</span>
                </div>
                <div className="summary-card pending">
                  <span className="label">Pending Commission</span>
                  <span className="value">
                    {formatPrice(
                      mySales
                        .filter(s => s.status === 'sold' && s.commission_paid_date === null)
                        .reduce((sum, s) => sum + parseFloat(s.commission_amount), 0)
                    )}
                  </span>
                </div>
                <div className="summary-card paid">
                  <span className="label">Commission Received</span>
                  <span className="value">
                    {formatPrice(
                      mySales
                        .filter(s => s.commission_paid_date !== null)
                        .reduce((sum, s) => sum + parseFloat(s.commission_amount), 0)
                    )}
                  </span>
                </div>
              </div>

              <div className="sales-table">
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Package</th>
                      <th>Trainer</th>
                      <th>Sale Price</th>
                      <th>Commission</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySales.map(sale => (
                      <tr key={sale.id}>
                        <td>
                          <div className="customer-info">
                            <span className="name">{sale.customer_name}</span>
                            <span className="phone">{sale.customer_phone}</span>
                          </div>
                        </td>
                        <td>{sale.package_name}</td>
                        <td>{sale.trainer_name}</td>
                        <td>{formatPrice(sale.sale_price)}</td>
                        <td className="commission">
                          {formatPrice(sale.commission_amount)}
                          {sale.commission_paid_date && (
                            <span className="paid-indicator">✓ Paid</span>
                          )}
                        </td>
                        <td>
                          <span
                            className="status-badge"
                            style={{ backgroundColor: getStatusColor(sale.status) }}
                          >
                            {getStatusLabel(sale.status)}
                          </span>
                        </td>
                        <td>{new Date(sale.created_date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default AffiliatePackageSales;
