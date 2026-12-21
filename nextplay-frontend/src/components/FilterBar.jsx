import { GENRES, PLATFORMS } from '../constants';

function FilterBar({ genre, platform, onGenreChange, onPlatformChange, search, onSearchChange }) {
  return (
    <div className="filter-bar">
      <input
        type="search"
        placeholder="Search games"
        aria-label="Search games by title"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <select
        aria-label="Filter by genre"
        value={genre}
        onChange={(e) => onGenreChange(e.target.value)}
      >
        <option value="">All genres</option>
        {GENRES.map((item) => (
            <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <select
      aria-label="Filter by platform"
      value={platform}
      onChange={(e) => onPlatformChange(e.target.value)}
      >
        <option value="">All platforms</option>
        {PLATFORMS.map((item) => (
            <option key={item} value={item}>{item}</option>
        ))}
      </select>

        {(genre || platform || search) && (
            <button type="button" onClick={() => {
                onGenreChange("")
                onPlatformChange("")
                onSearchChange("")
            }}>
            Clear filters
            </button>
        )}
    </div>
  );
}

export default FilterBar;