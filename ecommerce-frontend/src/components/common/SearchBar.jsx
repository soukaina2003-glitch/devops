import { Search } from 'lucide-react';

const SearchBar = ({ value, onChange, placeholder = 'Rechercher...', className = '', style }) => {
  return (
    <div className={`ef-search ${className}`} style={style}>
      <Search size={16} className="ef-search-icon" />
      <input
        type="search"
        className="ef-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
};

export default SearchBar;
