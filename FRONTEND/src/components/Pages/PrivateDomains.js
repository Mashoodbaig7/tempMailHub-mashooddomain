import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./PagesCss/PrivateDomains.css";
import "./PagesCss/f&q.css";
import { domainAPI, subscriptionAPI } from "../../services/api";
import UpgradeModal from "./UpgradeModal";

const faqs = [
  {
    id: 1,
    header: "What are Private Domains?",
    text: "Private Domains are exclusive domains that belong solely to your account. Once verified through MX record check, they can be used for generating temporary emails.",
  },
  {
    id: 2,
    header: "How do I add a Private Domain?",
    text: "Enter your domain in the input field and click 'Add Domain'. The system will automatically verify MX records to ensure email functionality.",
  },
  {
    id: 3,
    header: "What is MX Record Verification?",
    text: "MX (Mail Exchange) record verification ensures that your domain is properly configured to receive emails. This is required for the domain to be usable.",
  },
  {
    id: 4,
    header: "How long does verification take?",
    text: "Verification typically completes within a few seconds. If verification fails, you can retry or check your domain's DNS settings.",
  },
  {
    id: 5,
    header: "Can I use unverified domains?",
    text: "No, only verified domains with proper MX records can be used for generating temporary email addresses.",
  },
  {
    id: 6,
    header: "How do I delete a domain?",
    text: "Click the delete button next to any domain to remove it. This will also remove it from your available domains on the home page.",
  },
  {
    id: 7,
    header: "Will domains expire?",
    text: "Verified domains remain active for 30 days. You'll receive notifications before expiration to renew if needed.",
  },
  {
    id: 8,
    header: "Can I add multiple domains?",
    text: "Yes, you can add and verify multiple domains. All verified domains will appear in your home page for selection.",
  },
  {
    id: 9,
    header: "Why is my domain verification pending?",
    text: "Pending verification usually means MX records aren't properly configured. Check your domain's DNS settings and retry verification.",
  },
];

const AccordionItem = (props) => {
  const contentEl = useRef();
  const { handleToggle, active, faq } = props;
  const { header, id, text } = faq;

  return (
    <div className="rc-accordion-card">
      <div className="rc-accordion-header">
        <div
          className={`rc-accordion-toggle p-3 ${active === id ? "active" : ""}`}
          onClick={() => handleToggle(id)}
        >
          <h5 className="rc-accordion-title">{header}</h5>
          <i className="fa fa-chevron-down rc-accordion-icon"></i>
        </div>
      </div>
      <div
        ref={contentEl}
        className={`rc-collapse ${active === id ? "show" : ""}`}
        style={
          active === id
            ? { height: contentEl.current.scrollHeight }
            : { height: "0px" }
        }
      >
            <div className="rc-accordion-body">
              <p className="mb-0">{text}</p>
            </div>
          </div>
        </div>
      );
    };
