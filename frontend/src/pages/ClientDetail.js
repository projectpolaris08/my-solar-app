import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { toast } from 'sonner';
import { ArrowLeft, Activity, Thermometer, Zap, Battery, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react';

export default function ClientDetail({ onLogout }) {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [latestMetric, setLatestMetric] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchClientData();
  }, [clientId]);

  const fetchClientData = async () => {
    try {
      const [clientRes, metricsRes, latestRes, alertsRes] = await Promise.all([
        axios.get(`${API}/clients/${clientId}`),
        axios.get(`${API}/metrics/${clientId}?limit=20`),
        axios.get(`${API}/metrics/${clientId}/latest`).catch(() => null),
        axios.get(`${API}/alerts/${clientId}?resolved=false`)
      ]);
      
      setClient(clientRes.data);
      setMetrics(metricsRes.data.reverse());
      if (latestRes) setLatestMetric(latestRes.data);
      setAlerts(alertsRes.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch client data');
      setLoading(false);
    }
  };

  const generateMetrics = async () => {
    setGenerating(true);
    try {
      await axios.post(`${API}/metrics/generate/${clientId}`);
      toast.success('Metrics generated successfully');
      fetchClientData();
    } catch (error) {
      toast.error('Failed to generate metrics');
    } finally {
      setGenerating(false);
    }
  };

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
      <div className="space-y-8 fade-in" data-testid="client-detail-page">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              data-testid="back-button"
              onClick={() => navigate('/clients')}
              className="text-white hover:bg-white/10"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2" data-testid="client-name">{client?.name}</h1>
              <p className="text-purple-100" data-testid="client-location">{client?.location}</p>
            </div>
          </div>
          <Button
            data-testid="generate-metrics-button"
            onClick={generateMetrics}
            disabled={generating}
            className="bg-white text-purple-600 hover:bg-gray-100"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
            Generate Metrics
          </Button>
        </div>

        {/* Client Info */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">System Capacity</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="system-capacity">{client?.system_capacity} kW</div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Panel Count</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="panel-count">{client?.panel_count}</div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Status</div>
              <span className={`status-badge ${client?.status === 'active' ? 'status-active' : 'status-inactive'}`} data-testid="client-status">
                {client?.status}
              </span>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="text-sm text-gray-600 mb-1">Installation Date</div>
              <div className="text-2xl font-bold text-gray-900" data-testid="installation-date">{client?.installation_date}</div>
            </CardContent>
          </Card>
        </div>

        {/* Current Metrics */}
        {latestMetric && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-4">Current Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="metric-card" data-testid="power-output-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Power Output</CardTitle>
                  <Zap className="h-5 w-5 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900" data-testid="power-output">{latestMetric.power_output} kW</div>
                  <p className="text-xs text-gray-500 mt-1">{latestMetric.voltage}V • {latestMetric.current}A</p>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="temperature-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Temperature</CardTitle>
                  <Thermometer className="h-5 w-5 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900" data-testid="temperature">{latestMetric.temperature}°C</div>
                  <p className="text-xs text-gray-500 mt-1">
                    {latestMetric.temperature > 40 ? 'High' : latestMetric.temperature > 30 ? 'Normal' : 'Low'}
                  </p>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="efficiency-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Efficiency</CardTitle>
                  <TrendingUp className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900" data-testid="efficiency">{latestMetric.efficiency}%</div>
                  <p className="text-xs text-gray-500 mt-1">System performance</p>
                </CardContent>
              </Card>

              <Card className="metric-card" data-testid="battery-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Battery Level</CardTitle>
                  <Battery className="h-5 w-5 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gray-900" data-testid="battery-level">{latestMetric.battery_level}%</div>
                  <p className="text-xs text-gray-500 mt-1">{latestMetric.inverter_status}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Metrics Charts */}
        {metrics.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="chart-container" data-testid="power-chart">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">Power Output Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={metrics.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#6b7280"
                      tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis stroke="#6b7280" />
                    <Tooltip />
                    <Line type="monotone" dataKey="power_output" stroke="#667eea" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="chart-container" data-testid="temperature-chart">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">Temperature Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={metrics.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#6b7280"
                      tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis stroke="#6b7280" />
                    <Tooltip />
                    <Line type="monotone" dataKey="temperature" stroke="#ef4444" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="chart-container" data-testid="efficiency-chart">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">Efficiency Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={metrics.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#6b7280"
                      tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis stroke="#6b7280" domain={[80, 100]} />
                    <Tooltip />
                    <Bar dataKey="efficiency" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="chart-container" data-testid="battery-chart">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-900">Battery Level Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={metrics.slice(-10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="timestamp" 
                      stroke="#6b7280"
                      tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    />
                    <YAxis stroke="#6b7280" domain={[0, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="battery_level" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Active Alerts */}
        {alerts.length > 0 && (
          <Card className="glass-card" data-testid="alerts-section">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                Active Alerts ({alerts.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {alerts.map((alert, index) => (
                  <div
                    key={alert.id}
                    data-testid={`alert-${index}`}
                    className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200"
                  >
                    <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />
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

        {!latestMetric && metrics.length === 0 && (
          <Card className="glass-card" data-testid="no-data-card">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Activity className="h-16 w-16 text-purple-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No metrics available</h3>
              <p className="text-gray-600 mb-6">Click "Generate Metrics" to simulate solar system data</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}