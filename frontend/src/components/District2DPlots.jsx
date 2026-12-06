import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LineChart, BarChart, RadarChart, HeatmapChart, ScatterChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  RadarComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { useTheme } from '../useTheme';

echarts.use([
  LineChart,
  BarChart,
  RadarChart,
  HeatmapChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  RadarComponent,
  CanvasRenderer,
]);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function District2DPlots({ telemetry }) {
  const { isDark } = useTheme();
  const ribbonRef = useRef(null);
  const roseRef = useRef(null);
  const heatmapRef = useRef(null);
  const anomalyRef = useRef(null);

  useEffect(() => {
    if (!telemetry) return undefined;
    const instances = [];

    const textColor = isDark ? '#CBD5E1' : '#334155';
    const mutedColor = isDark ? '#94A3B8' : '#64748B';
    const gridBorder = isDark ? '#1E293B' : '#E2E8F0';
    const tooltipBg = isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)';

    // 1. Multi-Year Climate Ribbon (Spline Area + Confidence Band)
    if (ribbonRef.current) {
      const c1 = echarts.init(ribbonRef.current, null, { renderer: 'canvas' });
      instances.push(c1);
      const r = telemetry.climateRibbon;
      c1.setOption({
        animationDuration: 180,
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'axis',
          backgroundColor: tooltipBg,
          borderColor: gridBorder,
          textStyle: { color: textColor, fontSize: 12 },
        },
        legend: {
          top: 0,
          textStyle: { color: mutedColor, fontSize: 11 },
          data: ['Mean Temp (°C)', 'Min–Max Band', 'Smoothed Trend', 'Precip (mm)'],
        },
        grid: { left: 48, right: 52, top: 42, bottom: 42 },
        xAxis: {
          type: 'category',
          name: 'Month',
          nameLocation: 'middle',
          nameGap: 25,
          nameTextStyle: { color: mutedColor, fontSize: 11 },
          data: r.map((m) => m.month),
          axisLabel: { color: mutedColor, fontSize: 11 },
          axisLine: { lineStyle: { color: gridBorder } },
        },
        yAxis: [
          {
            type: 'value',
            name: 'Temp (°C)',
            nameTextStyle: { color: mutedColor, fontSize: 11 },
            axisLabel: { color: mutedColor, fontSize: 11 },
            splitLine: { lineStyle: { color: gridBorder, type: 'dashed' } },
          },
          {
            type: 'value',
            name: 'Precip (mm)',
            nameTextStyle: { color: mutedColor, fontSize: 11 },
            axisLabel: { color: mutedColor, fontSize: 11 },
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: 'Min Base',
            type: 'line',
            data: r.map((m) => m.dbtMin),
            lineStyle: { opacity: 0 },
            symbol: 'none',
            stack: 'confBand',
            silent: true,
            tooltip: { show: false },
          },
          {
            name: 'Min–Max Band',
            type: 'line',
            data: r.map((m) => m.dbtBand),
            lineStyle: { opacity: 0 },
            areaStyle: { color: isDark ? 'rgba(245, 158, 11, 0.18)' : 'rgba(217, 119, 6, 0.16)' },
            itemStyle: { color: isDark ? '#F59E0B' : '#D97706' },
            symbol: 'none',
            stack: 'confBand',
            tooltip: { show: false },
          },
          {
            name: 'Precip (mm)',
            type: 'bar',
            yAxisIndex: 1,
            barWidth: '42%',
            itemStyle: {
              color: isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(2, 132, 199, 0.35)',
              borderRadius: [4, 4, 0, 0],
            },
            data: r.map((m) => m.precipMm),
          },
          {
            name: 'Mean Temp (°C)',
            type: 'line',
            smooth: true,
            symbolSize: 6,
            lineStyle: { width: 2.5, color: isDark ? '#F59E0B' : '#D97706' },
            itemStyle: { color: isDark ? '#F59E0B' : '#D97706' },
            data: r.map((m) => m.dbtMean),
          },
          {
            name: 'Smoothed Trend',
            type: 'line',
            smooth: true,
            symbol: 'none',
            lineStyle: { width: 1.8, type: 'dashed', color: isDark ? '#2DD4BF' : '#0D9488' },
            itemStyle: { color: isDark ? '#2DD4BF' : '#0D9488' },
            data: r.map((m) => m.dbtSmooth),
          },
        ],
      });
    }

    // 2. Seasonal Wind & AQI Rose (Polar Radar Chart)
    if (roseRef.current) {
      const c2 = echarts.init(roseRef.current, null, { renderer: 'canvas' });
      instances.push(c2);
      const w = telemetry.windRose;
      const maxWindCap = Math.max(6, Math.ceil(Math.max(...w.map((d) => d.maxWind))));
      c2.setOption({
        animationDuration: 180,
        backgroundColor: 'transparent',
        tooltip: {
          backgroundColor: tooltipBg,
          borderColor: gridBorder,
          textStyle: { color: textColor, fontSize: 12 },
        },
        legend: {
          bottom: 0,
          textStyle: { color: mutedColor, fontSize: 11 },
          data: ['Avg Wind (×2.5 m/s)', 'Frequency (%)', 'AQI Index (/10)'],
        },
        radar: {
          radius: '60%',
          center: ['50%', '45%'],
          indicator: w.map((d) => ({ name: d.dir, max: Math.max(maxWindCap, 25) })),
          axisName: { color: textColor, fontSize: 11, fontWeight: 600 },
          axisLabel: { show: true, color: mutedColor, fontSize: 9, showMinLabel: false },
          splitLine: { lineStyle: { color: gridBorder } },
          splitArea: { areaStyle: { color: ['transparent'] } },
          axisLine: { lineStyle: { color: gridBorder } },
        },
        series: [
          {
            type: 'radar',
            data: [
              {
                name: 'Avg Wind (×2.5 m/s)',
                value: w.map((d) => Number((d.avgWind * 2.5).toFixed(1))),
                areaStyle: { color: 'rgba(13, 148, 136, 0.25)' },
                lineStyle: { color: isDark ? '#2DD4BF' : '#0D9488', width: 2 },
                itemStyle: { color: isDark ? '#2DD4BF' : '#0D9488' },
              },
              {
                name: 'Frequency (%)',
                value: w.map((d) => d.freqPct),
                areaStyle: { color: 'rgba(2, 132, 199, 0.18)' },
                lineStyle: { color: isDark ? '#38BDF8' : '#0284C7', width: 2 },
                itemStyle: { color: isDark ? '#38BDF8' : '#0284C7' },
              },
              {
                name: 'AQI Index (/10)',
                value: w.map((d) => Number((d.aqiIndex / 10).toFixed(1))),
                areaStyle: { color: 'rgba(225, 29, 72, 0.14)' },
                lineStyle: { color: isDark ? '#FB7185' : '#E11D48', width: 1.8, type: 'dashed' },
                itemStyle: { color: isDark ? '#FB7185' : '#E11D48' },
              },
            ],
          },
        ],
      });
    }

    // 3. Diurnal Thermal Heatmap (24h x 12-Month Matrix)
    if (heatmapRef.current) {
      const c3 = echarts.init(heatmapRef.current, null, { renderer: 'canvas' });
      instances.push(c3);
      const hm = telemetry.heatmap;
      c3.setOption({
        animation: false,
        backgroundColor: 'transparent',
        tooltip: {
          position: 'top',
          backgroundColor: tooltipBg,
          borderColor: gridBorder,
          textStyle: { color: textColor, fontSize: 12 },
          formatter: (p) => `${MONTHS[p.value[0]]} · ${String(p.value[1]).padStart(2, '0')}:00<br/><b>${p.value[2]}°C</b>`,
        },
        grid: { left: 56, right: 20, top: 20, bottom: 72 },
        xAxis: {
          type: 'category',
          name: 'Month',
          nameLocation: 'middle',
          nameGap: 24,
          nameTextStyle: { color: mutedColor, fontSize: 11 },
          data: MONTHS,
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitArea: { show: true },
        },
        yAxis: {
          type: 'category',
          name: 'Hour',
          nameTextStyle: { color: mutedColor, fontSize: 11 },
          data: Array.from({ length: 24 }, (_, i) => `${i}h`),
          axisLabel: { color: mutedColor, fontSize: 10, interval: 3 },
        },
        visualMap: {
          min: hm.min,
          max: hm.max,
          calculable: false,
          orient: 'horizontal',
          left: 'center',
          bottom: 0,
          itemWidth: 12,
          itemHeight: 140,
          text: [`${hm.max}°C (Peak)`, `${hm.min}°C (Cool)`],
          textStyle: { color: mutedColor, fontSize: 10 },
          inRange: {
            color: ['#0284C7', '#0D9488', '#F59E0B', '#E11D48'],
          },
        },
        series: [
          {
            name: 'Hourly Temp (°C)',
            type: 'heatmap',
            data: hm.data,
            emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(0,0,0,0.35)' } },
          },
        ],
      });
    }

    // 4. Anomaly Scatter & Regression Plot
    if (anomalyRef.current) {
      const c4 = echarts.init(anomalyRef.current, null, { renderer: 'canvas' });
      instances.push(c4);
      const an = telemetry.anomaly;
      const fitLabel = `Linear Fit (slope ${an.slope})`;
      c4.setOption({
        animation: false,
        backgroundColor: 'transparent',
        tooltip: {
          backgroundColor: tooltipBg,
          borderColor: gridBorder,
          textStyle: { color: textColor, fontSize: 12 },
          formatter: (p) =>
            Array.isArray(p.value) && p.value.length >= 3
              ? `${p.value[2]}<br/>RH Δ: <b>${p.value[0]}%</b><br/>Temp Δ: <b>${p.value[1]}°C</b>`
              : fitLabel,
        },
        legend: {
          top: 0,
          textStyle: { color: mutedColor, fontSize: 11 },
          data: ['Daily Anomaly', fitLabel],
        },
        grid: { left: 50, right: 20, top: 38, bottom: 42 },
        xAxis: {
          type: 'value',
          name: 'RH Departure (%)',
          nameLocation: 'middle',
          nameGap: 25,
          nameTextStyle: { color: mutedColor, fontSize: 11 },
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: gridBorder, type: 'dashed' } },
        },
        yAxis: {
          type: 'value',
          name: 'Temp Δ (°C)',
          nameTextStyle: { color: mutedColor, fontSize: 11 },
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: gridBorder, type: 'dashed' } },
        },
        series: [
          {
            name: 'Daily Anomaly',
            type: 'scatter',
            symbolSize: 7,
            itemStyle: {
              color: isDark ? 'rgba(45, 212, 191, 0.72)' : 'rgba(13, 148, 136, 0.65)',
            },
            data: an.points,
          },
          {
            name: fitLabel,
            type: 'line',
            symbol: 'none',
            lineStyle: { width: 2.2, color: isDark ? '#FB7185' : '#E11D48' },
            itemStyle: { color: isDark ? '#FB7185' : '#E11D48' },
            data: an.regressionLine,
          },
        ],
      });
    }

    const handleResize = () => {
      instances.forEach((inst) => {
        if (!inst.isDisposed()) inst.resize();
      });
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      instances.forEach((inst) => {
        if (!inst.isDisposed()) inst.dispose();
      });
    };
  }, [telemetry, isDark]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
            Climate Ribbon &amp; Variance Band
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
            Monthly mean temperature, min/max shaded band, moving average &amp; moisture
          </p>
        </div>
        <div ref={ribbonRef} className="w-full h-[270px] min-h-[270px]" />
      </article>

      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
            Seasonal Wind &amp; AQI Rose
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
            8-direction compass wind speed vectors overlaid with dispersion AQI index
          </p>
        </div>
        <div ref={roseRef} className="w-full h-[270px] min-h-[270px]" />
      </article>

      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
            Diurnal Thermal Heatmap (24h × 12m)
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
            Hourly thermal stress matrix highlighting afternoon peaks vs. night cooling
          </p>
        </div>
        <div ref={heatmapRef} className="w-full h-[285px] min-h-[285px]" />
      </article>

      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div>
          <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
            Anomaly Scatter &amp; Regression
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
            Humidity departure vs. surface temperature anomaly with linear trendline
          </p>
        </div>
        <div ref={anomalyRef} className="w-full h-[285px] min-h-[285px]" />
      </article>
    </div>
  );
}
