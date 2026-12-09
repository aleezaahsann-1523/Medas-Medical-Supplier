import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  Save, 
  X, 
  CheckCircle2, 
  FileText, 
  Download, 
  Database, 
  ShoppingCart, 
  Users, 
  LogOut,
  RefreshCw,
  Clock,
  Check,
  AlertCircle
} from 'lucide-react';
import { Product, QuoteInquiry } from '../types';
import localProducts from '../data/products.json';
import localCategories from '../data/categories.json';
import { useQuote } from '../context/QuoteContext';

export const AdminPage: React.FC = () => {
  const { showToast } = useQuote();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return false;
  });

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const isBackupPage = window.location.pathname.startsWith('/backup');
  const [activeTab, setActiveTab] = useState<'products' | 'inquiries' | 'export'>(() => isBackupPage ? 'export' : 'products');
  const [products, setProducts] = useState<Product[]>(localProducts as Product[]);
  const [inquiries, setInquiries] = useState<QuoteInquiry[]>([]);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Form states for edit/add
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formPrice, setFormPrice] = useState(0);
  const [formStock, setFormStock] = useState(true);
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formGallery, setFormGallery] = useState<any[]>([]);
  const [formVideos, setFormVideos] = useState<any[]>([]);
  const [formCategorySlug, setFormCategorySlug] = useState('');
  const [youtubeVideoUrl, setYoutubeVideoUrl] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);
  const adminHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('sonotech_admin_token') || ''}` });
  const uploadMedia = async (file: File) => {
    const body = new FormData(); body.append('file', file);
    const response = await fetch('/api/admin/upload', { method: 'POST', headers: adminHeaders(), body });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Upload failed');
    return result.url as string;
  };

  // Fetch live products and inquiries from server
  const loadData = async () => {
    try {
      const pRes = await fetch('/api/products?limit=100000');
      if (pRes.ok) {
        const data = await pRes.json();
        if (data.items) setProducts(data.items);
      }

      const inqRes = await fetch('/api/inquiries', { headers: adminHeaders() });
      if (inqRes.ok) {
        const inqData = await inqRes.json();
        setInquiries(inqData);
      }
    } catch (err) {
      console.warn('Error loading admin data:', err);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, ...(isBackupPage ? { scope: 'backup' } : {}) })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        localStorage.setItem('sonotech_admin_token', data.token);
        setIsAuthenticated(true);
        showToast('Logged in as Administrator');
      } else {
        setLoginError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      setLoginError('Could not connect to the server. Please check that the backend is running.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sonotech_admin_token');
    setIsAuthenticated(false);
    showToast('Logged out');
  };

  const handleStartEdit = (product: Product) => {
    setSelectedProduct(product);
    setFormName(product.name);
    setFormSku(product.sku);
    setFormPrice(product.price);
    setFormStock(product.isInStock);
    setFormShortDesc(product.shortDescriptionText || '');
    setFormDesc(product.descriptionText || '');
    setFormImage(product.featuredImage?.src || '');
    setFormGallery(product.gallery?.length ? product.gallery : (product.featuredImage ? [product.featuredImage] : []));
    setFormVideos((product as any).videos || []);
    setFormCategorySlug(product.categories?.[0]?.slug || '');
    setIsEditing(true);
    setIsAdding(false);
  };

  const handleStartAdd = () => {
    setSelectedProduct(null);
    setFormName('');
    setFormSku(`ST-${Date.now().toString().slice(-5)}`);
    setFormPrice(0);
    setFormStock(true);
    setFormShortDesc('');
    setFormDesc('');
    setFormImage('');
    setFormGallery([]);
    setFormVideos([]);
    setFormCategorySlug('ultrasound-scanners');
    setIsAdding(true);
    setIsEditing(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName) return;

    if (isEditing && selectedProduct) {
      // Update
      const updated: Partial<Product> = {
        name: formName,
        sku: formSku,
        price: formPrice,
        isInStock: formStock,
        shortDescription: formShortDesc,
        shortDescriptionText: formShortDesc,
        description: formDesc,
        descriptionText: formDesc,
        categories: (localCategories as any[]).filter(c => c.slug === formCategorySlug),
        featuredImage: {
          id: selectedProduct.featuredImage?.id || Date.now(),
          src: formImage || formGallery[0]?.src || '',
          alt: formName
        }
      };

      try {
        const response = await fetch(`/api/products/${selectedProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...adminHeaders() },
          body: JSON.stringify({ ...updated, gallery: formGallery, videos: formVideos })
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          alert(errorData.error || 'Product could not be updated.');
          return;
        }
      } catch (e) {
        alert('Could not connect to the server. Product was not updated.');
        return;
      }

      setProducts(prev => prev.map(p => p.id === selectedProduct.id ? { ...p, ...updated, gallery: formGallery, videos: formVideos } as Product : p));
      showToast(`Updated product "${formName}"`);
      setIsEditing(false);
      setSelectedProduct(null);
    } else if (isAdding) {
      // Create
      const newProd = {
        name: formName,
        sku: formSku,
        price: formPrice,
        regularPrice: formPrice,
        salePrice: formPrice,
        isInStock: formStock,
        shortDescription: formShortDesc,
        shortDescriptionText: formShortDesc,
        description: formDesc,
        descriptionText: formDesc,
        categories: (localCategories as any[]).filter(c => c.slug === formCategorySlug),
        featuredImage: {
          id: Date.now(),
          src: formImage || formGallery[0]?.src || '',
          alt: formName
        },
        gallery: [{
          id: Date.now(),
          src: formImage || formGallery[0]?.src || '',
          alt: formName
        }]
      };

      try {
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...adminHeaders() },
          body: JSON.stringify({ ...newProd, gallery: formGallery.length ? formGallery : newProd.gallery, videos: formVideos })
        });
        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          alert(errorData.error || 'Product could not be saved. Please try again.');
          return;
        }
        const created = await res.json();
        setProducts(prev => [created, ...prev]);
      } catch (error) {
        alert('Could not connect to the server. Product was not saved.');
        return;
      }

      showToast(`Added new product "${formName}"`);
      setIsAdding(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this product from the database?')) return;
    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE', headers: adminHeaders() });
    } catch (e) {}
    setProducts(prev => prev.filter(p => p.id !== id));
    showToast('Product deleted');
  };

  const handleUpdateInquiryStatus = async (inqId: string, status: QuoteInquiry['status']) => {
    try {
      await fetch(`/api/inquiries/${inqId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...adminHeaders() },
        body: JSON.stringify({ status })
      });
    } catch (e) {}

    setInquiries(prev => prev.map(i => i.id === inqId ? { ...i, status } : i));
    showToast(`Updated status to ${status}`);
  };

  const filteredProducts = products.filter(p =>
    !search ||
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  // 1. LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Medas Medical Admin Portal</h2>
            <p className="text-xs text-slate-500">{isBackupPage ? 'Sign in to access the complete product backup and exports' : 'Sign in to manage catalog, pricing, inquiries, and data'}</p>
          </div>

          {loginError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Username / Email</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isBackupPage ? 'admin' : 'Username'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-xs transition-colors shadow-md"
            >
              Authenticate & Enter Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. AUTHENTICATED DASHBOARD
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* TOP BAR */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs text-emerald-400 font-mono font-semibold uppercase tracking-wider block">
            Administrative Control Panel
          </span>
          <h1 className="text-xl sm:text-2xl font-black">
            {isBackupPage ? 'Complete Product Backup' : 'Medas Medical System Management'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-black text-slate-900">{products.length}</span>
            <p className="text-xs text-slate-500">Active Products</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-black text-slate-900">{inquiries.length}</span>
            <p className="text-xs text-slate-500">RFQ Inquiries Received</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-black text-slate-900">48</span>
            <p className="text-xs text-slate-500">Categories Preserved</p>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 gap-4 text-xs font-bold">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === 'products' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
          }`}
        >
          Catalog Products ({products.length})
        </button>
        <button
          onClick={() => setActiveTab('inquiries')}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === 'inquiries' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
          }`}
        >
          Hospital Quotes & Inquiries ({inquiries.length})
        </button>
        {isBackupPage && <button
          onClick={() => setActiveTab('export')}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === 'export' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
          }`}
        >
          Export & Backup
        </button>}
      </div>

      {/* PRODUCTS TAB */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search products by model or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-hidden"
              />
            </div>

            {window.location.pathname.startsWith('/backup') && (
              <button type="button" onClick={async () => {
                const response = await fetch('/api/export/csv', { headers: adminHeaders() });
                if (!response.ok) { alert('Excel-compatible CSV export failed.'); return; }
                const blob = await response.blob(); const url = URL.createObjectURL(blob);
                const link = document.createElement('a'); link.href = url; link.download = 'medas-products-all.csv'; link.click(); URL.revokeObjectURL(url);
              }} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5">
                <Download className="w-4 h-4" /> Download All Products (Excel CSV)
              </button>
            )}
            <button
              onClick={handleStartAdd}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>

          {/* EDIT / ADD MODAL */}
          {(isEditing || isAdding) && (
            <div className="bg-slate-50 border-2 border-blue-500 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">
                  {isEditing ? `Edit Product: ${selectedProduct?.name}` : 'Add New Diagnostic Product'}
                </h3>
                <button 
                  onClick={() => { setIsEditing(false); setIsAdding(false); }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU / Model Number</label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Indicative Price (PKR)</label>
                  <input
                    type="number"
                    value={formPrice}
                    onChange={(e) => setFormPrice(parseFloat(e.target.value) || 0)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Availability</label>
                  <select
                    value={formStock ? 'in' : 'out'}
                    onChange={(e) => setFormStock(e.target.value === 'in')}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="in">In Stock (Lahore Warehouse)</option>
                    <option value="out">Available on Order</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Product Category *</label>
                  <select required value={formCategorySlug} onChange={e => setFormCategorySlug(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg bg-white">
                    <option value="">Select category</option>
                    {(localCategories as any[]).filter(c => !c.isRoot).sort((a,b) => a.name.localeCompare(b.name)).map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Main Product Image URL (optional)</label>
                  <input
                    type="text"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Upload Multiple Product Images</label>
                  <input type="file" accept="image/*" multiple disabled={mediaBusy} onChange={async (e) => {
                    const files = Array.from(e.target.files || []); if (!files.length) return;
                    setMediaBusy(true);
                    try { const urls = await Promise.all(files.map(uploadMedia)); const next = [...formGallery, ...urls.map((src, i) => ({ id: Date.now() + i, src, alt: formName || 'Product image' }))]; setFormGallery(next); if (!formImage && next[0]) setFormImage(next[0].src); }
                    catch (err: any) { alert(err.message); } finally { setMediaBusy(false); e.target.value = ''; }
                  }} className="w-full p-2 border border-slate-300 rounded-lg bg-white" />
                  <div className="flex flex-wrap gap-2 mt-2">{formGallery.map((img, i) => <div key={i} className="relative"><img src={img.src} className="w-16 h-16 object-contain border rounded bg-white" /><button type="button" onClick={() => setFormGallery(v => v.filter((_, n) => n !== i))} className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full w-5 h-5">×</button></div>)}</div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Upload Multiple Product Videos</label>
                  <input type="file" accept="video/*" multiple disabled={mediaBusy} onChange={async (e) => {
                    const files = Array.from(e.target.files || []); if (!files.length) return;
                    setMediaBusy(true);
                    try { const urls = await Promise.all(files.map(uploadMedia)); setFormVideos(v => [...v, ...urls.map((url, i) => ({ id: `${Date.now()}-${i}`, url, title: files[i].name }))]); }
                    catch (err: any) { alert(err.message); } finally { setMediaBusy(false); e.target.value = ''; }
                  }} className="w-full p-2 border border-slate-300 rounded-lg bg-white" />
                  <div className="flex flex-col sm:flex-row gap-2 mt-3">
                    <input type="url" value={youtubeVideoUrl} onChange={e => setYoutubeVideoUrl(e.target.value)} placeholder="Paste YouTube video URL (https://youtu.be/...)" className="min-w-0 flex-1 p-2 border border-slate-300 rounded-lg bg-white" />
                    <button type="button" onClick={() => {
                      const value = youtubeVideoUrl.trim();
                      if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(value)) { alert('Please enter a valid YouTube URL.'); return; }
                      setFormVideos(v => [...v, { id: `yt-${Date.now()}`, url: value, title: 'YouTube video' }]);
                      setYoutubeVideoUrl('');
                    }} className="px-3 py-2 rounded-lg bg-red-600 text-white font-semibold">Add YouTube Video</button>
                  </div>
                  <div className="space-y-2 mt-2">{formVideos.map((video, i) => <div key={video.id || i} className="flex items-center justify-between gap-2 p-2 border rounded bg-white"><span className="truncate">{video.title || video.url}</span><button type="button" onClick={() => setFormVideos(v => v.filter((_, n) => n !== i))} className="text-rose-600 font-bold">Remove</button></div>)}</div>
                  <p className="text-[10px] text-slate-500 mt-1">Videos are attached to this product.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Short Description / Key Bullets</label>
                  <textarea
                    rows={2}
                    value={formShortDesc}
                    onChange={(e) => setFormShortDesc(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Full Clinical Specifications</label>
                  <textarea
                    rows={4}
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => { setIsEditing(false); setIsAdding(false); }}
                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PRODUCTS TABLE */}
          <div className="text-xs text-slate-500 px-1">Showing {filteredProducts.length} of {products.length} products — complete catalog loaded.</div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto max-h-[65vh]">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold sticky top-0">
                  <tr>
                    <th className="p-3">Image</th>
                    <th className="p-3">Name & SKU</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <img
                          src={p.featuredImage?.thumbnail || p.featuredImage?.src}
                          alt={p.name}
                          className="w-10 h-10 object-contain bg-slate-50 rounded border border-slate-200"
                        />
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-slate-900 block">{p.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{p.sku}</span>
                      </td>
                      <td className="p-3 text-slate-600">
                        {p.categories?.[0]?.name || 'Medical Equipment'}
                      </td>
                      <td className="p-3 font-semibold text-slate-900">
                        {p.price > 0 ? `₨ ${p.price.toLocaleString()}` : 'Quote Only'}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.isInStock ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {p.isInStock ? 'In Stock' : 'On Order'}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1">
                        <button
                          onClick={() => handleStartEdit(p)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INQUIRIES TAB */}
      {activeTab === 'inquiries' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs space-y-4 p-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">Client RFQs & Quote Requests</h3>
            <span className="text-xs text-slate-500">{inquiries.length} total inquiries</span>
          </div>

          {inquiries.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No inquiries submitted yet. When a doctor requests a quotation via the quote basket or contact form, it appears here in real-time.
            </div>
          ) : (
            <div className="space-y-4">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-xs">
                        {inq.id}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{inq.fullName}</span>
                      {inq.organization && (
                        <span className="text-xs text-slate-500">• {inq.organization}</span>
                      )}
                      {inq.city && (
                        <span className="text-xs text-slate-500">({inq.city})</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 font-mono">
                        {new Date(inq.createdAt).toLocaleString()}
                      </span>
                      <select
                        value={inq.status}
                        onChange={(e) => handleUpdateInquiryStatus(inq.id, e.target.value as any)}
                        className={`font-semibold px-2 py-1 rounded text-xs border ${
                          inq.status === 'pending' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                          inq.status === 'contacted' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                          inq.status === 'quoted' ? 'bg-purple-100 text-purple-800 border-purple-300' :
                          'bg-emerald-100 text-emerald-800 border-emerald-300'
                        }`}
                      >
                        <option value="pending">Pending</option>
                        <option value="contacted">Contacted</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed / Won</option>
                      </select>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p><strong>Phone / WhatsApp:</strong> <a href={`https://wa.me/${inq.phone.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">{inq.phone}</a> {inq.email && `| Email: ${inq.email}`}</p>
                    {inq.message && <p><strong>Requirement Notes:</strong> {inq.message}</p>}
                  </div>

                  {inq.items && inq.items.length > 0 && (
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                      <span className="font-bold text-slate-700 block mb-1">Requested Systems:</span>
                      <ul className="list-disc pl-5 space-y-0.5 text-slate-600">
                        {inq.items.map((it, idx) => (
                          <li key={idx}>
                            {it.productName} (Qty: {it.quantity})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EXPORT TAB */}
      {isBackupPage && activeTab === 'export' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <h3 className="font-bold text-slate-900 text-base">Export & Backup Catalog</h3>
          <p className="text-xs text-slate-500">
            Export the complete SonoTech product catalog and categories to standard formats for tender proposals, external accounting, or backup.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-xs text-slate-800">CSV Export</h4>
              <p className="text-xs text-slate-500">Spreadsheet-compatible with Excel, Google Sheets, and procurement ERPs.</p>
              <button
                type="button"
                onClick={async () => {
                  const response = await fetch('/api/export/csv', { headers: adminHeaders() });
                  if (!response.ok) { alert('CSV export failed. Please log in again.'); return; }
                  const blob = await response.blob();
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url; link.download = 'medas-products.csv'; link.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-lg text-xs"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV File</span>
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-bold text-xs text-slate-800">Complete JSON Dump</h4>
              <p className="text-xs text-slate-500">Full schema with nested specifications, image galleries, and category tags.</p>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'sonotech-catalog-backup.json';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-lg text-xs"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON Catalog</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
