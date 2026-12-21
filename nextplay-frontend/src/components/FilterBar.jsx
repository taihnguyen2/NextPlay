import { GENRES, PLATFORMS } from '../constants';

function FilterBar({ genre, platform, onGenreChange, onPlatformChange }) {
  return (
    <div className="filter-bar">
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

        {(genre || platform) && (
            <button type="button" onClick={() => {
                onGenreChange("")
                onPlatformChange("")
            }}>
            Clear filters
            </button>
        )}
    </div>
  );
}

export default FilterBar;