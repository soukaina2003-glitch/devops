import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';

const Footer = () => {
  const { settings } = useSettings();

  return (
    <footer className="store-footer">
      <div className="store-footer-inner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#ffffff', fontWeight: 700, fontSize: 17 }}>
            <div className="store-brand-mark">
              <Layers size={18} />
            </div>
            <span>{settings.storeName || 'EcomFlow'}</span>
          </div>
          <p style={{ marginTop: 12, fontSize: 13.5, lineHeight: 1.6, maxWidth: 340, color: '#94a3b8' }}>
            {settings.storeDescription || 'Plateforme E-Commerce & Gestion de Stock professionnelle.'}
          </p>
          {settings.storeEmail && (
            <p style={{ marginTop: 10, fontSize: 13, color: '#cbd5e1' }}>
              Contact : <a href={`mailto:${settings.storeEmail}`} style={{ color: '#60a5fa' }}>{settings.storeEmail}</a>
            </p>
          )}
        </div>

        <div>
          <h4>Boutique</h4>
          <Link to="/" className="store-footer-link">Accueil</Link>
          <Link to="/shop" className="store-footer-link">Catalogue produits</Link>
          <Link to="/cart" className="store-footer-link">Mon panier</Link>
          <Link to="/checkout" className="store-footer-link">Commander</Link>
        </div>

        <div>
          <h4>Espace client</h4>
          <Link to="/my-orders" className="store-footer-link">Mes commandes</Link>
          <Link to="/account" className="store-footer-link">Mon compte</Link>
          <Link to="/account?tab=wishlist" className="store-footer-link">Liste de souhaits</Link>
        </div>

        <div>
          <h4>Administration</h4>
          <Link to="/admin" className="store-footer-link">Tableau de bord</Link>
          <Link to="/admin/products" className="store-footer-link">Gestion des produits</Link>
          <Link to="/admin/inventory" className="store-footer-link">Gestion des stocks</Link>
        </div>
      </div>

      <div className="store-footer-bottom">
        <span>© {new Date().getFullYear()} {settings.storeName || 'EcomFlow'}. Tous droits réservés.</span>
        <span>Devise : {settings.currency || 'MAD'}</span>
      </div>
    </footer>
  );
};

export default Footer;
