import { useEffect, useRef, useState } from 'react';
import { UploadCloud, Plus, Trash2, Image as ImageIcon, Sparkles } from 'lucide-react';
import ImageWithFallback from '../../../components/common/ImageWithFallback';
import Modal from '../../../components/common/Modal';
import ImageCropEditor, { isSupportedCropImageFile } from '../../../components/common/ImageCropEditor';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';

const mapPortfolioItem = (item) => ({ ...item, category: item.categoryName, image: item.fileUrl });
const PORTFOLIO_CROP_RATIOS = [
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '16:9', value: 16 / 9 },
];

export default function DesignerPortfolio() {
  const fileInputRef = useRef(null);
  const [portfolio, setPortfolio] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [cropFile, setCropFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectCategory, setProjectCategory] = useState('Bridal');
  const { addToast } = useApp();

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/personal-stylist/catalog/portfolio'), apiClient.get('/catalog/categories')])
      .then(([portfolioResponse, categoryResponse]) => {
        if (!active) return;
        setPortfolio((portfolioResponse.data || []).map(mapPortfolioItem));
        setCategories(categoryResponse.data || []);
        if (categoryResponse.data?.length) setProjectCategory(categoryResponse.data.find((category) => category.slug === 'bridal')?.name || categoryResponse.data[0].name);
      })
      .catch((error) => { if (active) addToast(error.message || 'Could not load your portfolio.', 'error'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!projectTitle.trim() || !selectedFile) { addToast('Enter a project title and choose an image.', 'error'); return; }
    const category = categories.find((item) => item.name === projectCategory);
    const form = new FormData();
    form.append('title', projectTitle.trim());
    form.append('categoryName', projectCategory);
    if (category?.id) form.append('categoryId', category.id);
    form.append('file', selectedFile);
    setSaving(true);
    try {
      const response = await apiClient.postForm('/personal-stylist/catalog/portfolio', form);
      setPortfolio((current) => [mapPortfolioItem(response.data), ...current]);
      setProjectTitle(''); setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setIsUploadOpen(false);
      addToast('Project uploaded to your portfolio.', 'success');
    } catch (error) { addToast(error.message || 'Could not upload this project.', 'error'); }
    finally { setSaving(false); }
  };

  const handlePortfolioCropDone = (blob) => {
    if (!cropFile) return;
    const baseName = cropFile.name.replace(/\.[^.]+$/, '');
    setSelectedFile(new File([blob], `${baseName}-cropped.jpg`, { type: 'image/jpeg' }));
    setCropFile(null);
  };

  const handleDelete = async (id) => {
    try {
      await apiClient.delete(`/personal-stylist/catalog/portfolio/${id}`);
      setPortfolio((current) => current.filter((item) => item.id !== id));
      addToast('Project removed from your portfolio.', 'success');
    } catch (error) { addToast(error.message || 'Could not remove this project.', 'error'); }
  };

  return (
    <div style={{ width: '100%', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: '800', color: '#1E1B4B', margin: '0 0 4px 0' }}>
            Portfolio & Lookbook Management
          </h1>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: 0 }}>
            Upload and organize photos of your best creations and client styling sessions.
          </p>
        </div>

        <button className="zorevi-btn zorevi-btn--primary" onClick={() => setIsUploadOpen(true)} disabled={loading}>
          <Plus size={16} /> {loading ? 'Loading portfolio…' : 'Upload New Project'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
        {portfolio.map((item) => (
          <div
            key={item.id}
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              border: '1px solid #F3F4F6',
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
              position: 'relative',
            }}
          >
            <div style={{ height: '260px', width: '100%', background: '#F5F0FF' }}>
              <ImageWithFallback
                src={item.image}
                alt={item.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                fallbackType="bridal"
              />
            </div>

            <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <strong style={{ fontSize: '0.95rem', color: '#1E1B4B', display: 'block' }}>{item.title}</strong>
                <span style={{ fontSize: '0.75rem', color: '#7C3AED', fontWeight: '600' }}>{item.category}</span>
              </div>
              <button
                style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '6px' }}
                onClick={() => handleDelete(item.id)}
                disabled={saving}
                title="Delete project"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Modal */}
      {isUploadOpen && (
        <Modal
          isOpen={isUploadOpen}
          onClose={() => { if (!saving) setIsUploadOpen(false); }}
          title="Upload New Look / Project"
          maxWidth="500px"
        >
          <form onSubmit={handleAddProject}>
            <div className="zorevi-auth-field">
              <label>Project Title *</label>
              <input
                type="text"
                className="zorevi-input"
                placeholder="e.g. Royal Rajasthani Bridal"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                required
              />
            </div>

            <div className="zorevi-auth-field">
              <label>Category</label>
              <select
                className="zorevi-input"
                value={projectCategory}
                onChange={(e) => setProjectCategory(e.target.value)}
              >
                {(categories.length ? categories : [{ id: 'bridal', name: 'Bridal & Groom' }, { id: 'family', name: 'Family Styling' }]).map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
              </select>
            </div>

            <div style={{ border: '2px dashed #DDD6FE', background: '#FAF5FF', borderRadius: '16px', padding: '24px', textAlign: 'center', margin: '16px 0' }}>
              <UploadCloud size={32} color="#7C3AED" style={{ margin: '0 auto 8px' }} />
              <strong style={{ fontSize: '0.85rem', color: '#1E1B4B', display: 'block' }}>{selectedFile?.name || 'Choose a project image'}</strong>
              <small style={{ color: '#6B7280', fontSize: '0.72rem', display: 'block', margin: '5px 0 12px' }}>JPG, PNG, or WEBP up to 10 MB</small>
              <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (!isSupportedCropImageFile(file)) { addToast('Choose a JPG, PNG, or WEBP image.', 'error'); event.target.value = ''; return; }
                if (file.size > 10 * 1024 * 1024) { addToast('Choose an image 10 MB or smaller.', 'error'); event.target.value = ''; return; }
                setSelectedFile(null);
                setCropFile(file);
                event.target.value = '';
              }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="zorevi-btn zorevi-btn--outline" disabled={saving} onClick={() => setIsUploadOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="zorevi-btn zorevi-btn--primary" disabled={saving}>
                {saving ? 'Uploading…' : 'Add to Portfolio'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      <ImageCropEditor
        isOpen={Boolean(cropFile)}
        file={cropFile}
        aspectRatios={PORTFOLIO_CROP_RATIOS}
        title="Crop portfolio image"
        onCancel={() => setCropFile(null)}
        onDone={handlePortfolioCropDone}
      />
    </div>
  );
}

