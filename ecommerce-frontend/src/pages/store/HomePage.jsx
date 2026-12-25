import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, Boxes, Headphones, Folder } from 'lucide-react';
import productService from '../../services/productService';
import categoryService from '../../services/categoryService';
import wishlistService from '../../services/wishlistService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../hooks/useToast';
import { useSettings } from '../../hooks/useSettings';
import ProductCard from '../../components/storefront/ProductCard';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';

const BENEFITS = [
  {
    icon: Truck,
    title: 'Livraison suivie',
    desc: 'Suivez chaque étape de votre commande avec une timeline transparente.',
  },
  {
    icon: Boxes,
    title: 'Stock en temps réel',
    desc: 'Disponibilité synchronisée directement avec notre inventaire.',
  },
  {
    icon: ShieldCheck,
    title: 'Commande sécurisée',
    desc: 'Paiement à la livraison ou virement bancaire sans frais cachés.',
  },
  {
    icon: Headphones,
    title: 'Service client réactif',
    desc: 'Une équipe dédiée pour accompagner vos achats et retours.',
  },
];

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { settings } = useSettings();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, latestRes, catRes] = await Promise.all([
        productService.getProducts(0, 8, { sortBy: 'id', sortDir: 'ASC' }),
        productService.getProducts(0, 4, { sortBy: 'createdAt', sortDir: 'DESC' }),
        categoryService.getAll(),
      ]);
      setProducts(prodRes.content || []);
      setNewArrivals(latestRes.content || []);
      setCategories(Array.isArray(catRes) ? catRes : []);

      if (isAuthenticated()) {
        const wish = await wishlistService.getWishlist().catch(() => []);
        setWishlistIds(new Set((wish || []).map((w) => w.id)));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Impossible de charger la boutique.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const handleAddToCart = (product) => {
    const res = addItem(product, 1);
    if (res.ok) toast.success(res.message);
    else toast.warning(res.message);
  };

  const handleToggleWishlist = async (product) => {
    if (!isAuthenticated()) {
      toast.info('Connectez-vous pour enregistrer vos favoris.');
      return;
    }
    try {
      const list = wishlistIds.has(product.id)
        ? await wishlistService.removeFromWishlist(product.id)
        : await wishlistService.addToWishlist(product.id);
      setWishlistIds(new Set((list || []).map((item) => item.id)));
      toast.success(wishlistIds.has(product.id) ? 'Retiré des favoris.' : 'Ajouté aux favoris.');
    } catch {
      toast.error('Impossible de mettre à jour les favoris.');
    }
  };

  const featuredProducts = products.filter((p) => p.featured).length > 0
    ? products.filter((p) => p.featured).slice(0, 4)
    : products.slice(0, 4);

  return (
    <div className="page-stack" style={{ gap: 40 }}>
      {/* Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #111827 0%, #1e3a8a 100%)',
          color: '#ffffff',
          borderRadius: 16,
          padding: '48px 40px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 28,
        }}
      >
        <div style={{ maxWidth: 620 }}>
          <span
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.14)',
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            {settings.storeName || 'EcomFlow'} Storefront
          </span>
          <h1 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 700, marginTop: 14, lineHeight: 1.15 }}>
            Des produits sélectionnés avec suivi de stock en temps réel.
          </h1>
          <p style={{ marginTop: 14, fontSize: 15.5, color: '#cbd5e1', lineHeight: 1.6 }}>
            {settings.storeDescription || 'Découvrez notre catalogue complet, vérifiez la disponibilité instantanément et commandez en toute confiance.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
            <Link to="/shop" className="ef-btn ef-btn-primary ef-btn-lg">
              Shop Now <ArrowRight size={17} />
            </Link>
            <Link
              to="/my-orders"
              className="ef-btn ef-btn-lg"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}
            >
              Suivre mes commandes
            </Link>
          </div>
        </div>
      </section>

      {error ? (
        <ErrorState message={error} onRetry={loadHome} />
      ) : loading ? (
        <LoadingSkeleton variant="grid" rows={4} />
      ) : (
        <>
          {/* Featured Categories */}
          {categories.length > 0 && (
            <section className="page-stack" style={{ gap: 16 }}>
              <div className="page-header-bar">
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 700 }}>Catégories populaires</h2>
                  <p className="page-subtitle">Parcourez nos univers produits</p>
                </div>
                <Link to="/shop" className="ef-btn ef-btn-ghost ef-btn-sm">
                  Tout explorer <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid-kpi">
                {categories.slice(0, 4).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/shop?categoryId=${cat.id}`}
                    className="ef-stat-card"
                    style={{ alignItems: 'center' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{cat.name}</div>
                      <div className="text-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                        {cat.productsCount ?? 0} produit(s)
                      </div>
                    </div>
                    <div className="ef-stat-icon primary">
                      <Folder size={19} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Featured Products */}
          <section className="page-stack" style={{ gap: 16 }}>
            <div className="page-header-bar">
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700 }}>Produits à la une</h2>
                <p className="page-subtitle">Sélection du catalogue disponible immédiatement</p>
              </div>
              <Link to="/shop" className="ef-btn ef-btn-secondary ef-btn-sm">
                Voir le catalogue <ArrowRight size={14} />
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  isWishlisted={wishlistIds.has(product.id)}
                  onToggleWishlist={isAuthenticated() ? handleToggleWishlist : undefined}
                />
              ))}
            </div>
          </section>

          {/* New Arrivals */}
          {newArrivals.length > 0 && (
            <section className="page-stack" style={{ gap: 16 }}>
              <div className="page-header-bar">
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 700 }}>Nouveautés</h2>
                  <p className="page-subtitle">Derniers articles ajoutés à la boutique</p>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20 }}>
                {newArrivals.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    isWishlisted={wishlistIds.has(product.id)}
                    onToggleWishlist={isAuthenticated() ? handleToggleWishlist : undefined}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Benefits Section */}
      <section className="grid-kpi">
        {BENEFITS.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="ef-card" style={{ padding: 20 }}>
              <div className="ef-stat-icon primary" style={{ marginBottom: 12 }}>
                <Icon size={20} />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>{b.title}</h3>
              <p className="text-muted" style={{ fontSize: 13, marginTop: 6, lineHeight: 1.5 }}>{b.desc}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
};

export default HomePage;
