import React, { useEffect, useState } from "react";
import { 
  LayoutDashboard, 
  Link as LinkIcon, 
  Wallet as WalletIcon, 
  Send, 
  Cpu, 
  Hash, 
  Shield, 
  Zap, 
  Plus, 
  ArrowRight, 
  Database, 
  RefreshCw,
  BarChart3,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster, toast } from "react-hot-toast";
import { api } from "./api";
import { useNetwork } from "./NetworkContext";

function App() {
  const { selectedNetwork, setSelectedNetwork } = useNetwork();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [networks, setNetworks] = useState({});
  const [chainData, setChainData] = useState(null);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [wallet, setWallet] = useState(null);
  const [txData, setTxData] = useState({ recipient: "", amount: "", data: "" });
  const [pendingBlockData, setPendingBlockData] = useState("");
  
  const [hashInput, setHashInput] = useState("");
  const [hashResult, setHashResult] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedNetwork) {
      fetchBlockchain();
    }
  }, [selectedNetwork]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [netRes, statsRes] = await Promise.all([
        api.getNetworks(),
        api.getNetworkStats()
      ]);
      setNetworks(netRes.data || {});
      setStats(statsRes.data || {});
      setLoading(false);
    } catch (err) {
      console.error("Initial data fetch failed:", err);
      setError("Unable to connect to the blockchain backend. Please ensure the Python server is running.");
      setLoading(false);
    }
  };

  const fetchBlockchain = async () => {
    try {
      const res = await api.getBlockchain(selectedNetwork);
      setChainData(res.data || null);
    } catch (err) {
      console.error("Blockchain fetch failed:", err);
      toast.error("Failed to sync with the network");
    }
  };

  const handleMine = async () => {
    if (!selectedNetwork) return;
    const minerAddress = wallet?.address || "anonymous_miner";
    const promise = api.mineBlock(selectedNetwork, minerAddress, pendingBlockData);
    
    toast.promise(promise, {
      loading: 'Computing Proof of Work...',
      success: 'Block successfully added to chain!',
      error: 'Mining operation failed'
    });

    try {
      await promise;
      setPendingBlockData("");
      fetchBlockchain();
      fetchInitialData();
    } catch (err) {}
  };

  const handleSendTx = async (e) => {
    e.preventDefault();
    if (!wallet) return toast.error("Please create a wallet first");
    if (!txData.recipient || !txData.amount) return toast.error("Recipient and amount are required");
    
    try {
      const tx = {
        sender: wallet.address,
        recipient: txData.recipient,
        amount: parseFloat(txData.amount),
        public_key: wallet.public_key,
        data: { message: txData.data }
      };

      const msg = `${tx.sender}${tx.recipient}${tx.amount}`;
      const signRes = await api.signMessage(wallet.private_key, msg);
      tx.signature = signRes.data.signature;

      await api.addTransaction(selectedNetwork, tx);
      toast.success("Transaction broadcast to mempool");
      setTxData({ recipient: "", amount: "", data: "" });
      fetchBlockchain();
    } catch (err) {
      toast.error("Transaction failed to send");
    }
  };

  const handleCreateWallet = async () => {
    try {
      const res = await api.createWallet(selectedNetwork);
      setWallet(res.data);
      toast.success("New cryptographic keys generated!");
    } catch (err) {
      toast.error("Failed to generate wallet");
    }
  };

  const handleTamper = async (index) => {
    try {
      await api.tamperBlock(selectedNetwork, index, "TAMPERED DATA " + Date.now());
      toast.error("CHAIN COMPROMISED!", { icon: '🚨' });
      fetchBlockchain();
    } catch (err) {
      toast.error("Tamper attempt failed");
    }
  };

  const handleReset = async () => {
    try {
      await api.resetBlockchain(selectedNetwork);
      toast.success("Network state reset to Genesis");
      fetchBlockchain();
      fetchInitialData();
    } catch (err) {
      toast.error("Reset failed");
    }
  };

  const handleHash = async (text) => {
    setHashInput(text);
    if (!text) {
      setHashResult(null);
      return;
    }
    try {
      const res = await api.computeHash(text, selectedNetwork);
      setHashResult(res.data);
    } catch (err) {}
  };

  const currentNetwork = networks[selectedNetwork] || null;
  const blocks = Array.isArray(chainData?.chain) ? chainData.chain : [];
  const pendingTxs = Array.isArray(chainData?.pending_transactions) ? chainData.pending_transactions : [];

  if (loading) return (
    <div className="loading-state">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
      >
        <RefreshCw size={48} color="#ff6b00" />
      </motion.div>
      <p>Establishing Connection to Blockchain Node...</p>
    </div>
  );

  if (error) return (
    <div className="loading-state">
      <AlertCircle size={48} color="#ff4444" />
      <p style={{ marginTop: 16, maxWidth: '400px', textAlign: 'center' }}>{error}</p>
      <button className="btn btn-secondary section-gap" onClick={fetchInitialData}>
        Retry Connection
      </button>
    </div>
  );

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { id: "blockchain", label: "Explorer", icon: <LinkIcon size={18} /> },
    { id: "wallet", label: "Wallet", icon: <WalletIcon size={18} /> },
    { id: "transactions", label: "Send TX", icon: <Send size={18} /> },
    { id: "hashing", label: "Hashing", icon: <Hash size={18} /> },
    { id: "comparison", label: "Comparison", icon: <BarChart3 size={18} /> },
  ];

  return (
    <div className="app-container theme-dark">
      <Toaster position="bottom-right" />
      
      <aside className="sidebar">
        <div className="logo-area">
          <div className="logo-text">BLOCKDEMO</div>
          <div className="logo-sub">INTERACTIVE SIMULATOR</div>
        </div>

        <nav className="nav-section">
          <div className="nav-label">Main Menu</div>
          {navItems.map(item => (
            <div 
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {item.id === "transactions" && pendingTxs.length > 0 && (
                <span className="pending-count">{pendingTxs.length}</span>
              )}
            </div>
          ))}
        </nav>

        <div className="network-selector">
          <div className="network-label">Active Network</div>
          {Object.keys(networks).map(netKey => (
            <button 
              key={netKey}
              className={`network-btn ${selectedNetwork === netKey ? 'active' : ''}`}
              onClick={() => setSelectedNetwork(netKey)}
            >
              <div 
                className="network-dot" 
                style={{ background: networks[netKey]?.color || '#888' }}
              ></div>
              {networks[netKey]?.name || netKey}
            </button>
          ))}
        </div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <h1 className="page-title">
            {navItems.find(n => n.id === activeTab)?.label} 
            <span>.</span>
          </h1>
          <p className="page-desc">
            {activeTab === "comparison" ? "Comparing multiple blockchain protocol architectures." : `Currently exploring the ${currentNetwork?.name || 'Loading...'} network protocol.`}
          </p>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + selectedNetwork}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "dashboard" && (
              <div className="dashboard-view">
                <div className="grid-4">
                  <div className="stat-card">
                    <div className="stat-value">{blocks.length}</div>
                    <div className="stat-label">Total Blocks</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{pendingTxs.length}</div>
                    <div className="stat-label">Pending TXs</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-value">{currentNetwork?.symbol || '...'}</div>
                    <div className="stat-label">Currency</div>
                  </div>
                  <div className="stat-card">
                    <div className={`validity-indicator ${chainData?.is_valid ? 'validity-valid' : 'validity-invalid'}`}>
                      <div className="dot-pulse"></div>
                      {chainData?.is_valid ? 'SECURE' : 'COMPROMISED'}
                    </div>
                    <div className="stat-label">Chain Integrity</div>
                  </div>
                </div>

                <div className="grid-2 section-gap">
                  <div className="card">
                    <h3 className="card-title">Network Details</h3>
                    <p className="card-sub">{(selectedNetwork || '').toUpperCase()} PROTOCOL</p>
                    <table className="compare-table">
                      <tbody>
                        <tr>
                          <th>Consensus</th>
                          <td>{currentNetwork?.consensus || '...'}</td>
                        </tr>
                        <tr>
                          <th>Hashing</th>
                          <td>{currentNetwork?.hashing || '...'}</td>
                        </tr>
                        <tr>
                          <th>Difficulty</th>
                          <td>{currentNetwork?.difficulty || '...'}</td>
                        </tr>
                      </tbody>
                    </table>
                    
                    <div className="input-group section-gap">
                      <label className="input-label">Custom Block Data (Optional)</label>
                      <input 
                        type="text" 
                        className="input-field"
                        placeholder="Add a message to the next block..." 
                        value={pendingBlockData}
                        onChange={e => setPendingBlockData(e.target.value)}
                      />
                    </div>

                    <button className="btn btn-primary btn-full section-gap" onClick={handleMine}>
                      <Zap size={16} /> Mine New Block
                    </button>
                  </div>

                  <div className="card">
                    <h3 className="card-title">Quick Actions</h3>
                    <p className="card-sub">NODE OPERATIONS</p>
                    <div className="grid-2">
                      <button className="btn btn-secondary btn-full" onClick={handleReset}>
                        <RefreshCw size={18} />
                        <span>Reset Chain</span>
                      </button>
                      <button className="btn btn-secondary btn-full" onClick={() => setActiveTab("wallet")}>
                        <Plus size={18} />
                        <span>New Wallet</span>
                      </button>
                    </div>
                    <div className="hero-gradient section-gap">
                      <h4 style={{ fontSize: 14, marginBottom: 8 }}>Explore the Protocol</h4>
                      <p style={{ fontSize: 12, opacity: 0.8 }}>Start by generating a wallet and sending your first transaction to the mempool.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "blockchain" && (
              <div className="blockchain-view">
                <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
                  <div className={`validity-indicator ${chainData?.is_valid ? 'validity-valid' : 'validity-invalid'}`}>
                    {chainData?.is_valid ? 'Chain is Verified' : 'Chain Integrity Compromised'}
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={handleMine}>
                    <Cpu size={14} /> Mine Block
                  </button>
                </div>

                <div className="chain-container">
                  {blocks.length === 0 ? (
                    <div className="empty-state">No blocks found in the chain.</div>
                  ) : (
                    blocks.map((block, idx) => (
                      <React.Fragment key={block?.index ?? idx}>
                        <div className={`block-node ${idx === 0 ? 'genesis' : ''} ${!chainData?.is_valid && idx > 0 ? 'invalid' : ''}`}>
                          <div className="block-index">Block #{block?.index}</div>
                          <div className="block-header">
                            <div className="block-number">0x{(block?.hash || '').substring(0, 8)}</div>
                            <div className={`block-badge ${idx === 0 ? 'badge-genesis' : 'badge-valid'}`}>
                              {idx === 0 ? 'Genesis' : 'Confirmed'}
                            </div>
                          </div>
                          
                          <div className="block-field">
                            <div className="field-label">Previous Hash</div>
                            <div className="field-value">{(block?.previous_hash || '').substring(0, 24)}...</div>
                          </div>
                          
                          {block?.extra_data && (
                            <div className="block-field">
                              <div className="field-label">Block Data</div>
                              <div className="field-value normal" style={{ color: 'var(--orange)' }}>{block.extra_data}</div>
                            </div>
                          )}

                          <div className="block-field">
                            <div className="field-label">Transactions</div>
                            <div className="field-value normal">{Array.isArray(block?.transactions) ? block.transactions.length : 0} TXs</div>
                          </div>

                          <div className="block-field">
                            <div className="field-label">Nonce</div>
                            <div className="field-value nonce">{block?.nonce || 0}</div>
                          </div>

                          {idx > 0 && (
                            <button className="btn btn-danger btn-sm btn-full section-gap" onClick={() => handleTamper(idx)}>
                              <AlertCircle size={12} /> Tamper Data
                            </button>
                          )}
                        </div>
                        {idx < blocks.length - 1 && (
                          <div className="chain-arrow">
                            <div className="arrow-line"></div>
                          </div>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "wallet" && (
              <div className="wallet-view">
                {!wallet ? (
                  <div className="card empty-state">
                    <WalletIcon size={48} className="empty-icon" />
                    <div className="empty-text">No Wallet Found</div>
                    <p className="empty-sub">Generate a new wallet to start signing transactions on the {currentNetwork?.name || selectedNetwork} network.</p>
                    <button className="btn btn-primary section-gap" onClick={handleCreateWallet}>
                      Generate Keypair
                    </button>
                  </div>
                ) : (
                  <div className="grid-2">
                    <div className="card">
                      <h3 className="card-title">My Wallet</h3>
                      <p className="card-sub">PRIVATE KEYPAIR</p>
                      
                      <div className="key-display">
                        <div className="key-label">PUBLIC ADDRESS</div>
                        <div className="key-value key-address">{wallet.address}</div>
                      </div>

                      <div className="key-display">
                        <div className="key-label">PUBLIC KEY</div>
                        <div className="key-value key-public">{wallet.public_key}</div>
                      </div>

                      <div className="key-display">
                        <div className="key-label" style={{ color: '#ff4444' }}>PRIVATE KEY (SECRET)</div>
                        <div className="key-value key-private">{wallet.private_key}</div>
                      </div>
                      
                      <button className="btn btn-secondary btn-full" onClick={handleCreateWallet}>
                        <RefreshCw size={14} /> New Keypair
                      </button>
                    </div>

                    <div className="card">
                      <h3 className="card-title">Transaction History</h3>
                      <p className="card-sub">RECENT ACTIVITY</p>
                      <div className="empty-state">
                        <div className="empty-text">No activity yet</div>
                        <p className="empty-sub">Send a transaction to see it appear here.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "transactions" && (
              <div className="tx-view">
                <div className="grid-2">
                  <div className="card">
                    <h3 className="card-title">Create Transaction</h3>
                    <p className="card-sub">SIGN & BROADCAST</p>
                    <form onSubmit={handleSendTx}>
                      <div className="input-group">
                        <label className="input-label">Recipient Address</label>
                        <input 
                          type="text" 
                          className="input-field mono"
                          placeholder="0x..." 
                          value={txData.recipient}
                          onChange={e => setTxData({...txData, recipient: e.target.value})}
                          required
                        />
                      </div>
                      <div className="input-group">
                        <label className="input-label">Amount ({currentNetwork?.symbol || '...' })</label>
                        <input 
                          type="number" 
                          step="0.0001" 
                          className="input-field"
                          placeholder="0.00" 
                          value={txData.amount}
                          onChange={e => setTxData({...txData, amount: e.target.value})}
                          required
                        />
                      </div>
                      <div className="input-group">
                        <label className="input-label">Data (Optional)</label>
                        <textarea 
                          className="input-field"
                          placeholder="Add a message to this transaction..." 
                          value={txData.data}
                          onChange={e => setTxData({...txData, data: e.target.value})}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-full">
                        Sign & Send Transaction
                      </button>
                    </form>
                  </div>

                  <div className="card">
                    <h3 className="card-title">Mempool</h3>
                    <p className="card-sub">PENDING TRANSACTIONS</p>
                    <div className="tx-list">
                      {pendingTxs.length === 0 ? (
                        <div className="empty-state">
                          <Database size={32} />
                          <div className="empty-text">Mempool is empty</div>
                        </div>
                      ) : (
                        pendingTxs.map((tx, i) => (
                          <div key={tx?.tx_hash || i} className="tx-item">
                            <div className="tx-addresses">
                              <div className="tx-from-to">
                                <span>{(tx?.sender || '').substring(0, 8)}...</span>
                                <span className="tx-arrow"><ArrowRight size={10} /></span>
                                <span>{(tx?.recipient || '').substring(0, 8)}...</span>
                              </div>
                              <div className="tx-hash-small">TX: {(tx?.tx_hash || '').substring(0, 24)}...</div>
                            </div>
                            <div className="tx-amount">{tx?.amount} {currentNetwork?.symbol}</div>
                          </div>
                        ))
                      )}
                      {pendingTxs.length > 0 && (
                        <button className="btn btn-secondary btn-full section-gap" onClick={handleMine}>
                          Mine Block to Confirm
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "hashing" && (
              <div className="hash-view">
                <div className="card">
                  <h3 className="card-title">Cryptographic Hashing</h3>
                  <p className="card-sub">{currentNetwork?.hashing || '...'} ALGORITHM</p>
                  
                  <div className="input-group section-gap">
                    <label className="input-label">Input Data</label>
                    <textarea 
                      className="input-field"
                      placeholder="Enter text to see how blockchain hashing works..." 
                      value={hashInput}
                      onChange={e => handleHash(e.target.value)}
                    />
                  </div>
                  
                  {hashResult && (
                    <div className="hash-results section-gap">
                      <div className="input-label">SHA-256 Result</div>
                      <div className="hash-display" style={{ marginBottom: 16 }}>{hashResult.sha256}</div>
                      
                      <div className="input-label">{currentNetwork?.name || '...'} Implementation</div>
                      <div className="hash-display" style={{ color: 'var(--orange)' }}>{hashResult.network_hash}</div>
                    </div>
                  )}
                </div>

                <div className="card section-gap" style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                  <Shield size={32} color="var(--orange)" />
                  <div>
                    <h4 className="card-title">Avalanche Effect</h4>
                    <p className="page-desc">Notice how changing even a single character completely changes the entire hash output. This property makes blockchains immutable.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "comparison" && (
              <div className="comparison-view">
                <div className="card">
                  <h3 className="card-title">Network Protocol Comparison</h3>
                  <p className="card-sub">ARCHITECTURAL OVERVIEW</p>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="compare-table">
                      <thead>
                        <tr>
                          <th>Feature</th>
                          {Object.keys(networks).map(net => (
                            <th key={net} style={{ color: networks[net]?.color }}>{networks[net]?.name}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Consensus</td>
                          {Object.keys(networks).map(net => <td key={net}>{networks[net]?.consensus}</td>)}
                        </tr>
                        <tr>
                          <td>Hashing</td>
                          {Object.keys(networks).map(net => <td key={net}>{networks[net]?.hashing}</td>)}
                        </tr>
                        <tr>
                          <td>Block Time</td>
                          {Object.keys(networks).map(net => <td key={net}>{networks[net]?.block_time}</td>)}
                        </tr>
                        <tr>
                          <td>Difficulty</td>
                          {Object.keys(networks).map(net => <td key={net}>{networks[net]?.difficulty}</td>)}
                        </tr>
                        <tr>
                          <td>Symbol</td>
                          {Object.keys(networks).map(net => <td key={net}>{networks[net]?.symbol}</td>)}
                        </tr>
                        <tr>
                          <td>Total Blocks</td>
                          {Object.keys(networks).map(net => <td key={net}>{stats[net]?.blocks || 0}</td>)}
                        </tr>
                        <tr>
                          <td>Total TXs</td>
                          {Object.keys(networks).map(net => <td key={net}>{stats[net]?.total_transactions || 0}</td>)}
                        </tr>
                        <tr>
                          <td>Description</td>
                          {Object.keys(networks).map(net => (
                            <td key={net} style={{ fontSize: '10px', maxWidth: '150px' }}>{networks[net]?.description}</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid-3 section-gap">
                  {Object.keys(networks).map(net => (
                    <div key={net} className="card" style={{ borderColor: networks[net]?.color + '44' }}>
                      <h4 style={{ color: networks[net]?.color, marginBottom: 12 }}>{networks[net]?.name} Features</h4>
                      <ul style={{ listStyle: 'none', padding: 0 }}>
                        {Array.isArray(networks[net]?.features) && networks[net].features.map((feat, i) => (
                          <li key={i} style={{ fontSize: '12px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 4, height: 4, borderRadius: '50%', background: networks[net].color }}></div>
                            {feat}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;