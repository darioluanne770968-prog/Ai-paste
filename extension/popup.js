// AI Paste - Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  // Tab navigation
  const tabs = document.querySelectorAll('.tab');
  const panels = {
    history: document.getElementById('history-panel'),
    ai: document.getElementById('ai-panel'),
    settings: document.getElementById('settings-panel')
  };

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      Object.values(panels).forEach(p => p.style.display = 'none');
      panels[tab.dataset.tab].style.display = 'block';

      if (tab.dataset.tab === 'history') {
        loadHistory();
      } else if (tab.dataset.tab === 'settings') {
        loadSettings();
      }
    });
  });

  // Load history
  async function loadHistory() {
    const historyList = document.getElementById('history-list');

    chrome.runtime.sendMessage({ action: 'getHistory' }, (history) => {
      if (!history || history.length === 0) {
        historyList.innerHTML = `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <p>No clipboard history yet</p>
          </div>
        `;
        return;
      }

      historyList.innerHTML = history.map(item => `
        <div class="item" data-id="${item.id}" data-content="${escapeHtml(item.content)}">
          <div class="item-content">${escapeHtml(item.content)}</div>
          <div class="item-meta">
            <span class="item-type">${item.type}</span>
            <span>${formatTime(item.timestamp)}</span>
            <div class="item-actions">
              <button class="copy-btn" data-content="${escapeHtml(item.content)}">Copy</button>
            </div>
          </div>
        </div>
      `).join('');

      // Add click handlers
      historyList.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          copyToClipboard(btn.dataset.content);
        });
      });

      historyList.querySelectorAll('.item').forEach(item => {
        item.addEventListener('click', () => {
          copyToClipboard(item.dataset.content);
        });
      });
    });
  }

  // Search functionality
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase();
    const items = document.querySelectorAll('.item');

    items.forEach(item => {
      const content = item.dataset.content.toLowerCase();
      item.style.display = content.includes(query) ? 'block' : 'none';
    });
  });

  // AI Tools
  const aiInput = document.getElementById('ai-input');
  const aiResult = document.getElementById('ai-result');
  const aiTools = document.querySelectorAll('.ai-tool');

  aiTools.forEach(tool => {
    tool.addEventListener('click', async () => {
      const text = aiInput.value.trim();
      if (!text) {
        alert('Please enter text to process');
        return;
      }

      const action = tool.dataset.action;
      aiResult.style.display = 'block';
      aiResult.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

      chrome.runtime.sendMessage({
        action: 'processAI',
        text: text,
        type: action
      }, (response) => {
        if (response.success) {
          aiResult.innerHTML = `
            <div class="result-box">
              <p>${escapeHtml(response.result)}</p>
              <div class="result-actions">
                <button class="copy-btn" onclick="copyResult()">Copy</button>
                <button class="close-btn" onclick="closeResult()">Close</button>
              </div>
            </div>
          `;
          window.currentResult = response.result;
        } else {
          aiResult.innerHTML = `
            <div class="result-box">
              <p style="color: #ef4444;">Error: ${response.error}</p>
              <div class="result-actions">
                <button class="close-btn" onclick="closeResult()">Close</button>
              </div>
            </div>
          `;
        }
      });
    });
  });

  // Settings
  async function loadSettings() {
    chrome.runtime.sendMessage({ action: 'getSettings' }, (settings) => {
      document.getElementById('api-provider').value = settings.apiProvider || 'openai';
      document.getElementById('api-key').value = settings.apiKey || '';
      document.getElementById('max-items').value = settings.maxHistoryItems || 100;
    });
  }

  document.getElementById('save-settings').addEventListener('click', () => {
    const settings = {
      apiProvider: document.getElementById('api-provider').value,
      apiKey: document.getElementById('api-key').value,
      maxHistoryItems: parseInt(document.getElementById('max-items').value) || 100
    };

    chrome.runtime.sendMessage({ action: 'saveSettings', settings }, () => {
      alert('Settings saved!');
    });
  });

  // Utility functions
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  }

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
      // Show brief feedback
      const notification = document.createElement('div');
      notification.textContent = 'Copied!';
      notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #10b981;
        color: white;
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 13px;
        z-index: 1000;
      `;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 1500);
    });
  }

  // Global functions for result actions
  window.copyResult = () => {
    if (window.currentResult) {
      copyToClipboard(window.currentResult);
    }
  };

  window.closeResult = () => {
    aiResult.style.display = 'none';
    aiResult.innerHTML = '';
  };

  // Initial load
  loadHistory();
});
