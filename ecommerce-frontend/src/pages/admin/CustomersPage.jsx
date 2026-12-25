import { useState, useEffect, useCallback } from 'react';
import { Eye, UserCheck, UserX } from 'lucide-react';
import adminService from '../../services/adminService';
import { useToast } from '../../hooks/useToast';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ErrorState from '../../components/common/ErrorState';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const toast = useToast();

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getCustomers(search);
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les clients.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadCustomers(), 250);
    return () => window.clearTimeout(timer);
  }, [loadCustomers]);

  const openCustomerProfile = async (customer) => {
    setSelectedCustomer(customer);
    setLoadingOrders(true);
    try {
      const orders = await adminService.getCustomerOrders(customer.id);
      setCustomerOrders(orders || []);
    } catch {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleToggleStatus = async (customer) => {
    try {
      const updated = await adminService.toggleCustomerStatus(customer.id, !customer.enabled);
      setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      toast.success(`Compte ${updated.enabled ? 'activé' : 'désactivé'}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible de modifier le statut.');
    }
  };

  const filtered = customers.filter((c) => {
    if (statusFilter === 'ACTIVE') return c.enabled !== false;
    if (statusFilter === 'INACTIVE') return c.enabled === false;
    return true;
  });

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const columns = [
    {
      key: 'name',
      label: 'Client',
      render: (c) => (
        <div>
          <div style={{ fontWeight: 600 }}>{c.fullName || c.username}</div>
          <div className="text-muted" style={{ fontSize: 12 }}>@{c.username}</div>
        </div>
      ),
    },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Téléphone', render: (c) => c.phone || '—' },
    { key: 'totalOrders', label: 'Commandes', render: (c) => <strong>{c.totalOrders ?? 0}</strong> },
    { key: 'totalSpending', label: 'Total dépensé', render: (c) => <strong>{formatPrice(c.totalSpending)}</strong> },
    { key: 'createdAt', label: 'Inscription', render: (c) => <span className="text-muted">{formatDate(c.createdAt)}</span> },
    { key: 'enabled', label: 'Statut', render: (c) => <StatusBadge status={c.enabled !== false ? 'ACTIVE' : 'INACTIVE'} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (c) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button variant="ghost" size="sm" icon={Eye} onClick={() => openCustomerProfile(c)} aria-label="Profil client" />
          <Button
            variant="ghost"
            size="sm"
            icon={c.enabled !== false ? UserX : UserCheck}
            onClick={() => handleToggleStatus(c)}
            aria-label={c.enabled !== false ? 'Désactiver' : 'Activer'}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Gestion des clients</h1>
          <p className="page-subtitle">{filtered.length} compte(s) enregistré(s)</p>
        </div>
      </div>

      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 280, maxWidth: '100%' }}>
              <SearchBar
                value={search}
                onChange={(v) => { setSearch(v); setPage(0); }}
                placeholder="Rechercher par nom, username ou email..."
              />
            </div>
            <select
              className="ef-select"
              style={{ width: 170 }}
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
            >
              <option value="ALL">Tous les statuts</option>
              <option value="ACTIVE">Actifs</option>
              <option value="INACTIVE">Inactifs</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadCustomers} />
      ) : (
        <DataTable
          columns={columns}
          data={paginated}
          loading={loading}
          page={page}
          totalPages={totalPages}
          totalElements={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          emptyTitle="Aucun client trouvé"
        />
      )}

      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={`Profil client — ${selectedCustomer?.fullName || selectedCustomer?.username || ''}`}
        size="lg"
      >
        {selectedCustomer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="ef-form-grid" style={{ background: 'var(--color-bg)', padding: 14, borderRadius: 10 }}>
              <div><span className="text-muted">Nom complet :</span> <strong>{selectedCustomer.fullName || '—'}</strong></div>
              <div><span className="text-muted">Email :</span> <strong>{selectedCustomer.email}</strong></div>
              <div><span className="text-muted">Téléphone :</span> <strong>{selectedCustomer.phone || '—'}</strong></div>
              <div><span className="text-muted">Ville / Pays :</span> <strong>{[selectedCustomer.city, selectedCustomer.country].filter(Boolean).join(', ') || '—'}</strong></div>
              <div><span className="text-muted">Total commandes :</span> <strong>{selectedCustomer.totalOrders}</strong></div>
              <div><span className="text-muted">Total dépensé :</span> <strong>{formatPrice(selectedCustomer.totalSpending)}</strong></div>
            </div>

            <div>
              <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>Historique des commandes</h4>
              {loadingOrders ? (
                <p className="text-muted">Chargement...</p>
              ) : customerOrders.length === 0 ? (
                <p className="text-muted">Ce client n&apos;a pas encore passé de commande.</p>
              ) : (
                <div className="ef-table-wrap">
                  <table className="ef-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Date</th>
                        <th>Articles</th>
                        <th>Total</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customerOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="font-mono">#{o.id}</td>
                          <td>{formatDate(o.createdAt)}</td>
                          <td>{o.items?.length || 0}</td>
                          <td><strong>{formatPrice(o.totalAmount)}</strong></td>
                          <td><StatusBadge status={o.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CustomersPage;
