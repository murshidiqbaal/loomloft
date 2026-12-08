"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { useStore } from "@/context/StoreContext";
import {
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRightLeft,
  Trash2,
  Search,
  Save,
  Database,
  Upload,
} from "lucide-react";
import SupabaseImageUploader from "@/components/admin/SupabaseImageUploader";
import type {
  ProviderHealth,
  StorageConfig,
  StorageMetadataRecord,
  StorageProvider,
  StorageStats,
} from "@/lib/storage/storage-types";

interface MigrationLog {
  id: string;
  asset_table: string;
  asset_id: string;
  source_provider: StorageProvider;
  destination_provider: StorageProvider;
  status: string;
  file_size: number;
  dry_run: boolean;
  error_message?: string;
  created_at: string;
}

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminStoragePage() {
  const { showToast } = useStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [config, setConfig] = useState<StorageConfig | null>(null);
  const [health, setHealth] = useState<{
    supabase: ProviderHealth;
    neon: ProviderHealth;
  } | null>(null);

  // Media library
  const [items, setItems] = useState<StorageMetadataRecord[]>([]);
  const [providerFilter, setProviderFilter] = useState<"all" | StorageProvider>("all");
  const [assetTypeFilter, setAssetTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "size">("date");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Migration
  const [dryRun, setDryRun] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationLogs, setMigrationLogs] = useState<MigrationLog[]>([]);

  // Settings form
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, mediaRes, logsRes] = await Promise.all([
        fetch("/api/storage/health"),
        fetch(
          `/api/storage/metadata?provider=${providerFilter}&assetType=${assetTypeFilter}&search=${encodeURIComponent(searchQuery)}`
        ),
        fetch("/api/storage/migrate"),
      ]);

      const healthData = await healthRes.json();
      if (healthData.success) {
        setStats(healthData.stats);
        setConfig(healthData.config);
        setHealth(healthData.health);
      }

      const mediaData = await mediaRes.json();
      if (mediaData.success) {
        setItems(mediaData.items || []);
      }

      const logsData = await logsRes.json();
      if (logsData.success) {
        setMigrationLogs(logsData.logs || []);
      }
    } catch {
      showToast("Failed to load storage diagnostics", "error");
    } finally {
      setLoading(false);
    }
  }, [providerFilter, assetTypeFilter, searchQuery, showToast]);

  useEffect(() => {
    queueMicrotask(() => loadAll());
  }, [loadAll]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/storage/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update settings");
      }
      setConfig(data.config);
      showToast("Dual-storage allocation settings saved", "success");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleMigrateSelected = async (destinationProvider: StorageProvider) => {
    const selectedItems = items.filter((i) => selectedIds.has(i.id));
    if (selectedItems.length === 0) {
      showToast("Select at least one image to migrate", "info");
      return;
    }

    setMigrating(true);
    try {
      const res = await fetch("/api/storage/migrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: selectedItems.map((i) => ({
            assetId: i.id,
            assetTable: i.table,
          })),
          destinationProvider,
          dryRun,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Migration failed");
      }
      showToast(
        `${dryRun ? "[Dry Run] " : ""}Migrated ${data.completed}/${data.total} asset(s) to ${destinationProvider.toUpperCase()}`,
        data.failed > 0 ? "info" : "success"
      );
      setSelectedIds(new Set());
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Migration failed", "error");
    } finally {
      setMigrating(false);
    }
  };

  const handleDeleteSelected = async () => {
    const selectedItems = items.filter((i) => selectedIds.has(i.id));
    if (selectedItems.length === 0) return;

    for (const item of selectedItems) {
      await fetch("/api/storage/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: item.storageProvider,
          objectKey: item.storageObjectKey,
          assetId: item.id,
          assetTable: item.table,
        }),
      }).catch(() => {});
    }
    showToast(`Deleted ${selectedItems.length} media asset(s)`, "success");
    setSelectedIds(new Set());
    loadAll();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sortedItems = [...items].sort((a, b) =>
    sortBy === "size"
      ? b.fileSize - a.fileSize
      : b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-stone-800 gap-4">
        <div>
          <span className="text-[10px] font-serif uppercase tracking-[0.25em] text-[#f5b92e] font-semibold">
            Dual-Provider Media Architecture
          </span>
          <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-white mt-1">
            STORAGE &amp; MEDIA LIBRARY
          </h1>
          <p className="text-xs text-stone-400 font-sans mt-0.5">
            50/50 image distribution across Supabase Storage and Neon Object Storage.
          </p>
        </div>

        <button
          onClick={loadAll}
          disabled={loading}
          className="px-5 py-2.5 bg-[#072618] hover:bg-stone-800 border border-stone-700 text-stone-200 text-xs font-serif uppercase tracking-wider rounded-xl flex items-center gap-2 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Health</span>
        </button>
      </div>

      {/* Schema Warning if SQL migration not run */}
      {stats && !stats.tablesReady && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200 space-y-1">
            <p className="font-serif font-bold uppercase tracking-wider">
              Supabase Storage Metadata Tables Not Found
            </p>
            <p className="text-amber-300/80">
              Run <code className="px-1.5 py-0.5 bg-black/40 rounded">supabase/migrations/001_dual_image_storage.sql</code> in your Supabase SQL Editor to enable persistent image counts, allocation settings, and migration logs.
            </p>
          </div>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-serif uppercase tracking-wider text-emerald-400 font-bold">
              SUPABASE STORAGE
            </span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-white">
            {stats?.supabaseCount ?? 0}{" "}
            <span className="text-xs text-stone-400 font-sans">images</span>
          </div>
          <div className="flex justify-between text-[11px] font-mono text-stone-400">
            <span>Actual: {stats?.supabasePercent ?? 0}%</span>
            <span>Target: {stats?.targetSupabasePercent ?? 50}%</span>
          </div>
          <div className="text-[10px] font-mono text-stone-500">
            Size: {formatBytes(stats?.totalBytesSupabase ?? 0)}
          </div>
        </div>

        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-serif uppercase tracking-wider text-cyan-400 font-bold">
              NEON OBJECT STORAGE
            </span>
            <HardDrive className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-bold text-white">
            {stats?.neonCount ?? 0}{" "}
            <span className="text-xs text-stone-400 font-sans">images</span>
          </div>
          <div className="flex justify-between text-[11px] font-mono text-stone-400">
            <span>Actual: {stats?.neonPercent ?? 0}%</span>
            <span>Target: {stats?.targetNeonPercent ?? 50}%</span>
          </div>
          <div className="text-[10px] font-mono text-stone-500">
            Size: {formatBytes(stats?.totalBytesNeon ?? 0)}
          </div>
        </div>

        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-serif uppercase tracking-wider text-[#f5b92e] font-bold">
              TOTAL &amp; BALANCE
            </span>
            <ArrowRightLeft className="w-4 h-4 text-[#f5b92e]" />
          </div>
          <div className="text-3xl font-mono font-bold text-white">
            {stats?.totalCount ?? 0}{" "}
            <span className="text-xs text-stone-400 font-sans">total</span>
          </div>
          <div className="flex justify-between text-[11px] font-mono text-stone-400">
            <span>Imbalance: {stats?.imbalanceCount ?? 0}</span>
            <span>Failed/Missing: {(stats?.failedCount ?? 0) + (stats?.missingCount ?? 0)}</span>
          </div>
          <div className="text-[10px] font-mono text-stone-500">
            Last upload:{" "}
            {stats?.lastSuccessfulUpload
              ? new Date(stats.lastSuccessfulUpload).toLocaleString()
              : "None yet"}
          </div>
        </div>
      </div>

      {/* Health Status */}
      {health && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[health.supabase, health.neon].map((h) => (
            <div
              key={h.provider}
              className="bg-[#072618] border border-stone-800 rounded-2xl p-5 flex items-start gap-3"
            >
              {h.connected ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : h.configured ? (
                <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-serif font-bold uppercase tracking-wider text-white">
                    {h.provider === "supabase" ? "Supabase Storage" : "Neon Object Storage"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase ${
                      h.connected
                        ? "bg-emerald-500/20 text-emerald-300"
                        : h.configured
                        ? "bg-red-500/20 text-red-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {h.connected ? "Connected" : h.configured ? "Error" : "Not Configured"}
                  </span>
                </div>
                <p className="text-xs text-stone-400">{h.message}</p>
                <p className="text-[10px] font-mono text-stone-500">
                  Bucket: {h.bucket} · Mode: {h.accessMode}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Upload + Allocation Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#f5b92e]" />
            <h2 className="font-serif text-lg font-bold text-white">
              Quick Media Upload
            </h2>
          </div>
          <SupabaseImageUploader
            folder="general"
            label="Upload General / Banner Media"
            onChange={() => loadAll()}
          />
        </div>

        {config && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-white">
                Allocation &amp; Routing Settings
              </h2>
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 bg-[#e5a110] hover:bg-[#f5b92e] text-[#04160d] text-xs font-serif font-bold uppercase tracking-wider rounded-xl flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingSettings ? "Saving…" : "Save"}</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-mono text-stone-300 mb-1">
                  <span>Supabase: {config.supabaseAllocationPercent}%</span>
                  <span>Neon: {config.neonAllocationPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.supabaseAllocationPercent}
                  onChange={(e) => {
                    const supa = Number(e.target.value);
                    setConfig({
                      ...config,
                      supabaseAllocationPercent: supa,
                      neonAllocationPercent: 100 - supa,
                    });
                  }}
                  className="w-full accent-[#e5a110]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.supabaseEnabled}
                    onChange={(e) =>
                      setConfig({ ...config, supabaseEnabled: e.target.checked })
                    }
                    className="accent-[#e5a110]"
                  />
                  <span>Supabase Enabled</span>
                </label>
                <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.neonEnabled}
                    onChange={(e) =>
                      setConfig({ ...config, neonEnabled: e.target.checked })
                    }
                    className="accent-[#e5a110]"
                  />
                  <span>Neon Enabled</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-serif uppercase tracking-wider text-stone-400 mb-1">
                  Fallback Provider (when primary is unavailable)
                </label>
                <select
                  value={config.fallbackProvider}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      fallbackProvider: e.target.value as "supabase" | "neon" | "none",
                    })
                  }
                  className="w-full px-3 py-2 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
                >
                  <option value="supabase">Fallback to Supabase Storage</option>
                  <option value="neon">Fallback to Neon Object Storage</option>
                  <option value="none">No Automatic Fallback (Strict Error)</option>
                </select>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Unified Media Library & Migration */}
      <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 className="font-serif text-lg font-bold text-white">
            Unified Media Library ({sortedItems.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search file or key…"
                className="pl-8 pr-3 py-1.5 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
              />
            </div>

            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value as "all" | StorageProvider)}
              className="px-3 py-1.5 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
            >
              <option value="all">All Providers</option>
              <option value="supabase">Supabase</option>
              <option value="neon">Neon</option>
            </select>

            <select
              value={assetTypeFilter}
              onChange={(e) => setAssetTypeFilter(e.target.value)}
              className="px-3 py-1.5 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
            >
              <option value="all">All Types</option>
              <option value="product">Products</option>
              <option value="collection">Collections</option>
              <option value="banner">Banners</option>
              <option value="general">General</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "date" | "size")}
              className="px-3 py-1.5 bg-[#04160d] border border-stone-700 rounded-xl text-xs text-white"
            >
              <option value="date">Sort: Newest</option>
              <option value="size">Sort: Size</option>
            </select>
          </div>
        </div>

        {/* Bulk Migration Toolbar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#04160d] border border-[#e5a110]/40 rounded-2xl p-3">
            <span className="text-xs font-mono text-[#f5b92e]">
              {selectedIds.size} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-stone-300 mr-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dryRun}
                  onChange={(e) => setDryRun(e.target.checked)}
                  className="accent-[#e5a110]"
                />
                <span>Dry Run</span>
              </label>
              <button
                type="button"
                disabled={migrating}
                onClick={() => handleMigrateSelected("neon")}
                className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-serif"
              >
                Migrate → Neon
              </button>
              <button
                type="button"
                disabled={migrating}
                onClick={() => handleMigrateSelected("supabase")}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-serif"
              >
                Migrate → Supabase
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="px-3 py-1.5 rounded-xl bg-red-900/60 hover:bg-red-700 text-red-200 text-xs font-serif flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        )}

        {sortedItems.length === 0 ? (
          <div className="text-center py-12 text-xs text-stone-500">
            No media records found yet. Upload images via Product Management or Quick Media Upload above.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {sortedItems.map((item) => {
              const selected = selectedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleSelect(item.id)}
                  className={`relative rounded-2xl overflow-hidden border cursor-pointer transition-all bg-[#04160d] ${
                    selected ? "border-[#e5a110] ring-2 ring-[#e5a110]/40" : "border-stone-800"
                  }`}
                >
                  <div className="relative aspect-square">
                    <Image
                      src={item.publicUrl}
                      alt={item.altText || item.fileName}
                      fill
                      className="object-cover"
                      unoptimized={item.publicUrl.startsWith("/api/")}
                    />
                    <span
                      className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                        item.storageProvider === "neon"
                          ? "bg-cyan-500 text-slate-950"
                          : "bg-emerald-500 text-slate-950"
                      }`}
                    >
                      {item.storageProvider}
                    </span>
                  </div>
                  <div className="p-2.5 space-y-0.5">
                    <p className="text-[11px] text-white truncate font-medium">
                      {item.fileName}
                    </p>
                    <p className="text-[10px] font-mono text-stone-400">
                      {item.assetType} · {formatBytes(item.fileSize)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Migration History */}
      {migrationLogs.length > 0 && (
        <div className="bg-[#072618] border border-stone-800 rounded-3xl p-6 space-y-3">
          <h2 className="font-serif text-lg font-bold text-white">
            Recent Migration Logs
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {migrationLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between text-xs bg-[#04160d] border border-stone-800 rounded-xl px-4 py-2.5"
              >
                <div className="font-mono text-stone-300">
                  {log.source_provider.toUpperCase()} → {log.destination_provider.toUpperCase()}{" "}
                  {log.dry_run ? "(DRY RUN)" : ""}
                </div>
                <div className="text-stone-400">{formatBytes(log.file_size)}</div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                    log.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-red-500/20 text-red-300"
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
