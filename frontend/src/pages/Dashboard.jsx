import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import TabsBar from "../components/layout/TabsBar";
import StatsCards from "../components/dashboard/StatsCards";
import WeeklyUpdates from "../components/dashboard/WeeklyUpdates";
import TasksToDo from "../components/dashboard/TasksToDo";
import MyCases from "../components/dashboard/MyCases";
import MeetingsSidebar from "../components/dashboard/MeetingsSidebar";
import SalesDashboard from "../components/dashboard/SalesDashboard";
import SalesAnalytics from "../components/dashboard/SalesAnalytics";
import CallCenterDashboard from "../components/dashboard/CallCenterDashboard";
import SalesManagerDashboard from "../components/dashboard/SalesManagerDashboard";

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("My Homepage");
  const [dashboardData, setDashboardData] = useState({
    global: { members: 0, total_customers: 0, active_now: 0 },
    user: {
      calls: 0,
      emails: 0,
      deals: 0,
      customers: 0,
      pending_tasks: 0,
      tasks_list: [],
      cases_list: [],
      meetings_list: []
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch("http://127.0.0.1:5000/api/dashboard", {
          headers: { 
            "Authorization": "Bearer " + localStorage.getItem("token"),
            "Content-Type": "application/json"
          }
        });
        
        if (!response.ok) throw new Error("Failed to fetch dashboard data");
        
        const data = await response.json();
        setDashboardData(data);
      } catch (error) {
        console.error("Error fetching dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  return (
    <div className="page-wrapper">
      <TabsBar activeTab={activeTab} setActiveTab={setActiveTab} />

      {activeTab === "My Sales" ? (
        <SalesDashboard />
      ) : activeTab === "Sales Analytics" ? (
        <SalesAnalytics />
      ) : activeTab === "Call Center Data" ? (
        <CallCenterDashboard />
      ) : activeTab === "Sales Manager" ? (
        <SalesManagerDashboard />
      ) : (
        <div className="dashboard-page">
          <div className="dashboard-main">
            <StatsCards stats={dashboardData.global} />
            <WeeklyUpdates stats={dashboardData.user} />
            <div className="tasks-cases-row">
              <TasksToDo tasks={dashboardData.user.tasks_list || []} />
              <MyCases cases={dashboardData.user.cases_list || []} />
            </div>
          </div>
          <MeetingsSidebar 
            meetings={dashboardData.user.meetings_list || []} 
            onShowAll={() => navigate("/meetings")} 
          />
        </div>
      )}
    </div>
  );
};

export default Dashboard;