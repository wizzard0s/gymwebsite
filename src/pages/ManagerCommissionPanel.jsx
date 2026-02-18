import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/currencyFormatter';
import '../styles/ManagerCommissionPanel.css';

function ManagerCommissionPanel() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('pending');
  const [pendingCommissions, setPendingCommissions] = useState([]);
  const [payoutHistory, setPayoutHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedAffiliates, setSelectedAffiliates] = useState(new Set());

  useEffect(() => {
    if (token) {
      fetchPendingCommissions();
      fetchPayoutHistory();
    }
  }, [token]);

  const fetchPendingCommissions = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5000/api/packages/commissions/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch commissions');
      const data = await response.json();
      setPendingCommissions(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayoutHistory = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/packages/commissions/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      setPayoutHistory(data.data || []);
    } catch (err) {
      console.error('Error fetching payout history:', err);
    }
  };

  const handleSelectAffiliate = (affiliateId) => {
    const newSelected = new Set(selectedAffiliates);
    if (newSelected.has(affiliateId)) {
      newSelected.delete(affiliateId);
    } else {
      newSelected.add(affiliateId);
    }
    setSelectedAffiliates(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedAffiliates.size === pendingCommissions.length) {
      setSelectedAffiliates(new Set());
    } else {
      setSelectedAffiliates(new Set(pendingCommissions.map(c => c.id)));
    }
  };

  const handleMarkCommissionsPaid = async () => {
    if (selectedAffiliates.size === 0) {
      setError('Please select at least one affiliate');
      return;
    }

    const selectedList = Array.from(selectedAffiliates);
    let processedCount = 0;

    try {
      setError('');
      setMessage('');

      for (const affiliateId of selectedList) {
        const affiliate = pendingCommissions.find(c => c.id === affiliateId);
        if (!affiliate) continue;

        // Get sales for this affiliate that are pending commission payment
        // Need to fetch full sales data to get sale IDs
        const salesResponse = await fetch(
          `http://localhost:5000/api/packages/affiliate/${affiliateId}/pending-sales`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (!salesResponse.ok) continue;

        const salesData = await salesResponse.json();
        const salesIds = (salesData.data || []).map(s => s.id);

        if (salesIds.length === 0) continue;

        // Mark commission as paid
        const response = await fetch(
          `http://localhost:5000/api/packages/commissions/mark-paid/${affiliateId}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ salesIds })
          }
        );

        if (response.ok) {
          processedCount++;
        }
      }

      setMessage(
        `Commission payout processed for ${processedCount} affiliate${processedCount !== 1 ? 's' : ''}`
      );
      setSelectedAffiliates(new Set());
      fetchPendingCommissions();
      fetchPayoutHistory();
    } catch (err) {
      setError(err.message);
    }
  };

  const getTotalPending = () => {
    return pendingCommissions.reduce((sum, c) => sum + parseFloat(c.pending_amount || 0), 0);
  };

  return (
    <div className="commission-panel">
      <div className="panel-header">
        <h1>💵 Affiliate Commission Management</h1>
        <p>Track and process affiliate commission payouts</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="panel-tabs">
        <button
          className={`tab-button ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          ⏳ Pending Commissions
        </button>
        <button
          className={`tab-button ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📊 Payout History
        </button>
      </div>

      {/* Pending Commissions Tab */}
      {activeTab === 'pending' && (
        <div className="panel-section">
          <h2>Pending Commission Payouts</h2>

          {loading ? (
            <p className="loading">Loading commissions...</p>
          ) : pendingCommissions.length === 0 ? (
            <p className="no-data">No pending commissions at this time</p>
          ) : (
            <>
              <div className="commission-summary">
                <div className="summary-item">
                  <span className="label">Affiliates with pending commissions:</span>
                  <span className="value">{pendingCommissions.length}</span>
                </div>
                <div className="summary-item highlight">
                  <span className="label">Total amount to pay:</span>
                  <span className="value">{formatPrice(getTotalPending())}</span>
                </div>
              </div>

              <div className="commission-table">
                <div className="table-header">
                  <div className="checkbox-col">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedAffiliates.size === pendingCommissions.length && pendingCommissions.length > 0}
                      title="Select all"
                    />
                  </div>
                  <div className="affiliate-col">Affiliate</div>
                  <div className="sales-col">Sales</div>
                  <div className="pending-col">Pending Amount</div>
                  <div className="paid-col">Total Paid</div>
                </div>

                {pendingCommissions.map(commission => (
                  <div key={commission.id} className="table-row">
                    <div className="checkbox-col">
                      <input
                        type="checkbox"
                        checked={selectedAffiliates.has(commission.id)}
                        onChange={() => handleSelectAffiliate(commission.id)}
                      />
                    </div>
                    <div className="affiliate-col">
                      <span className="affiliate-name">{commission.username}</span>
                    </div>
                    <div className="sales-col">{commission.sales_count}</div>
                    <div className="pending-col">
                      <span className="pending-amount">
                        {formatPrice(commission.pending_amount || 0)}
                      </span>
                    </div>
                    <div className="paid-col">
                      <span className="paid-amount">
                        {formatPrice(commission.paid_amount || 0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {selectedAffiliates.size > 0 && (
                <div className="action-bar">
                  <span className="selection-info">
                    {selectedAffiliates.size} affiliate{selectedAffiliates.size !== 1 ? 's' : ''} selected
                  </span>
                  <button className="btn-process" onClick={handleMarkCommissionsPaid}>
                    ✓ Process Payout
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Payout History Tab */}
      {activeTab === 'history' && (
        <div className="panel-section">
          <h2>Commission Payout History</h2>

          {payoutHistory.length === 0 ? (
            <p className="no-data">No payouts have been processed yet</p>
          ) : (
            <div className="history-table">
              <div className="table-header">
                <div className="date-col">Date</div>
                <div className="affiliate-col">Affiliate</div>
                <div className="amount-col">Amount Paid</div>
                <div className="sales-col">Sales Count</div>
                <div className="processed-col">Processed By</div>
              </div>

              {payoutHistory.map(payout => (
                <div key={payout.id} className="table-row">
                  <div className="date-col">
                    {new Date(payout.processed_date).toLocaleDateString()}
                  </div>
                  <div className="affiliate-col">{payout.affiliate_name}</div>
                  <div className="amount-col">
                    <span className="paid-badge">{formatPrice(payout.total_amount)}</span>
                  </div>
                  <div className="sales-col">
                    {payout.sales_included ? JSON.parse(payout.sales_included).length : 0}
                  </div>
                  <div className="processed-col">{payout.processed_by || 'System'}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ManagerCommissionPanel;
