import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Zap, AlertTriangle, Users, TrendingUp, Sun } from 'lucide-react';
import { toast } from 'sonner';

export default function Dashboard({ onLogout }) {
  const [stats, setStats] = useState(null);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/alerts?resolved=false`)
      ]);
      setStats(statsRes.data);
      setRecentAlerts(alertsRes.data.slice(0, 5));
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch dashboard data');
      setLoading(false);
    }
  };

  const mockPowerData = [
    { time: '6AM', power: 2.5 },
    { time: '8AM', power: 8.2 },
    { time: '10AM', power: 15.8 },
    { time: '12PM', power: 22.4 },
    { time: '2PM', power: 20.1 },
    { time: '4PM', power: 14.3 },
    { time: '6PM', power: 5.8 }
  ];

  if (loading) {
    return (
      <Layout onLogout={onLogout}>
        <div className="flex items-center justify-center h-96">
          <div className="loading-spinner"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout onLogout={onLogout}>
      <div className="space-y-8 fade-in" data-testid="dashboard-page">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" data-testid="dashboard-title">Dashboard</h1>
          <p className="text-purple-100" data-testid="dashboard-subtitle">Real-time solar energy monitoring overview</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="metric-card" data-testid="total-clients-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Clients</CardTitle>
              <Users className="h-5 w-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="total-clients-value">{stats?.total_clients || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Active solar installations</p>
            </CardContent>
          </Card>

          <Card className="metric-card" data-testid="power-output-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Power Output</CardTitle>
              <Zap className="h-5 w-5 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="power-output-value">{stats?.total_power_output || 0} kW</div>
              <p className="text-xs text-gray-500 mt-1">Current generation</p>
            </CardContent>
          </Card>

          <Card className="metric-card" data-testid="energy-today-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Energy Today</CardTitle>
              <Sun className="h-5 w-5 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="energy-today-value">{stats?.total_energy_today || 0} kWh</div>
              <p className="text-xs text-gray-500 mt-1">Total generated today</p>
            </CardContent>
          </Card>

          <Card className="metric-card" data-testid="active-systems-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Active Systems</CardTitle>
              <Activity className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="active-systems-value">{stats?.active_systems || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Systems online</p>
            </CardContent>
          </Card>

          <Card className="metric-card" data-testid="avg-efficiency-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Avg. Efficiency</CardTitle>
              <TrendingUp className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="avg-efficiency-value">{stats?.avg_efficiency || 0}%</div>
              <p className="text-xs text-gray-500 mt-1">System performance</p>
            </CardContent>
          </Card>

          <Card className="metric-card" data-testid="active-alerts-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Active Alerts</CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900" data-testid="active-alerts-value">{stats?.active_alerts || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Requires attention</p>
            </CardContent>
          </Card>
        </div>

        {/* Power Generation Chart */}
        <Card className="chart-container" data-testid="power-chart-card">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-gray-900">Power Generation Today</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={mockPowerData}>
                <defs>
                  <linearGradient id="powerGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#667eea" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#764ba2" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="time" stroke="#6b7280" />
                <YAxis stroke="#6b7280" label={{ value: 'Power (kW)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Area type="monotone" dataKey="power" stroke="#667eea" strokeWidth={3} fill="url(#powerGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Alerts */}
        {recentAlerts.length > 0 && (
          <Card className="glass-card" data-testid="recent-alerts-card">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-900">Recent Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentAlerts.map((alert, index) => (
                  <div
                    key={alert.id}
                    data-testid={`alert-item-${index}`}
                    className="flex items-start gap-3 p-4 rounded-lg bg-gray-50 border border-gray-200 hover:border-purple-300 transition-colors"
                  >
                    <AlertTriangle className={`h-5 w-5 mt-0.5 ${
                      alert.severity === 'critical' ? 'text-red-500' :
                      alert.severity === 'high' ? 'text-orange-500' :
                      alert.severity === 'medium' ? 'text-yellow-500' :
                      'text-blue-500'
                    }`} />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900" data-testid={`alert-message-${index}`}>{alert.message}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <span className={`status-badge ${
                      alert.severity === 'critical' ? 'status-critical' :
                      alert.severity === 'high' ? 'status-warning' :
                      'status-active'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}