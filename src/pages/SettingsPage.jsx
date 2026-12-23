import React, { useState, useEffect } from 'react';
import { SynoxDB } from '../lib/synoxDB';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import Toast from '../components/common/Toast';
import { useNavigate } from 'react-router-dom';

const SettingsPage = () => {
  const [user, setUser] = useState(null);
  const [paperless, setPaperless] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [domesticLimit, setDomesticLimit] = useState(5000);
  const [intlLimit, setIntlLimit] = useState(15000);
  const [limitLocked, setLimitLocked] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const handleLimitIncrease = (e) => {
    e.preventDefault();
    if (limitLocked) return;
    
    setToast({ tone: 'info', message: 'Limit request submitted. Your new limits take effect after a 24-hour verification hold.' });
    setLimitLocked(true);
    
    // Save to local storage
    const userId = sessionStorage.getItem('synox_user_id');
    const data = {
      requestTime: Date.now(),
      pendingDomestic: domesticLimit,
      pendingIntl: intlLimit
    };
    localStorage.setItem(`synox_limits_${userId}`, JSON.stringify(data));
  };

  useEffect(() => {
    const userId = sessionStorage.getItem('synox_user_id');
    if (!userId) {
      navigate('/login');
      return;
    }

    const limitsData = localStorage.getItem(`synox_limits_${userId}`);
    if (limitsData) {
      const data = JSON.parse(limitsData);
      const timeDiff = Date.now() - data.requestTime;
      if (timeDiff >= 24 * 60 * 60 * 1000) {
        setDomesticLimit(data.pendingDomestic);
        setIntlLimit(data.pendingIntl);
        localStorage.removeItem(`synox_limits_${userId}`);
        setLimitLocked(false);
      } else {
        setDomesticLimit(data.pendingDomestic);
        setIntlLimit(data.pendingIntl);
        setLimitLocked(true);
      }
    }

    const loadData = async () => {
      const userData = await SynoxDB.getUserById(userId);
      setUser(userData);
    };
    loadData();
  }, [navigate]);

  const handlePreferencesSubmit = (e) => {
    e.preventDefault();
    setToast({ tone: 'success', message: 'Banking preferences saved.' });
  };

  if (!user) return null;

  return (
    <DashboardLayout>
      <div id="banking-settings-section" className="content-section animate-fade-in-up">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <div className="page-header-subtitle">Account</div>
            <h1 className="page-header-title">Banking Settings</h1>
          </div>
        </div>

        <Toast
          message={toast?.message}
          tone={toast?.tone}
          onDismiss={() => setToast(null)}
        />

        <div className="row g-4">
          {/* Limits & Alerts (Now First) */}
          <div className="col-lg-6">
            <div className="row g-4 h-100">
              {/* Daily Limits */}
              <div className="col-12 delay-100 animate-fade-in-up">
                <div className="neo-card p-4 p-md-5">
                  <h5 className="fw-bold mb-4 pb-3 border-bottom" style={{ color: '#002D72' }}>
                    Transfer Limits
                  </h5>
                  <form onSubmit={handleLimitIncrease} className="d-flex flex-column gap-3">
                    <div className="d-flex justify-content-between align-items-center">
                      <div className="w-50 pe-2">
                        <label className="fw-bold d-block text-truncate" htmlFor="domestic-limit">Domestic Daily</label>
                        <small className="text-muted d-block text-truncate">Max allowed per day.</small>
                      </div>
                      <div className="input-group input-group-sm w-50 shadow-sm rounded border overflow-hidden">
                        <span className="input-group-text bg-light border-0 fw-bold">$</span>
                        <input type="number" min="0" step="100" id="domestic-limit" className="form-control border-0 fw-bold shadow-none text-end" value={domesticLimit} onChange={(e) => setDomesticLimit(e.target.value)} disabled={limitLocked} />
                      </div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <div className="w-50 pe-2">
                        <label className="fw-bold d-block text-truncate" htmlFor="intl-limit">International Transfer</label>
                        <small className="text-muted d-block text-truncate">Max per transfer.</small>
                      </div>
                      <div className="input-group input-group-sm w-50 shadow-sm rounded border overflow-hidden">
                        <span className="input-group-text bg-light border-0 fw-bold">$</span>
                        <input type="number" min="0" step="100" id="intl-limit" className="form-control border-0 fw-bold shadow-none text-end" value={intlLimit} onChange={(e) => setIntlLimit(e.target.value)} disabled={limitLocked} />
                      </div>
                    </div>
                    <button type="submit" disabled={limitLocked} className={`btn-premium-navy w-100 mt-2 py-3 d-flex justify-content-center align-items-center transition-all`} style={{ background: limitLocked ? '#6c757d' : '', border: 'none' }}>
                      {limitLocked ? 'Pending 24h Verification' : 'Update Limits'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Notification Alerts */}
              <div className="col-12 flex-grow-1 delay-200 animate-fade-in-up">
                <div className="neo-card p-4 p-md-5 h-100">
                  <h5 className="fw-bold mb-4 pb-3 border-bottom" style={{ color: '#002D72' }}>
                    Transaction Alerts
                  </h5>
                  <div className="d-flex flex-column gap-4">
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <label className="fw-bold d-block" htmlFor="sms-alerts"><i className="fas fa-sms text-primary me-2" aria-hidden="true"></i> SMS Notifications</label>
                        <small className="text-muted" id="sms-alerts-help">For transactions over $500.</small>
                      </div>
                      <div className="form-check form-switch fs-4 border-0">
                        <input className="form-check-input" type="checkbox" id="sms-alerts" aria-describedby="sms-alerts-help" checked={smsAlerts} onChange={() => setSmsAlerts(!smsAlerts)} style={{ cursor: 'pointer' }} />
                      </div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <label className="fw-bold d-block" htmlFor="email-alerts"><i className="fas fa-envelope text-primary me-2" aria-hidden="true"></i> Email Alerts</label>
                        <small className="text-muted" id="email-alerts-help">For all wire transfers and deposits.</small>
                      </div>
                      <div className="form-check form-switch fs-4 border-0">
                        <input className="form-check-input" type="checkbox" id="email-alerts" aria-describedby="email-alerts-help" checked={emailAlerts} onChange={() => setEmailAlerts(!emailAlerts)} style={{ cursor: 'pointer' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Account & Statement Preferences (Now Second) */}
          <div className="col-lg-6 delay-300 animate-fade-in-up">
            <div className="neo-card p-4 p-md-5 h-100">
              <h5 className="fw-bold mb-4 pb-3 border-bottom" style={{ color: '#002D72' }}>
                Account Settings
              </h5>

              <form onSubmit={handlePreferencesSubmit}>
                <div className="form-group mb-4">
                  <label className="small fw-bold text-muted text-uppercase mb-2" htmlFor="default-account">Primary Default Account</label>
                  <select id="default-account" className="form-select form-control-lg border-0 bg-light shadow-none fw-bold" style={{ borderRadius: '10px', height: '52px' }}>
                    <option value="checking">Main Savings (.... {user.account_number?.slice(-4)})</option>
                    <option value="us">US Operating (.... 5021)</option>
                    <option value="intl">International Euro (.... 1140)</option>
                  </select>
                  <small className="text-muted mt-2 d-block">This account will be selected by default for domestic transfers and bill payments.</small>
                </div>

                <div className="p-4 bg-light rounded-3 border border-light mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="fw-bold text-dark mb-0" htmlFor="paperless"><i className="fas fa-leaf text-success me-2" aria-hidden="true"></i> Paperless Statements</label>
                    <div className="form-check form-switch fs-4">
                      <input className="form-check-input flex-shrink-0" type="checkbox" id="paperless" checked={paperless} onChange={() => setPaperless(!paperless)} style={{ cursor: 'pointer' }} />
                    </div>
                  </div>
                  <small className="text-muted d-block pe-4">Receive monthly account statements exclusively digitally via the Statements portal.</small>
                </div>

                <div className="p-4 bg-light rounded-3 border border-light mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="fw-bold text-dark mb-0" htmlFor="marketing"><i className="fas fa-bullhorn me-2" style={{ color: '#9a6700' }} aria-hidden="true"></i> Promotional Offers</label>
                    <div className="form-check form-switch fs-4">
                      <input className="form-check-input flex-shrink-0" type="checkbox" id="marketing" checked={marketing} onChange={() => setMarketing(!marketing)} style={{ cursor: 'pointer' }} />
                    </div>
                  </div>
                  <small className="text-muted d-block pe-4">Receive emails about new banking products, investment opportunities, and rate changes.</small>
                </div>

                <button type="submit" className="btn-premium-navy w-100 py-3 d-flex justify-content-center align-items-center mt-2">
                  Save Account Preferences
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
