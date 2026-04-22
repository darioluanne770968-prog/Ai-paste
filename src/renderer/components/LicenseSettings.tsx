import React, { useEffect } from 'react';
import { Shield, CheckCircle, XCircle, Crown, ExternalLink } from 'lucide-react';
import { useLicenseStore } from '../hooks/useLicense';

export const LicenseSettings: React.FC = () => {
  const {
    licenseInfo,
    isLoading,
    loadLicense,
    deactivateLicense,
    openUpgradeModal,
  } = useLicenseStore();

  useEffect(() => {
    loadLicense();
  }, []);

  const isPro = licenseInfo.status === 'pro';

  return (
    <div className="bg-gray-800/50 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="text-purple-400" size={20} />
        <h3 className="font-medium text-white">许可证</h3>
      </div>

      {isPro ? (
        <div className="space-y-4">
          {/* Pro Status */}
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Crown className="text-purple-400" size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-white">AI Paste Pro</span>
                <CheckCircle className="text-green-400" size={16} />
              </div>
              <p className="text-sm text-gray-400">
                {licenseInfo.email && `已激活: ${licenseInfo.email}`}
              </p>
            </div>
          </div>

          {/* License Details */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">License Key</span>
              <span className="text-gray-300 font-mono">
                {licenseInfo.licenseKey?.slice(0, 8)}...
              </span>
            </div>
            {licenseInfo.activatedAt && (
              <div className="flex justify-between">
                <span className="text-gray-400">激活时间</span>
                <span className="text-gray-300">
                  {new Date(licenseInfo.activatedAt).toLocaleDateString()}
                </span>
              </div>
            )}
            {licenseInfo.expiresAt && (
              <div className="flex justify-between">
                <span className="text-gray-400">到期时间</span>
                <span className="text-gray-300">
                  {new Date(licenseInfo.expiresAt).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          {/* Deactivate Button */}
          <button
            onClick={deactivateLicense}
            disabled={isLoading}
            className="w-full text-gray-400 hover:text-red-400 text-sm py-2 transition-colors"
          >
            停用许可证
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Free Status */}
          <div className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg">
            <div className="p-2 bg-gray-600 rounded-lg">
              <Shield className="text-gray-400" size={20} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-white">免费版</span>
              </div>
              <p className="text-sm text-gray-400">
                部分功能受限
              </p>
            </div>
          </div>

          {/* Limitations */}
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <XCircle size={14} className="text-red-400" />
              <span>历史记录限制 50 条</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <XCircle size={14} className="text-red-400" />
              <span>无法使用 AI 功能</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <XCircle size={14} className="text-red-400" />
              <span>无法使用 Pipeline</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <XCircle size={14} className="text-red-400" />
              <span>无法使用云同步</span>
            </div>
          </div>

          {/* Upgrade Button */}
          <button
            onClick={() => openUpgradeModal()}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-2.5 rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <Crown size={16} />
            <span>升级到 Pro</span>
          </button>
        </div>
      )}
    </div>
  );
};
