import { Link } from 'react-router-dom';
import { ShoppingCart, Eye, Heart, Star } from 'lucide-react';
import ImageWithFallback from '../common/ImageWithFallback';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { formatPrice } from '../../utils/formatPrice';

const ProductCard = ({
  product,
  onAddToCart,
  showActions = true,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const stock = Number(product.stockQuantity ?? 0);
  const threshold = Number(product.lowStockThreshold ?? 10);
  const stockStatus = stock === 0 ? 'OUT_OF_STOCK' : stock <= threshold ? 'LOW_STOCK' : 'IN_STOCK';
  const stockLabel = stock === 0 ? 'Out of Stock' : stock <= threshold ? 'Low Stock' : 'In Stock';

  return (
    <article className="store-product-card">
      <div className="store-product-media">
        <Link to={`/products/${product.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
          <ImageWithFallback
            src={product.imageUrl}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Link>

        <div style={{ position: 'absolute', top: 10, left: 10 }}>
          <StatusBadge status={stockStatus} label={stockLabel} />
        </div>

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product)}
            aria-label={isWishlisted ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid var(--color-border)',
              background: 'rgba(255,255,255,0.92)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: isWishlisted ? 'var(--color-danger)' : 'var(--color-text-secondary)',
            }}
          >
            <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className="store-product-body">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {product.categoryName && (
            <span className="ef-badge ef-badge-neutral" style={{ fontSize: 11 }}>
              {product.categoryName}
            </span>
          )}
          {Number(product.reviewCount) > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, color: '#b45309' }}>
              <Star size={13} fill="#f59e0b" color="#f59e0b" />
              {Number(product.averageRating).toFixed(1)}
            </span>
          )}
        </div>

        <Link to={`/products/${product.id}`}>
          <h3 className="store-product-title">{product.name}</h3>
        </Link>

        <p className="store-product-desc">{product.description || 'Aucune description disponible.'}</p>

        <div className="store-product-footer">
          <span className="store-product-price">{formatPrice(product.price)}</span>
          <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{stock} en stock</span>
        </div>

        {showActions && (
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <Button
              variant="primary"
              size="sm"
              block
              disabled={stock === 0}
              onClick={() => onAddToCart?.(product)}
              icon={ShoppingCart}
            >
              {stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </Button>
            <Link
              to={`/products/${product.id}`}
              className="ef-btn ef-btn-secondary ef-btn-sm"
              title="Voir les détails"
              aria-label={`Voir ${product.name}`}
            >
              <Eye size={15} />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
