import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { SynoxDB } from '../lib/synoxDB';
import Logo from '../components/common/Logo';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1); // 1: Login, 2: OTP
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    document.body.className = 'show-login';
    return () => {
      document.body.className = '';
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await SynoxDB.authenticateUser(email, password);
      if (result.success) {
        if (result.user.status === 'Pending') {
          setError('Your account is still under review. You will be notified once your account has been approved.');
          return;
        }
        if (result.user.status === 'Frozen') {
          setError('Your account has been restricted. Please contact support.');
          return;
        }

        setUserData(result.user);
        const otpSent = await SynoxDB.sendOTPEmail(result.user.email);
        if (otpSent && otpSent.success !== false) {
          setStep(2);
        } else {
          setError('Failed to send OTP. Please try again.');
        }
      } else {
        setError(result.error || 'Invalid credentials. Please check your email and password.');
      }
    } catch (err) {
      setError('An error occurred during sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await SynoxDB.verifyOTPCode(userData.email, otp);
      if (result.success) {
        sessionStorage.setItem('synox_user_id', userData.id);
        navigate('/dashboard');
      } else {
        setError(result.error || 'Invalid OTP code. Please try again.');
      }
    } catch (err) {
      setError('An error occurred during verification.');
    } finally {
      setLoading(false);
    }
  };

  const resendOTP = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    const otpSent = await SynoxDB.sendOTPEmail(userData.email);
    setLoading(false);
    if (otpSent && otpSent.success !== false) {
      setNotice('A new verification code has been sent to your email.');
    } else {
      setError('Failed to resend the verification code. Please try again.');
    }
  };

  const cancelVerification = () => {
    setStep(1);
    setOtp('');
    setError('');
    setNotice('');
  };

  return (
    <div id="login-page">
      <div className="split-screen">
        {/* Visual Side */}
        <div className="left-pane">
          <h1 className="brand-headline">Legacy.<br />Security.<br />Trust.</h1>
          <p className="brand-subtext">
            Experience the new standard in international private banking.
            Secure, discreet, and tailored to your global lifestyle.
          </p>
        </div>

        {/* Login Form Side */}
        <div className="right-pane">
          <div className="login-box">
            <div className="logo-area" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Logo variant="dark" size="medium" className="mb-4" />
              
              {/* Conditionally show welcome text on step 2 */}
              {step === 2 && userData && (
                <div id="profile-welcome-section" className="text-center mb-4">
                  <h5 className="fw-bold mb-1" style={{ color: '#002d72' }} id="welcome-name">
                    Identity Verification
                  </h5>
                  <p className="text-muted small">Please enter the security code sent to your email.</p>
                </div>
              )}

              <p className="text-muted small text-uppercase" style={{ letterSpacing: '1px', marginTop: step === 2 ? '10px' : '0' }}>
                Secure Access
              </p>
            </div>

            {step === 1 ? (
              <div id="login-form-container">
                <form id="loginForm" onSubmit={handleLogin}>
                  <div className="form-group form-floating">
                    <input
                      type="text"
                      className="form-control"
                      id="userInput"
                      placeholder=" "
                      autoComplete="username"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <label className="floating-label" htmlFor="userInput">Client ID / Email</label>
                  </div>

                  <div className="form-group form-floating position-relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-control pe-5"
                      id="passInput"
                      placeholder=" "
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <label className="floating-label" htmlFor="passInput">Password</label>
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true"></i>
                    </button>
                  </div>

                  {error && <div className="error-message show" role="alert">{error}</div>}

                  <div className="mb-4">
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => {
                        if (window.Tawk_API) { window.Tawk_API.showWidget(); window.Tawk_API.maximize(); }
                        else setNotice('Please contact concierge@synox-bank.com to recover your credentials.');
                      }}
                    >
                      Forgot credentials?
                    </button>
                  </div>

                  <button type="submit" className={`btn-premium ${loading ? 'loading' : ''}`} disabled={loading}>
                    <span>Secure Sign In</span>
                    <div className="loading-spinner"></div>
                  </button>
                </form>
              </div>
            ) : (
                  <div id="otp-form-container">
                    <form id="otpForm" onSubmit={handleVerifyOTP}>
                      <div className="alert alert-info small" style={{
                        backgroundColor: 'rgba(0, 45, 114, 0.1)',
                        border: '1px solid rgba(0, 45, 114, 0.2)',
                        color: '#002d72'
                      }}>
                        <i className="fas fa-envelope me-2"></i>A One-Time Password (OTP) has been sent to:<br />
                        <strong id="otp-email-display">{userData?.email}</strong>
                      </div>
                      <div className="form-group form-floating mt-4">
                        <input
                          type="text"
                          className="form-control text-center"
                          id="otpInput"
                          placeholder=" "
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          style={{ letterSpacing: '4px', fontWeight: 700, fontSize: '1.5rem' }}
                          required
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          autoFocus
                        />
                        <label className="floating-label" htmlFor="otpInput" style={{ left: '50%', transform: 'translateX(-50%)' }}>
                          Enter Verification Code
                        </label>
                      </div>

                      {error && <div className="error-message show" role="alert">{error}</div>}
                      {notice && <div className="notice-message" role="status">{notice}</div>}

                      <button type="submit" className={`btn-premium mt-4 ${loading ? 'loading' : ''}`} disabled={loading || !otp}>
                        <span>Verify Identity</span>
                        <div className="loading-spinner"></div>
                      </button>

                  <div className="text-center mt-3">
                    <button type="button" className="link-button" onClick={resendOTP} disabled={loading}>
                      Resend code
                    </button>
                    <span className="mx-2 text-muted" aria-hidden="true">|</span>
                    <button type="button" className="link-button link-button--muted" onClick={cancelVerification}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 1 && (
              <p className="text-center small text-muted mt-4 mb-0">
                New to Synox?{' '}
                <Link to="/register" className="fw-bold" style={{ color: '#9e7a2e' }}>
                  Open an account
                </Link>
              </p>
            )}

            <div className="text-center mt-4">
              <p className="small text-muted mb-0">
                <i className="fas fa-lock me-1" aria-hidden="true"></i> 256-bit End-to-End Encryption
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
