import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, RefreshCw, X, ImagePlus, Trash2 } from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';

type Category = {
  id: number;
  name: string;
  description: string | null;
  isActive: boolean;
};

type MenuItem = {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  description: string | null;
  price: string | number;
  image: string | null;
  isAvailable: boolean;
  allowDiscount: boolean;
  schemePercentage: string | number;
};

type ItemForm = {
  name: string;
  categoryId: string;
  description: string;
  price: string;
  isAvailable: boolean;
  allowDiscount: boolean;
  schemePercentage: string;
  image: string;
};

type CategoryForm = {
  name: string;
  description: string;
  isActive: boolean;
};

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      (payload as { message?: string }).message ?? `Request failed (${response.status})`,
    );
  }
  return payload as T;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Unable to read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function imageSource(image: string | null): string {
  if (!image) return '';
  if (/^(https?:|data:)/i.test(image)) return image;
  const base = API.replace(/\/api\/v1\/?$/, '');
  return `${base}${image.startsWith('/') ? '' : '/'}${image}`;
}

const emptyItem: ItemForm = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  isAvailable: true,
  allowDiscount: true,
  schemePercentage: '0',
  image: '',
};

const emptyCategory: CategoryForm = {
  name: '',
  description: '',
  isActive: true,
};

export function MenuManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<'items' | 'categories'>('items');
  const [itemModal, setItemModal] = useState(false);
  const [categoryModal, setCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm>(emptyItem);
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategory);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [categoryData, itemData] = await Promise.all([
        api<Category[]>('/categories?includeInactive=true'),
        api<MenuItem[]>('/menu-items?includeUnavailable=true'),
      ]);
      setCategories(categoryData);
      setItems(itemData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load menu data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.categoryName.toLowerCase().includes(term);
      const matchesCategory =
        categoryFilter === 'all' || String(item.categoryId) === categoryFilter;
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && item.isAvailable) ||
        (availabilityFilter === 'unavailable' && !item.isAvailable);
      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [items, search, categoryFilter, availabilityFilter]);

  const activeItems = items.filter((item) => item.isAvailable).length;
  const unavailableItems = items.length - activeItems;
  const activeCategories = categories.filter((category) => category.isActive).length;

  function openNewItem() {
    setEditingItem(null);
    setItemForm({
      ...emptyItem,
      categoryId: String(categories.find((category) => category.isActive)?.id ?? ''),
    });
    setImageFile(null);
    setImagePreview('');
    setItemModal(true);
  }

  function openEditItem(item: MenuItem) {
    setEditingItem(item);
    setItemForm({
      name: item.name,
      categoryId: String(item.categoryId),
      description: item.description ?? '',
      price: String(item.price),
      isAvailable: item.isAvailable,
      allowDiscount: item.allowDiscount,
      schemePercentage: String(item.schemePercentage),
      image: item.image ?? '',
    });
    setImageFile(null);
    setImagePreview(imageSource(item.image));
    setItemModal(true);
  }

  function openNewCategory() {
    setEditingCategory(null);
    setCategoryForm(emptyCategory);
    setCategoryModal(true);
  }

  function openEditCategory(category: Category) {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description ?? '',
      isActive: category.isActive,
    });
    setCategoryModal(true);
  }

  async function selectMenuImage(file?: File) {
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or less.');
      return;
    }

    try {
      const preview = await fileToDataUrl(file);
      setError('');
      setImageFile(file);
      setImagePreview(preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview image.');
    }
  }

  function removeMenuImage() {
    setImageFile(null);
    setImagePreview('');
    setItemForm((current) => ({ ...current, image: '' }));
  }

  async function saveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      let image = itemForm.image || null;

      if (imageFile) {
        const uploaded = await api<{ image: string }>('/menu-images', {
          method: 'POST',
          body: JSON.stringify({
            data: await fileToDataUrl(imageFile),
            mimeType: imageFile.type,
          }),
        });
        image = uploaded.image;
      }

      const payload = {
        name: itemForm.name.trim(),
        categoryId: Number(itemForm.categoryId),
        description: itemForm.description.trim() || null,
        price: Number(itemForm.price),
        image,
        isAvailable: itemForm.isAvailable,
        allowDiscount: itemForm.allowDiscount,
        schemePercentage: Number(itemForm.schemePercentage),
      };
      await api(
        editingItem ? `/menu-items/${editingItem.id}` : '/menu-items',
        {
          method: editingItem ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      setItemModal(false);
      setNotice(editingItem ? 'Menu item updated.' : 'Menu item created.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save menu item.');
    } finally {
      setSaving(false);
    }
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim() || null,
        isActive: categoryForm.isActive,
      };
      await api(
        editingCategory ? `/categories/${editingCategory.id}` : '/categories',
        {
          method: editingCategory ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      setCategoryModal(false);
      setNotice(editingCategory ? 'Category updated.' : 'Category created.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="menu-management">
      <div className="admin-page-heading menu-page-heading">
        <div>
          <span className="admin-eyebrow">WORKSPACE / CATALOGUE</span>
          <h1>Menu &amp; Categories</h1>
          <p>Manage your menu, pricing, availability and category structure.</p>
        </div>
        <button
          className="admin-primary-button"
          onClick={activeTab === 'items' ? openNewItem : openNewCategory}
        >
          <Plus size={17} />
          {activeTab === 'items' ? 'Add menu item' : 'Add category'}
        </button>
      </div>

      <div className="admin-metrics menu-metrics">
        <div className="admin-metric">
          <span>Total menu items</span>
          <strong>{items.length}</strong>
        </div>
        <div className="admin-metric">
          <span>Available items</span>
          <strong>{activeItems}</strong>
        </div>
        <div className="admin-metric">
          <span>Categories</span>
          <strong>{activeCategories}</strong>
        </div>
        <div className="admin-metric">
          <span>Unavailable items</span>
          <strong>{unavailableItems}</strong>
        </div>
      </div>

      {error && <div className="admin-notice menu-error">{error}</div>}
      {notice && <div className="admin-notice menu-success">{notice}</div>}

      <section className="admin-panel menu-catalogue-panel">
        <div className="menu-tabs">
          <button
            className={activeTab === 'items' ? 'active' : ''}
            onClick={() => setActiveTab('items')}
          >
            Menu items <span>{items.length}</span>
          </button>
          <button
            className={activeTab === 'categories' ? 'active' : ''}
            onClick={() => setActiveTab('categories')}
          >
            Categories <span>{categories.length}</span>
          </button>
          <button className="menu-refresh" onClick={() => void loadData()} title="Refresh">
            <RefreshCw size={16} />
          </button>
        </div>

        {activeTab === 'items' ? (
          <>
            <div className="admin-table-toolbar menu-toolbar">
              <label className="admin-search">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search menu items..."
                />
              </label>
              <select
                className="admin-filter"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}{category.isActive ? '' : ' (inactive)'}
                  </option>
                ))}
              </select>
              <select
                className="admin-filter"
                value={availabilityFilter}
                onChange={(event) => setAvailabilityFilter(event.target.value)}
                aria-label="Filter by availability"
              >
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            {loading ? (
              <div className="menu-loading">Loading menu catalogue…</div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table menu-table">
                  <thead>
                    <tr>
                      <th>Menu item</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Discount</th>
                      <th>Status</th>
                      <th aria-label="Actions"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="menu-item-name">{item.name}</div>
                          {item.description && (
                            <div className="menu-item-description">{item.description}</div>
                          )}
                        </td>
                        <td>{item.categoryName}</td>
                        <td className="menu-price">रू {Number(item.price).toLocaleString('en-IN')}</td>
                        <td>
                          {item.allowDiscount
                            ? `${Number(item.schemePercentage)}% scheme`
                            : 'Not allowed'}
                        </td>
                        <td>
                          <span className={`menu-status ${item.isAvailable ? 'available' : 'unavailable'}`}>
                            {item.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="menu-edit-button"
                            onClick={() => openEditItem(item)}
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredItems.length === 0 && (
                      <tr>
                        <td colSpan={6} className="admin-empty-table">
                          {items.length ? 'No menu items match these filters.' : 'No menu items found.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            <div className="menu-table-footer">
              Showing {filteredItems.length} of {items.length} menu items
            </div>
          </>
        ) : (
          <div className="menu-category-list">
            {loading ? (
              <div className="menu-loading">Loading categories…</div>
            ) : categories.map((category) => {
              const count = items.filter((item) => item.categoryId === category.id).length;
              return (
                <div className="menu-category-row" key={category.id}>
                  <div>
                    <strong>{category.name}</strong>
                    <span>{category.description || `${count} menu items`}</span>
                  </div>
                  <div className="menu-category-meta">
                    <span>{count} items</span>
                    <span className={`menu-status ${category.isActive ? 'available' : 'unavailable'}`}>
                      {category.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <button
                      className="menu-edit-button"
                      onClick={() => openEditCategory(category)}
                      aria-label={`Edit ${category.name}`}
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
            {!loading && categories.length === 0 && (
              <div className="admin-empty-table">No categories found.</div>
            )}
          </div>
        )}
      </section>

      {itemModal && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setItemModal(false);
        }}>
          <section className="admin-modal menu-modal menu-item-modal" role="dialog" aria-modal="true" aria-labelledby="menu-item-modal-title">
            <div className="admin-modal-heading">
              <div>
                <h2 id="menu-item-modal-title">{editingItem ? 'Edit menu item' : 'Add menu item'}</h2>
                <p>Set the item details and selling preferences.</p>
              </div>
              <button className="menu-close-button" onClick={() => setItemModal(false)} aria-label="Close">
                <X size={19} />
              </button>
            </div>
            <form onSubmit={saveItem}>
              <div className="menu-item-form-layout">
                <div className="menu-item-form-fields">
                  <label>
                    Item name
                    <input required maxLength={200} value={itemForm.name}
                      onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
                  </label>

                  <label>
                    Category
                    <select required value={itemForm.categoryId}
                      onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}>
                      <option value="">Select category</option>
                      {categories.filter((category) => category.isActive).map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Description
                    <textarea rows={4} maxLength={2000} value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} />
                  </label>

                  <div className="menu-form-grid">
                    <label>
                      Price (NPR)
                      <input required type="number" min="0" step="0.01" value={itemForm.price}
                        onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} />
                    </label>
                    <label>
                      Scheme discount (%)
                      <input type="number" min="0" max="100" step="0.01" value={itemForm.schemePercentage}
                        onChange={(e) => setItemForm({ ...itemForm, schemePercentage: e.target.value })} />
                    </label>
                  </div>

                  <div className="menu-item-preferences">
                    <label className="menu-check-label">
                      <input type="checkbox" checked={itemForm.isAvailable}
                        onChange={(e) => setItemForm({ ...itemForm, isAvailable: e.target.checked })} />
                      Available for sale in POS
                    </label>
                    <label className="menu-check-label">
                      <input type="checkbox" checked={itemForm.allowDiscount}
                        onChange={(e) => setItemForm({ ...itemForm, allowDiscount: e.target.checked })} />
                      Allow discounts on this item
                    </label>
                  </div>
                </div>

                <aside className="menu-image-panel">
                  <div className="menu-image-heading">
                    <strong>Item image</strong>
                    <span>Optional</span>
                  </div>

                  {imagePreview ? (
                    <div className="menu-image-preview">
                      <img src={imagePreview} alt="Menu item preview" />
                      <button type="button" className="menu-image-remove" onClick={removeMenuImage}>
                        <Trash2 size={14} />
                        Remove image
                      </button>
                    </div>
                  ) : (
                    <div className="menu-image-placeholder">
                      <ImagePlus size={28} strokeWidth={1.5} />
                      <strong>No image selected</strong>
                      <span>Add a photo to make this item easier to recognise.</span>
                    </div>
                  )}

                  <label className="menu-image-dropzone">
                    <ImagePlus size={16} />
                    <span>{imagePreview ? 'Replace image' : 'Upload image'}</span>
                    <small>JPEG, PNG or WebP · Max 5 MB</small>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        void selectMenuImage(file);
                        event.currentTarget.value = '';
                      }}
                    />
                  </label>
                </aside>
              </div>

              <div className="admin-modal-actions menu-item-modal-actions">
                <button type="button" className="admin-cancel-button" onClick={() => setItemModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  {saving ? (imageFile ? 'Uploading…' : 'Saving…') : editingItem ? 'Save changes' : 'Create item'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {categoryModal && (
        <div className="admin-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCategoryModal(false);
        }}>
          <section className="admin-modal menu-modal" role="dialog" aria-modal="true" aria-labelledby="menu-category-modal-title">
            <div className="admin-modal-heading">
              <div>
                <h2 id="menu-category-modal-title">{editingCategory ? 'Edit category' : 'Add category'}</h2>
                <p>Organise menu items into clear categories.</p>
              </div>
              <button className="menu-close-button" onClick={() => setCategoryModal(false)} aria-label="Close">
                <X size={19} />
              </button>
            </div>
            <form onSubmit={saveCategory}>
              <label>Category name<input required maxLength={120} value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} /></label>
              <label>Description<textarea rows={3} maxLength={2000} value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></label>
              <label className="menu-check-label">
                <input type="checkbox" checked={categoryForm.isActive} onChange={(e) => setCategoryForm({ ...categoryForm, isActive: e.target.checked })} />
                Active category
              </label>
              <div className="admin-modal-actions">
                <button type="button" className="admin-cancel-button" onClick={() => setCategoryModal(false)}>Cancel</button>
                <button type="submit" className="admin-primary-button" disabled={saving}>{saving ? 'Saving…' : editingCategory ? 'Save changes' : 'Create category'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
