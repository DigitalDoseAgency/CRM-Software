import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import Chart from 'react-apexcharts';
import { getSalesTargets } from '../../api/salesTargets';

// Theme-matched red/orange shades — wide light/dark spread so slices stay distinct, ordered to alternate
const REDS = ['#c0392b', '#d98a72', '#4a0e0e', '#e8734a', '#8b1e1e'];

const SalesAnalytics = () => {
  const [data, setData] = useState({ by_stage: [], by_source: [], pipeline: [] });
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("http://127.0.0.1:5000/api/analytics/sales", {
        headers: { "Authorization": "Bearer " + localStorage.getItem("token") }
      }).then(res => res.json()),
      getSalesTargets().then(res => res.data).catch(err => {
        console.error("Error fetching sales targets:", err);
        return [];
      })
    ])
    .then(([analyticsJson, targetsData]) => {
      setData(analyticsJson);
      const grouped = {};
      (targetsData || []).forEach(t => {
        const key = t.assigned_user || '--';
        if (!grouped[key]) {
          grouped[key] = { name: key, targetSum: 0, achievedSum: 0, count: 0 };
        }
        grouped[key].targetSum += Number(t.target_amount) || 0;
        grouped[key].achievedSum += Number(t.achieved_amount) || 0;
        grouped[key].count += 1;
      });
      setTargets(
        Object.values(grouped).map(g => ({
          name: g.name,
          target_amount: g.targetSum / g.count,
          achieved_amount: g.achievedSum / g.count,
        }))
      );
      setLoading(false);
    })
    .catch(err => {
      console.error("Error fetching analytics:", err);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '320px', background: '#f4f6fb' }}>
        <div style={{
          width: '42px',
          height: '42px',
          border: '4px solid #f8d9d4',
          borderTopColor: '#c0392b',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <p style={{ marginTop: '12px', color: '#c0392b', fontSize: '13px', fontWeight: 700, letterSpacing: '0.02em' }}>
          Loading sales analytics data
        </p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="analytics-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', padding: '14px', background: '#f4f6fb' }}>
      
      <div className="chart-card" style={{ background: '#fff', padding: '16px', borderRadius: '14px', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
        <h3 style={{ color: '#111827', fontSize: '16px', marginBottom: '12px' }}>Opportunities by Stage</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.by_stage}>
            <XAxis dataKey="stage" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="total" fill="#c0392b" radius={[10, 10, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card" style={{ background: '#fff', padding: '16px', borderRadius: '14px', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
        <h3 style={{ color: '#111827', fontSize: '16px', marginBottom: '12px' }}>Lead Source Distribution</h3>
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={data.by_source} dataKey="count" nameKey="source" cx="50%" cy="50%" outerRadius={72} startAngle={90} endAngle={-270} label={false} isAnimationActive={false}>
              {data.by_source.map((entry, index) => <Cell key={`cell-${index}`} fill={REDS[index % REDS.length]} stroke="#fff" strokeWidth={2} />)}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={36} iconType="circle"/>
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card" style={{ background: '#fff', padding: '16px', borderRadius: '14px', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
        <h3 style={{ color: '#111827', fontSize: '16px', marginBottom: '12px' }}>Sales Targets: Achieved vs Target</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={targets} margin={{ top: 20, right: 18, left: 10, bottom: 40 }}>
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              interval={0}
              angle={-35}
              textAnchor="end"
              tick={{ fontSize: 11, fill: '#4b5563' }}
              height={50}
            />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
            <Legend verticalAlign="top" height={24} iconType="circle" />
            <Bar dataKey="target_amount" name="Target" fill="#e8734a" radius={[6, 6, 0, 0]} maxBarSize={28} />
            <Bar dataKey="achieved_amount" name="Achieved" fill="#8b1e1e" radius={[6, 6, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-card" style={{ background: '#fff', padding: '16px', borderRadius: '14px', border: '1px solid #f1d0cb', boxShadow: '0 8px 24px rgba(192,57,43,0.06)' }}>
        <h3 style={{ color: '#111827', fontSize: '16px', marginBottom: '12px' }}>Sales Pipeline</h3>
        <div style={{ height: '210px' }}>
          <Chart 
            options={{
              chart: { type: 'bar', toolbar: { show: false } },
              colors: ['#4a0e0e', '#8b1e1e', '#c0392b', '#e8734a', '#d98a72'],
              plotOptions: { 
                bar: { borderRadius: 0, horizontal: true, barHeight: '80%', isFunnel: true } 
              },
              dataLabels: { 
                enabled: true, 
                formatter: (val, opt) => opt.w.globals.labels[opt.dataPointIndex] 
              },
              xaxis: { categories: data.pipeline.map(p => p.stage) }
            }}
            series={[{ name: 'Count', data: data.pipeline.map(p => p.count) }]}
            type="bar" 
            height={210}
          />
        </div>
      </div>
      
    </div>
  );
};

export default SalesAnalytics;