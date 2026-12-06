import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature, mesh } from 'topojson-client';

const CLIMATE_COLORS = {
  'Hot_dry': '#ef4444',
  'Hot_humid': '#991b1b',
  'Composite_1': '#facc15',
  'Composite_2': '#f97316',
  'Temperate': '#06b6d4',
  'Cold': '#1d4ed8',
  '': '#e2e8f0',
};

const LEGEND_LABELS = {
  'Hot_dry': 'Hot-dry',
  'Hot_humid': 'Hot-humid',
  'Composite_1': 'Composite-dry',
  'Composite_2': 'Composite-humid',
  'Temperate': 'Temperate',
  'Cold': 'Cold',
};

const MAP_WIDTH = 620;
const MAP_HEIGHT = 460;

export default function IndiaMap({ onDistrictClick, onDistrictHover }) {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [climateTypes, setClimateTypes] = useState({});
  const [mapReady, setMapReady] = useState(false);

  // Keep latest callbacks in refs so D3 listeners never force a full SVG rebuild
  const clickCbRef = useRef(onDistrictClick);
  const hoverCbRef = useRef(onDistrictHover);
  const climateRef = useRef(climateTypes);

  useEffect(() => {
    clickCbRef.current = onDistrictClick;
  }, [onDistrictClick]);

  useEffect(() => {
    hoverCbRef.current = onDistrictHover;
  }, [onDistrictHover]);

  useEffect(() => {
    climateRef.current = climateTypes;
  }, [climateTypes]);

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_API_URL ?? '';
    fetch(`${baseUrl}/api/epw/climate-types`)
      .then((res) => res.json())
      .then(setClimateTypes)
      .catch(() => setClimateTypes({}));
  }, []);

  // Build the SVG map once on mount
  useEffect(() => {
    let cancelled = false;
    d3.json('/india.json').then((topology) => {
      if (cancelled || !svgRef.current) return;

      const india = feature(topology, topology.objects.districts);
      const projection = d3.geoMercator().fitExtent(
        [[10, 10], [MAP_WIDTH - 10, MAP_HEIGHT - 10]],
        india
      );
      const path = d3.geoPath().projection(projection);

      const svg = d3
        .select(svgRef.current)
        .attr('viewBox', `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`)
        .attr('preserveAspectRatio', 'xMidYMid meet');

      svg.selectAll('*').remove();

      const getDistrictColor = (d) => {
        const district = (d.properties.district || '').trim().toLowerCase();
        const state = (d.properties.st_nm || '').trim().toLowerCase();
        const climate = climateRef.current[`${district}|${state}`] || '';
        return CLIMATE_COLORS[climate] || '#e2e8f0';
      };

      const positionTooltip = (event) => {
        const host = containerRef.current;
        if (!host) return;
        const [px, py] = d3.pointer(event, host);
        const tooltipEl = document.getElementById('tooltip');
        if (!tooltipEl) return;
        const maxLeft = Math.max(12, host.clientWidth - 190);
        tooltipEl.style.left = `${Math.min(px + 14, maxLeft)}px`;
        tooltipEl.style.top = `${Math.max(8, py - 34)}px`;
      };

      svg
        .selectAll('path.district')
        .data(india.features)
        .join('path')
        .attr('class', 'district')
        .attr('d', path)
        .attr('fill', getDistrictColor)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 0.45)
        .style('cursor', 'pointer')
        .style('transition', 'fill 0.14s ease, stroke-width 0.14s ease')
        .on('mouseover', function (event, d) {
          d3.select(this)
            .attr('fill', '#fbbf24')
            .attr('stroke', '#0f172a')
            .attr('stroke-width', 1.1)
            .raise();

          const tooltipEl = document.getElementById('tooltip');
          if (tooltipEl) {
            tooltipEl.style.display = 'block';
            tooltipEl.textContent = `${d.properties.district}${d.properties.st_nm ? `, ${d.properties.st_nm}` : ''}`;
            positionTooltip(event);
          }

          if (hoverCbRef.current) {
            hoverCbRef.current(d.properties.district, d.properties.st_nm);
          }
        })
        .on('mousemove', function (event) {
          positionTooltip(event);
        })
        .on('mouseout', function (event, d) {
          d3.select(this)
            .attr('fill', getDistrictColor(d))
            .attr('stroke', '#ffffff')
            .attr('stroke-width', 0.45);

          const tooltipEl = document.getElementById('tooltip');
          if (tooltipEl) {
            tooltipEl.style.display = 'none';
          }
          if (hoverCbRef.current) {
            hoverCbRef.current(null, null);
          }
        })
        .on('click', function (event, d) {
          if (clickCbRef.current) {
            clickCbRef.current(d.properties.district, d.properties.st_nm);
          }
        });

      if (topology.objects.states) {
        const stateMesh = mesh(topology, topology.objects.states, (a, b) => a !== b);
        svg
          .append('path')
          .datum(stateMesh)
          .attr('class', 'state-mesh')
          .attr('d', path)
          .attr('fill', 'none')
          .attr('stroke', '#0f172a')
          .attr('stroke-width', 1.1)
          .attr('stroke-opacity', 0.28)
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
          .attr('stroke', '#0f172a')
          .attr('stroke-width', 1.3)
          .attr('stroke-opacity', 0.4)
          .attr('pointer-events', 'none');
      }

      setMapReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Update district fills smoothly whenever climateTypes loads
  useEffect(() => {
    if (!mapReady || !svgRef.current) return;
    d3.select(svgRef.current)
      .selectAll('path.district')
      .attr('fill', (d) => {
        const district = (d.properties.district || '').trim().toLowerCase();
        const state = (d.properties.st_nm || '').trim().toLowerCase();
        const climate = climateTypes[`${district}|${state}`] || '';
        return CLIMATE_COLORS[climate] || '#e2e8f0';
      });
  }, [climateTypes, mapReady]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg
        ref={svgRef}
        style={{
          width: '100%',
          maxWidth: 540,
          maxHeight: 430,
          height: 'auto',
          display: 'block',
        }}
      />

      <div
        className="climate-legend"
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          background: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(6px)',
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: '8px 12px',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
          fontSize: 12,
          zIndex: 5,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
          Climate Zones
        </div>
        {Object.entries(LEGEND_LABELS).map(([key, label]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
            <span
              style={{
                display: 'inline-block',
                width: 12,
                height: 12,
                background: CLIMATE_COLORS[key],
                border: '1px solid rgba(15,23,42,0.18)',
                borderRadius: 3,
                marginRight: 7,
                flexShrink: 0,
              }}
            />
            <span style={{ color: '#334155', fontSize: 11.5 }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
