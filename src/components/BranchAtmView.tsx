import React, { useState } from 'react';
import { Clock, MapPin, Navigation, Search } from 'lucide-react';
import { ST_GEORGE_LOCATIONS } from '../data/initialBankingData';

interface BranchAtmViewProps {
  onOpenCardlessCash?: () => void;
}

export function BranchAtmView({ onOpenCardlessCash }: BranchAtmViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'Branch & ATM' | '24hr Smart ATM'>('all');
  const [selectedId, setSelectedId] = useState(ST_GEORGE_LOCATIONS[0].id);

  const locations = ST_GEORGE_LOCATIONS.filter((loc) => {
    const matchesFilter = filter === 'all' || loc.type === filter;
    const matchesSearch =
      !query.trim() ||
      loc.name.toLowerCase().includes(query.toLowerCase()) ||
      loc.suburb.toLowerCase().includes(query.toLowerCase()) ||
      loc.address.toLowerCase().includes(query.toLowerCase()) ||
      loc.postcode.includes(query.trim());
    return matchesFilter && matchesSearch;
  });

  const activeLocation =
    locations.find((l) => l.id === selectedId) || locations[0] || ST_GEORGE_LOCATIONS[0];

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      <div className="shrink-0 p-4 border-b border-[#E5E7E5] bg-[#FAFAFA] space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C2B23]">Branch &amp; ATM Locator</h2>
          <p className="text-xs text-[#5A645F]">
            Find St.George branches, 24hr Smart ATMs, and Cardless Cash points
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#757D78] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search suburb, postcode, or street..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D4D8D4] rounded-[4px] focus:outline-none focus:border-[#68AA14]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {(['all', 'Branch & ATM', '24hr Smart ATM'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[3px] transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#0A3B23] text-white'
                  : 'bg-[#ECECEC] text-[#3B4640] hover:bg-[#E0E0E0]'
              }`}
            >
              {tab === 'all' ? 'All Locations' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Location Detail Strip */}
      {activeLocation && (
        <div className="shrink-0 p-4 bg-[#F5F9F0] border-b border-[#DCE6D0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#3B6B08]">
              {activeLocation.type} · {activeLocation.distanceKm} km away
            </div>
            <div className="text-sm font-bold text-[#1C2B23] mt-0.5">{activeLocation.name}</div>
            <div className="text-xs text-[#4A554F]">
              {activeLocation.address}, {activeLocation.suburb} {activeLocation.state}{' '}
              {activeLocation.postcode}
            </div>
            <div className="text-xs text-[#5A645F] mt-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{activeLocation.hours}</span>
            </div>
          </div>

          {onOpenCardlessCash && (
            <button
              type="button"
              onClick={onOpenCardlessCash}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D71518] hover:bg-[#B01013] rounded-[4px] cursor-pointer"
            >
              Get Cardless Cash
            </button>
          )}
        </div>
      )}

      {/* Locations List */}
      <div className="divide-y divide-[#ECECEC] flex-1 min-h-0 overflow-y-auto">
        {locations.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5A645F]">
            No St.George branches or ATMs matched "{query}".
          </div>
        ) : (
          locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => setSelectedId(loc.id)}
              className={`w-full text-left p-4 hover:bg-[#FAFAFA] transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                activeLocation?.id === loc.id ? 'bg-[#F9FBF7]' : 'bg-white'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#0A3B23]/10 text-[#0A3B23] flex items-center justify-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#1C2B23]">{loc.name}</div>
                  <div className="text-xs text-[#5A645F] mt-0.5">
                    {loc.address}, {loc.suburb} {loc.state} {loc.postcode}
                  </div>
                  <div className="text-[11px] text-[#3B6B08] mt-1">
                    {loc.features.join(' · ')}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-semibold text-[#1C2B23] tabular-nums inline-flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-[#68AA14]" />
                  <span>{loc.distanceKm} km</span>
                </div>
                <div className="text-[11px] text-[#3B6B08] mt-0.5">
                  {loc.openNow ? 'Open now' : 'Closed'}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
