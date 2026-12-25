import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import './Storefront.css';

const StoreLayout = ({ children }) => {
  return (
    <div className="store-shell">
      <Navbar />
      <main className="store-main">{children || <Outlet />}</main>
      <Footer />
    </div>
  );
};

export default StoreLayout;
