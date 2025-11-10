import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';

export default function Alerts({ onLogout }) {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [resolvedAlerts, setResolvedAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const [activeRes, resolvedRes] = await Promise.all([
        axios.get(`${API}/alerts?resolved=false`),
        axios.get(`${API}/alerts?resolved=true`)
      ]);
      setActiveAlerts(activeRes.data);
      setResolvedAlerts(resolvedRes.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch alerts');
      setLoading(false);
    }
  };

  const resolveAlert = async (alertId) => {
    try {
      await axios.put(`${API}/alerts/${alertId}/resolve`);
      toast.success('Alert resolved successfully');
      fetchAlerts();
    } catch (error) {
      toast.error('Failed to resolve alert');
    }
  };

  const AlertCard = ({ alert, resolved, index }) => (
    <Card
      data-testid={`alert-card-${index}`}
      className={`${
        resolved ? 'bg-gray-50' : 
        alert.severity === 'critical' ? 'bg-red-50 border-red-200' :
        alert.severity === 'high' ? 'bg-orange-50 border-orange-200' :
        alert.severity === 'medium' ? 'bg-yellow-50 border-yellow-200' :
        'bg-blue-50 border-blue-200'
      } border`}
    >
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          {resolved ? (
            <CheckCircle className="h-6 w-6 text-green-500 mt-1" />
          ) : (
            <AlertCircle className={`h-6 w-6 mt-1 ${
              alert.severity === 'critical' ? 'text-red-500' :
              alert.severity === 'high' ? 'text-orange-500' :
              alert.severity === 'medium' ? 'text-yellow-500' :
              'text-blue-500'
            }`} />
          )}
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 text-lg mb-1" data-testid={`alert-message-${index}`}>
                  {alert.message}
                </h3>
                <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {new Date(alert.timestamp).toLocaleString()}
                  </span>
                  <span className={`status-badge ${
                    alert.severity === 'critical' ? 'status-critical' :
                    alert.severity === 'high' ? 'status-warning' :
                    'status-active'
                  }`}>
                    {alert.severity}
                  </span>
                  <span className="px-2 py-1 bg-white rounded-md text-xs font-medium">
                    {alert.alert_type.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>
              {!resolved && (
                <Button
                  data-testid={`resolve-button-${index}`}
                  size="sm"
                  onClick={() => resolveAlert(alert.id)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Resolve
                </Button>
              )}
            </div>
            {resolved && alert.resolved_at && (
              <p className="text-sm text-gray-500">
                Resolved: {new Date(alert.resolved_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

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
      <div className="space-y-8 fade-in" data-testid="alerts-page">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" data-testid="alerts-title">Alerts</h1>
          <p className="text-purple-100" data-testid="alerts-subtitle">Monitor and manage system alerts</p>
        </div>

        <Tabs defaultValue="active" className="w-full" data-testid="alerts-tabs">
          <TabsList className="bg-white/20 backdrop-blur-sm">
            <TabsTrigger value="active" data-testid="active-tab" className="data-[state=active]:bg-white">
              Active ({activeAlerts.length})
            </TabsTrigger>
            <TabsTrigger value="resolved" data-testid="resolved-tab" className="data-[state=active]:bg-white">
              Resolved ({resolvedAlerts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-6" data-testid="active-alerts-content">
            {activeAlerts.length === 0 ? (
              <Card className="glass-card" data-testid="no-active-alerts">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-16 w-16 text-green-400 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">All clear!</h3>
                  <p className="text-gray-600">No active alerts at the moment</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeAlerts.map((alert, index) => (
                  <AlertCard key={alert.id} alert={alert} resolved={false} index={index} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="resolved" className="mt-6" data-testid="resolved-alerts-content">
            {resolvedAlerts.length === 0 ? (
              <Card className="glass-card" data-testid="no-resolved-alerts">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <AlertCircle className="h-16 w-16 text-gray-300 mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No resolved alerts</h3>
                  <p className="text-gray-600">Resolved alerts will appear here</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {resolvedAlerts.map((alert, index) => (
                  <AlertCard key={alert.id} alert={alert} resolved={true} index={index} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}