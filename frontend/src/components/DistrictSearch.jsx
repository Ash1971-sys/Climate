import { useId, useMemo, useState } from 'react';
import Icon from './Icon';

export default function DistrictSearch({ districts, onSelect }) {
  const resultsId = useId();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const matches = districts.filter(({ district, state }) =>
      `${district} ${state}`.toLowerCase().includes(term),
    );
    const exact = matches.findIndex(({ district }) => district.toLowerCase() === term);
    if (exact > 0) matches.unshift(...matches.splice(exact, 1));
    return matches.slice(0, 6);
  }, [districts, query]);

  const expanded = isOpen && results.length > 0;
  const select = ({ district, state }) => {
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    onSelect(district, state);
  };

  return (
    <div className="relative w-full sm:w-72">
      <Icon name="search" className="absolute top-1/2 left-3 w-4 h-4 -translate-y-1/2 pointer-events-none text-light-on-surface-variant dark:text-dark-on-surface-variant" />
      <input
        type="text"
        role="combobox"
        autoComplete="off"
        aria-label="Search districts"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? resultsId : undefined}
        aria-activedescendant={expanded && activeIndex >= 0 ? `${resultsId}-${activeIndex}` : undefined}
        value={query}
        onFocus={() => setIsOpen(true)}
        onBlur={() => { setIsOpen(false); setActiveIndex(-1); }}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(-1);
          setIsOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setIsOpen(false);
            setActiveIndex(-1);
          } else if (results.length && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => event.key === 'ArrowDown'
              ? (index + 1) % results.length
              : (index > 0 ? index - 1 : results.length - 1));
          } else if (event.key === 'Enter' && expanded) {
            event.preventDefault();
            select(results[Math.max(0, activeIndex)]);
          }
        }}
        placeholder="Search districts or states"
        className="w-full min-h-11 pl-9 pr-3 rounded-xl bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface text-body-md focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
      />
      {isOpen && query.trim() && (
        <div className="absolute inset-x-0 top-full mt-2 rounded-xl border border-light-outline dark:border-dark-outline bg-light-surface dark:bg-dark-surface shadow-lg z-30 overflow-hidden">
          {expanded ? (
            <ul id={resultsId} role="listbox" aria-label="Matching districts">
              {results.map((item, index) => (
                <li
                  key={`${item.district}-${item.state}`}
                  id={`${resultsId}-${index}`}
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(item)}
                  className="flex flex-wrap items-baseline justify-between gap-x-2 px-3 py-2.5 cursor-pointer text-body-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container aria-selected:bg-light-primary-container dark:aria-selected:bg-dark-primary-container"
                >
                  <span className="font-semibold">{item.district}</span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{item.state}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="px-3 py-2.5 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {districts.length ? 'No matching districts.' : 'District search is loading.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
