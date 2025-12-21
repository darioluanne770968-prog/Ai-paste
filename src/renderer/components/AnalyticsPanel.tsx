import React, { useState, useEffect } from 'react';
import { BarChart3, PieChart, Clock, Tag, TrendingUp, RefreshCw } from 'lucide-react';

interface UsageStats {
  totalItems: number;
  totalCopies: number;
  totalPastes: number;
  byType: Record<string, number>;
  byHour: number[];
  byDayOfWeek: number[];
  topKeywords: { word: string; count: number }[];
  avgContentLength: number;
  favoriteRatio: number;
  aiUsage: Record<string, number>;
}

export function AnalyticsPanel() {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await window.electronAPI?.getAnalytics?.();
      setStats(data);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        No analytics data available
      </div>
    );
  }

  const maxHourValue = Math.max(...stats.byHour);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const typeColors: Record<string, string> = {
    text: 'bg-blue-500',
    code: 'bg-purple-500',
    link: 'bg-green-500',
    image: 'bg-yellow-500',
    html: 'bg-orange-500',
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-800 dark:text-white">Analytics</h2>
        <button
          onClick={loadStats}
          className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
            <BarChart3 className="w-4 h-4" />
            <span className="text-xs">Total Items</span>
          </div>
          <p className="text-2xl font-semibold text-gray-800 dark:text-white">{stats.totalItems}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs">Copies (30d)</span>
          </div>
          <p className="text-2xl font-semibold text-gray-800 dark:text-white">{stats.totalCopies}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
            <PieChart className="w-4 h-4" />
            <span className="text-xs">Favorite Ratio</span>
          </div>
          <p className="text-2xl font-semibold text-gray-800 dark:text-white">
            {(stats.favoriteRatio * 100).toFixed(1)}%
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-xs">Avg Length</span>
          </div>
          <p className="text-2xl font-semibold text-gray-800 dark:text-white">
            {stats.avgContentLength.toFixed(0)}
          </p>
        </div>
      </div>

      {/* Content Types */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Content Types</h3>
        <div className="space-y-2">
          {Object.entries(stats.byType).map(([type, count]) => {
            const percentage = (count / stats.totalItems) * 100;
            return (
              <div key={type} className="flex items-center gap-3">
                <span className="w-16 text-sm text-gray-600 dark:text-gray-400 capitalize">{type}</span>
                <div className="flex-1 h-4 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${typeColors[type] || 'bg-gray-500'} rounded-full transition-all`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-12 text-sm text-gray-500 text-right">{percentage.toFixed(1)}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Usage by Hour */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Usage by Hour</h3>
        <div className="flex items-end gap-1 h-24">
          {stats.byHour.map((count, hour) => (
            <div key={hour} className="flex-1 flex flex-col items-center">
              <div
                className="w-full bg-primary-500 rounded-t transition-all hover:bg-primary-600"
                style={{ height: `${maxHourValue > 0 ? (count / maxHourValue) * 100 : 0}%`, minHeight: count > 0 ? '4px' : '0' }}
                title={`${hour}:00 - ${count} items`}
              />
              {hour % 4 === 0 && (
                <span className="text-xs text-gray-400 mt-1">{hour}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Usage by Day */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Usage by Day</h3>
        <div className="flex justify-between">
          {stats.byDayOfWeek.map((count, day) => {
            const maxDay = Math.max(...stats.byDayOfWeek);
            const percentage = maxDay > 0 ? (count / maxDay) * 100 : 0;
            return (
              <div key={day} className="flex flex-col items-center gap-2">
                <div className="h-20 w-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-end overflow-hidden">
                  <div
                    className="w-full bg-green-500 rounded-full transition-all"
                    style={{ height: `${percentage}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500">{dayNames[day]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Keywords */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
          <Tag className="w-4 h-4" />
          Top Keywords
        </h3>
        <div className="flex flex-wrap gap-2">
          {stats.topKeywords.slice(0, 15).map(({ word, count }) => (
            <span
              key={word}
              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-sm"
              title={`${count} occurrences`}
            >
              {word}
              <span className="ml-1 text-xs text-gray-400">{count}</span>
            </span>
          ))}
        </div>
      </div>

      {/* AI Usage */}
      {Object.keys(stats.aiUsage).length > 0 && (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">AI Feature Usage</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(stats.aiUsage).map(([action, count]) => (
              <div key={action} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-750 rounded">
                <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">{action}</span>
                <span className="text-sm font-medium text-gray-800 dark:text-white">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
