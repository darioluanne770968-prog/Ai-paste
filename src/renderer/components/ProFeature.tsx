import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { useLicenseStore, FEATURE_NAMES } from '../hooks/useLicense';

interface ProFeatureProps {
  feature: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showLockIcon?: boolean;
}

// Wrap content that requires Pro license
export const ProFeature: React.FC<ProFeatureProps> = ({
  feature,
  children,
  fallback,
  showLockIcon = true,
}) => {
  const { hasFeature, openUpgradeModal } = useLicenseStore();

  if (hasFeature(feature)) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div
      className="relative cursor-pointer group"
      onClick={() => openUpgradeModal(feature)}
    >
      <div className="opacity-50 pointer-events-none blur-[1px]">
        {children}
      </div>
      {showLockIcon && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-3 py-1.5 rounded-full text-sm font-medium">
            <Lock size={14} />
            <span>Pro</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Pro badge component
export const ProBadge: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-2 py-0.5 rounded-full font-medium ${className}`}>
      <Sparkles size={10} />
      Pro
    </span>
  );
};

// Button that opens upgrade modal for Pro features
interface ProButtonProps {
  feature: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const ProButton: React.FC<ProButtonProps> = ({
  feature,
  children,
  className = '',
  onClick,
}) => {
  const { hasFeature, openUpgradeModal } = useLicenseStore();

  const handleClick = () => {
    if (hasFeature(feature)) {
      onClick?.();
    } else {
      openUpgradeModal(feature);
    }
  };

  return (
    <button
      className={`relative ${className}`}
      onClick={handleClick}
    >
      {children}
      {!hasFeature(feature) && (
        <ProBadge className="absolute -top-2 -right-2" />
      )}
    </button>
  );
};

// Upgrade prompt inline component
interface UpgradePromptProps {
  feature: string;
  compact?: boolean;
}

export const UpgradePrompt: React.FC<UpgradePromptProps> = ({
  feature,
  compact = false,
}) => {
  const { openUpgradeModal } = useLicenseStore();
  const featureName = FEATURE_NAMES[feature] || feature;

  if (compact) {
    return (
      <button
        onClick={() => openUpgradeModal(feature)}
        className="flex items-center gap-1.5 text-purple-400 hover:text-purple-300 text-sm transition-colors"
      >
        <Lock size={12} />
        <span>升级解锁 {featureName}</span>
      </button>
    );
  }

  return (
    <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-purple-500/20 rounded-lg">
          <Sparkles className="text-purple-400" size={20} />
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-white mb-1">
            升级到 Pro 解锁 {featureName}
          </h4>
          <p className="text-sm text-gray-400 mb-3">
            获取完整的 AI 功能、无限历史记录、云同步等高级特性
          </p>
          <button
            onClick={() => openUpgradeModal(feature)}
            className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            立即升级
          </button>
        </div>
      </div>
    </div>
  );
};
