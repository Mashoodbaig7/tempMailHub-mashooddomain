import React, { useState, useEffect } from "react";
import "./PagesCss/Profile.css";
import avatarGif from "../assets/Favicon/logo.gif";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Avatar from "../Avatar";
import { profileAPI } from "../../services/api";

const Profile = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("user");
  const [avatar, setAvatar] = useState(null);
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [userData, setUserData] = useState({
    id: "",
    name: "",
    email: "",
    phone: "",
    location: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [isEditing, setIsEditing] = useState(false);
  const [subscription, setSubscription] = useState({
    plan: "Premium",
    price: 19.99,
    status: "active",
    nextBillingDate: "March 10, 2025",
    renewalType: "monthly",
    features: [
      "Unlimited temporary accounts",
      "24-hour account lifespan",
      "Priority email support",
      "Advanced spam filtering",
      "Custom domain support",
    ],
  });
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Load user data from localStorage on component mount
  useEffect(() => {
    const loadUserData = () => {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('authToken');

      // If no user or token, redirect to login
      if (!storedUser || !token) {
        toast.error('Please login to view your profile');
        navigate('/sign');
        return;
      }

      try {
        const user = JSON.parse(storedUser);
        setUserData({
          id: user._id || user.id || '',
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '+1 (555) 123-4567',
          location: user.location || 'New York, USA',
        });
        
        // Set avatar if exists (will be handled by Avatar component)
        if (user.profileImageUrl) {
          setAvatar(user.profileImageUrl);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
        toast.error('Error loading profile data');
        navigate('/sign');
      }
    };

    loadUserData();
  }, [navigate]);

  // Handle file upload - Auto-save immediately
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size should be less than 5MB");
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error("Please upload an image file");
        return;
      }

      // Create preview URL
      const imageUrl = URL.createObjectURL(file);
      setAvatar(imageUrl);
      
      // Auto-save the image immediately
      toast.info("Uploading profile picture...");
      
      try {
        const updateData = {
          profileImage: file
        };

        const response = await profileAPI.update(userData.id, updateData);

        // Update localStorage with new data
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);
          const updatedUser = {
            ...user,
            profileImageUrl: response.data?.profileImageUrl || user.profileImageUrl
          };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          
          // Update avatar state with new image URL from server
          if (response.data?.profileImageUrl) {
            setAvatar(response.data.profileImageUrl);
          }
        }

        toast.success("Profile picture updated successfully!");
      } catch (error) {
        console.error('Error uploading profile picture:', error);
        toast.error(error.response?.data?.message || "Error uploading profile picture");
        // Revert to original avatar on error
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);
          setAvatar(user.profileImageUrl || null);
        }
      }
    }
  };

  // Handle remove profile image
  const handleRemoveAvatar = async () => {
    if (!window.confirm('Are you sure you want to remove your profile picture?')) {
      return;
    }

    try {
      const response = await profileAPI.removeProfileImage(userData.id);
      
      setAvatar(null);
      setProfileImageFile(null);
      
      // Update localStorage
      const storedUser = JSON.parse(localStorage.getItem('user'));
      const updatedUser = {
        ...storedUser,
        profileImageUrl: ''
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      toast.success('Profile picture removed successfully!');
    } catch (error) {
      console.error('Error removing profile picture:', error);
      toast.error('Failed to remove profile picture');
    }
  };

  // Handle input changes
  const handleInputChange = (field, value) => {
    setUserData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswordData((prev) => ({ ...prev, [field]: value }));
  };

  // Toggle Edit Mode
  const toggleEdit = () => {
    setIsEditing(!isEditing);
    if (!isEditing) {
      // Reset password fields when starting edit
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    }
  };

  // Handle Save
  const handleSave = async () => {
    if (
      passwordData.newPassword &&
      passwordData.newPassword !== passwordData.confirmPassword
    ) {
      toast.error("Passwords do not match!");
      return;
    }

    if (passwordData.newPassword && passwordData.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long!");
      return;
    }

    try {
      // Prepare update data
      const updateData = {
        name: userData.name,
        email: userData.email,
        phone: userData.phone,
        location: userData.location,
      };

      // Add password if changed
      if (passwordData.newPassword) {
        updateData.password = passwordData.newPassword;
      }

      // Add profile image if selected
      if (profileImageFile) {
        updateData.profileImage = profileImageFile;
      }

      // Call API to update profile
      const response = await profileAPI.update(userData.id, updateData);

      // Update localStorage with new data
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        const updatedUser = {
          ...user,
          name: updateData.name,
          email: updateData.email,
          phone: updateData.phone,
          location: updateData.location,
          profileImageUrl: response.data?.profileImageUrl || user.profileImageUrl
        };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Update avatar state with new image URL
        if (response.data?.profileImageUrl) {
          setAvatar(response.data.profileImageUrl);
        }
      }

      setProfileImageFile(null);
      setIsEditing(false);
      
      // Clear password fields
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      toast.success("Profile updated successfully!");
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error(error.response?.data?.message || "Error updating profile");
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handlePlanAction = (action) => {
    if (action === "pause") {
      if (window.confirm("Are you sure you want to pause your subscription?")) {
        setSubscription((prev) => ({ ...prev, status: "paused" }));
        toast.success("Subscription paused successfully!");
      }
    } else if (action === "cancel") {
      if (
        window.confirm("Are you sure you want to cancel your subscription?")
      ) {
        setSubscription((prev) => ({ ...prev, status: "cancelled" }));
        toast.success("Subscription cancelled successfully!");
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "active":
        return "#4CAF50";
      case "paused":
        return "#FF9800";
      case "cancelled":
        return "#f44336";
      default:
        return "#666";
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Profile Header */}
        <div className="profile-header">
          <div className="header-content">
            <div className="avatar-section">
              <label htmlFor="avatar-upload" className="avatar-label">
                <div className="avatar-wrapper-custom">
                  <Avatar 
                    imageUrl={avatar} 
                    name={userData.name} 
                    size="large" 
                    className="avatar"
                  />
                  <div className="avatar-overlay">
                    <i className="fa-solid fa-camera"></i>
                    <span>Change</span>
                  </div>
                </div>
                <input
                  type="file"
                  id="avatar-upload"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
              </label>
              {avatar && (
                <button 
                  className="remove-avatar-btn" 
                  onClick={handleRemoveAvatar}
                  title="Remove profile picture"
                >
                  <i className="fa-solid fa-trash"></i>
                </button>
              )}
            </div>
            <div className="user-info">
              <h2>{userData.name || 'User'}</h2>
              <p className="user-email">
                <i className="fa-solid fa-envelope"></i>
                {userData.email || 'user@example.com'}
              </p>
              <p className="user-membership">
                <i className="fa-solid fa-crown"></i>
                {subscription.plan} Member • Joined {new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </p>
            </div>
            <div className="header-stats">
              <div className="stat-item">
                <i className="fa-solid fa-shield-halved"></i>
                <div>
                  <h3>100%</h3>
                  <p>Security Score</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="profile-nav">
          <div className="nav-tabs">
            <button
              className={`nav-tab ${activeTab === "user" ? "active" : ""}`}
              onClick={() => setActiveTab("user")}
            >
              <i className="fa-solid fa-user-gear"></i>
              <span>Profile Settings</span>
            </button>
            <button
              className={`nav-tab ${
                activeTab === "subscription" ? "active" : ""
              }`}
              onClick={() => setActiveTab("subscription")}
            >
              <i className="fa-solid fa-credit-card"></i>
              <span>Subscription</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="profile-content">
          {/* Profile Settings Tab */}
          {activeTab === "user" && (
            <div className="content-card">
              <div className="card-header">
                <h3>
                  <i className="fa-solid fa-user-circle"></i> Personal
                  Information
                </h3>
                <button
                  className={`edit-toggle-btn ${isEditing ? "editing" : ""}`}
                  onClick={toggleEdit}
                >
                  {isEditing ? (
                    <>
                      <i className="fa-solid fa-times"></i>
                      Cancel Edit
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-pen"></i>
                      Edit Profile
                    </>
                  )}
                </button>
              </div>

              <div className="form-section">
                <div className="form-grid">
                  <div className="form-group">
                    <label style={{ color: "black" }}>
                      <i className="fa-solid fa-user"></i>
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={userData.name}
                      onChange={(e) =>
                        handleInputChange("name", e.target.value)
                      }
                      disabled={!isEditing}
                      className={isEditing ? "editable" : ""}
                    />
                  </div>

                  <div className="form-group">
                    <label style={{ color: "black" }}>
                      <i className="fa-solid fa-envelope"></i>
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={userData.email}
                      onChange={(e) =>
                        handleInputChange("email", e.target.value)
                      }
                      disabled={!isEditing}
                      className={isEditing ? "editable" : ""}
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="password-section">
                    <h4>
                      <i className="fa-solid fa-key"></i> Change Password
                    </h4>
                    <div className="password-grid">
                      <div className="form-group">
                        <label style={{ color: "black" }}>
                          Current Password
                        </label>
                        <div className="password-input">
                          <input
                            type={showPassword.current ? "text" : "password"}
                            placeholder="Enter current password"
                            value={passwordData.currentPassword}
                            onChange={(e) =>
                              handlePasswordChange(
                                "currentPassword",
                                e.target.value
                              )
                            }
                          />
                          <button
                            type="button"
                            className="password-toggle"
                            onClick={() => togglePasswordVisibility("current")}
                          >
                            <i
                              className={`fa-solid ${
                                showPassword.current ? "fa-eye-slash" : "fa-eye"
                              }`}
                            ></i>
                          </button>
                        </div>
                      </div>

                      <div className="form-group">
                        <label style={{ color: "black" }}>New Password</label>
                        <div className="password-input">
                          <input
                            type={showPassword.new ? "text" : "password"}
                            placeholder="Enter new password"
                            value={passwordData.newPassword}
                            onChange={(e) =>
                              handlePasswordChange(
                                "newPassword",
                                e.target.value
                              )
                            }
                          />
                          <button
                            type="button"
                            className="password-toggle"
                            onClick={() => togglePasswordVisibility("new")}
                          >
                            <i
                              className={`fa-solid ${
                                showPassword.new ? "fa-eye-slash" : "fa-eye"
                              }`}
                            ></i>
                          </button>
                        </div>
                        {passwordData.newPassword && (
                          <div className="password-strength">
                            <div
                              className={`strength-bar ${
                                passwordData.newPassword.length >= 8
                                  ? "strong"
                                  : "weak"
                              }`}
                            ></div>
                            <span>
                              Password strength:{" "}
                              {passwordData.newPassword.length >= 8
                                ? "Strong"
                                : "Weak"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="form-group">
                        <label style={{ color: "black" }}>
                          Confirm Password
                        </label>
                        <div className="password-input">
                          <input
                            type={showPassword.confirm ? "text" : "password"}
                            placeholder="Confirm new password"
                            value={passwordData.confirmPassword}
                            onChange={(e) =>
                              handlePasswordChange(
                                "confirmPassword",
                                e.target.value
                              )
                            }
                          />
                          <button
                            type="button"
                            className="password-toggle"
                            onClick={() => togglePasswordVisibility("confirm")}
                          >
                            <i
                              className={`fa-solid ${
                                showPassword.confirm ? "fa-eye-slash" : "fa-eye"
                              }`}
                            ></i>
                          </button>
                        </div>
                        {passwordData.confirmPassword &&
                          passwordData.newPassword !==
                            passwordData.confirmPassword && (
                            <span className="error-text">
                              Passwords do not match
                            </span>
                          )}
                      </div>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="form-actions">
                    <button className="btn btn-save" onClick={handleSave}>
                      <i className="fa-solid fa-floppy-disk"></i>
                      Save Changes
                    </button>
                    <button className="btn btn-cancel" onClick={toggleEdit}>
                      <i className="fa-solid fa-times"></i>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Subscription Tab */}
          {activeTab === "subscription" && (
            <div className="content-card">
              <div className="card-header">
                <h3>
                  <i className="fa-solid fa-crown"></i> Subscription Management
                </h3>
                <div
                  className="status-badge"
                  style={{
                    backgroundColor: getStatusColor(subscription.status),
                  }}
                >
                  {subscription.status.charAt(0).toUpperCase() +
                    subscription.status.slice(1)}
                </div>
              </div>

              <div className="subscription-details">
                <div className="plan-card">
                  <div className="plan-header">
                    <div className="plan-icon">
                      <i className="fa-solid fa-diamond"></i>
                    </div>
                    <div>
                      <h4>{subscription.plan} Plan</h4>
                      <p className="plan-price">
                        ${subscription.price}/month
                        <span className="billing-cycle">
                          Billed {subscription.renewalType}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="plan-features">
                    <h5>Plan Features:</h5>
                    <ul>
                      {subscription.features.map((feature, index) => (
                        <li key={index}>
                          <i className="fa-solid fa-check"></i>
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="plan-info">
                    <div className="info-item">
                      <i className="fa-solid fa-calendar-check"></i>
                      <div>
                        <span>Next Billing</span>
                        <strong>{subscription.nextBillingDate}</strong>
                      </div>
                    </div>
                    <div className="info-item">
                      <i className="fa-solid fa-credit-card"></i>
                      <div>
                        <span>Payment Method</span>
                        <strong>•••• 4567 (Visa)</strong>
                      </div>
                    </div>
                    <div className="info-item">
                      <i className="fa-solid fa-clock-rotate-left"></i>
                      <div>
                        <span>Renewal Type</span>
                        <strong>Auto-renewal</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="subscription-actions">
                  <Link to="/pricing" style={{ textDecoration: "none" }}>
                    <button className="btn btn-upgrade">
                      <i className="fa-solid fa-arrow-up"></i>
                      Upgrade Plan
                    </button>
                  </Link>

                  <button
                    className="btn btn-pause"
                    onClick={() => handlePlanAction("pause")}
                    disabled={subscription.status !== "active"}
                  >
                    <i className="fa-solid fa-pause"></i>
                    {subscription.status === "paused" ? "Resume" : "Pause"}{" "}
                    Subscription
                  </button>
                  <button
                    className="btn btn-cancel-sub"
                    onClick={() => handlePlanAction("cancel")}
                    disabled={subscription.status === "cancelled"}
                  >
                    <i className="fa-solid fa-times"></i>
                    Cancel Subscription
                  </button>
                </div>

                <div className="billing-note">
                  <p>
                    <i className="fa-solid fa-info-circle"></i> Your
                    subscription will auto-renew. You can cancel anytime.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
