import React, { useState, useEffect, useRef, useId } from 'react';
import { Search, X } from 'lucide-react';
import { apiService } from '../services/api';

const FundSearchDropdown = ({ id, value, onChange, placeholder, excludeId = null, excludeIds = [] }) => {
  const listId = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const term = query.trim();

  useEffect(() => {
    if (!open || term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await apiService.searchFunds(term, 25);
        if (!cancelled) setMatches(result);
      } catch {
        if (!cancelled) setError('Search failed. Try a name or a six-digit scheme code.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, open]);

  const funds = matches.filter(fund =>
    fund.id !== excludeId && !excludeIds.includes(fund.schemeCode)
  );
  const activeId = funds[active] ? `${listId}-${active}` : undefined;
  useEffect(() => {
    if (!open || !activeId) return;
    const list = document.getElementById(listId);
    const item = document.getElementById(activeId);
    if (!list || !item) return;
    const panel = list.getBoundingClientRect();
    const option = item.getBoundingClientRect();
    if (option.top < panel.top) list.scrollTop -= panel.top - option.top;
    if (option.bottom > panel.bottom) list.scrollTop += option.bottom - panel.bottom;
  }, [activeId, listId, open]);

  function search(text) {
    setOpen(true);
    if (text.trim() !== term || !open) {
      setLoading(text.trim().length >= 2);
      setMatches([]);
      setActive(0);
      setError('');
    }
    setQuery(text);
  }

  function choose(fund) {
    setOpen(false);
    setQuery('');
    onChange(fund);
    if (window.matchMedia('(pointer: coarse)').matches) input.current.blur();
  }

  function handleKeys(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) search('');
      else setActive(i => Math.max(0, Math.min(funds.length - 1, i + (event.key === 'ArrowDown' ? 1 : -1))));
    } else if (open && event.key === 'Enter' && funds[active]) {
      event.preventDefault();
      choose(funds[active]);
    }
  }

  const status = loading ? 'Searching…' : error || (
    term.length < 2 ? 'Enter at least two characters.' :
      funds.length ? `${funds.length} matching fund${funds.length === 1 ? '' : 's'}` :
        'No matching funds. Try a different name or scheme code.'
  );

  return (
    <div className="relative fund-picker" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" aria-hidden="true" />
        <input
          id={id}
          ref={input}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? activeId : undefined}
          enterKeyHint="search"
          placeholder={placeholder}
          value={value ? value.name : query}
          onChange={e => {
            if (value) onChange(null);
            search(e.target.value);
          }}
          onFocus={e => {
            if (value) e.target.select();
            else search(query);
          }}
          onClick={() => { if (!open && !value) search(query); }}
          onKeyDown={handleKeys}
          className="w-full pl-10 pr-11 py-2 border border-gray-300 rounded-lg"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
        />
        {(value || query) && (
          <button
            aria-label={value ? 'Clear fund' : 'Clear search'}
            onMouseDown={e => e.preventDefault()}
            onClick={() => {
              if (value) onChange(null);
              input.current.focus();
              search('');
            }}
            className="absolute right-0 top-0 h-full w-11 grid place-items-center text-gray-600 rounded-lg hover:bg-gray-100"
            type="button"
          ><X size={18} /></button>
        )}
      </div>

      {open && (
        <div className="search-results absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
          <div role="status" className={`p-2 text-sm border-b bg-gray-50 rounded-t-lg ${error ? 'text-red-700' : 'text-gray-600'}`}>{status}</div>
          <div id={listId} role="listbox" aria-label="Matching funds" className="max-h-60 overflow-y-auto overscroll-contain">
            {funds.map((fund, index) => (
              <div
                role="option"
                aria-selected={index === active}
                id={`${listId}-${index}`}
                key={fund.id}
                onMouseDown={e => e.preventDefault()}
                onClick={() => choose(fund)}
                className={`p-3 cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-blue-50 ${active === index ? 'bg-blue-50' : ''}`}
              >
                <div className="font-medium text-gray-900 text-sm">{fund.name}</div>
                <div className="text-xs text-gray-600 mt-1">
                  Code {fund.schemeCode} · {fund.category}{fund.nav ? ` · NAV ₹${fund.nav}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {value && (
        <div className="mt-2 p-2 bg-blue-50 rounded-lg">
          <p className="text-sm font-medium text-blue-900">{value.name}</p>
          <p className="text-xs text-blue-700 mt-1">Code {value.schemeCode} · {value.category}</p>
        </div>
      )}
    </div>
  );
};

export default FundSearchDropdown;
