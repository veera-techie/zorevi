import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import BookingModal from '../../../components/cards/BookingModal';
import PublicDesignerCard from '../../../components/cards/PublicDesignerCard';
import { SkeletonCard } from '../../../components/common/MotionPrimitives';
import { useApp } from '../../../context/AppContext';
import usePageMeta from '../../../hooks/usePageMeta';
import usePublicDesigners from '../../../hooks/usePublicDesigners';
<<<<<<< HEAD
import { discoveryCategories, designerStyleFilters, ensureUniqueStylistImages } from '../../../services/publicDiscoveryData';
=======
import { CITIES } from '../../../constants';
import { discoveryCategories } from '../../../services/publicDiscoveryData';
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
import './PublicDiscovery.css';

const categoryFor = (id) => discoveryCategories.find((category) => category.id === id) || discoveryCategories[0];

const STYLIST_FILTER_CHIPS = [
  { id: 'all', label: 'All Stylists' },
  { id: 'wedding', label: 'Wedding & Bridal' },
  { id: 'festive', label: 'Festive & Ethnic' },
  { id: 'corporate', label: 'Corporate & Formal' },
  { id: 'western', label: 'Western & Casual' },
  { id: 'family', label: 'Family & Couple' },
];

export default function PublicDesignerDirectory() {
  const [searchParams] = useSearchParams();
  const { selectedCity } = useApp();

  usePageMeta({
    title: 'Personal Stylists Near You',
    description: 'Browse verified personal fashion stylists near you. Search and filter by city, specialization, occasion, and rating.',
  });

  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [locationFilter, setLocationFilter] = useState(searchParams.get('city') || selectedCity || 'all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recommended');
  const [visibleCount, setVisibleCount] = useState(8);
  const [bookingDesigner, setBookingDesigner] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);

  const { designers, loading, error } = usePublicDesigners(locationFilter === 'all' ? '' : locationFilter);
  const selectedCategoryData = categoryFor(selectedCategory);

  const filteredDesigners = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return designers
      .filter((stylist) => !query || [
        stylist.name,
        stylist.title,
        stylist.city,
        stylist.bio,
        ...(stylist.specializations || []),
        ...(stylist.meetingLocations || []),
      ].some((value) => String(value || '').toLowerCase().includes(query)))
      .filter((stylist) => {
        if (selectedCategory === 'all') return true;
        const specs = (stylist.specializations || []).map((s) => s.toLowerCase()).join(' ');
        const title = (stylist.title || '').toLowerCase();
        if (selectedCategory === 'wedding') return specs.includes('wedding') || specs.includes('bridal') || specs.includes('groom');
        if (selectedCategory === 'festive') return specs.includes('festive') || specs.includes('ethnic') || specs.includes('traditional') || specs.includes('handloom');
        if (selectedCategory === 'corporate') return specs.includes('corporate') || specs.includes('formal') || specs.includes("men's");
        if (selectedCategory === 'western') return specs.includes('western') || specs.includes('casual') || specs.includes('street') || specs.includes('fusion');
        if (selectedCategory === 'family') return specs.includes('family') || specs.includes('couple');
        return !selectedCategoryData.terms.length
          || selectedCategoryData.terms.some((term) => specs.includes(term.toLowerCase()) || title.includes(term.toLowerCase()));
      })
      .filter((stylist) => {
        if (ratingFilter === '4.5') return stylist.rating >= 4.5 || stylist.reviewCount === 0;
        if (ratingFilter === '4.0') return stylist.rating >= 4.0 || stylist.reviewCount === 0;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount;
        if (sortBy === 'price-low') return (a.startingPrice || Infinity) - (b.startingPrice || Infinity);
        if (sortBy === 'price-high') return (b.startingPrice || 0) - (a.startingPrice || 0);
        if (sortBy === 'experience') return b.yearsExperience - a.yearsExperience;
        return (b.available ? 1 : 0) - (a.available ? 1 : 0) || a.name.localeCompare(b.name);
      });
  }, [designers, searchQuery, selectedCategory, selectedCategoryData, ratingFilter, sortBy]);

  const handleBook = (stylist) => {
    setBookingDesigner(stylist);
    setBookingOpen(true);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setLocationFilter('all');
    setRatingFilter('all');
    setSortBy('recommended');
    setVisibleCount(8);
  };

  return (
    <div className="discovery-page">
      <header className="discovery-page__header">
<<<<<<< HEAD
        <p className="discovery-eyebrow">Meet your next style partner</p>
        <h1>Explore personal stylists in {selectedCity}</h1>
        <p>Explore active personal stylist profiles, compare specialties, and book the right style partner for you.</p>
      </header>

      <section className="discovery-filters" aria-label="Personal stylist search and filters">
        <label className="discovery-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search personal stylists, styles or areas</span>
          <input
            type="search"
            placeholder="Search personal stylists, styles or areas"
=======
        <p className="discovery-eyebrow">Verified Personal Fashion Stylists</p>
        <h1>Personal Stylists {locationFilter === 'all' ? 'Across India' : `in ${locationFilter}`}</h1>
        <p>Find verified personal stylists who understand your style, occasion, and budget.</p>
      </header>

      <section className="discovery-filters discovery-filters--stylists" aria-label="Personal stylist search and filters">
        <label className="discovery-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search by stylist name, specialization, or occasion</span>
          <input
            type="search"
            placeholder="Search by stylist name, specialization, occasion..."
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            value={searchQuery}
            onChange={(event) => { setSearchQuery(event.target.value); setVisibleCount(8); }}
          />
        </label>

        <label className="discovery-sort">
<<<<<<< HEAD
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span className="sr-only">Sort personal stylists</span>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="recommended">Recommended</option>
            <option value="rating">Highest rated</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="experience">Most experience</option>
=======
          <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} aria-label="Filter by city">
            <option value="all">All Cities</option>
            {CITIES.map((city) => <option key={city} value={city}>{city}</option>)}
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          </select>
        </label>

        <label className="discovery-sort">
          <select value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)} aria-label="Filter by rating">
            <option value="all">All Ratings</option>
            <option value="4.5">4.5★ &amp; above</option>
            <option value="4.0">4.0★ &amp; above</option>
          </select>
        </label>

        <label className="discovery-sort">
          <SlidersHorizontal size={15} aria-hidden="true" />
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort personal stylists">
            <option value="recommended">Recommended</option>
            <option value="rating">Highest Rated</option>
            <option value="price-low">Lowest Price</option>
            <option value="price-high">Highest Price</option>
            <option value="experience">Most Experience</option>
          </select>
        </label>

        <button type="button" className="discovery-reset" onClick={clearFilters}>Clear filters</button>
      </section>