const PrivateDomains = () => {
  const navigate = useNavigate();
  const [domain, setDomain] = useState("");
  const [domains, setDomains] = useState([]);
  const [showError, setShowError] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(null);
  const [active, setActive] = useState(null);
  const [isVerifying, setIsVerifying] = useState({});
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userPlan, setUserPlan] = useState(null);
  const [hasAccess, setHasAccess] = useState(false);

  // Check user authentication and subscription
  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const token = localStorage.getItem('authToken');
      
      // Check if user is logged in
      if (!token) {
        setHasAccess(false);
        setIsLoading(false);
        setShowUpgradeModal(true);
        return;
      }

      // Check user subscription
      const subscriptionResponse = await subscriptionAPI.getMySubscription();
      const plan = subscriptionResponse.data.currentPlan;
      setUserPlan(plan);

      // Standard and Premium users can access
      if (plan === 'Standard' || plan === 'Premium') {
        setHasAccess(true);
        loadDomains();
      } else {
        setHasAccess(false);
        setShowUpgradeModal(true);
      }
      
      setIsLoading(false);
    } catch (error) {
      console.error('Access check error:', error);
      setHasAccess(false);
      setIsLoading(false);
      setShowUpgradeModal(true);
    }
  };

  const handleUpgradeClose = () => {
    setShowUpgradeModal(false);
    navigate('/'); // Redirect to home if they close the modal
  };

  // Load domains from verification service
  useEffect(() => {
    loadDomains();
  }, []);

  // Load domains from API
  const loadDomains = async () => {
    try {
      const response = await domainAPI.getAll();
      if (response.success) {
        const formattedDomains = response.data.map(d => ({
          id: d._id,
          domain: d.domainName,
          status: d.status,
          isVerified: d.isVerified,
          verificationToken: d.verificationToken,
          mxVerificationStatus: d.mxVerificationStatus,
          txtVerificationStatus: d.txtVerificationStatus,
          type: d.isVerified ? 'verified' : 'pending',
          addedAt: d.createdAt,
          expiresAt: d.expiresAt
        }));
        setDomains(formattedDomains);
      }
    } catch (error) {
      console.error('Error loading domains:', error);
    }
  };

  const validateDomain = (domain) => {
    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    return domainRegex.test(domain);
  };

  const addDomain = async () => {
    const trimmedDomain = domain.trim().toLowerCase();
    
    if (!trimmedDomain) {
      setShowError(true);
      setCopyFeedback("Please enter a domain name");
      return;
    }
    
    if (!validateDomain(trimmedDomain)) {
      setShowError(true);
      setCopyFeedback("Please enter a valid domain name (e.g., example.com)");
      return;
    }
    
    // Check if domain already exists
    if (domains.some(d => d.domain === trimmedDomain)) {
      setShowError(true);
      setCopyFeedback("This domain is already added");
      return;
    }
    
    setShowError(false);
    setIsVerifying(prev => ({ ...prev, [trimmedDomain]: true }));
    
    try {
      const response = await domainAPI.add(trimmedDomain);
      
      if (response.success) {
        const newDomain = {
          id: response.data._id,
          domain: response.data.domainName,
          status: response.data.status,
          isVerified: response.data.isVerified,
          verificationToken: response.data.verificationToken,
          mxVerificationStatus: response.data.mxVerificationStatus,
          txtVerificationStatus: response.data.txtVerificationStatus,
          type: response.data.isVerified ? 'verified' : 'pending',
          addedAt: response.data.createdAt
        };
        
        setDomains(prev => [...prev, newDomain]);
        setCopyFeedback(`Domain added! Status: Pending Verification`);
        setDomain("");
      }
    } catch (error) {
      console.error('Error adding domain:', error);
      setCopyFeedback(error.response?.data?.message || "Failed to add domain. Please try again.");
      setShowError(true);
    } finally {
      setIsVerifying(prev => ({ ...prev, [trimmedDomain]: false }));
    }
    
    setTimeout(() => {
      setCopyFeedback(null);
      setShowError(false);
    }, 3000);
  };

  const deleteDomain = async (domainId, domainName) => {
    if (!window.confirm(`Are you sure you want to delete "${domainName}"?`)) {
      return;
    }

    try {
      const response = await domainAPI.delete(domainId);
      if (response.success) {
        setDomains(prev => prev.filter(d => d.id !== domainId));
        setCopyFeedback(`Domain "${domainName}" deleted`);
      }
    } catch (error) {
      console.error('Error deleting domain:', error);
      setCopyFeedback("Failed to delete domain");
    }
    
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  const retryVerification = async (domainId, domainName) => {
    setIsVerifying(prev => ({ ...prev, [domainName]: true }));
    
    try {
      const response = await domainAPI.verify(domainId);
      
      if (response.success) {
        // Update the domain in the list
        setDomains(prev => prev.map(d => 
          d.id === domainId 
            ? { 
                ...d, 
                status: response.data.status,
                isVerified: response.data.isVerified,
                mxVerificationStatus: response.data.mxVerificationStatus,
                txtVerificationStatus: response.data.txtVerificationStatus,
                type: response.data.isVerified ? 'verified' : 'pending' 
              }
            : d
        ));
        
        setCopyFeedback(`Verification ${response.data.isVerified ? 'successful! ✓' : 'still pending'}`);
      }
    } catch (error) {
      console.error('Error verifying domain:', error);
      setCopyFeedback(error.response?.data?.message || "Verification failed. Please check DNS records.");
    } finally {
      setIsVerifying(prev => ({ ...prev, [domainName]: false }));
    }
    
    setTimeout(() => setCopyFeedback(null), 3000);
  };

  const handleCopy = (domain) => {
    navigator.clipboard
      .writeText(domain)
      .then(() => {
        setCopyFeedback(`Copied: ${domain}`);
        setTimeout(() => setCopyFeedback(null), 2000);
      })
      .catch((err) => console.error("Copy failed:", err));
  };

  const handleToggle = (id) => {
    setActive(active === id ? null : id);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      addDomain();
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="private-domains-container">
        <div className="loading-container">
          <i className="fa-solid fa-spinner fa-spin" style={{fontSize: '48px', color: '#667eea'}}></i>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // Show upgrade modal if no access
  if (!hasAccess) {
    return (
      <>
        <UpgradeModal 
          isOpen={showUpgradeModal} 
          onClose={handleUpgradeClose}
          feature="Custom Domains"
        />
        <div className="private-domains-container">
          <div className="no-access-container">
            <div className="no-access-content">
              <i className="fa-solid fa-lock" style={{fontSize: '64px', color: '#16423C', marginBottom: '20px'}}></i>
              <h2>Premium Feature</h2>
              <p>Custom domains are available for Standard and Premium subscribers.</p>
              <p style={{marginTop: '10px', color: '#666'}}>Upgrade your plan to use custom domains.</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="private-domains-container">
      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)}
        feature="Custom Domains"
      />
      
      {/* Header Section */}
      <div className="domains-header-section">
        <div className="header-content">
          <h1 className="main-title">Private Domains</h1>
          <p className="subtitle">
            Add and verify domains for exclusive temporary email addresses
          </p>
        </div>
      </div>

      <div className="domains-content-wrapper">
        {/* Left Side - Domain Management */}
        <div className="domains-management-section">
          <div className="domain-input-section">
            <div className="input-header">
              <h2>
                <i className="fa-solid fa-circle-plus"></i> Add New Domain
              </h2>
              <p className="input-description">
                Enter your domain name below. MX record verification will be performed automatically.
              </p>
            </div>

            <div className="domain-input-container">
              <div className="domain-input-group">
               
                <input
                  type="text"
                  className="domain-input"
                  placeholder="example.com"
                  value={domain}
                  onChange={(e) => {
                    setDomain(e.target.value);
                    setShowError(false);
                  }}
                  onKeyPress={handleKeyPress}
                />
                <button
                  onClick={addDomain}
                  className="add-domain-btn"
                  aria-label="Add domain"
                  disabled={isVerifying[domain]}
                >
                  {isVerifying[domain] ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin"></i> Verifying...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-plus"></i> Add Domain
                    </>
                  )}
                </button>
              </div>

              {showError && (
                <div className="error-message">
                  <i className="fa-solid fa-exclamation-circle"></i>
                  <span>Please enter a valid domain name</span>
                </div>
              )}
            </div>
          </div>

          {/* Domains List Section */}
          {domains.length > 0 && (
            <div className="domains-list-section">
              <div className="list-header">
                <h3>
                  <i className="fa-solid fa-list-check"></i>
                  Your Domains ({domains.filter(d => d.type === 'verified').length} verified, {domains.filter(d => d.type === 'pending').length} pending)
                </h3>
              </div>

              {copyFeedback && (
                <div className="copy-feedback">
                  <i className="fa-solid fa-check-circle"></i>
                  {copyFeedback}
                </div>
              )}

              <div className="domains-grid">
                {domains.map((domain, index) => (
                  <div key={domain.id} className="domain-card">
                    <div className="domain-card-header">
                      <div className="domain-number">
                        <span className="number-badge">{index + 1}</span>
                        <div className="domain-status-container">
                          <h4>Domain</h4>
                          <span className={`status-badge status-${domain.type}`}>
                            {domain.type === 'verified' ? '✓ Verified' : '⏳ Pending'}
                          </span>
                        </div>
                      </div>
                      <div className="card-actions">
                        <button
                          onClick={() => handleCopy(domain.domain)}
                          className="copy-domain-btn"
                          aria-label="Copy domain"
                        >
                          <i className="fa-solid fa-copy"></i>
                        </button>
                        <button
                          onClick={() => deleteDomain(domain.id, domain.domain)}
                          className="delete-domain-btn"
                          aria-label="Delete domain"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </div>
                    </div>
                    <div className="domain-card-body">
                      <div className="domain-content">
                        <i className="fa-solid fa-globe domain-icon"></i>
                        <div className="domain-info">
                          <span className="domain-label">Domain Address</span>
                          <p className="domain-value" title={domain.domain}>
                            {domain.domain}
                          </p>
                        </div>
                      </div>
                      
                      {domain.type === 'verified' ? (
                        <div className="verification-details">
                          <div className="verified-info">
                            <i className="fa-solid fa-check-circle verified-icon"></i>
                            <span>Domain verified and active • Expires in 30 days</span>
                          </div>
                        </div>
                      ) : (
                        <div className="verification-instructions">
                          <div className="verification-header">
                            <i className="fa-solid fa-info-circle"></i>
                            <h5>Verification Required</h5>
                          </div>
                          <p className="verification-subtitle">Add one of the following DNS records to verify your domain:</p>
                          
                          <div className="verification-options">
                            {/* Option A - MX Record */}
                            <div className="dns-record-option">
                              <div className="option-header">
                                <span className="option-badge">Option A</span>
                                <strong>MX Record (Recommended)</strong>
                              </div>
                              <div className="dns-record-details">
                                <div className="dns-field">
                                  <label>Type:</label>
                                  <code>MX</code>
                                </div>
                                <div className="dns-field">
                                  <label>Host:</label>
                                  <code>@</code>
                                </div>
                                <div className="dns-field">
                                  <label>Value:</label>
                                  <code>mx3.zoho.com</code>
                                  <button 
                                    className="copy-icon-btn" 
                                    onClick={() => handleCopy('mx3.zoho.com')}
                                    title="Copy value"
                                  >
                                    <i className="fa-solid fa-copy"></i>
                                  </button>
                                </div>
                                <div className="dns-field">
                                  <label>Priority:</label>
                                  <code>10</code>
                                </div>
                              </div>
                            </div>

                            {/* Option B - TXT Record */}
                            <div className="dns-record-option">
                              <div className="option-header">
                                <span className="option-badge">Option B</span>
                                <strong>TXT Record (Alternative)</strong>
                              </div>
                              <div className="dns-record-details">
                                <div className="dns-field">
                                  <label>Type:</label>
                                  <code>TXT</code>
                                </div>
                                <div className="dns-field">
                                  <label>Host:</label>
                                  <code>@</code>
                                </div>
                                <div className="dns-field">
                                  <label>Value:</label>
                                  <code>tempmail-verification={domain.verificationToken}</code>
                                  <button 
                                    className="copy-icon-btn" 
                                    onClick={() => handleCopy(`tempmail-verification=${domain.verificationToken}`)}
                                    title="Copy value"
                                  >
                                    <i className="fa-solid fa-copy"></i>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="verification-actions">
                            <button
                              onClick={() => retryVerification(domain.id, domain.domain)}
                              className="verify-btn"
                              disabled={isVerifying[domain.domain]}
                            >
                              {isVerifying[domain.domain] ? (
                                <>
                                  <i className="fa-solid fa-spinner fa-spin"></i> Verifying...
                                </>
                              ) : (
                                <>
                                  <i className="fa-solid fa-rotate"></i> Check Verification
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {domains.length === 0 && !showError && (
            <div className="empty-state">
              <i className="fa-solid fa-cloud domain-empty-icon"></i>
              <h3>No Domains Added Yet</h3>
              <p>Add your first domain to start using verified domains for temporary emails</p>
              <div className="empty-state-tips">
                <div className="tip">
                  <i className="fa-solid fa-lightbulb"></i>
                  <span>Verified domains will appear on the home page for selection</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side - FAQ Section */}
        <div className="faq-section">
          <div className="faq-header">
            <h2 style={{ color: "white" }}>
              <i className="fa-solid fa-circle-question"></i> Domain Verification FAQ
            </h2>
            <p className="faq-subtitle" style={{ color: "white" }}>
              Learn about MX record verification and domain management
            </p>
          </div>

          <div className="faq-container">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                active={active}
                handleToggle={handleToggle}
                faq={faq}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivateDomains;