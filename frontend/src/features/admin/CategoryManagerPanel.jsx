import { useEffect, useState } from 'react';
import { LuFolderPlus, LuTrash2 } from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { categoriesApi } from '../../services/api';

export default function CategoryManagerPanel() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  async function loadAll() {
    try {
      const data = await categoriesApi.listAll();
      setCategories(data.categories || []);
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setNotice(null);
    if (!name.trim()) {
      setNotice({ type: 'error', text: 'Category name is required.' });
      return;
    }

    setSaving(true);
    try {
      const res = await categoriesApi.create({
        name: name.trim(),
        description: description.trim(),
      });
      setCategories((prev) => [...prev, res.category]);
      setName('');
      setDescription('');
      setNotice({ type: 'success', text: `Added category "${res.category.name}".` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(cat) {
    setNotice(null);
    try {
      const res = await categoriesApi.update(cat._id, { isActive: !cat.isActive });
      setCategories((prev) => prev.map((c) => (c._id === cat._id ? res.category : c)));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  async function handleDelete(cat) {
    setNotice(null);
    try {
      await categoriesApi.remove(cat._id);
      setCategories((prev) => prev.filter((c) => c._id !== cat._id));
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <section className="surface-card" style={{ padding: '1.5rem' }}>
        <h2 style={{ margin: '0 0 0.25rem', fontSize: '1rem' }}>Add Document Category</h2>
        <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          Create new categories so applicants can organize submissions accurately.
        </p>

        {notice?.type === 'error' && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            {notice.text}
          </div>
        )}

        <SuccessToast
          message={notice?.type === 'success' ? notice.text : ''}
          onClose={() => setNotice(null)}
        />

        <form
          onSubmit={handleCreate}
          style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr auto', gap: '0.75rem', alignItems: 'end' }}
        >
          <div className="form-group">
            <label htmlFor="cat-name" className="form-label">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              className="form-input"
              placeholder="e.g. Tax & Financial Records"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="cat-desc" className="form-label">
              Description (optional)
            </label>
            <input
              id="cat-desc"
              type="text"
              className="form-input"
              placeholder="What documents belong in this category?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <LuFolderPlus size={15} />
            <span>{saving ? 'Adding...' : 'Add category'}</span>
          </button>
        </form>
      </section>

      <section className="surface-card" style={{ padding: '1.5rem' }}>
        <h3 style={{ margin: '0 0 1rem', fontSize: '1rem' }}>
          Configured Categories ({categories.length})
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {categories.map((cat) => (
            <div
              key={cat._id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '0.85rem 1rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg)',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  {cat.name}{' '}
                  {cat.isDefault && (
                    <span className="dash-module-tag" style={{ marginLeft: '0.4rem' }}>
                      Default
                    </span>
                  )}
                </div>
                {cat.description && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {cat.description}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                  onClick={() => handleToggle(cat)}
                >
                  {cat.isActive ? 'Disable' : 'Enable'}
                </button>
                {!cat.isDefault && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: '0.3rem' }}
                    onClick={() => handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                  >
                    <LuTrash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
