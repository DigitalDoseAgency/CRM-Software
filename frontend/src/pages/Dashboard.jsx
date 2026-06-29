import { useEffect, useState } from "react";
import TabsBar from "../components/layout/TabsBar";
import StatsCards from "../components/dashboard/StatsCards";
import WeeklyUpdates from "../components/dashboard/WeeklyUpdates";
import TasksToDo from "../components/dashboard/TasksToDo";
import MyCases from "../components/dashboard/MyCases";
import MeetingsSidebar from "../components/dashboard/MeetingsSidebar";

const Dashboard = () => {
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
        // Ensure this URL matches the Flask register_blueprint url_prefix="/api"
        const response = await fetch("http://127.0.0.1:5000/api/dashboard", {
          headers: { 
            "Authorization": "Bearer " + localStorage.getItem("token"),
            "Content-Type": "application/json"
          }
        });
        
        if (!response.ok) throw new Error("Failed to fetch dashboard data");
        
        const data = await response.json();
        console.log("Dashboard API Data:", data);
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
      <TabsBar />

      <div className="dashboard-page">
        <div className="dashboard-main">
          {/* StatsCards expects an object with members, total_customers, active_now */}
          <StatsCards stats={dashboardData.global} />

          {/* WeeklyUpdates expects user-specific stats like calls, emails, deals */}
          <WeeklyUpdates stats={dashboardData.user} />

          <div className="tasks-cases-row">
            <TasksToDo tasks={dashboardData.user.tasks_list || []} />
            <MyCases cases={dashboardData.user.cases_list || []} />
          </div>
        </div>

        {/* Meetings Sidebar */}
        <MeetingsSidebar meetings={dashboardData.user.meetings_list || []} />
      </div>
    </div>
  );
};

export default Dashboard;