import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SynoxDB } from '../lib/synoxDB';
import { EmailService } from '../lib/emailService';

/* ── CoinGecko API Integration ────────────────────────────────── */
const COINGECKO_API = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether,binancecoin,solana,ripple,cardano,dogecoin,matic-network,polkadot&vs_currencies=usd';
const ASSET_MAP = { bitcoin: 'BTC', ethereum: 'ETH', tether: 'USDT', binancecoin: 'BNB', solana: 'SOL', ripple: 'XRP', cardano: 'ADA', dogecoin: 'DOGE', 'matic-network': 'MATIC', polkadot: 'DOT' };
const INITIAL_MARKET_DATA = {
  BTC: { usd: 64210 }, ETH: { usd: 3450 }, USDT: { usd: 1.00 }, BNB: { usd: 580 }, SOL: { usd: 145 },
  XRP: { usd: 0.52 }, ADA: { usd: 0.45 }, DOGE: { usd: 0.12 }, MATIC: { usd: 0.72 }, DOT: { usd: 7.2 }
};

const PAIR_OPTIONS = [
  'BTCUSD','ETHUSD','XRPUSD','BNBUSD','SOLUSD','ADAUSD','DOGEUSD','MATICUSD','DOTUSD','USDTEUR'
];

const STRATEGY_OPTIONS = [
  'Simon Ree', 'Scalping', 'Swing Trading', 'Day Trading',
  'Position Trading', 'Momentum', 'Mean Reversion', 'Arbitrage'
];

const ADMIN_PASSWORD = 'SynoxAdmin2025';

