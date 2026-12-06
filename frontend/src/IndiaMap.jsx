import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import {
  CLIMATE_COLORS,
  FEATURED_PINS,
  LEGEND_LABELS,
  getDistrictClimateColor,
  getStateDominantColor,
  slugifyState,
} from './climateConfig';
import { useTheme } from './useTheme';
import { runWorkerTask } from './workers/climateClient';
import Icon from './components/Icon';

const MAP_WIDTH = 560;
const MAP_HEIGHT = 420;

export default function IndiaMap({ onDistrictClick, onDistrictHover, onDistrictsLoaded }) {
  const containerRef = useRef(null);
  const stateCacheRef = useRef(new Map());
  const { isDark } = useTheme();

  const [climateTypes, setClimateTypes] = useState({});
  const [statesGeo, setStatesGeo] = useState(null);
  const [activeState, setActiveState] = useState(null);
  const [districtsGeo, setDistrictsGeo] = useState(null);
  const [loadingState, setLoadingState] = useState(false);
  const [hoveredKey, setHoveredKey] = useState(null);
  const [tooltip, setTooltip] = useState({ visible: false, text: '', x: 0, y: 0 });

  // Load climate zone mapping + lightweight state boundaries + search index
  useEffect(() => {
    let cancelled = false;
    const baseUrl = import.meta.env.VITE_API_URL ?? '';

    fetch(`${baseUrl}/api/epw/climate-types`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setClimateTypes(data || {});
      })
      .catch(() => {
        if (!cancelled) setClimateTypes({});
      });

    fetch('/india-states.topo.json')
      .then((res) => res.json())
      .then((topology) =>
        runWorkerTask('PARSE_TOPO', {
          topology,
          objectName: 'states',
          includeStateMesh: false,
          includeCountryMesh: false,
        })
      )
      .then((res) => {
        if (!cancelled) setStatesGeo(res.geo);
      })
      .catch(() => {});

    if (onDistrictsLoaded) {
      fetch('/districts-index.json')
        .then((res) => res.json())
        .then((list) => {
          if (!cancelled && Array.isArray(list)) {
            onDistrictsLoaded(list.map((item) => ({ district: item.d, state: item.s, slug: item.slug })));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [onDistrictsLoaded]);

  // Compute projection & SVG paths cleanly for either All-India States or drilled-in State Districts
  const { pathGen, projection, featuresToRender } = useMemo(() => {
    const activeGeo = activeState && districtsGeo ? districtsGeo : statesGeo;
    if (!activeGeo) {
      return { pathGen: null, projection: null, featuresToRender: [] };
    }
    const proj = geoMercator().fitExtent([[14, 14], [MAP_WIDTH - 14, MAP_HEIGHT - 14]], activeGeo);
    const pg = geoPath().projection(proj);
    return { pathGen: pg, projection: proj, featuresToRender: activeGeo.features || [] };
  }, [activeState, districtsGeo, statesGeo]);

  const loadStateDistricts = async (stateName) => {
    const slug = slugifyState(stateName);
    if (!slug) return;
    setActiveState(stateName);
    if (stateCacheRef.current.has(slug)) {
      setDistrictsGeo(stateCacheRef.current.get(slug));
      return;
    }
    setLoadingState(true);
    try {
      const res = await fetch(`/states/${slug}.topo.json`);
      if (!res.ok) throw new Error('State TopoJSON missing');
      const topology = await res.json();
      const parsed = await runWorkerTask('PARSE_TOPO', {
        topology,
        objectName: 'districts',
        includeStateMesh: false,
        includeCountryMesh: false,
      });
      stateCacheRef.current.set(slug, parsed.geo);
      setDistrictsGeo(parsed.geo);
    } catch {
      setDistrictsGeo(null);
    } finally {
      setLoadingState(false);
    }
  };

  const updateTooltipPos = (event, text) => {
    const host = containerRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    setTooltip({
      visible: true,
      text,
      x: Math.min(Math.max(10, px + 14), Math.max(20, host.clientWidth - 210)),
      y: Math.max(8, py - 38),
    });
  };

  const isDistrictView = Boolean(activeState && districtsGeo);

  return (
    <div ref={containerRef} className="relative w-full flex flex-col items-center gap-gutter-md">
      {/* Map Viewport with fixed aspect-ratio for zero CLS */}
      <div className="relative w-full aspect-[4/3] max-h-[380px] flex items-center justify-center rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline p-2 overflow-hidden">
        {isDistrictView && (
          <button
            type="button"
            onClick={() => {
              setActiveState(null);
              setDistrictsGeo(null);
              setHoveredKey(null);
              setTooltip((t) => ({ ...t, visible: false }));
            }}
            className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-sm shadow-sm cursor-pointer hover:bg-light-primary-container dark:hover:bg-dark-primary-container"
          >
            <Icon name="arrow_back" className="w-3.5 h-3.5" />
            <span>All States · {activeState}</span>
          </button>
        )}

        {loadingState && (
          <div className="absolute top-2.5 right-2.5 z-10 px-2.5 py-1 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline font-mono text-mono-sm text-light-primary dark:text-dark-primary">
            Loading districts...
          </div>
        )}

        {!pathGen ? (
          <div className="w-full h-full rounded-md skeleton-shimmer" aria-label="Loading India climate map" />
        ) : (
          <svg
            viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block select-none"
            role="img"
            aria-label={isDistrictView ? `District map of ${activeState}` : 'Interactive climate map of India'}
          >
            <g>
              {featuresToRender.map((feat, idx) => {
                const props = feat.properties || {};
                const dPath = pathGen(feat);
                if (!dPath) return null;

                const stName = (props.st_nm || '').trim();
                const distName = (props.district || '').trim();
                const key = isDistrictView ? `${distName}|${stName}|${idx}` : `${stName}|${idx}`;
                const isHovered = hoveredKey === key;

                const baseFill = isDistrictView
                  ? getDistrictClimateColor(feat, climateTypes)
                  : getStateDominantColor(stName, climateTypes);

                return (
                  <path
                    key={key}
                    d={dPath}
                    fill={isHovered ? '#2DD4BF' : baseFill}
                    stroke={isHovered ? (isDark ? '#F8FAFC' : '#0F172A') : isDark ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={isHovered ? 1.4 : isDistrictView ? 0.55 : 0.9}
                    style={{ cursor: 'pointer', transition: 'fill 140ms ease' }}
                    onMouseEnter={(e) => {
                      setHoveredKey(key);
                      const label = isDistrictView ? `${distName} · ${stName}` : `${stName} (click to drill down)`;
                      updateTooltipPos(e, label);
                      if (isDistrictView && onDistrictHover) {
                        onDistrictHover(distName, stName);
                      }
                    }}
                    onMouseMove={(e) => {
                      const label = isDistrictView ? `${distName} · ${stName}` : `${stName} (click to drill down)`;
                      updateTooltipPos(e, label);
                    }}
                    onMouseLeave={() => {
                      setHoveredKey(null);
                      setTooltip((t) => ({ ...t, visible: false }));
                      if (isDistrictView && onDistrictHover) {
                        onDistrictHover(null, null);
                      }
                    }}
                    onClick={() => {
                      if (isDistrictView) {
                        if (onDistrictClick) onDistrictClick(distName, stName);
                      } else if (stName) {
                        loadStateDistricts(stName);
                      }
                    }}
                  />
                );
              })}
            </g>

            {/* Interactive City Pins on All-India View */}
            {!isDistrictView &&
              projection &&
              FEATURED_PINS.map((pin) => {
                const coords = projection([pin.lon, pin.lat]);
                if (!coords) return null;
                const [cx, cy] = coords;
                return (
                  <g
                    key={pin.district}
                    transform={`translate(${cx}, ${cy})`}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={(e) => {
                      updateTooltipPos(e, `${pin.district}, ${pin.state} · Click for 2D/3D Studio`);
                      if (onDistrictHover) onDistrictHover(pin.district, pin.state);
                    }}
                    onMouseMove={(e) => updateTooltipPos(e, `${pin.district}, ${pin.state} · Click for 2D/3D Studio`)}
                    onMouseLeave={() => {
                      setTooltip((t) => ({ ...t, visible: false }));
                      if (onDistrictHover) onDistrictHover(null, null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onDistrictClick) onDistrictClick(pin.district, pin.state);
                    }}
                  >
                    <circle r={7} fill={pin.color} opacity={0.28} />
                    <circle
                      r={4.2}
                      fill={pin.color}
                      stroke={isDark ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={1.4}
                    />
                  </g>
                );
              })}
          </svg>
        )}

        {tooltip.visible && (
          <div
            className="glass-tooltip absolute pointer-events-none rounded-md border border-light-outline dark:border-dark-outline px-3 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface z-20 whitespace-nowrap"
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            {tooltip.text}
          </div>
        )}
      </div>

      {/* Climate Legend Bar */}
      <div className="w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-3 py-2 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline">
        <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
          Climate Zones:
        </span>
        {Object.entries(LEGEND_LABELS).map(([key, label]) => (
          <div key={key} className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: CLIMATE_COLORS[key] }} />
            <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
