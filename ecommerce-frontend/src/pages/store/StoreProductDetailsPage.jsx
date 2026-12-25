import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Heart, Star, Minus, Plus } from 'lucide-react';
import productService from '../../services/productService';
import reviewService from '../../services/reviewService';
import wishlistService from '../../services/wishlistService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../hooks/useToast';
import ProductCard from '../../components/storefront/ProductCard';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import ImageWithFallback from '../../components/common/ImageWithFallback';
import { formatPrice, formatDate } from '../../utils/formatPrice';

const StoreProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prod, rel, revs] = await Promise.all([
        productService.getProductById(id),
        productService.getRelatedProducts(id).catch(() => []),
        reviewService.getProductReviews(id).catch(() => []),
      ]);
      setProduct(prod);
      setRelated(rel || []);
      setReviews(revs || []);
      setActiveImage(prod.imageUrl || prod.galleryImages?.[0] || '');
      setQuantity(1);

      if (isAuthenticated()) {
        const wish = await wishlistService.getWishlist().catch(() => []);
        setIsWishlisted((wish || []).some((w) => w.id === prod.id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Produit introuvable.');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAddToCart = () => {
    if (!product) return;
    const stock = Number(product.stockQuantity ?? 0);
    if (quantity < 1 || quantity > stock) {
      toast.error(`Quantité invalide. Stock disponible : ${stock}.`);
      return;
    }
    const res = addItem(product, quantity);
    if (res.ok) toast.success(res.message);
    else toast.warning(res.message);
  };

  const handleWishlist = async () => {
    if (!isAuthenticated()) {
      toast.info('Connectez-vous pour gérer vos favoris.');
      return;
    }
    try {
      if (isWishlisted) {
        await wishlistService.removeFromWishlist(product.id);
        setIsWishlisted(false);
        toast.success('Retiré des favoris.');
      } else {
        await wishlistService.addToWishlist(product.id);
        setIsWishlisted(true);
        toast.success('Ajouté aux favoris.');
      }
    } catch {
      toast.error('Impossible de mettre à jour les favoris.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const created = await reviewService.addReview(id, reviewRating, reviewComment);
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      toast.success('Merci pour votre avis !');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Impossible d’enregistrer votre avis.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading && !product) return <LoadingSkeleton variant="table" rows={6} />;
  if (error && !product) return <ErrorState message={error} onRetry={loadProduct} />;
  if (!product) return null;

  const stock = Number(product.stockQuantity ?? 0);
  const threshold = Number(product.lowStockThreshold ?? 10);
  const stockStatus = stock === 0 ? 'OUT_OF_STOCK' : stock <= threshold ? 'LOW_STOCK' : 'IN_STOCK';
  const gallery = [...new Set([product.imageUrl, ...(product.galleryImages || [])].filter(Boolean))];

  return (
    <div className="page-stack" style={{ gap: 32 }}>
      <div>
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate('/shop')}>
          Retour à la boutique
        </Button>
      </div>

      <div className="grid-2" style={{ gap: 32 }}>
        {/* Gallery */}
        <div className="ef-card" style={{ padding: 20 }}>
          <ImageWithFallback
            src={activeImage}
            alt={product.name}
            style={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 10 }}
          />
          {gallery.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              {gallery.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  style={{
                    padding: 2,
                    borderRadius: 8,
                    border: activeImage === url ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                    background: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <ImageWithFallback src={url} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6 }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ef-badge ef-badge-primary">{product.categoryName}</span>
            <StatusBadge status={stockStatus} />
            {product.sku && <span className="font-mono text-muted" style={{ fontSize: 12 }}>SKU: {product.sku}</span>}
          </div>

          <h1 style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2 }}>{product.name}</h1>

          {reviews.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
              <Star size={16} fill="#f59e0b" color="#f59e0b" />
              <strong>{(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)}</strong>
              <span className="text-muted">({reviews.length} avis)</span>
            </div>
          )}

          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--color-primary)' }}>
            {formatPrice(product.price)}
          </div>

          <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7, fontSize: 15 }}>
            {product.description || 'Aucune description disponible pour ce produit.'}
          </p>

          <div className="ef-card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, fontSize: 14 }}>
              <span className="text-muted">Disponibilité en stock</span>
              <strong>{stock > 0 ? `${stock} unité(s) disponible(s)` : 'Rupture de stock'}</strong>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--color-border-strong)', borderRadius: 10 }}>
                <button
                  type="button"
                  className="ef-btn ef-btn-ghost ef-btn-sm"
                  disabled={quantity <= 1 || stock === 0}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                >
                  <Minus size={15} />
                </button>
                <span style={{ padding: '0 14px', fontWeight: 600 }}>{stock === 0 ? 0 : quantity}</span>
                <button
                  type="button"
                  className="ef-btn ef-btn-ghost ef-btn-sm"
                  disabled={quantity >= stock || stock === 0}
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  aria-label="Augmenter la quantité"
                >
                  <Plus size={15} />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                icon={ShoppingCart}
                disabled={stock === 0}
                onClick={handleAddToCart}
                style={{ flex: 1 }}
              >
                {stock === 0 ? 'Rupture de stock' : 'Ajouter au panier'}
              </Button>

              <Button
                variant="secondary"
                size="lg"
                onClick={handleWishlist}
                aria-label="Favoris"
              >
                <Heart size={18} fill={isWishlisted ? '#dc2626' : 'none'} color={isWishlisted ? '#dc2626' : 'currentColor'} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="ef-card">
        <div className="ef-card-header">
          <h2 className="ef-card-title">Avis clients ({reviews.length})</h2>
        </div>
        <div className="ef-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {isAuthenticated() && (
            <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <label className="ef-label">Votre note :</label>
                <select
                  className="ef-select"
                  style={{ width: 150 }}
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} / 5 étoiles</option>
                  ))}
                </select>
              </div>
              <textarea
                className="ef-textarea"
                rows={2}
                placeholder="Partagez votre avis sur ce produit..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                required
              />
              <div>
                <Button type="submit" variant="primary" size="sm" loading={submittingReview}>
                  Publier mon avis
                </Button>
              </div>
            </form>
          )}

          {reviews.length === 0 ? (
            <p className="text-muted">Aucun avis pour ce produit pour le moment.</p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} style={{ paddingBottom: 14, borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{rev.authorName || rev.username}</strong>
                  <span className="text-muted" style={{ fontSize: 12 }}>{formatDate(rev.createdAt)}</span>
                </div>
                <div style={{ display: 'flex', gap: 2, margin: '4px 0' }}>
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} size={14} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: 13.5 }}>{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="page-stack" style={{ gap: 16 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Produits similaires</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 20 }}>
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onAddToCart={(p) => {
                  const res = addItem(p, 1);
                  if (res.ok) toast.success(res.message);
                  else toast.warning(res.message);
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default StoreProductDetailsPage;
