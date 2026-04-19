import React, { useState, useEffect } from 'react';
import { LogOut } from 'lucide-react';
// 🌟 Import your new API function here
import { getMyLeaveSummary } from '../../api/leaves'; 


const LeavesUserView = () => {
  const [profile, setProfile] = useState(null);
  const [quotas, setQuotas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyData = async () => {
      try {
        setLoading(true);
        const response = await getMyLeaveSummary();
        setProfile(response.data.profile);
        setQuotas(response.data.quotas);
      } catch (error) {
        console.error("Failed to fetch leave summary:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyData();
  }, []);

  const getInitials = (name) => {
    if (!name) return "??";
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading your leave data...</div>;
  }

  if (!profile) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#ef4444' }}>Error loading profile.</div>;
  }

  return (
    <div className="user-view-wrap">
      
      <div className="user-cards-top">
        {/* Profile Card */}
        <div className="uv-card profile-card">
          <div className="uv-avatar">
            {getInitials(profile.name)}
          </div>
          <div className="uv-info">
            <h3>{profile.name}</h3>
            <p>{profile.role} • {profile.department || 'N/A'}</p>
            {/* If backend doesn't send lastLogin, you can hide this */}
            {profile.lastLogin && <small>Last login at {profile.lastLogin}</small>}
          </div>
        </div>

        {/* Remaining Leaves Card */}
        <div className="uv-card stat-card">
          <h4>Remaining Leaves</h4>
          <div className="stat-num">{profile.totalRemaining}</div>
          <LogOut className="stat-icon" size={20} />
        </div>
      </div>

      {/* Quota Table Section */}
      <div className="uv-quota-section">
        <h3>Leaves Quota</h3>
        
        <div className="table-responsive-wrap">
          <table className="uv-table">
            <thead>
              <tr>
                <th>Leave Type</th>
                <th>No of Leaves</th>
                <th>Monthly Limit</th>
                <th>Total Leaves Taken</th>
                <th>Remaining Leaves</th>
                <th>Over Utilized</th>
                <th>Unused Leaves</th>
              </tr>
            </thead>
            <tbody>
              {quotas.map((item, idx) => {
                // Determine dot color based on type
                let dotColor = "green";
                if (item.type.toLowerCase() === 'sick') dotColor = "red";
                if (item.type.toLowerCase() === 'earned' || item.type.toLowerCase() === 'personal') dotColor = "purple";

                return (
                  <tr key={idx}>
                    <td className="type-cell">
                      <span className={`dot dot-${dotColor}`}></span>
                      {item.type}
                    </td>
                    <td>{item.total}</td>
                    <td>{item.limit || '--'}</td>
                    <td>{item.taken}</td>
                    <td>{item.remaining}</td>
                    <td>{item.over}</td>
                    <td>{item.unused}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default LeavesUserView;