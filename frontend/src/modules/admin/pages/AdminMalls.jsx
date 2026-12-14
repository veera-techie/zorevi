import React, { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  MapPin,
  Clock,
  ShoppingBag,
  Edit,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Eye
} from 'lucide-react';
import apiClient from '../../../services/apiClient';
import { useApp } from '../../../context/AppContext';
import ImageWithFallback from '../../../components/common/ImageWithFallback';
import Badge from '../../../components/common/Badge';
import Modal from '../../../components/common/Modal';
import './AdminStyles.css';

const AdminMalls = () => {
  const { addToast } = useApp();
  const [malls, setMalls] = useState([]);
  const [loadError, setLoadError] = useState('');

  const loadMalls = async () => {
    try {
      const { data } = await apiClient.get('/admin/catalog/hubs');
      setMalls((data || []).map((hub) => ({
        ...hub,
        image: hub.image || '',
        totalStores: hub.totalStores,
        fashionStores: (hub.floors || []).flatMap((floor) => (floor.stores || []).map((name) => ({ name, floor: floor.name }))),
      })));
      setLoadError('');
    } catch (error) { setLoadError(error.message || 'Could not load hubs.'); }
  };

  useEffect(() => { loadMalls(); }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedMallStores, setSelectedMallStores] = useState(null);

  // Form state for adding/editing a mall
  const [formData, setFormData] = useState({
    name: '',
    city: 'Hyderabad',
    address: '',
    totalStores: 40,
    openingHours: '10:00 AM - 10:00 PM',
    rating: 0,
    latitude: '',
    longitude: '',
    image: '/images/mall-lakeside.jpg'
  });

  const handleToggleMallStatus = async (mall) => {
    try {
      await apiClient.put(`/admin/catalog/hubs/${encodeURIComponent(mall.id)}`, {
        name: mall.name, city: mall.city, address: mall.address, imagePath: mall.image,
        description: mall.description || '', openingHours: mall.openingHours || '', rating: mall.rating || 0,
        reviewCount: mall.reviewCount || 0, fashionStoreCount: mall.fashionStoreCount || mall.fashionStores?.length || 0,
        totalStoreCount: mall.totalStores || 0, amenities: mall.amenities || [], floors: mall.floors || [],
        latitude: mall.latitude ?? null, longitude: mall.longitude ?? null,
        meetingPoints: mall.meetingPoints || [], active: mall.active === false,
      });
      await loadMalls();
      addToast('Hub visibility updated.', 'success');
    } catch (error) { addToast(error.message || 'Could not update hub visibility.', 'error'); }
  };

  const handleAddMall = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.address) {
      addToast('Please fill in mall name and address', 'error');
      return;
    }

    try {
      await apiClient.put('/admin/catalog/hubs', {
        name: formData.name, city: formData.city, address: formData.address, imagePath: formData.image,
        description: '', openingHours: formData.openingHours, rating: formData.rating, reviewCount: 0,
        fashionStoreCount: 0, totalStoreCount: formData.totalStores, amenities: [], floors: [], meetingPoints: [],
        latitude: formData.latitude === '' ? null : Number(formData.latitude), longitude: formData.longitude === '' ? null : Number(formData.longitude), active: true,
      });
      await loadMalls();
      setIsAddModalOpen(false);
      addToast(`Mall "${formData.name}" added.`, 'success');
    } catch (error) { addToast(error.message || 'Could not save the hub.', 'error'); return; }
    setFormData({
      name: '',
      city: 'Hyderabad',
      address: '',
      totalStores: 40,
      openingHours: '10:00 AM - 10:00 PM',
      rating: 0,
      latitude: '',
      longitude: '',
      image: '/images/mall-lakeside.jpg'
    });
  };

  return (
    <div className="zorevi-admin-dash">
      <div className="zorevi-admin-dash__header">
        <div>
          <h1 className="zorevi-admin-dash__title">Manage Malls & Styling Hubs</h1>
          <p className="zorevi-admin-dash__sub">
            Configure partner shopping malls, designate styling meeting points, and audit tenant stores.
          </p>
        </div>
        <button
          className="zorevi-btn zorevi-btn--primary"
          onClick={() => setIsAddModalOpen(true)}
        >
          <Plus size={16} /> Add Partner Mall
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '14px 18px',
          borderRadius: '14px',
          marginBottom: '20px',
          border: '1px solid #f3f4f6',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '240px' }}>
          <Search size={18} color="#9ca3af" />
          <input
            type="text"
            placeholder="Search malls by name, locality or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.9rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>City:</span>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              fontSize: '0.85rem'
            }}
          >
            <option value="ALL">All Cities</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi</option>
          </select>
        </div>
      </div>

      {/* Malls Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '20px'
        }}
      >
        {loadError && <p role="alert">{loadError}</p>}
        {!loadError && malls.length === 0 && <p role="status">No saved hubs found.</p>}
        {malls
          .filter((m) => (selectedCity === 'ALL' ? true : m.city === selectedCity))
          .filter((m) =>
            searchTerm
              ? m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                m.address.toLowerCase().includes(searchTerm.toLowerCase())
              : true
          )
          .map((mall) => (
            <div
              key={mall.id}
              className="zorevi-admin-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '0',
                overflow: 'hidden'
              }}
            >
              <div style={{ position: 'relative', height: '160px' }}>
                <ImageWithFallback
                  src={mall.image}
                  alt={mall.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    display: 'flex',
                    gap: '6px'
                  }}
                >
                  <Badge variant={mall.active !== false ? 'success' : 'default'}>
                    {mall.active !== false ? 'Active Hub' : 'Inactive'}
                  </Badge>
                </div>
              </div>

              <div style={{ padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', color: '#1e1b4b' }}>
                    {mall.name}
                  </h3>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f59e0b' }}>
                    ★ {mall.rating ?? 0}
                  </span>
                </div>

                <p style={{ margin: '0 0 12px 0', fontSize: '0.82rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} color="#7c3aed" /> {mall.address}
                </p>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.8rem',
                    color: '#4b5563',
                    background: '#f9fafb',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    marginBottom: '16px'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShoppingBag size={14} /> {mall.totalStores ?? 0} Stores
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} /> {mall.openingHours || '10 AM - 10 PM'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="zorevi-btn zorevi-btn--outline"
                    style={{ flex: 1, padding: '8px', fontSize: '0.8rem' }}
                    onClick={() => setSelectedMallStores(mall)}
                  >
                    <Eye size={14} /> Stores ({mall.fashionStores?.length || 0})
                  </button>
                  <button
                    className="zorevi-btn"
                    style={{
                      background: mall.active !== false ? '#fee2e2' : '#ecfdf5',
                      color: mall.active !== false ? '#ef4444' : '#10b981',
                      border: 'none',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                    onClick={() => handleToggleMallStatus(mall)}
                  >
                    {mall.active !== false ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* Add Mall Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Partner Mall"
      >
        <form onSubmit={handleAddMall} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
              Mall Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Inorbit Fashion Mall"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                City *
              </label>
              <select
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              >
                <option value="Hyderabad">Hyderabad</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
                Fashion Stores Count
              </label>
              <input
                type="number"
                value={formData.totalStores}
                onChange={(e) => setFormData({ ...formData, totalStores: Number(e.target.value) })}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
              Full Address & Landmark *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Madhapur, HITEC City, Hyderabad - 500081"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '4px' }}>
              Cover Image URL
            </label>
            <input
              type="url"
              value={formData.image}
              onChange={(e) => setFormData({ ...formData, image: e.target.value })}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <label>Latitude<input type="number" step="any" min="-90" max="90" value={formData.latitude}
              onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} style={{ width: '100%', padding: '10px' }} /></label>
            <label>Longitude<input type="number" step="any" min="-180" max="180" value={formData.longitude}
              onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} style={{ width: '100%', padding: '10px' }} /></label>
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button
              type="button"
              className="zorevi-btn zorevi-btn--outline"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="zorevi-btn zorevi-btn--primary">
              Save Mall
            </button>
          </div>
        </form>
      </Modal>

      {/* Mall Stores Inspector Modal */}
      {selectedMallStores && (
        <Modal
          isOpen={!!selectedMallStores}
          onClose={() => setSelectedMallStores(null)}
          title={`Stores at ${selectedMallStores.name}`}
        >
          <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
            <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '0 0 14px 0' }}>
              Personal Stylists can use these stores for styling sessions and merchandise sourcing.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(selectedMallStores.fashionStores || []).map((store, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: '#f9fafb',
                    border: '1px solid #f3f4f6'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e1b4b' }}>{store.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                      {store.floor} • {store.category}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      background: '#ecfdf5',
                      color: '#059669',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontWeight: 600
                    }}
                  >
                    Verified Partner
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="zorevi-btn zorevi-btn--primary"
              onClick={() => setSelectedMallStores(null)}
            >
              Done
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminMalls;

