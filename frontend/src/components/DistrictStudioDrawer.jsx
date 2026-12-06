import React, { Suspense, lazy, useEffect, useState } from 'react';
import Icon from './Icon';
import { getCachedTelemetry, getDistrictTelemetry } from '../workers/climateClient';

const District2DPlots = lazy(() => import('./District2DPlots'));
const District3DPlots = lazy(() => import('./District3DPlots'));
const SummaryTable = lazy(() => import('../SummaryTable'));
const BioclimaticChart = lazy(() => import('../BioclimaticChart'));
const DownloadTab = lazy(() => import('../DownloadTab'));

function PlotSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-lg border border-light-outline dark:border-dark-outline p-4 h-[310px] skeleton-shimmer"
        />
      ))}
    </div>
  );
}

export default function DistrictStudioDrawer({
  visible,
  district,
  stateName,
  initialView = '2d',
  onClose,
}) {
  const [viewMode, setViewMode] = useState(initialView);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [telemetry, setTelemetry] = useState(() => (district ? getCachedTelemetry(district) : null));
  const needsTelemetry = ['2d', '3d', 'summary'].includes(viewMode);

  useEffect(() => {
    setViewMode(initialView);
  }, [initialView, district]);

  useEffect(() => {
    if (!visible) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose]);

  useEffect(() => {
    if (!visible || !district || !needsTelemetry) return undefined;
    let cancelled = false;

    const cached = getCachedTelemetry(district);
    if (cached) {
      setTelemetry(cached);
      setLoading(false);
      setError('');
      return undefined;
    }

    setLoading(true);
    setError('');
    setTelemetry(null);

    getDistrictTelemetry(district, stateName)
      .then((result) => {
        if (!cancelled) {
          setTelemetry(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Unable to load district telemetry');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [visible, district, stateName, needsTelemetry]);

  if (!visible) return null;

  return (
    <div
      className="modal-backdrop-smooth fixed inset-0 bg-slate-900/55 backdrop-blur-sm flex justify-end z-50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`District Telemetry Studio for ${district}`}
    >
      <aside
        className="modal-panel-smooth w-full max-w-[1160px] h-full bg-light-background dark:bg-dark-background border-l border-light-outline dark:border-dark-outline flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="bg-light-surface dark:bg-dark-surface border-b border-light-outline dark:border-dark-outline px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface m-0">
                {district}
              </h2>
              {stateName && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                  {stateName}
                </span>
              )}
              {telemetry?.location && (
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {telemetry.location.lat.toFixed(2)}°N, {telemetry.location.lon.toFixed(2)}°E · {telemetry.location.elevation}m
                </span>
              )}
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              District Telemetry Drawer &amp; 2D / 3D Multi-Plot Studio
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Studio views"
              className="inline-flex flex-wrap items-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline gap-0.5"
            >
              {[
                { id: '2d', label: '2D Suite', icon: 'monitoring' },
                { id: '3d', label: '3D WebGL', icon: 'view_in_ar' },
                { id: 'summary', label: 'Summary' },
                { id: 'bioclimatic', label: 'Psychrometric' },
                { id: 'download', label: 'Download' },
              ].map((tab) => {
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setViewMode(tab.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
                      active
                        ? 'bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary shadow-sm'
                        : 'bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {tab.icon && <Icon name={tab.icon} className="w-3.5 h-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close telemetry drawer"
              className="w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline flex items-center justify-center text-light-on-surface dark:text-dark-on-surface cursor-pointer hover:opacity-80"
            >
              <Icon name="close" className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {viewMode === 'download' ? (
            <div className="bento-card rounded-lg bg-white border border-light-outline p-4 text-slate-900">
              <Suspense fallback={<PlotSkeleton />}>
                <DownloadTab district={district} />
              </Suspense>
            </div>
          ) : viewMode === 'bioclimatic' ? (
            <div className="bento-card rounded-lg bg-white border border-light-outline p-3 text-slate-900">
              <Suspense fallback={<PlotSkeleton />}>
                <BioclimaticChart district={district} />
              </Suspense>
            </div>
          ) : loading ? (
            <PlotSkeleton />
          ) : error || !telemetry ? (
            <div className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-8 text-center">
              <h3 className="font-headline text-headline-md text-alert-coral dark:text-soft-coral mb-2">
                Weather telemetry unavailable for {district}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                {error || 'Select a nearby district or featured station pin on the map.'}
              </p>
            </div>
          ) : viewMode === '2d' ? (
            <Suspense fallback={<PlotSkeleton />}>
              <District2DPlots telemetry={telemetry} />
            </Suspense>
          ) : viewMode === '3d' ? (
            <Suspense fallback={<PlotSkeleton />}>
              <District3DPlots telemetry={telemetry} />
            </Suspense>
          ) : (
            <div className="bento-card rounded-lg bg-white border border-light-outline p-4 text-slate-900">
              <Suspense fallback={<PlotSkeleton />}>
                <SummaryTable summary={telemetry.monthlySummary} district={district} />
              </Suspense>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
