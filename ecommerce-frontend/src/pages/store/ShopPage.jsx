import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import wishlistService from '../../services/wishlistService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../hooks/useToast';
import ProductCard from '../../components/storefront/ProductCard';
import SearchBar from '../../components/common/SearchBar';
import Pagination from '../../components/common/Pagination';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Button from '../../components/common/Button';

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [filters, setFilters] = useState({
    categoryId: searchParams.get('categoryId') || '',
    minPrice: '',
    maxPrice: '',
    availability: 'ALL',
    sortBy: 'id',
    sortDir: 'ASC',
  });
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 12;

  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    const paramCat = searchParams.get('categoryId') || '';
    setSearch(paramSearch);
    setFilters((prev) => ({ ...prev, categoryId: paramCat }));
    setPage(0);
  }, [searchParams]);

  useEffect(() => {
    categoryService.getAll().then(setCategories).catch(() => setCategories([]));
    if (isAuthenticated()) {
      wishlistService.getWishlist().then((w) => setWishlistIds(new Set((w || []).map((i) => i.id)))).catch(() => {});
    }
  }, [isAuthenticated]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await productService.getProducts(page, pageSize, {
        categoryId: filters.categoryId,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        sortBy: filters.sortBy,
        sortDir: filters.sortDir,
        search,
      });
      setProducts(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger les produits.');
    } finally {
      setLoading(false);
    }
  }, [page, filters, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadProducts(), 250);
    return () => window.clearTimeout(timer);
  }, [loadProducts]);

  const handleAddToCart = (product) => {
    const res = addItem(product, 1);
    if (res.ok) toast.success(res.message);
    else toast.warning(res.message);
  };

  const handleToggleWishlist = async (product) => {
    try {
      const list = wishlistIds.has(product.id)
        ? await wishlistService.removeFromWishlist(product.id)
        : await wishlistService.addToWishlist(product.id);
      setWishlistIds(new Set((list || []).map((i) => i.id)));
      toast.success(wishlistIds.has(product.id) ? 'Retiré des favoris.' : 'Ajouté aux favoris.');
    } catch {
      toast.error('Impossible de modifier vos favoris.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setFilters({ categoryId: '', minPrice: '', maxPrice: '', availability: 'ALL', sortBy: 'id', sortDir: 'ASC' });
    setSearchParams({});
    setPage(0);
  };

  const visibleProducts = products.filter((p) => {
    if (filters.availability === 'IN_STOCK') return Number(p.stockQuantity) > 0;
    if (filters.availability === 'OUT_OF_STOCK') return Number(p.stockQuantity) === 0;
    return true;
  });

  return (
    <div className="page-stack">
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">Boutique</h1>
          <p className="page-subtitle">{totalElements} produit(s) disponibles dans le catalogue</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="ef-card">
        <div className="ef-toolbar">
          <div className="ef-toolbar-group">
            <div style={{ width: 250, maxWidth: '100%' }}>
              <SearchBar
                value={search}
                onChange={(v) => { setSearch(v); setPage(0); }}
                placeholder="Rechercher un produit..."
              />
            </div>

            <select
              className="ef-select"
              style={{ width: 175 }}
              value={filters.categoryId}
              onChange={(e) => { setFilters((f) => ({ ...f, categoryId: e.target.value })); setPage(0); }}
            >
              <option value="">Toutes catégories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <input
              type="number"
              className="ef-input"
              style={{ width: 120 }}
              placeholder="Prix min"
              min="0"
              value={filters.minPrice}
              onChange={(e) => { setFilters((f) => ({ ...f, minPrice: e.target.value })); setPage(0); }}
            />
            <input
              type="number"
              className="ef-input"
              style={{ width: 120 }}
              placeholder="Prix max"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => { setFilters((f) => ({ ...f, maxPrice: e.target.value })); setPage(0); }}
            />

            <select
              className="ef-select"
              style={{ width: 155 }}
              value={filters.availability}
              onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value }))}
            >
              <option value="ALL">Disponibilité : Tous</option>
              <option value="IN_STOCK">En stock uniquement</option>
              <option value="OUT_OF_STOCK">Rupture</option>
            </select>

            <select
              className="ef-select"
              style={{ width: 165 }}
              value={`${filters.sortBy}-${filters.sortDir}`}
              onChange={(e) => {
                const [sortBy, sortDir] = e.target.value.split('-');
                setFilters((f) => ({ ...f, sortBy, sortDir }));
                setPage(0);
              }}
            >
              <option value="id-ASC">Pertinence</option>
              <option value="price-ASC">Prix croissant</option>
              <option value="price-DESC">Prix décroissant</option>
              <option value="name-ASC">Nom (A-Z)</option>
              <option value="createdAt-DESC">Nouveautés</option>
            </select>

            <Button variant="ghost" size="sm" onClick={resetFilters}>
              Réinitialiser
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : loading && products.length === 0 ? (
        <LoadingSkeleton variant="grid" rows={8} />
      ) : visibleProducts.length === 0 ? (
        <div className="ef-card">
          <EmptyState
            title="Aucun produit trouvé"
            description="Aucun article ne correspond aux filtres sélectionnés."
            action={<Button variant="secondary" size="sm" onClick={resetFilters}>Réinitialiser les filtres</Button>}
          />
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={handleAddToCart}
                isWishlisted={wishlistIds.has(product.id)}
                onToggleWishlist={isAuthenticated() ? handleToggleWishlist : undefined}
              />
            ))}
          </div>

          <div className="ef-card">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default ShopPage;