/* ── Helpers ─────────────────────────────────────────────────── */
const fmt = (n, dec = 2) => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtDate = (d) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const initials = (name) => (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
const getAssetFromPair = (pair) => pair?.replace('USD','').replace('EUR','') || 'BTC';

function CountdownTimer({ expiresAt }) {
  const [remaining, setRemaining] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const calc = () => {
      const diff = new Date(expiresAt) - Date.now();
      if (diff <= 0) { setRemaining('EXPIRED'); setExpired(true); setUrgent(false); return; }
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setUrgent(diff < 60000);
      setRemaining(`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);
    };
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  return (
    <span className={`admin-countdown-value ${expired ? 'expired' : urgent ? 'urgent' : 'normal'}`}>
      {remaining}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ADMIN GATE
═══════════════════════════════════════════════════════════════ */
function AdminGate({ onAuth }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);

  const handle = () => {
    if (pw === ADMIN_PASSWORD) { onAuth(); }
    else { setError('Invalid admin password. Please try again.'); setPw(''); }
  };

  return (
    <div className="admin-gate-overlay">
      <div className="admin-gate-card">
        <div className="admin-gate-logo"><i className="fas fa-shield-alt" /></div>
        <div className="admin-gate-title">Admin Access</div>
        <div className="admin-gate-subtitle">Synox International Banking &amp; Trade — Control Panel</div>
        {error && <div className="admin-gate-error"><i className="fas fa-exclamation-triangle me-2" />{error}</div>}
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <input
            type={show ? 'text' : 'password'}
            className="admin-gate-input"
            placeholder="Enter admin password"
            value={pw}
            onChange={e => { setPw(e.target.value); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && handle()}
            autoFocus
            style={{ paddingRight: 44 }}
          />
          <button onClick={() => setShow(!show)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
            <i className={`fas fa-eye${show ? '-slash' : ''}`} />
          </button>
        </div>
        <button className="admin-gate-btn" onClick={handle}>
          <i className="fas fa-lock-open me-2" />Enter Control Panel
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PLACE TRADE MODAL
═══════════════════════════════════════════════════════════════ */
function PlaceTradeModal({ user, onClose, onSuccess }) {
  const [form, setForm] = useState({
    direction: 'UP',
    strategy: 'Simon Ree',
    asset_pair: 'BTCUSD',
    leverage: '10',
    amount_usd: '',
    time_minutes: '30',
    min_disp_profit: '',
    max_disp_profit: '',
    notify_user: 'YES',
    profit_override: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const asset = getAssetFromPair(form.asset_pair);
  const price = user.marketPrices[asset]?.usd || INITIAL_MARKET_DATA[asset]?.usd || 1;
  const amtCrypto = form.amount_usd ? (parseFloat(form.amount_usd) / price).toFixed(6) : '0.000000';

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.amount_usd || !form.time_minutes) return;
    setLoading(true);
    const entry_price = price * (1 + (Math.random() * 0.002 - 0.001));
    await SynoxDB.placeTrade(user.id, {
      ...form,
      amount_crypto: amtCrypto,
      entry_price: parseFloat(entry_price.toFixed(2))
    });
    setLoading(false);
    setSuccess(true);
    setTimeout(() => { onSuccess(); onClose(); }, 1500);
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={e => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div>
            <div className="admin-modal-title"><i className="fas fa-chart-line me-2" style={{ color: 'var(--admin-gold)' }} />Place Trade</div>
            <div className="admin-modal-sub">For: <strong style={{ color: 'var(--admin-text)' }}>{user.full_name}</strong></div>
          </div>
          <button className="admin-drawer-close" onClick={onClose}><i className="fas fa-times" /></button>
        </div>

        {success ? (
          <div className="admin-modal-body" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--admin-green-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '2px solid var(--admin-green)' }}>
              <i className="fas fa-check" style={{ color: 'var(--admin-green)', fontSize: '2rem' }} />
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--admin-text)', marginBottom: 6 }}>Trade Placed Successfully!</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--admin-text-muted)' }}>The trade is now live in {user.full_name}'s account.</div>
          </div>
        ) : (
          <>
            <div className="admin-modal-body">
              {/* Direction */}
              <div className="admin-form-group" style={{ marginBottom: 14 }}>
                <label className="admin-form-label">Direction</label>
                <div className="admin-direction-group">
                  {['UP','DOWN'].map(d => (
                    <button key={d} className={`admin-direction-btn ${d.toLowerCase()} ${form.direction === d ? 'selected' : ''}`} onClick={() => set('direction', d)}>
                      <i className={`fas fa-arrow-${d === 'UP' ? 'up' : 'down'}`} />{d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-form-grid">
                {/* Strategy */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Strategy</label>
                  <select className="admin-form-select" value={form.strategy} onChange={e => set('strategy', e.target.value)}>
                    {STRATEGY_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>

                {/* Asset Pair */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Asset Pair</label>
                  <select className="admin-form-select" value={form.asset_pair} onChange={e => set('asset_pair', e.target.value)}>
                    {PAIR_OPTIONS.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>

                {/* Leverage */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Leverage <span style={{ color: 'var(--admin-text-muted)', fontWeight: 400 }}>max 250</span></label>
                  <input className="admin-form-input" type="number" min="1" max="250" value={form.leverage} onChange={e => set('leverage', e.target.value)} placeholder="e.g. 10" />
                </div>

                {/* Time */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Time (Minutes)</label>
                  <input className="admin-form-input" type="number" min="1" value={form.time_minutes} onChange={e => set('time_minutes', e.target.value)} placeholder="e.g. 30" />
                </div>

                {/* Amount USD */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Amount (USD)</label>
                  <input className="admin-form-input" type="number" min="0" value={form.amount_usd} onChange={e => set('amount_usd', e.target.value)} placeholder="e.g. 5000" />
                </div>

                {/* Amount Crypto — calculated */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Amount ({asset})</label>
                  <input className="admin-form-input" type="text" readOnly value={amtCrypto} style={{ opacity: 0.6, cursor: 'default' }} />
                  <span className="admin-form-hint">@ ${fmt(price, 2)} per {asset}</span>
                </div>

                {/* Min Display Profit */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Min Disp. Profit <span className="admin-optional-tag">optional</span></label>
                  <input className="admin-form-input" type="number" min="0" value={form.min_disp_profit} onChange={e => set('min_disp_profit', e.target.value)} placeholder="e.g. 200" />
                </div>

                {/* Max Display Profit */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Max Disp. Profit <span className="admin-optional-tag">optional</span></label>
                  <input className="admin-form-input" type="number" min="0" value={form.max_disp_profit} onChange={e => set('max_disp_profit', e.target.value)} placeholder="e.g. 800" />
                </div>

                {/* Notify User */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Notify User</label>
                  <select className="admin-form-select" value={form.notify_user} onChange={e => set('notify_user', e.target.value)}>
                    <option value="YES">YES</option>
                    <option value="NO">NO</option>
                  </select>
                </div>

                {/* Profit Override */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Profit Override <span className="admin-optional-tag">optional</span></label>
                  <input className="admin-form-input" type="number" value={form.profit_override} onChange={e => set('profit_override', e.target.value)} placeholder="e.g. 450" />
                  <span className="admin-form-hint">Fixed profit at trade close</span>
                </div>
              </div>

              {/* Trade Summary */}
              {form.amount_usd && (
                <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 12, padding: '14px 16px', marginTop: 14 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-gold)', marginBottom: 8 }}>Trade Summary</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 24px', fontSize: '0.85rem' }}>
                    <span style={{ color: 'var(--admin-text-dim)' }}>Pair: <strong style={{ color: 'var(--admin-text)' }}>{form.asset_pair}</strong></span>
                    <span style={{ color: 'var(--admin-text-dim)' }}>Direction: <strong style={{ color: form.direction === 'UP' ? 'var(--admin-green)' : 'var(--admin-red)' }}>{form.direction}</strong></span>
                    <span style={{ color: 'var(--admin-text-dim)' }}>Leverage: <strong style={{ color: 'var(--admin-text)' }}>{form.leverage}x</strong></span>
                    <span style={{ color: 'var(--admin-text-dim)' }}>Amount: <strong style={{ color: 'var(--admin-text)' }}>${fmt(form.amount_usd)}</strong></span>
                    <span style={{ color: 'var(--admin-text-dim)' }}>Duration: <strong style={{ color: 'var(--admin-text)' }}>{form.time_minutes} min</strong></span>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <button className="admin-btn admin-btn-ghost" onClick={onClose}>Cancel</button>
              <button
                className="admin-btn admin-btn-gold"
                disabled={!form.amount_usd || !form.time_minutes || loading}
                onClick={handleSubmit}
              >
                {loading ? <><i className="fas fa-circle-notch fa-spin" /> Placing...</> : <><i className="fas fa-bolt me-1" />Place Trade</>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   BULK GENERATE TRADES MODAL
═══════════════════════════════════════════════════════════════ */
function BulkGenerateTradesModal({ user, onClose, onSuccess }) {
  const [count, setCount] = useState('10');
  const [minProfit, setMinProfit] = useState('-50');
  const [maxProfit, setMaxProfit] = useState('250');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    const res = await SynoxDB.bulkGenerateClosedTrades(user.id, {
      count: parseInt(count, 10),
      minProfit: parseFloat(minProfit),
      maxProfit: parseFloat(maxProfit),
      startDate,
      endDate
    });
    setLoading(false);
    if (res.success) onSuccess(res.count, res.totalProfit);
    else alert('Error generating trades: ' + res.error);
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" style={{ maxWidth: 450 }} onClick={e => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div className="admin-modal-title"><i className="fas fa-layer-group me-2" />Bulk Generate History</div>
          <button className="admin-modal-close" onClick={onClose}><i className="fas fa-times" /></button>
        </div>
        <div className="admin-modal-body">
          <div className="admin-modal-sub">Generate randomized past trades for {user.full_name}</div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, marginTop: 15 }}>
            <div>
              <label className="admin-form-label">Number of Trades</label>
              <input type="number" className="admin-form-input" min="1" max="100" value={count} onChange={e => setCount(e.target.value)} />
            </div>
            <div />

            <div>
              <label className="admin-form-label">Min Profit (USD)</label>
              <input type="number" className="admin-form-input" value={minProfit} onChange={e => setMinProfit(e.target.value)} />
            </div>
            <div>
              <label className="admin-form-label">Max Profit (USD)</label>
              <input type="number" className="admin-form-input" value={maxProfit} onChange={e => setMaxProfit(e.target.value)} />
            </div>

            <div>
              <label className="admin-form-label">Start Date</label>
              <input type="date" className="admin-form-input" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div>
              <label className="admin-form-label">End Date</label>
              <input type="date" className="admin-form-input" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="admin-modal-footer">
          <button className="admin-btn admin-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-green" onClick={handleSubmit} disabled={loading}>
            {loading ? <><i className="fas fa-circle-notch fa-spin me-2" />Generating...</> : <><i className="fas fa-bolt me-2" />Generate {count} Trades</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CLOSE TRADE MODAL
═══════════════════════════════════════════════════════════════ */
function CloseTradeModal({ trade, onClose, onSuccess }) {
  const [profit, setProfit] = useState(trade.profit_override !== null ? String(trade.profit_override) : '');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    await SynoxDB.closeTrade(trade.id, parseFloat(profit) || 0);
    setLoading(false);
    onSuccess();
    onClose();
  };

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div>
            <div className="admin-modal-title"><i className="fas fa-flag-checkered me-2" style={{ color: 'var(--admin-gold)' }} />Close Trade</div>
            <div className="admin-modal-sub">{trade.asset_pair} — {trade.direction}</div>
          </div>
          <button className="admin-drawer-close" onClick={onClose}><i className="fas fa-times" /></button>
        </div>
        <div className="admin-modal-body">
          <div style={{ background: 'var(--admin-card-bg)', border: '1px solid var(--admin-card-border)', borderRadius: 12, padding: '14px 16px', marginBottom: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.85rem' }}>
              <span style={{ color: 'var(--admin-text-muted)' }}>Asset: <strong style={{ color: 'var(--admin-text)' }}>{trade.asset_pair}</strong></span>
              <span style={{ color: 'var(--admin-text-muted)' }}>Amount: <strong style={{ color: 'var(--admin-text)' }}>${fmt(trade.amount_usd)}</strong></span>
              <span style={{ color: 'var(--admin-text-muted)' }}>Leverage: <strong style={{ color: 'var(--admin-text)' }}>{trade.leverage}x</strong></span>
              <span style={{ color: 'var(--admin-text-muted)' }}>Strategy: <strong style={{ color: 'var(--admin-text)' }}>{trade.strategy}</strong></span>
            </div>
          </div>
          <div className="admin-form-group" style={{ marginBottom: 0 }}>
            <label className="admin-form-label">Final Profit (USD)</label>
            <input
              className="admin-form-input"
              type="number"
              value={profit}
              onChange={e => setProfit(e.target.value)}
              placeholder="e.g. 450.00"
              autoFocus
            />
            <span className="admin-form-hint">This will be credited to the user's trading balance</span>
          </div>
        </div>
        <div className="admin-modal-footer">
          <button className="admin-btn admin-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-gold" onClick={handle} disabled={loading}>
            {loading ? <><i className="fas fa-circle-notch fa-spin" /> Closing...</> : <><i className="fas fa-check me-1" />Settle Trade</>}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   APPROVALS SECTION
═══════════════════════════════════════════════════════════════ */
function ApprovalsSection({ users, loadUsers }) {
  const [selectedUser, setSelectedUser] = useState(null);
  const [toast, setToast] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const pendingUsers = users.filter(u => u.status === 'Pending');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const handleApprove = async () => {
    setIsProcessing(true);
    const res = await SynoxDB.approveUser(selectedUser.id);
    setIsProcessing(false);
    if (res.success) {
      showToast('Account approved successfully!');
      setSelectedUser(null);
      loadUsers();
    } else {
      showToast('Failed to approve account.');
    }
  };

  const handleReject = async () => {
    if (!rejectReason) {
      alert('Please provide a reason for rejection.');
      return;
    }
    setIsProcessing(true);
    const res = await SynoxDB.rejectUser(selectedUser.id, rejectReason);
    setIsProcessing(false);
    if (res.success) {
      showToast('Account rejected.');
      setRejectReason('');
      setSelectedUser(null);
      loadUsers();
    } else {
      showToast('Failed to reject account.');
    }
  };

  return (
    <>
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon gold"><i className="fas fa-hourglass-half" /></div>
          <div className="admin-stat-label">Pending Reviews</div>
          <div className="admin-stat-value gold">{pendingUsers.length}</div>
        </div>
      </div>

      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">Pending Account Approvals</div>
            <div className="admin-table-sub">Review and verify new user registrations</div>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Account Type</th>
                <th>Date Applied</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingUsers.length === 0 ? (
                <tr><td colSpan={4}><div className="admin-empty"><i className="fas fa-check-circle" /><p>No pending approvals</p></div></td></tr>
              ) : pendingUsers.map(u => (
                <tr key={u.id} onClick={() => setSelectedUser(u)}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                        {u.profile_picture ? <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(u.full_name)}
                      </div>
                      <div>
                        <div className="admin-user-cell-name">{u.full_name}</div>
                        <div className="admin-user-cell-email">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{u.account_type || 'Standard'}</td>
                  <td style={{ fontSize: '0.8rem' }}>{u.created_at ? new Date(u.created_at).toLocaleString() : '—'}</td>
                  <td>
                    <button className="admin-btn admin-btn-gold" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={(e) => { e.stopPropagation(); setSelectedUser(u); }}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedUser && (
        <div className="admin-drawer-overlay" onClick={() => { setSelectedUser(null); setRejectReason(''); }}>
          <div className="admin-drawer" onClick={e => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div>
                <div className="admin-drawer-title">{selectedUser.full_name}</div>
                <div className="admin-drawer-sub">Account Application Review</div>
              </div>
              <button className="admin-drawer-close" onClick={() => { setSelectedUser(null); setRejectReason(''); }}><i className="fas fa-times" /></button>
            </div>
            <div className="admin-drawer-body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div className="admin-profile-avatar" style={{ overflow: 'hidden', width: 80, height: 80 }}>
                  {selectedUser.profile_picture ? <img src={selectedUser.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(selectedUser.full_name)}
                </div>
                <div>
                  <div className="admin-profile-name" style={{ fontSize: '1.2rem' }}>{selectedUser.full_name}</div>
                  <div className="admin-profile-email">{selectedUser.email}</div>
                  <span className="admin-status" style={{ marginTop: 6, background: 'rgba(245,158,11,0.15)', color: '#d97706' }}>
                    <i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />Pending Review
                  </span>
                </div>
              </div>

              <div className="admin-detail-section">
                <div className="admin-detail-section-title"><i className="fas fa-id-card" />Personal Information</div>
                <div className="admin-detail-grid">
                  {[
                    ['Account Type', selectedUser.account_type],
                    ['Phone', selectedUser.phone],
                    ['Date of Birth', selectedUser.dob],
                    ['Gender', selectedUser.gender],
                    ['Occupation', selectedUser.occupation],
                    ['Country', selectedUser.country],
                    ['State', selectedUser.state]
                  ].map(([label, val]) => val && (
                    <div className="admin-detail-item" key={label}>
                      <label>{label}</label>
                      <p>{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-detail-section">
                <div className="admin-detail-section-title"><i className="fas fa-file-alt" />Identity Documents</div>
                {selectedUser.documents && Object.keys(selectedUser.documents).length > 0 ? (
                  <div className="admin-detail-grid" style={{ gridTemplateColumns: '1fr' }}>
                    {Object.entries(selectedUser.documents).map(([docType, docData]) => (
                      <div className="admin-detail-item" key={docType} style={{ padding: '16px', border: '1px solid var(--admin-card-border)', borderRadius: '12px' }}>
                        <label style={{ fontSize: '0.85rem', marginBottom: '8px', color: 'var(--admin-text)' }}>{docType.replace('_', ' ').toUpperCase()}</label>
                        {typeof docData === 'string' && docData.startsWith('data:image') ? (
                          <img src={docData} alt={docType} style={{ width: '100%', borderRadius: 8, maxHeight: '300px', objectFit: 'contain', background: '#f8fafc' }} />
                        ) : (
                          <p style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{typeof docData === 'string' ? docData : JSON.stringify(docData)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: 'var(--admin-text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '16px 0' }}>
                    <i className="fas fa-exclamation-circle" style={{ display: 'block', marginBottom: 6, fontSize: '1.5rem', color: 'var(--admin-gold)' }} />
                    No documents provided
                  </div>
                )}
              </div>

              <div className="admin-detail-section" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', padding: '16px' }}>
                <div className="admin-detail-section-title" style={{ color: 'var(--admin-red)' }}><i className="fas fa-times-circle" />Reject Application</div>
                <input 
                  type="text" 
                  className="admin-form-input" 
                  placeholder="Reason for rejection (e.g. Invalid ID, Document illegible)..." 
                  value={rejectReason} 
                  onChange={(e) => setRejectReason(e.target.value)} 
                />
                <button className="admin-btn" style={{ marginTop: '10px', background: 'var(--admin-red)', color: '#fff' }} onClick={handleReject} disabled={isProcessing}>
                  {isProcessing ? <><i className="fas fa-circle-notch fa-spin" /> Processing...</> : <><i className="fas fa-times me-1" />Reject Account</>}
                </button>
              </div>

              <div style={{ marginTop: '20px' }}>
                <button className="admin-btn admin-btn-green" style={{ width: '100%', padding: '14px', fontSize: '1rem', justifyContent: 'center' }} onClick={handleApprove} disabled={isProcessing}>
                  {isProcessing ? <><i className="fas fa-circle-notch fa-spin" /> Processing...</> : <><i className="fas fa-check-circle me-2" />Approve Account</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="admin-toast"><i className="fas fa-check-circle" />{toast}</div>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   BANKING SECTION
═══════════════════════════════════════════════════════════════ */
function BankingSection({ users, loadUsers }) {
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [editBankBal, setEditBankBal] = useState('');
  const [editCryptoBals, setEditCryptoBals] = useState({});
  const [editDepositBal, setEditDepositBal] = useState('');
  const [editProfitBal, setEditProfitBal] = useState('');
  const [editSignalStrength, setEditSignalStrength] = useState(0);
  const [savingBank, setSavingBank] = useState(false);
  const [savingCrypto, setSavingCrypto] = useState(false);
  const [savingDeposit, setSavingDeposit] = useState(false);
  const [savingProfit, setSavingProfit] = useState(false);
  const [savingSignal, setSavingSignal] = useState(false);
  const [bankToast, setBankToast] = useState('');

  const showBankToast = (msg) => { setBankToast(msg); setTimeout(() => setBankToast(''), 3500); };

  const openUserDrawer = (u) => {
    setSelectedUser(u);
    setEditBankBal(String(u.balance || 0));
    setEditCryptoBals({ BTC: 0, ETH: 0, USDT: 0, ...(u.crypto_balances || {}) });
    setEditDepositBal(String(u.deposit_balance || 0));
    setEditProfitBal(String(u.trading_balance_profit || 0));
    setEditSignalStrength(u.signal_strength || 0);
  };

  const refreshSelectedUser = async (userId) => {
    const updated = await SynoxDB.getUserById(userId);
    if (updated) {
      setSelectedUser(updated);
      setEditBankBal(String(updated.balance || 0));
      setEditCryptoBals({ BTC: 0, ETH: 0, USDT: 0, ...(updated.crypto_balances || {}) });
      setEditDepositBal(String(updated.deposit_balance || 0));
      setEditProfitBal(String(updated.trading_balance_profit || 0));
      setEditSignalStrength(updated.signal_strength || 0);
    }
    loadUsers();
  };

  const handleSaveBankBalance = async () => {
    setSavingBank(true);
    const res = await SynoxDB.adminUpdateUserBalance(selectedUser.id, { bankBalance: editBankBal });
    setSavingBank(false);
    if (res.success) { showBankToast('Bank balance updated successfully!'); refreshSelectedUser(selectedUser.id); }
    else showBankToast('Failed to update bank balance.');
  };

  const handleSaveCryptoBalances = async () => {
    setSavingCrypto(true);
    const cleaned = {};
    for (const [k, v] of Object.entries(editCryptoBals)) cleaned[k] = parseFloat(v) || 0;
    const res = await SynoxDB.adminUpdateUserBalance(selectedUser.id, { cryptoBalances: cleaned });
    setSavingCrypto(false);
    if (res.success) { showBankToast('Crypto balances updated successfully!'); refreshSelectedUser(selectedUser.id); }
    else showBankToast('Failed to update crypto balances.');
  };

  const handleSaveDepositBalance = async () => {
    setSavingDeposit(true);
    const res = await SynoxDB.adminUpdateUserBalance(selectedUser.id, { depositBalance: editDepositBal });
    setSavingDeposit(false);
    if (res.success) { showBankToast('Deposit balance updated successfully!'); refreshSelectedUser(selectedUser.id); }
    else showBankToast('Failed to update deposit balance.');
  };

  const handleSaveProfitBalance = async () => {
    setSavingProfit(true);
    const res = await SynoxDB.adminUpdateUserBalance(selectedUser.id, { profitBalance: editProfitBal });
    setSavingProfit(false);
    if (res.success) { showBankToast('Profit balance updated successfully!'); refreshSelectedUser(selectedUser.id); }
    else showBankToast('Failed to update profit balance.');
  };

  const handleSaveSignalStrength = async () => {
    setSavingSignal(true);
    const res = await SynoxDB.adminUpdateUserBalance(selectedUser.id, { signalStrength: editSignalStrength });
    setSavingSignal(false);
    if (res.success) { showBankToast('Signal strength updated successfully!'); refreshSelectedUser(selectedUser.id); }
    else showBankToast('Failed to update signal strength.');
  };

  const filtered = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.account_number || '').includes(search)
  );

  return (
    <>
      {/* Stats */}
      <div className="admin-stats-grid">
        {[
          { label: 'Total Users', value: users.length, icon: 'fa-users', cls: 'blue' },
          { label: 'Active Accounts', value: users.filter(u => u.status === 'Active').length, icon: 'fa-check-circle', cls: 'green' },
          { label: 'Total Deposits', value: `$${fmt(users.reduce((s,u) => s + (u.balance||0), 0))}`, icon: 'fa-dollar-sign', cls: 'gold' },
          { label: 'Crypto Enrolled', value: users.filter(u => u.crypto_enrolled || u.crypto_wallet).length, icon: 'fa-bitcoin', cls: 'purple' }
        ].map(st => (
          <div className="admin-stat-card" key={st.label}>
            <div className={`admin-stat-icon ${st.cls}`}><i className={`fas ${st.icon}`} /></div>
            <div className="admin-stat-label">{st.label}</div>
            <div className={`admin-stat-value ${st.cls}`}>{st.value}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">Registered Users</div>
            <div className="admin-table-sub">{filtered.length} of {users.length} users</div>
          </div>
          <div className="admin-search-bar">
            <i className="fas fa-search" />
            <input placeholder="Search name, email, account…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Account No.</th>
                <th>Account Type</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6}><div className="admin-empty"><i className="fas fa-users" /><p>No users found</p></div></td></tr>
              ) : filtered.map(u => (
                <tr key={u.id} onClick={() => openUserDrawer(u)}>
                  <td>
                    <div className="admin-user-cell">
                      <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                        {u.profile_picture ? (
                          <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          initials(u.full_name)
                        )}
                      </div>
                      <div>
                        <div className="admin-user-cell-name">{u.full_name}</div>
                        <div className="admin-user-cell-email">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><code style={{ fontSize: '0.8rem', color: 'var(--admin-blue)' }}>{u.account_number}</code></td>
                  <td>{u.account_type || 'Standard'}</td>
                  <td><strong>${fmt(u.balance)}</strong></td>
                  <td><span className={`admin-status ${(u.status||'active').toLowerCase()}`}><i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />{u.status || 'Active'}</span></td>
                  <td style={{ fontSize: '0.8rem' }}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Detail Drawer */}
      {selectedUser && (
        <div className="admin-drawer-overlay" onClick={() => setSelectedUser(null)}>
          <div className="admin-drawer" onClick={e => e.stopPropagation()}>
            <div className="admin-drawer-header">
              <div>
                <div className="admin-drawer-title">{selectedUser.full_name}</div>
                <div className="admin-drawer-sub">User Profile &amp; Documents</div>
              </div>
              <button className="admin-drawer-close" onClick={() => setSelectedUser(null)}><i className="fas fa-times" /></button>
            </div>
            <div className="admin-drawer-body">
              {/* Avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div className="admin-profile-avatar" style={{ overflow: 'hidden' }}>
                  {selectedUser.profile_picture ? (
                    <img src={selectedUser.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    initials(selectedUser.full_name)
                  )}
                </div>
                <div>
                  <div className="admin-profile-name">{selectedUser.full_name}</div>
                  <div className="admin-profile-email">{selectedUser.email}</div>
                  <span className={`admin-status ${(selectedUser.status||'active').toLowerCase()}`} style={{ marginTop: 6 }}>
                    <i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />{selectedUser.status || 'Active'}
                  </span>
                </div>
                <div style={{ marginLeft: 'auto' }}>
                  <button 
                    className={`admin-btn ${selectedUser.status === 'Frozen' ? 'admin-btn-green' : 'admin-btn-red'}`}
                    style={selectedUser.status !== 'Frozen' ? { background: 'var(--admin-red)', color: '#fff' } : {}}
                    disabled={selectedUser.isProcessing}
                    onClick={async () => {
                      setSelectedUser({ ...selectedUser, isProcessing: true });
                      const newStatus = selectedUser.status === 'Frozen' ? 'Active' : 'Frozen';
                      const ok = await SynoxDB.updateUser(selectedUser.id, { status: newStatus });
                      if (ok) {
                        await SynoxDB.addNotification(
                          selectedUser.id,
                          newStatus === 'Frozen' ? 'Account Restricted' : 'Account Reinstated',
                          newStatus === 'Frozen' 
                            ? 'Your account has been temporarily restricted by the security department. Please contact support for more information.'
                            : 'The restriction on your account has been lifted. You can now perform transactions normally.',
                          'bank'
                        );
                        
                        if (newStatus === 'Frozen') {
                          EmailService.sendAccountFrozen(selectedUser).catch(console.error);
                        } else {
                          EmailService.sendAccountUnfrozen(selectedUser).catch(console.error);
                        }

                        refreshSelectedUser(selectedUser.id);
                      }
                    }}
                  >
                    <i className={`fas fa-${selectedUser.status === 'Frozen' ? 'unlock' : 'lock'} me-2`} />
                    {selectedUser.status === 'Frozen' ? 'Unfreeze Account' : 'Freeze Account'}
                  </button>
                </div>
              </div>

              {/* Account Info */}

              <div className="admin-detail-section">
                <div className="admin-detail-section-title"><i className="fas fa-university" />Account Information</div>
                <div className="admin-detail-grid">
                  {[
                    ['Account Number', selectedUser.account_number],
                    ['Account Type', selectedUser.account_type || 'Standard'],
                    ['Currency', selectedUser.currency || 'USD'],
                    ['Balance', `$${fmt(selectedUser.balance)}`],
                    ['Email', selectedUser.email],
                    ['Password (hash)', selectedUser.password_hash],
                    ['Status', selectedUser.status || 'Active'],
                    ['Joined', selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleDateString() : '—']
                  ].map(([label, val]) => (
                    <div className="admin-detail-item" key={label}>
                      <label>{label}</label>
                      <p>{val || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Edit Balances ─────────────────────────────── */}
              <div className="admin-detail-section" style={{ border: '1px solid rgba(245,158,11,0.25)', borderRadius: 14, padding: '16px 18px', background: 'rgba(245,158,11,0.04)' }}>
                <div className="admin-detail-section-title" style={{ color: 'var(--admin-gold)', marginBottom: 16 }}>
                  <i className="fas fa-edit" />Edit Balances
                </div>

                {/* Bank Balance */}
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="fas fa-university" style={{ color: 'var(--admin-blue)' }} />Bank Balance (USD)
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)', fontWeight: 600 }}>$</span>
                      <input className="admin-form-input" type="number" min="0" step="0.01" value={editBankBal} onChange={e => setEditBankBal(e.target.value)} style={{ paddingLeft: 24 }} placeholder="0.00" />
                    </div>
                    <button className="admin-btn admin-btn-gold" style={{ whiteSpace: 'nowrap', padding: '9px 16px' }} onClick={handleSaveBankBalance} disabled={savingBank}>
                      {savingBank ? <><i className="fas fa-circle-notch fa-spin" /> Saving…</> : <><i className="fas fa-save me-1" />Save</>}
                    </button>
                  </div>
                </div>

                {/* Deposit Balance */}
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="fas fa-wallet" style={{ color: '#3b82f6' }} />Deposit Balance (USD)
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)', fontWeight: 600 }}>$</span>
                      <input className="admin-form-input" type="number" min="0" step="0.01" value={editDepositBal} onChange={e => setEditDepositBal(e.target.value)} style={{ paddingLeft: 24 }} placeholder="0.00" />
                    </div>
                    <button className="admin-btn admin-btn-gold" style={{ whiteSpace: 'nowrap', padding: '9px 16px' }} onClick={handleSaveDepositBalance} disabled={savingDeposit}>
                      {savingDeposit ? <><i className="fas fa-circle-notch fa-spin" /> Saving…</> : <><i className="fas fa-save me-1" />Save</>}
                    </button>
                  </div>
                </div>

                {/* Profit Balance */}
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="fas fa-chart-line" style={{ color: '#10b981' }} />Profit Balance (USD)
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                      <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-muted)', fontWeight: 600 }}>$</span>
                      <input className="admin-form-input" type="number" min="0" step="0.01" value={editProfitBal} onChange={e => setEditProfitBal(e.target.value)} style={{ paddingLeft: 24 }} placeholder="0.00" />
                    </div>
                    <button className="admin-btn admin-btn-gold" style={{ whiteSpace: 'nowrap', padding: '9px 16px' }} onClick={handleSaveProfitBalance} disabled={savingProfit}>
                      {savingProfit ? <><i className="fas fa-circle-notch fa-spin" /> Saving…</> : <><i className="fas fa-save me-1" />Save</>}
                    </button>
                  </div>
                </div>

                {/* Signal Strength */}
                <div style={{ marginBottom: 18 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="fas fa-signal" style={{ color: editSignalStrength > 60 ? '#10b981' : editSignalStrength > 30 ? '#f59e0b' : '#ef4444' }} />Signal Strength — {editSignalStrength}%
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="range" min="0" max="100" step="1"
                      value={editSignalStrength}
                      onChange={e => setEditSignalStrength(Number(e.target.value))}
                      style={{ flex: 1, accentColor: editSignalStrength > 60 ? '#10b981' : editSignalStrength > 30 ? '#f59e0b' : '#ef4444' }}
                    />
                    <input className="admin-form-input" type="number" min="0" max="100" value={editSignalStrength} onChange={e => setEditSignalStrength(Math.max(0, Math.min(100, Number(e.target.value))))} style={{ width: 70 }} />
                    <button className="admin-btn admin-btn-gold" style={{ whiteSpace: 'nowrap', padding: '9px 16px' }} onClick={handleSaveSignalStrength} disabled={savingSignal}>
                      {savingSignal ? <><i className="fas fa-circle-notch fa-spin" /> Saving…</> : <><i className="fas fa-save me-1" />Save</>}
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--admin-text-muted)', marginTop: 4 }}>
                    <span style={{ color: '#ef4444' }}>Weak (0%)</span>
                    <span style={{ color: '#f59e0b' }}>Moderate (50%)</span>
                    <span style={{ color: '#10b981' }}>Strong (100%)</span>
                  </div>
                </div>

                {/* Crypto Balances */}
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="fab fa-bitcoin" style={{ color: '#f7931a' }} />Crypto Balances (by asset)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    {Object.entries(editCryptoBals).map(([asset, val]) => (
                      <div key={asset}>
                        <label style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--admin-text-muted)', display: 'block', marginBottom: 4 }}>{asset}</label>
                        <input className="admin-form-input" type="number" min="0" step="0.000001" value={val} onChange={e => setEditCryptoBals(prev => ({ ...prev, [asset]: e.target.value }))} placeholder="0.000000" />
                      </div>
                    ))}
                  </div>
                  <button className="admin-btn admin-btn-gold" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSaveCryptoBalances} disabled={savingCrypto}>
                    {savingCrypto ? <><i className="fas fa-circle-notch fa-spin" /> Saving…</> : <><i className="fas fa-coins me-1" />Save Crypto Balances</>}
                  </button>
                </div>
              </div>

              {/* Crypto Info */}
              <div className="admin-detail-section">
                <div className="admin-detail-section-title"><i className="fab fa-bitcoin" />Crypto Portfolio</div>
                <div className="admin-detail-grid">
                  <div className="admin-detail-item">
                    <label>Wallet Address</label>
                    <p style={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{selectedUser.crypto_wallet || 'Not enrolled'}</p>
                  </div>
                  <div className="admin-detail-item">
                    <label>Enrolled</label>
                    <p>{selectedUser.crypto_enrolled || selectedUser.crypto_wallet ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="admin-detail-item">
                    <label>Trading Profit</label>
                    <p>${fmt(selectedUser.trading_balance_profit || 0)}</p>
                  </div>
                </div>
                {selectedUser.crypto_balances && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--admin-text-muted)', marginBottom: 8 }}>Holdings</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {Object.entries(selectedUser.crypto_balances).filter(([,v]) => v > 0).map(([asset, amt]) => (
                        <div key={asset} style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 8, padding: '6px 12px', fontSize: '0.82rem', color: 'var(--admin-blue)' }}>
                          {asset}: {Number(amt).toFixed(4)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Documents */}
              <div className="admin-detail-section">
                <div className="admin-detail-section-title"><i className="fas fa-file-alt" />Uploaded Documents</div>
                {selectedUser.documents && Object.keys(selectedUser.documents).length > 0 ? (
                  <div className="admin-detail-grid">
                    {Object.entries(selectedUser.documents).map(([docType, docData]) => (
                      <div className="admin-detail-item" key={docType}>
                        <label>{docType}</label>
                        {typeof docData === 'string' && docData.startsWith('data:image') ? (
                          <img src={docData} alt={docType} style={{ width: '100%', borderRadius: 8, marginTop: 4 }} />
                        ) : (
                          <p style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{typeof docData === 'string' ? docData : JSON.stringify(docData)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: 'var(--admin-text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '16px 0' }}>
                    <i className="fas fa-folder-open" style={{ display: 'block', marginBottom: 6, fontSize: '1.5rem', opacity: 0.3 }} />
                    No documents uploaded
                  </div>
                )}
              </div>

              {/* Additional fields from registration */}
              {(selectedUser.phone || selectedUser.address || selectedUser.city || selectedUser.country) && (
                <div className="admin-detail-section">
                  <div className="admin-detail-section-title"><i className="fas fa-id-card" />Personal Details</div>
                  <div className="admin-detail-grid">
                    {[
                      ['Phone', selectedUser.phone],
                      ['Date of Birth', selectedUser.dob],
                      ['Address', selectedUser.address],
                      ['City', selectedUser.city],
                      ['State', selectedUser.state],
                      ['Country', selectedUser.country],
                      ['Postal Code', selectedUser.postal_code],
                      ['Occupation', selectedUser.occupation]
                    ].filter(([,v]) => v).map(([label, val]) => (
                      <div className="admin-detail-item" key={label}>
                        <label>{label}</label>
                        <p>{val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {bankToast && <div className="admin-toast"><i className="fas fa-check-circle" />{bankToast}</div>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TRADING SECTION
═══════════════════════════════════════════════════════════════ */
function TradingSection({ users }) {
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [activeTab, setActiveTab] = useState('open');
  const [trades, setTrades] = useState({ open_trades: [], closed_trades: [] });
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(null);
  const [toast, setToast] = useState('');
  const [confirmDeleteTrade, setConfirmDeleteTrade] = useState(null); // { trade, tableType }
  const [deleting, setDeleting] = useState(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  const loadTrades = useCallback(async () => {
    if (!selectedUser) return;
    const data = await SynoxDB.getUserTrades(selectedUser.id);
    setTrades(data);
  }, [selectedUser]);

  const refreshUser = useCallback(async () => {
    if (!selectedUser) return;
    const updated = await SynoxDB.getUserById(selectedUser.id);
    setSelectedUser(updated);
  }, [selectedUser]);

  useEffect(() => {
    if (selectedUser) {
      loadTrades();
      const interval = setInterval(loadTrades, 5000); // poll every 5s
      return () => clearInterval(interval);
    }
  }, [selectedUser, loadTrades]);

  const handleTradeSuccess = () => {
    loadTrades(); refreshUser();
    showToast('Trade placed successfully!');
  };

  const handleCloseSuccess = () => {
    loadTrades(); refreshUser();
    showToast('Trade closed and profit credited!');
  };

  const handleDeleteTrade = async () => {
    if (!confirmDeleteTrade) return;
    setDeleting(true);
    const { trade, tableType } = confirmDeleteTrade;
    const res = await SynoxDB.adminDeleteTrade(trade.id, tableType, trade);
    setDeleting(false);
    setConfirmDeleteTrade(null);
    if (res.success) {
      loadTrades(); refreshUser();
      showToast('Trade deleted and balance adjusted.');
    } else {
      showToast('Error deleting trade: ' + res.error);
    }
  };

  const filtered = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (selectedUser) {
    return (
      <div>
        {/* Breadcrumb */}
        <div className="admin-breadcrumb">
          <button onClick={() => setSelectedUser(null)}><i className="fas fa-users me-1" />All Users</button>
          <i className="fas fa-chevron-right" />
          <span>{selectedUser.full_name}</span>
          <i className="fas fa-chevron-right" />
          <span>{activeTab === 'open' ? 'Open Trades' : 'Closed Trades'}</span>
        </div>

        {/* Profile Header */}
        <div className="admin-profile-header">
          <div className="admin-profile-avatar" style={{ overflow: 'hidden' }}>
            {selectedUser.profile_picture ? (
              <img src={selectedUser.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initials(selectedUser.full_name)
            )}
          </div>
          <div className="admin-profile-info">
            <div className="admin-profile-name">{selectedUser.full_name}</div>
            <div className="admin-profile-email">{selectedUser.email}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <span className="admin-status active"><i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />Active</span>
              {(selectedUser.crypto_enrolled || selectedUser.crypto_wallet) && (
                <span className="admin-status" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}>
                  <i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />Crypto Enrolled
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Trading Balance Card */}
        <div className="admin-trading-balance-card">
          <div className="admin-tbc-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div>
              <div className="admin-tbc-label"><i className="fas fa-wallet me-2" />Deposit Balance</div>
              <div className="admin-tbc-value">${fmt(selectedUser.deposit_balance || 0)}</div>
            </div>
            <div>
              <div className="admin-tbc-label"><i className="fas fa-chart-line me-2" />Profit Balance</div>
              <div className="admin-tbc-value" style={{ color: 'var(--admin-green)' }}>${fmt(selectedUser.trading_balance_profit || 0)}</div>
            </div>
            <div>
              <div className="admin-tbc-label"><i className="fas fa-signal me-2" />Signal Strength</div>
              <div className="admin-tbc-value" style={{ color: (selectedUser.signal_strength || 0) > 60 ? 'var(--admin-green)' : (selectedUser.signal_strength || 0) > 30 ? 'var(--admin-gold)' : 'var(--admin-red)' }}>{selectedUser.signal_strength || 0}%</div>
            </div>
          </div>
          <div className="admin-tbc-profit" style={{ marginTop: 16 }}>
            <i className="fas fa-info-circle" />
            <span style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
              {trades.open_trades.length} open trade{trades.open_trades.length !== 1 ? 's' : ''} · {trades.closed_trades.length} closed trade{trades.closed_trades.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Holdings */}
        {selectedUser.crypto_balances && Object.values(selectedUser.crypto_balances).some(v => v > 0) && (
          <div className="admin-detail-section" style={{ marginBottom: 20 }}>
            <div className="admin-detail-section-title"><i className="fab fa-bitcoin" />Crypto Holdings</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {Object.entries(selectedUser.crypto_balances).filter(([,v]) => v > 0).map(([asset, amt]) => (
                <div key={asset} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--admin-card-border)', borderRadius: 10, padding: '10px 16px', minWidth: 130 }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--admin-text-muted)', marginBottom: 4 }}>{asset}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>${fmt(amt * (selectedUser?.marketPrices?.[asset]?.usd || INITIAL_MARKET_DATA[asset]?.usd || 0))}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="admin-tabs">
          <button className={`admin-tab ${activeTab === 'open' ? 'active' : ''}`} onClick={() => setActiveTab('open')}>
            <i className="fas fa-clock" />Open Trades
            {trades.open_trades.length > 0 && <span className="admin-tab-count">{trades.open_trades.length}</span>}
          </button>
          <button className={`admin-tab ${activeTab === 'closed' ? 'active' : ''}`} onClick={() => setActiveTab('closed')}>
            <i className="fas fa-check-circle" />Closed Trades
            {trades.closed_trades.length > 0 && <span className="admin-tab-count">{trades.closed_trades.length}</span>}
          </button>
        </div>

        {/* Open Trades */}
        {activeTab === 'open' && (
          trades.open_trades.length === 0 ? (
            <div className="admin-empty">
              <i className="fas fa-chart-line" />
              <p>No open trades for this user.<br />Click the <strong style={{ color: 'var(--admin-red)' }}>+</strong> button to place one.</p>
            </div>
          ) : trades.open_trades.map(trade => (
            <div key={trade.id} className={`admin-trade-card ${trade.direction.toLowerCase()}`}>
              <div className="admin-trade-header">
                <div>
                  <div className="admin-trade-pair">{trade.asset_pair}</div>
                  <div className="admin-trade-id">#{trade.id.slice(-8)}</div>
                </div>
                <div className={`admin-trade-direction ${trade.direction.toLowerCase()}`}>
                  <i className={`fas fa-arrow-${trade.direction === 'UP' ? 'up' : 'down'}`} />{trade.direction}
                </div>
              </div>

              <div className="admin-trade-stats">
                <div className="admin-trade-stat"><label>Amount (USD)</label><span>${fmt(trade.amount_usd)}</span></div>
                <div className="admin-trade-stat"><label>Leverage</label><span>{trade.leverage}x</span></div>
                <div className="admin-trade-stat"><label>Strategy</label><span>{trade.strategy}</span></div>
                <div className="admin-trade-stat"><label>Entry Price</label><span>${fmt(trade.entry_price, 2)}</span></div>
                <div className="admin-trade-stat"><label>Duration</label><span>{trade.time_minutes} min</span></div>
                <div className="admin-trade-stat">
                  <label>Placed At</label>
                  <span style={{ fontSize: '0.75rem' }}>{fmtDate(trade.placed_at)}</span>
                </div>
              </div>

              {(trade.min_disp_profit || trade.max_disp_profit || trade.profit_override) && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  {trade.min_disp_profit && <span style={{ fontSize: '0.75rem', background: 'rgba(16,185,129,0.1)', color: 'var(--admin-green)', padding: '3px 10px', borderRadius: 20, border: '1px solid rgba(16,185,129,0.2)' }}>Min: ${fmt(trade.min_disp_profit)}</span>}
                  {trade.max_disp_profit && <span style={{ fontSize: '0.75rem', background: 'rgba(245,158,11,0.1)', color: 'var(--admin-gold)', padding: '3px 10px', borderRadius: 20, border: '1px solid rgba(245,158,11,0.2)' }}>Max: ${fmt(trade.max_disp_profit)}</span>}
                  {trade.profit_override && <span style={{ fontSize: '0.75rem', background: 'rgba(139,92,246,0.1)', color: 'var(--admin-purple)', padding: '3px 10px', borderRadius: 20, border: '1px solid rgba(139,92,246,0.2)' }}>Override: ${fmt(trade.profit_override)}</span>}
                </div>
              )}

              <div className="admin-countdown">
                <i className="fas fa-hourglass-half" />
                <div style={{ flex: 1 }}>
                  <div className="admin-countdown-label">Time Remaining</div>
                  <CountdownTimer expiresAt={trade.expires_at} />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--admin-text-muted)', textAlign: 'right' }}>
                  Expires: {new Date(trade.expires_at).toLocaleTimeString()}
                </div>
              </div>

              <div className="admin-trade-actions">
                <button className="admin-btn admin-btn-green" onClick={() => setShowCloseModal(trade)}>
                  <i className="fas fa-flag-checkered" />Close &amp; Settle
                </button>
                <button
                  className="admin-btn"
                  style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--admin-red)', border: '1px solid rgba(239,68,68,0.3)' }}
                  onClick={() => setConfirmDeleteTrade({ trade, tableType: 'open_trades' })}
                >
                  <i className="fas fa-trash-alt" />Delete
                </button>
              </div>
            </div>
          ))
        )}

        {/* Closed Trades */}
        {activeTab === 'closed' && (
          trades.closed_trades.length === 0 ? (
            <div className="admin-empty"><i className="fas fa-history" /><p>No closed trades yet.</p></div>
          ) : trades.closed_trades.map(trade => (
            <div key={trade.id} className="admin-trade-card" style={{ borderLeft: '3px solid var(--admin-text-muted)', opacity: 0.85 }}>
              <div className="admin-trade-header">
                <div>
                  <div className="admin-trade-pair">{trade.asset_pair}</div>
                  <div className="admin-trade-id">#{trade.id.slice(-8)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="admin-status closed"><i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />Settled</span>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: (trade.profit || 0) >= 0 ? 'var(--admin-green)' : 'var(--admin-red)', marginTop: 4 }}>
                    {(trade.profit || 0) >= 0 ? '+' : ''}${fmt(trade.profit || 0)}
                  </div>
                </div>
              </div>
              <div className="admin-trade-stats">
                <div className="admin-trade-stat"><label>Amount</label><span>${fmt(trade.amount_usd)}</span></div>
                <div className="admin-trade-stat"><label>Leverage</label><span>{trade.leverage}x</span></div>
                <div className="admin-trade-stat"><label>Direction</label>
                  <span style={{ color: trade.direction === 'UP' ? 'var(--admin-green)' : 'var(--admin-red)', fontWeight: 700 }}>{trade.direction}</span>
                </div>
                <div className="admin-trade-stat"><label>Strategy</label><span>{trade.strategy}</span></div>
                <div className="admin-trade-stat"><label>Placed</label><span style={{ fontSize: '0.75rem' }}>{fmtDate(trade.placed_at)}</span></div>
                <div className="admin-trade-stat"><label>Closed</label><span style={{ fontSize: '0.75rem' }}>{fmtDate(trade.closed_at)}</span></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button
                  className="admin-btn"
                  style={{ background: 'rgba(239,68,68,0.15)', color: 'var(--admin-red)', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.78rem', padding: '6px 14px' }}
                  onClick={() => setConfirmDeleteTrade({ trade, tableType: 'closed_trades' })}
                >
                  <i className="fas fa-trash-alt" />Delete Trade
                </button>
              </div>
            </div>
          ))
        )}

        {/* FABs */}
        <div style={{ position: 'fixed', bottom: 30, right: 30, display: 'flex', flexDirection: 'column', gap: 10, zIndex: 100 }}>
          <button className="admin-btn admin-btn-gold" style={{ padding: '12px 20px', borderRadius: 30, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }} onClick={() => setShowBulkModal(true)} title="Bulk Generate History">
            <i className="fas fa-layer-group me-2" />Bulk Generate
          </button>
          <button className="admin-btn admin-btn-green" style={{ padding: '12px 20px', borderRadius: 30, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }} onClick={() => setShowTradeModal(true)} title="Place New Trade">
            <i className="fas fa-plus me-2" />Place Trade
          </button>
        </div>

        {/* Modals */}
        {showBulkModal && <BulkGenerateTradesModal user={selectedUser} onClose={() => setShowBulkModal(false)} onSuccess={(count, profit) => { setShowBulkModal(false); showToast(`Successfully generated ${count} trades with $${profit.toFixed(2)} total profit.`); loadTrades(); refreshUser(); }} />}
        {showTradeModal && <PlaceTradeModal user={selectedUser} onClose={() => setShowTradeModal(false)} onSuccess={handleTradeSuccess} />}
        {showCloseModal && <CloseTradeModal trade={showCloseModal} onClose={() => setShowCloseModal(null)} onSuccess={handleCloseSuccess} />}

        {/* Delete Confirmation Modal */}
        {confirmDeleteTrade && (
          <div className="admin-modal-overlay" onClick={() => setConfirmDeleteTrade(null)}>
            <div className="admin-modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <div>
                  <div className="admin-modal-title" style={{ color: 'var(--admin-red)' }}><i className="fas fa-exclamation-triangle me-2" />Delete Trade</div>
                  <div className="admin-modal-sub">{confirmDeleteTrade.trade.asset_pair} — {confirmDeleteTrade.trade.direction}</div>
                </div>
                <button className="admin-drawer-close" onClick={() => setConfirmDeleteTrade(null)}><i className="fas fa-times" /></button>
              </div>
              <div className="admin-modal-body">
                <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '14px 16px', marginBottom: 16 }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--admin-text)', marginBottom: 10 }}>
                    Are you sure you want to delete this trade? This action <strong>cannot be undone</strong>.
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.82rem' }}>
                    <span style={{ color: 'var(--admin-text-muted)' }}>Pair: <strong style={{ color: 'var(--admin-text)' }}>{confirmDeleteTrade.trade.asset_pair}</strong></span>
                    <span style={{ color: 'var(--admin-text-muted)' }}>Amount: <strong style={{ color: 'var(--admin-red)' }}>-${fmt(confirmDeleteTrade.trade.amount_usd)}</strong></span>
                    <span style={{ color: 'var(--admin-text-muted)' }}>Type: <strong style={{ color: 'var(--admin-text)' }}>{confirmDeleteTrade.tableType === 'open_trades' ? 'Open' : 'Closed'}</strong></span>
                    {confirmDeleteTrade.tableType === 'closed_trades' && (
                      <span style={{ color: 'var(--admin-text-muted)' }}>Profit reversed: <strong style={{ color: 'var(--admin-red)' }}>-${fmt(confirmDeleteTrade.trade.profit || 0)}</strong></span>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--admin-text-muted)' }}>
                  <i className="fas fa-info-circle me-1" />
                  The trade amount{confirmDeleteTrade.tableType === 'closed_trades' ? ' and profit' : ''} will be deducted from the user's trading balance.
                </div>
              </div>
              <div className="admin-modal-footer">
                <button className="admin-btn admin-btn-ghost" onClick={() => setConfirmDeleteTrade(null)}>Cancel</button>
                <button
                  className="admin-btn"
                  style={{ background: 'var(--admin-red)', color: '#fff' }}
                  onClick={handleDeleteTrade}
                  disabled={deleting}
                >
                  {deleting ? <><i className="fas fa-circle-notch fa-spin" /> Deleting…</> : <><i className="fas fa-trash-alt me-1" />Confirm Delete</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && <div className="admin-toast"><i className="fas fa-check-circle" />{toast}</div>}
      </div>
    );
  }

  // ── User List ──
  return (
    <>
      <div className="admin-stats-grid">
        {[
          { label: 'Total Traders', value: filtered.length, icon: 'fa-users', cls: 'blue' },
          { label: 'Open Trades (all)', value: '—', icon: 'fa-clock', cls: 'gold' },
          { label: 'Total Profit Out', value: '—', icon: 'fa-chart-line', cls: 'green' },
          { label: 'Enrolled', value: users.filter(u => u.crypto_enrolled || u.crypto_wallet).length, icon: 'fa-bitcoin', cls: 'purple' }
        ].map(st => (
          <div className="admin-stat-card" key={st.label}>
            <div className={`admin-stat-icon ${st.cls}`}><i className={`fas ${st.icon}`} /></div>
            <div className="admin-stat-label">{st.label}</div>
            <div className={`admin-stat-value ${st.cls}`}>{st.value}</div>
          </div>
        ))}
      </div>

      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">Crypto Trading Users</div>
            <div className="admin-table-sub">Click a user to manage their trades</div>
          </div>
          <div className="admin-search-bar">
            <i className="fas fa-search" />
            <input placeholder="Search user…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Trading Profit</th>
                <th>Holdings Value</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5}><div className="admin-empty"><i className="fas fa-users" /><p>No users found</p></div></td></tr>
              ) : filtered.map(u => {
                const holdingsVal = Object.entries(u.crypto_balances || {}).reduce((s, [k, v]) => s + v * (u.marketPrices?.[k]?.usd || INITIAL_MARKET_DATA[k]?.usd || 0), 0);
                return (
                  <tr key={u.id} onClick={() => { setSelectedUser(u); setActiveTab('open'); }}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                          {u.profile_picture ? (
                            <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            initials(u.full_name)
                          )}
                        </div>
                        <div>
                          <div className="admin-user-cell-name">{u.full_name}</div>
                          <div className="admin-user-cell-email">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong style={{ color: 'var(--admin-green)' }}>${fmt(u.trading_balance_profit || 0)}</strong></td>
                    <td>${fmt(holdingsVal)}</td>
                    <td>
                      <span className={`admin-status ${u.crypto_enrolled || u.crypto_wallet ? 'active' : 'inactive'}`}>
                        <i className="fas fa-circle" style={{ fontSize: '0.45rem' }} />
                        {u.crypto_enrolled || u.crypto_wallet ? 'Enrolled' : 'Not Enrolled'}
                      </span>
                    </td>
                    <td>
                      <span className="admin-btn admin-btn-ghost" style={{ fontSize: '0.75rem', padding: '5px 12px', cursor: 'pointer' }}>
                        <i className="fas fa-external-link-alt me-1" />Manage
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   DEPOSITS SECTION
═══════════════════════════════════════════════════════════════ */
function DepositsSection({ users, marketPrices }) {
  const [deposits, setDeposits] = useState([]);
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [toast, setToast] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadDeposits = async () => {
    const data = await SynoxDB.getAllPendingDeposits();
    setDeposits(data);
  };

  useEffect(() => { loadDeposits(); }, []);

  const [isProcessing, setIsProcessing] = useState(false);

  const handleAccept = async (deposit) => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const cryptoAmount = deposit.amount / (marketPrices[deposit.asset]?.usd || INITIAL_MARKET_DATA[deposit.asset]?.usd || 1);
      await SynoxDB.acceptPendingDeposit(deposit.id, cryptoAmount);
      showToast(`Deposit approved. User credited ${cryptoAmount.toFixed(6)} ${deposit.asset}.`);
      setSelectedDeposit(null);
      loadDeposits();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (deposit) => {
    if (!rejectReason) {
      alert("Please provide a rejection reason.");
      return;
    }
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      await SynoxDB.rejectPendingDeposit(deposit.id, rejectReason);
      showToast('Deposit rejected.');
      setIsRejecting(false);
      setRejectReason('');
      setSelectedDeposit(null);
      loadDeposits();
    } finally {
      setIsProcessing(false);
    }
  };

  const getUser = (id) => users.find(u => u.id === id) || {};

  return (
    <>
      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">Pending Crypto Deposits</div>
            <div className="admin-table-sub">Review receipts and approve user deposits</div>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Amount (USD)</th>
                <th>Asset</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {deposits.length === 0 ? (
                <tr><td colSpan={5}><div className="admin-empty"><i className="fas fa-check-circle" /><p>No pending deposits</p></div></td></tr>
              ) : deposits.map(d => {
                const u = getUser(d.user_id);
                return (
                  <tr key={d.id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                          {u.profile_picture ? <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(u.full_name)}
                        </div>
                        <div>
                          <div className="admin-user-cell-name">{u.full_name || 'Unknown User'}</div>
                          <div className="admin-user-cell-email">{u.email || d.user_id}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong>${fmt(d.amount)}</strong></td>
                    <td><span className="admin-status active">{d.asset}</span></td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(d.created_at).toLocaleString()}</td>
                    <td>
                      <button className="admin-btn admin-btn-gold" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={() => setSelectedDeposit(d)}>
                        Review
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selectedDeposit && (
        <div className="admin-modal-overlay" onClick={() => { setSelectedDeposit(null); setIsRejecting(false); }}>
          <div className="admin-modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <div className="admin-modal-title">Review Deposit</div>
                <div className="admin-modal-sub">Amount: ${fmt(selectedDeposit.amount)} for {selectedDeposit.asset}</div>
              </div>
              <button className="admin-drawer-close" onClick={() => { setSelectedDeposit(null); setIsRejecting(false); }}><i className="fas fa-times" /></button>
            </div>
            <div className="admin-modal-body">
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>Payment Receipt:</div>
                <div style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 12, padding: 8, textAlign: 'center' }}>
                  {selectedDeposit.receipt ? (
                    selectedDeposit.receipt.startsWith('data:image') ? (
                      <img src={selectedDeposit.receipt} alt="Receipt" style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8 }} />
                    ) : (
                      <div style={{ padding: '20px', fontFamily: 'monospace', wordBreak: 'break-all', fontSize: '0.7rem' }}>
                        Document attached.
                      </div>
                    )
                  ) : (
                    <div style={{ padding: '40px 20px', color: 'var(--admin-text-muted)' }}>No receipt provided</div>
                  )}
                </div>
              </div>

              {isRejecting ? (
                <div style={{ background: 'var(--admin-red-dim)', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--admin-red)', marginBottom: 8 }}>Rejection Reason (sent to user):</label>
                  <input type="text" className="admin-form-input" style={{ borderColor: 'rgba(239,68,68,0.3)', marginBottom: 12 }} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Receipt image is unclear" autoFocus />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="admin-btn" style={{ background: 'var(--admin-red)', color: '#fff', flex: 1 }} onClick={() => handleReject(selectedDeposit)}>Confirm Reject</button>
                    <button className="admin-btn admin-btn-ghost" onClick={() => setIsRejecting(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                  <button className="admin-btn admin-btn-ghost" style={{ flex: 1, color: 'var(--admin-red)', borderColor: 'rgba(239,68,68,0.2)' }} disabled={isProcessing} onClick={() => setIsRejecting(true)}>
                    <i className="fas fa-times me-1" /> Reject
                  </button>
                  <button className="admin-btn admin-btn-gold" style={{ flex: 2 }} disabled={isProcessing} onClick={() => handleAccept(selectedDeposit)}>
                    <i className="fas fa-check me-1" /> {isProcessing ? 'Processing...' : 'Approve & Credit'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="admin-toast"><i className="fas fa-info-circle" />{toast}</div>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   TRANSFERS SECTION
   Reuses logic from SynoxDB.getAllPendingTransfers
═══════════════════════════════════════════════════════════════ */
function TransfersSection({ users }) {
  const [transfers, setTransfers] = useState([]);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [toast, setToast] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadTransfers = async () => {
    setLoading(true);
    const data = await SynoxDB.getAllPendingTransfers();
    setTransfers(data);
    setLoading(false);
  };

  useEffect(() => { loadTransfers(); }, []);

  const handleApprove = async (transferId) => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await SynoxDB.approveBankTransfer(transferId);
      if (res.success) {
        showToast('Transfer approved successfully.');
        setSelectedTransfer(null);
        loadTransfers();
      } else {
        alert(res.error || 'Failed to approve transfer.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecline = async (transferId) => {
    if (!rejectReason) {
      alert("Please provide a reason for declining.");
      return;
    }
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await SynoxDB.declineBankTransfer(transferId, rejectReason);
      if (res.success) {
        showToast('Transfer declined and funds returned.');
        setIsRejecting(false);
        setRejectReason('');
        setSelectedTransfer(null);
        loadTransfers();
      } else {
        alert(res.error || 'Failed to decline transfer.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const getUser = (id) => users.find(u => u.id === id) || {};

  return (
    <>
      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">Pending Bank Transfers</div>
            <div className="admin-table-sub">Review and approve user bank transfers</div>
          </div>
          <button className="admin-btn admin-btn-ghost" onClick={loadTransfers} disabled={loading}>
            <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''} me-1`} /> Refresh
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {transfers.length === 0 ? (
                <tr><td colSpan={5}><div className="admin-empty"><i className="fas fa-university" /><p>No pending bank transfers</p></div></td></tr>
              ) : transfers.map(t => {
                const u = getUser(t.user_id);
                const details = JSON.parse(t.receipt || '{}');
                return (
                  <tr key={t.id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                          {u.profile_picture ? <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(u.full_name)}
                        </div>
                        <div>
                          <div className="admin-user-cell-name">{u.full_name || 'Unknown User'}</div>
                          <div className="admin-user-cell-email">{u.email || t.user_id}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong>${fmt(t.amount)}</strong></td>
                    <td><span className="text-muted small">{details.description || 'Bank Transfer'}</span></td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(t.created_at).toLocaleString()}</td>
                    <td>
                      <button className="admin-btn admin-btn-gold" style={{ padding: '6px 12px', fontSize: '0.75rem' }} onClick={() => setSelectedTransfer(t)}>
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selectedTransfer && (
        <div className="admin-modal-overlay" onClick={() => { setSelectedTransfer(null); setIsRejecting(false); }}>
          <div className="admin-modal" style={{ maxWidth: 550 }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <div className="admin-modal-title">Transfer Details</div>
                <div className="admin-modal-sub">Amount: ${fmt(selectedTransfer.amount)}</div>
              </div>
              <button className="admin-drawer-close" onClick={() => { setSelectedTransfer(null); setIsRejecting(false); }}><i className="fas fa-times" /></button>
            </div>
            <div className="admin-modal-body">
              <div className="bg-light p-3 rounded-4 border mb-4">
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Recipient Information:</div>
                {(() => {
                  const details = JSON.parse(selectedTransfer.receipt || '{}');
                  return (
                    <div className="admin-detail-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                      <div className="admin-detail-item"><label>Recipient Name</label><p>{details.recipientName || '—'}</p></div>
                      {details.recipientAccount && <div className="admin-detail-item"><label>Account Number</label><p>{details.recipientAccount}</p></div>}
                      {details.recipientBank && <div className="admin-detail-item"><label>Recipient Bank</label><p>{details.recipientBank}</p></div>}
                      {details.recipientCountry && <div className="admin-detail-item"><label>Country</label><p>{details.recipientCountry}</p></div>}
                      {details.swift && <div className="admin-detail-item"><label>SWIFT/BIC</label><p>{details.swift}</p></div>}
                      {details.iban && <div className="admin-detail-item"><label>IBAN</label><p>{details.iban}</p></div>}
                      {details.purpose && <div className="admin-detail-item"><label>Purpose</label><p>{details.purpose}</p></div>}
                    </div>
                  );
                })()}
              </div>

              {isRejecting ? (
                <div style={{ background: 'var(--admin-red-dim)', padding: 20, borderRadius: 16, border: '1px solid rgba(239,68,68,0.2)' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--admin-red)', marginBottom: 10, textTransform: 'uppercase' }}>Reason for Declining:</label>
                  <input type="text" className="admin-form-input" style={{ borderColor: 'rgba(239,68,68,0.3)', marginBottom: 14 }} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Invalid account details, Suspicious activity" autoFocus />
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button className="admin-btn" style={{ background: 'var(--admin-red)', color: '#fff', flex: 1 }} onClick={() => handleDecline(selectedTransfer.id)}>Confirm Decline</button>
                    <button className="admin-btn admin-btn-ghost" onClick={() => setIsRejecting(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                  <button className="admin-btn admin-btn-ghost" style={{ flex: 1, color: 'var(--admin-red)', borderColor: 'rgba(239,68,68,0.2)' }} disabled={isProcessing} onClick={() => setIsRejecting(true)}>
                    <i className="fas fa-times me-1" /> Decline
                  </button>
                  <button className="admin-btn admin-btn-gold" style={{ flex: 2 }} disabled={isProcessing} onClick={() => handleApprove(selectedTransfer.id)}>
                    <i className="fas fa-check me-1" /> {isProcessing ? 'Processing...' : 'Approve & Process'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="admin-toast"><i className="fas fa-check-circle" />{toast}</div>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NOTIFICATIONS SECTION
═══════════════════════════════════════════════════════════════ */
function NotificationsSection({ users }) {
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState('');
  const [isDeleting, setIsDeleting] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadNotifications = async () => {
    const data = await SynoxDB.getAllNotificationsAdmin();
    setNotifications(data);
  };

  useEffect(() => { loadNotifications(); }, []);

  const handleDelete = async (id) => {
    setIsDeleting(id);
    await SynoxDB.deleteNotification(id);
    showToast('Notification deleted successfully.');
    loadNotifications();
    setIsDeleting(null);
  };

  const getUser = (id) => users.find(u => u.id === id) || {};

  return (
    <>
      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <div>
            <div className="admin-table-title">System Notifications</div>
            <div className="admin-table-sub">Manage alerts sent to users</div>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Notification</th>
                <th>Type</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {notifications.length === 0 ? (
                <tr><td colSpan={5}><div className="admin-empty"><i className="fas fa-bell-slash" /><p>No notifications found</p></div></td></tr>
              ) : notifications.map(n => {
                const u = getUser(n.user_id);
                return (
                  <tr key={n.id}>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-avatar" style={{ overflow: 'hidden' }}>
                          {u.profile_picture ? <img src={u.profile_picture} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials(u.full_name)}
                        </div>
                        <div>
                          <div className="admin-user-cell-name">{u.full_name || 'Unknown User'}</div>
                          <div className="admin-user-cell-email">{u.email || n.user_id}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong style={{ color: 'var(--admin-text)' }}>{n.title}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)', maxWidth: 300, whiteSpace: 'normal', lineHeight: '1.4', marginTop: 4 }}>
                        {n.description}
                      </div>
                    </td>
                    <td>
                      <span className={`admin-status ${n.type === 'crypto' ? 'gold' : 'blue'}`}>
                        {n.type === 'crypto' ? 'Crypto' : 'Bank'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{new Date(n.created_at).toLocaleString()}</td>
                    <td>
                      <button 
                        className="admin-btn" 
                        style={{ background: 'var(--admin-red-dim)', color: 'var(--admin-red)', padding: '6px 12px', fontSize: '0.75rem', borderColor: 'rgba(239,68,68,0.2)' }} 
                        onClick={() => { if(window.confirm('Are you sure you want to delete this notification?')) handleDelete(n.id); }}
                        disabled={isDeleting === n.id}
                      >
                        {isDeleting === n.id ? <i className="fas fa-circle-notch fa-spin" /> : <><i className="fas fa-trash me-1" /> Delete</>}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div className="admin-toast"><i className="fas fa-info-circle" />{toast}</div>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN ADMIN CONTROL PANEL
═══════════════════════════════════════════════════════════════ */
export default function AdminControlPanelPage() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('admin_authed') === '1');
  const [activeSection, setActiveSection] = useState('banking');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [marketPrices, setMarketPrices] = useState(INITIAL_MARKET_DATA);

  // Fetch live market data
  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        const res = await fetch(COINGECKO_API);
        const data = await res.json();
        const formattedData = {};
        for (const [id, stats] of Object.entries(data)) {
          formattedData[ASSET_MAP[id]] = stats;
        }
        setMarketPrices(prev => ({ ...prev, ...formattedData }));
      } catch (err) {
        console.error("Failed to fetch live market data", err);
      }
    };
    if (authed) {
      fetchMarketData();
      const interval = setInterval(fetchMarketData, 60000);
      return () => clearInterval(interval);
    }
  }, [authed]);

  const loadUsers = useCallback(async () => {
    const all = await SynoxDB.getAllUsers();
    // Attach market prices map to the user objects so child components can read it
    setUsers(all.map(u => ({ ...u, marketPrices })));
    setLoading(false);
  }, [marketPrices]);

  useEffect(() => {
    if (authed) loadUsers();
  }, [authed, loadUsers]);

  const handleAuth = () => {
    sessionStorage.setItem('admin_authed', '1');
    setAuthed(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('admin_authed');
    setAuthed(false);
  };

  if (!authed) return <AdminGate onAuth={handleAuth} />;

  const navItems = [
    { id: 'approvals', icon: 'fa-user-check',   label: 'Approvals',      sub: 'Account Review' },
    { id: 'banking',   icon: 'fa-university',     label: 'Banking',        sub: 'User Accounts' },
    { id: 'transfers', icon: 'fa-exchange-alt',   label: 'Transfers',      sub: 'Approve Payments' },
    { id: 'trading',   icon: 'fa-chart-line',     label: 'Trading',        sub: 'Crypto Investment' },
    { id: 'deposits',  icon: 'fa-arrow-down',     label: 'Deposits',       sub: 'Review Pending' },
    { id: 'notifications', icon: 'fa-bell',       label: 'Notifications',  sub: 'Manage Alerts' }
  ];

  return (
    <div className="admin-root">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="admin-mobile-overlay" onClick={() => setIsSidebarOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }} />
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-logo">
          <div className="admin-sidebar-logo-inner">
            <div className="admin-sidebar-logo-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
              <img src={`${import.meta.env.BASE_URL}LOGO-removebg-preview (1).png`} alt="Synox Logo" style={{ width: '100%', height: 'auto', objectFit: 'contain' }} />
            </div>
            <div className="admin-sidebar-logo-text">
              SYNOX ADMIN
              <span>Control Panel v1.0</span>
            </div>
          </div>
        </div>

        <nav className="admin-sidebar-nav">
          <div className="admin-nav-section-label">Sections</div>
          {navItems.map(item => (
            <button
              key={item.id}
              className={`admin-nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => { setActiveSection(item.id); setIsSidebarOpen(false); loadUsers(); }}
            >
              <i className={`fas ${item.icon}`} />
              <div style={{ flex: 1 }}>
                <div>{item.label}</div>
                <div style={{ fontSize: '0.7rem', fontWeight: 400, opacity: 0.7 }}>{item.sub}</div>
              </div>
              {item.id === 'approvals' && users.filter(u => u.status === 'Pending').length > 0 && (
                <div style={{ background: 'var(--admin-gold)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '2px 6px', borderRadius: '10px' }}>
                  {users.filter(u => u.status === 'Pending').length}
                </div>
              )}
            </button>
          ))}

          <div className="admin-nav-section-label" style={{ marginTop: 16 }}>Quick Links</div>
          <button className="admin-nav-item" onClick={() => window.open('/dashboard', '_blank')}>
            <i className="fas fa-external-link-alt" /><span>Open Banking Dashboard</span>
          </button>
          <button className="admin-nav-item" onClick={() => window.open('/dashboard/crypto', '_blank')}>
            <i className="fas fa-bitcoin" /><span>Open Crypto Hub</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <div style={{ padding: '8px 12px', fontSize: '0.72rem', color: 'var(--admin-text-muted)', marginBottom: 4 }}>
            Logged in as <strong style={{ color: 'var(--admin-text)' }}>Administrator</strong>
          </div>
          <button className="admin-logout-btn" onClick={handleLogout}>
            <i className="fas fa-sign-out-alt" />Logout
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="admin-content">
        {/* Topbar */}
        <div className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="admin-mobile-menu-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <i className="fas fa-bars" />
            </button>
            <div>
              <div className="admin-topbar-title">
                {activeSection === 'banking' ? 'Banking Control Center' : 'Trading Control Center'}
              </div>
              <div className="admin-topbar-sub">
                {activeSection === 'banking'
                  ? `${users.length} registered user${users.length !== 1 ? 's' : ''}`
                  : `Manage crypto investments & trades`}
              </div>
            </div>
          </div>
          <div className="admin-topbar-right">
            {/* Live indicator and refresh button removed as per request */}
          </div>
        </div>

        <div className="admin-page-body">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--admin-text-muted)' }}>
              <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '2rem', marginBottom: 12, display: 'block', color: 'var(--admin-gold)' }} />
              Loading data…
            </div>
          ) : activeSection === 'approvals' ? (
            <ApprovalsSection users={users} loadUsers={loadUsers} />
          ) : activeSection === 'banking' ? (
            <BankingSection users={users} loadUsers={loadUsers} />

          ) : activeSection === 'trading' ? (
            <TradingSection users={users} key={activeSection} />
          ) : activeSection === 'transfers' ? (
            <TransfersSection users={users} key={activeSection} />
          ) : activeSection === 'deposits' ? (
            <DepositsSection users={users} marketPrices={marketPrices} key={activeSection} />
          ) : (
            <NotificationsSection users={users} key={activeSection} />
          )}
        </div>
      </main>
    </div>
  );
}
