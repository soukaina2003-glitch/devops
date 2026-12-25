import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, Folder } from 'lucide-react';
import categoryService from '../../services/categoryService';
import { useToast } from '../../hooks/useToast';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import { formatDate } from '../../utils/formatPrice';

const EMPTY_CATEGORY = { name: '', description: '', imageUrl: '', icon: '' };

const CategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_CATEGORY);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await categoryService.getAll();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les catégories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_CATEGORY);
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setFormData({
      name: cat.name || '',
      description: cat.description || '',
      imageUrl: cat.imageUrl || '',
      icon: cat.icon || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Le nom de la catégorie est requis.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing.id, formData);
        toast.success('Catégorie mise à jour.');
      } else {
        await categoryService.create(formData);
        toast.success('Catégorie créée.');
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget.id);
      toast.success('Catégorie supprimée.');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Suppression refusée : cette catégorie contient des produits.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filtered = categories.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      key: 'visual',
      label: 'Visuel',
      render: (c) =>
        c.imageUrl ? (
          <ImageWithFallback src={c.imageUrl} alt={c.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
        ) : (
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Folder size={18} />
          </div>
        ),
    },
    {
      key: 'name',
      label: 'Catégorie',
      render: (c) => <strong>{c.name}</strong>,
    },
    {
      key: 'description',
      label: 'Description',
      render: (c) => <span className="text-muted">{c.description || '—'}</span>,
    },
    {
      key: 'productsCount',
      label: 'Produits',
      render: (c) => <span className="ef-badge ef-badge-primary">{c.productsCount ?? 0} produit(s)</span>,
    },
    {
      key: 'createdAt',
      label: 'Créée le',
      render: (c) => <span className="text-muted">{formatDate(c.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (c) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="ghost" size="sm" icon={Edit2} onClick={() => openEdit(c)} aria-label="Modifier" />
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteTarget(c)}
            aria-label="Supprimer"
            style={{ color: 'var(--color-danger)' }}
            disabled={Number(c.productsCount || 0) > 0}
            title={Number(c.productsCount || 0) > 0 ? 'Impossible de supprimer une catégorie contenant des produits' : 'Supprimer'}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Gestion des catégories</h1>
          <p className="page-subtitle">{categories.length} catégorie(s) configurée(s)</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
          Nouvelle catégorie
        </Button>
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div style={{ width: 300, maxWidth: '100%' }}>
            <SearchBar value={search} onChange={setSearch} placeholder="Rechercher une catégorie..." />
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadCategories} />
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyTitle="Aucune catégorie trouvée"
          emptyDescription="Créez votre première catégorie pour organiser vos produits."
          emptyAction={<Button variant="primary" size="sm" onClick={openCreate}>Créer une catégorie</Button>}
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier : ${editing.name}` : 'Nouvelle catégorie'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Annuler</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>
              {editing ? 'Mettre à jour' : 'Créer'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ef-field">
            <label className="ef-label">Nom *</label>
            <input
              type="text"
              className="ef-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="ef-field">
            <label className="ef-label">Description</label>
            <textarea
              className="ef-textarea"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
          <div className="ef-field">
            <label className="ef-label">Image URL</label>
            <input
              type="url"
              className="ef-input"
              placeholder="https://..."
              value={formData.imageUrl}
              onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Supprimer la catégorie"
        message={`Voulez-vous vraiment supprimer la catégorie « ${deleteTarget?.name} » ?`}
        confirmLabel="Supprimer"
        loading={deleting}
      />
    </div>
  );
};

export default CategoriesPage;
