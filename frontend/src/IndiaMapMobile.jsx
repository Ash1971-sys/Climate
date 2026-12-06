import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature, mesh } from 'topojson-client';
import { CLIMATE_COLORS, LEGEND_LABELS, getDistrictClimateColor } from './climateConfig';
import { useTheme } from './useTheme';

const MAP_WIDTH = 400;
const MAP_HEIGHT = 330;

export default function IndiaMapMobile({ onDistrictClick, onDistrictHover, onDistrictsLoaded }) {
  const svgRef = useRef(null);
  const [climateTypes, setClimateTypes] = useState({});
  const [mapReady, setMapReady] = useState(false);
  const { isDark } = useTheme();

  const clickCbRef = useRef(onDistrictClick);
  const hoverCbRef = useRef(onDistrictHover);
  const loadedCbRef = useRef(onDistrictsLoaded);
  const climateRef = useRef(climateTypes);
  const darkRef = useRef(isDark);

  useEffect(() => {
    clickCbRef.current = onDistrictClick;
  }, [onDistrictClick]);

  useEffect(() => {
    hoverCbRef.current = onDistrictHover;
  }, [onDistrictHover]);

  useEffect(() => {
    loadedCbRef.current = onDistrictsLoaded;
  }, [onDistrictsLoaded]);

  useEffect(() => {
    climateRef.current = climateTypes;
  }, [climateTypes]);

  useEffect(() => {
    darkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_URL ?? '';
    fetch(`${baseUrl}/api/epw/climate-types`)
      .then((res) => res.json())
      .then(setClimateTypes)
      .catch(() => setClimateTypes({}));
  }, []);

  useEffect(() => {
    let cancelled = false;
    d3.json('/india.json').then((topology) => {
      if (cancelled || !svgRef.current) return;

      const india = feature(topology, topology.objects.districts);
      if (loadedCbRef.current) {
        const list = india.features
          .map((f) => ({
            district: (f.properties?.district || '').trim(),
            state: (f.properties?.st_nm || '').trim(),
          }))
          .filter((d) => d.district)
          .sort((a, b) => a.district.localeCompare(b.district));
        loadedCbRef.current(list);
      }

      const projection = d3.geoMercator().fitExtent(
        [[8, 8], [MAP_WIDTH - 8, MAP_HEIGHT - 8]],
        india
      );
      const path = d3.geoPath().projection(projection);

      const svg = d3
        .select(svgRef.current)
        .attr('viewBox', `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');

      svg.selectAll('*').remove();

      const getDistrictColor = (d) => getDistrictClimateColor(d, climateRef.current);

      svg
        .selectAll('path.district')
        .data(india.features)
        .join('path')
        .attr('class', 'district')
        .attr('d', path)
        .attr('fill', getDistrictColor)
        .attr('stroke', darkRef.current ? '#0F172A' : '#FFFFFF')
        .attr('stroke-width', 0.45)
        .style('cursor', 'pointer')
        .style('transition', 'fill 140ms ease')
        .on('mouseover', function (event, d) {
          d3.select(this).attr('fill', '#2DD4BF');
          if (hoverCbRef.current) hoverCbRef.current(d.properties.district, d.properties.st_nm);
        })
        .on('mouseout', function (event, d) {
          d3.select(this).attr('fill', getDistrictColor(d));
          if (hoverCbRef.current) hoverCbRef.current(null, null);
        })
        .on('click', function (event, d) {
          if (clickCbRef.current) clickCbRef.current(d.properties.district, d.properties.st_nm);
        });

      if (topology.objects.states) {
        const stateMesh = mesh(topology, topology.objects.states, (a, b) => a !== b);
        svg
          .append('path')
          .datum(stateMesh)
          .attr('class', 'state-mesh')
          .attr('d', path)
          .attr('fill', 'none')
          .attr('stroke', darkRef.current ? '#94A3B8' : '#0F172A')
          .attr('stroke-width', 1)
          .attr('stroke-opacity', 0.3)
          .attr('pointer-events', 'none');
      }

      if (topology.objects.districts) {
        const countryMesh = mesh(topology, topology.objects.districts, (a, b) => a === b);
        svg
          .append('path')
          .datum(countryMesh)
          .attr('class', 'country-mesh')
          .attr('d', path)
          .attr('fill', 'none')
          .attr('stroke', darkRef.current ? '#CBD5E1' : '#0F172A')
          .attr('stroke-width', 1.2)
          .attr('stroke-opacity', 0.42)
          .attr('pointer-events', 'none');
      }

      setMapReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg
      .selectAll('path.district')
      .attr('fill', (d) => getDistrictClimateColor(d, climateTypes))
      .attr('stroke', isDark ? '#0F172A' : '#FFFFFF');
    svg.selectAll('path.state-mesh').attr('stroke', isDark ? '#94A3B8' : '#0F172A');
    svg.selectAll('path.country-mesh').attr('stroke', isDark ? '#CBD5E1' : '#0F172A');
  }, [climateTypes, isDark, mapReady]);

  return (
    <div className="w-full flex flex-col items-center gap-gutter-sm">
      <div className="w-full flex items-center justify-center rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline p-2">
        <svg
          ref={svgRef}
          className="w-full max-w-[340px] max-h-[300px] h-auto block"
        />
      </div>

      <div className="w-full grid grid-cols-2 gap-x-3 gap-y-1.5 px-3 py-2 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline">
        <div className="col-span-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
          Climate Zones
        </div>
        {Object.entries(LEGEND_LABELS).map(([key, label]) => (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: CLIMATE_COLORS[key] }}
            />
            <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
