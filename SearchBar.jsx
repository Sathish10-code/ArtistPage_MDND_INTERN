import React, { useState, useEffect, useRef } from "react";
import { IoSearch } from "react-icons/io5";
import { FaFilter } from "react-icons/fa";
import "./SearchBar.css";

const SearchBar = ({
  // Required props
  query,
  onQueryChange,
  onSearch,
  onToggleFilter,
  
  // Optional props with defaults
  placeholder = "Search by name",
  isMobile = false,
  showFilterButton = true, // Changed default to true
  loading = false,
  disabled = false,
  className = "",
  inputClassName = "",
  buttonClassName = "",
  filterButtonClassName = "",
  filterIconSize = null,
  searchIconSize = null,
  debounceDelay = 600,
  minSearchLength = 2,
  showEnterToSearch = false,
  showFilterInContainer = true, // New prop: show filter button inside the SearchBar container
}) => {
  const [localQuery, setLocalQuery] = useState(query);
  const debounceTimer = useRef(null);

  // Sync with external query prop
  useEffect(() => {
    setLocalQuery(query);
  }, [query]);

  // Handle input change with debouncing
  const handleInputChange = (value) => {
    setLocalQuery(value);
    
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      onQueryChange(value);
    }, debounceDelay);
  };

  // Handle search button click
  const handleSearchClick = () => {
    if (localQuery.trim().length >= minSearchLength) {
      onSearch(localQuery);
    }
  };

  // Handle Enter key press
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && localQuery.trim().length >= minSearchLength) {
      onSearch(localQuery);
      e.preventDefault();
    }
  };

  // Clear debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  const filterIconSizeValue = filterIconSize || (isMobile ? 25 : 21);
  const searchIconSizeValue = searchIconSize || (isMobile ? 24 : 26);

   return (
    <div className={`search-bar-container ${className} ${isMobile ? 'mobile' : 'desktop'}`}>
      {/* Only show filter button inside container if showFilterInContainer is true */}
      {isMobile && showFilterButton && showFilterInContainer && (
         <div className="mobile-filter-section">
          <button
            className={`mobile-filter-btn ${filterButtonClassName}`}
            onClick={onToggleFilter}
            aria-label="Open filters"
            type="button"
          >
            <FaFilter size={filterIconSizeValue} />
          </button>
          <span className="filter-slash">/</span>
        </div>
      )}

      {/* Search input and button container */}
      <div className="search-input-container">
        <input
          type="text"
          className={`search-input ${inputClassName} ${isMobile ? 'mobile' : ''}`}
          placeholder={placeholder}
          value={localQuery}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-label="Search input"
        />
        
        <button
          className={`search-btn ${buttonClassName} ${isMobile ? 'mobile' : ''}`}
          onClick={handleSearchClick}
          disabled={loading || disabled || localQuery.trim().length < minSearchLength}
          type="button"
          aria-label="Search"
        >
          <IoSearch size={searchIconSizeValue} color="#fff" />
        </button>
      </div>

      {/* Helper text */}
      {showEnterToSearch && localQuery.trim().length >= minSearchLength && (
        <div className="search-hint">
          Press Enter to search
        </div>
      )}
    </div>
  );
};

export default SearchBar;