<<<<<<< HEAD
      <div className="discovery-chip-row" role="group" aria-label="Filter personal stylists by style">
        {designerStyleFilters.map((category) => (
=======
      <div className="discovery-chip-row" role="group" aria-label="Filter stylists by occasion or specialization">
        {STYLIST_FILTER_CHIPS.map((chip) => (
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          <button
            type="button"
            key={chip.id}
            className={`discovery-chip ${selectedCategory === chip.id ? 'is-active' : ''}`}
            aria-pressed={selectedCategory === chip.id}
            onClick={() => { setSelectedCategory(chip.id); setVisibleCount(8); }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="discovery-results-heading">
<<<<<<< HEAD
        <h2>{selectedCategory === 'all' ? `Personal Stylists in ${selectedCity}` : `${selectedCategoryData.label} personal stylists in ${selectedCity}`}</h2>
        <p aria-live="polite">{filteredDesigners.length} active profiles</p>
      </div>

      {loading && <p role="status">Loading personal stylist profiles…</p>}
=======
        <h2>{locationFilter === 'all' ? 'All Personal Stylists' : `Personal Stylists in ${locationFilter}`}</h2>
        <p aria-live="polite">{filteredDesigners.length} verified stylists</p>
      </div>

>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
      {error && <p role="alert">{error}</p>}

      {loading ? (
        <div className="public-designer-grid">
          {[0, 1, 2, 3].map((idx) => <SkeletonCard key={idx} height={420} />)}
        </div>
      ) : filteredDesigners.length ? (
        <>
          <div className="public-designer-grid">
<<<<<<< HEAD
            {ensureUniqueStylistImages(filteredDesigners.slice(0, visibleCount)).map((designer) => (
              <PublicDesignerCard key={designer.id} designer={designer} onBook={handleBook} />
=======
            {filteredDesigners.slice(0, visibleCount).map((stylist) => (
              <PublicDesignerCard key={stylist.id} designer={stylist} onBook={handleBook} />
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
            ))}
          </div>
          {filteredDesigners.length > visibleCount && (
            <div className="discovery-load-more">
<<<<<<< HEAD
              <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setVisibleCount((count) => count + 4)}>
=======
              <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={() => setVisibleCount((count) => count + 8)}>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
                Load more personal stylists
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="discovery-empty">
<<<<<<< HEAD
          <h2>No active personal stylists found</h2>
          <p>Try a different search or choose another city from the location selector.</p>
=======
          <h2>No personal stylists found</h2>
          <p>Try clearing your filters or selecting another city.</p>
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
          <button type="button" className="zorevi-btn zorevi-btn--outline" onClick={clearFilters}>Reset search</button>
        </div>
      )}

      {bookingOpen && (
        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          initialDesigner={bookingDesigner}
        />
      )}
    </div>
  );
}
