import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Plus, MapPin, Phone, Calendar, Zap, Eye, Loader2 } from 'lucide-react';

export default function Clients({ onLogout }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    location: '',
    phone: '',
    installation_date: '',
    system_capacity: '',
    panel_count: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await axios.get(`${API}/clients`);
      setClients(response.data);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to fetch clients');
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        system_capacity: parseFloat(formData.system_capacity),
        panel_count: parseInt(formData.panel_count)
      };
      await axios.post(`${API}/clients`, payload);
      toast.success('Client added successfully');
      setIsDialogOpen(false);
      setFormData({
        name: '',
        email: '',
        location: '',
        phone: '',
        installation_date: '',
        system_capacity: '',
        panel_count: ''
      });
      fetchClients();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add client');
    } finally {
      setSubmitting(false);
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
      <div className="space-y-8 fade-in" data-testid="clients-page">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2" data-testid="clients-title">Clients</h1>
            <p className="text-purple-100" data-testid="clients-subtitle">Manage your solar installation clients</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="add-client-button"
                className="bg-white text-purple-600 hover:bg-gray-100"
              >
                <Plus className="mr-2 h-4 w-4" /> Add Client
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="add-client-dialog">
              <DialogHeader>
                <DialogTitle>Add New Client</DialogTitle>
                <DialogDescription>
                  Add a new solar installation client to monitor
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4" data-testid="add-client-form">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Client Name *</Label>
                    <Input
                      id="name"
                      data-testid="client-name-input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      data-testid="client-email-input"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      data-testid="client-location-input"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      data-testid="client-phone-input"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="installation_date">Installation Date *</Label>
                    <Input
                      id="installation_date"
                      data-testid="installation-date-input"
                      type="date"
                      value={formData.installation_date}
                      onChange={(e) => setFormData({ ...formData, installation_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="system_capacity">System Capacity (kW) *</Label>
                    <Input
                      id="system_capacity"
                      data-testid="system-capacity-input"
                      type="number"
                      step="0.1"
                      value={formData.system_capacity}
                      onChange={(e) => setFormData({ ...formData, system_capacity: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="panel_count">Panel Count *</Label>
                  <Input
                    id="panel_count"
                    data-testid="panel-count-input"
                    type="number"
                    value={formData.panel_count}
                    onChange={(e) => setFormData({ ...formData, panel_count: e.target.value })}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-client-button"
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    'Add Client'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {clients.length === 0 ? (
          <Card className="glass-card" data-testid="no-clients-card">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="bg-purple-100 p-6 rounded-full mb-4">
                <Plus className="h-12 w-12 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No clients yet</h3>
              <p className="text-gray-600 mb-6">Get started by adding your first solar installation client</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client, index) => (
              <Card
                key={client.id}
                data-testid={`client-card-${index}`}
                className="metric-card cursor-pointer"
                onClick={() => navigate(`/clients/${client.id}`)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg font-bold text-gray-900" data-testid={`client-name-${index}`}>{client.name}</CardTitle>
                    <span className={`status-badge ${client.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                      {client.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="h-4 w-4" />
                    <span data-testid={`client-location-${index}`}>{client.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="h-4 w-4" />
                    <span data-testid={`client-phone-${index}`}>{client.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4" />
                    <span>Installed: {client.installation_date}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Zap className="h-4 w-4" />
                    <span data-testid={`client-capacity-${index}`}>{client.system_capacity} kW • {client.panel_count} panels</span>
                  </div>
                  <Button
                    data-testid={`view-details-button-${index}`}
                    className="w-full mt-4 bg-gradient-to-r from-purple-600 to-indigo-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/clients/${client.id}`);
                    }}
                  >
                    <Eye className="mr-2 h-4 w-4" /> View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}