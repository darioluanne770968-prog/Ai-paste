import React, { useState } from 'react';
import { X, Check, Sparkles, ExternalLink } from 'lucide-react';
import { useLicenseStore, FEATURE_NAMES } from '../hooks/useLicense';

const PURCHASE_URL = 'https://aipaste.lemonsqueezy.com/checkout';
const PRICE = '$29';
const PRICE_MONTHLY = '$4.99/月';

const PRO_FEATURES = [
  '无限剪贴板历史',
  'AI 翻译、改写、总结',
  'AI 语法修复、代码解释',
  'OCR 图片文字识别',
  'Pipeline 工作流',
  '自动化规则',
  'Notion/Obsidian 集成',
  '云同步',
  '多剪贴板槽位',
  '智能分类',
  '使用分析',
  '优先支持',
];

export const UpgradeModal: React.FC = () => {
  const {
    showUpgradeModal,
    closeUpgradeModal,
    upgradeFeature,
    activateLicense,
    isLoading,
  } = useLicenseStore();

  const [licenseKey, setLicenseKey] = useState('');
  const [showActivate, setShowActivate] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!showUpgradeModal) return null;

  const handleActivate = async () => {
    if (!licenseKey.trim()) {
      setError('请输入 License Key');
      return;
    }

    setError('');
    const result = await activateLicense(licenseKey.trim());

    if (result.success) {
      setSuccess(true);
      setTimeout(() => {
        closeUpgradeModal();
        setSuccess(false);
        setLicenseKey('');
        setShowActivate(false);
      }, 2000);
    } else {
      setError(result.message);
    }
  };

  const handlePurchase = () => {
    window.electronAPI?.openExternal(PURCHASE_URL);
  };

  const featureName = upgradeFeature ? FEATURE_NAMES[upgradeFeature] : null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-hidden shadow-2xl border border-gray-800">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-purple-600 to-pink-600 p-6 text-white">
          <button
            onClick={closeUpgradeModal}
            className="absolute top-4 right-4 p-1 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <Sparkles size={28} />
            <h2 className="text-2xl font-bold">升级到 AI Paste Pro</h2>
          </div>
          {featureName && (
            <p className="text-white/80">
              解锁 <span className="font-medium text-white">{featureName}</span> 及所有高级功能
            </p>
          )}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[50vh]">
          {success ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="text-green-400" size={32} />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">激活成功！</h3>
              <p className="text-gray-400">欢迎使用 AI Paste Pro</p>
            </div>
          ) : showActivate ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  License Key
                </label>
                <input
                  type="text"
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
                {error && (
                  <p className="text-red-400 text-sm mt-2">{error}</p>
                )}
              </div>

              <button
                onClick={handleActivate}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isLoading ? '验证中...' : '激活 License'}
              </button>

              <button
                onClick={() => setShowActivate(false)}
                className="w-full text-gray-400 hover:text-white py-2 transition-colors"
              >
                返回
              </button>
            </div>
          ) : (
            <>
              {/* Pricing */}
              <div className="bg-gray-800/50 rounded-xl p-4 mb-6">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-3xl font-bold text-white">{PRICE}</span>
                  <span className="text-gray-400">一次性付款</span>
                </div>
                <p className="text-sm text-gray-500">
                  或 {PRICE_MONTHLY} 订阅制
                </p>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-6">
                <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                  Pro 功能包含
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {PRO_FEATURES.map((feature, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <Check className="text-green-400 flex-shrink-0" size={14} />
                      <span className="text-gray-300">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <button
                  onClick={handlePurchase}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  <span>立即购买</span>
                  <ExternalLink size={16} />
                </button>

                <button
                  onClick={() => setShowActivate(true)}
                  className="w-full bg-gray-800 text-white py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors"
                >
                  已有 License Key? 点击激活
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!success && !showActivate && (
          <div className="px-6 pb-6 text-center text-sm text-gray-500">
            购买即表示同意我们的服务条款
          </div>
        )}
      </div>
    </div>
  );
};
