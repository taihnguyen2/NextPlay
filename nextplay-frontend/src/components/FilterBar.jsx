import { GENRES, PLATFORMS, MOODS, SORTS } from '../constants';
import { PAGE_SIZES } from '../hooks/usePageSize';

function FilterBar({ genre, platform, onGenreChange, onPlatformChange, search, onSearchChange, pageSize, onPageSizeChange, mood, onMoodChange, sort, onSortChange}) {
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

      {onMoodChange && (
      <select
        aria-label="Filter by mood"
        value={mood}
        onChange={(e) => onMoodChange(e.target.value)}
      >
        <option value="">Any mood</option>
        {MOODS.map((item) => (
          <option key={item.label} value={item.id}>{item.label}</option>
        ))}
      </select>
      )}

      {onSortChange && (
      <select
        aria-label="Sort"
        value={sort}
        onChange={(e) => onSortChange(e.target.value)}
      >
        {SORTS.map((item) => (
          <option key={item.id} value={item.id}>{item.label}</option>
        ))}
      </select>
      )}

      <select
        aria-label="Games per page"
        value={pageSize}
        onChange={(e) => onPageSizeChange(Number(e.target.value))}
      >
        {PAGE_SIZES.map((item) => (
          <option key={item} value={item}>Show {item}</option>
        ))}
      </select>

        {(genre || platform || search || mood) && (
            <button type="button" onClick={() => {
                onGenreChange("")
                onPlatformChange("")
                onSearchChange("")
                onMoodChange?.("")
            }}>
            Clear filters
            </button>
        )}
    </div>
  );
}

export default FilterBar;