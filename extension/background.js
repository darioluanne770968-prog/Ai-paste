// AI Paste - Background Service Worker

// Initialize storage
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    clipboardHistory: [],
    templates: [],
    settings: {
      maxHistoryItems: 100,
      apiProvider: 'openai',
      apiKey: '',
    }
  });

  // Create context menu items
  chrome.contextMenus.create({
    id: 'ai-paste-translate',
    title: 'AI Translate',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ai-paste-rewrite',
    title: 'AI Rewrite',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ai-paste-summarize',
    title: 'AI Summarize',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ai-paste-fix-grammar',
    title: 'AI Fix Grammar',
    contexts: ['selection']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!info.selectionText) return;

  const action = info.menuItemId.toString().replace('ai-paste-', '');

  try {
    const result = await processWithAI(info.selectionText, action);

    // Copy result to clipboard
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (text) => navigator.clipboard.writeText(text),
      args: [result]
    });

    // Show notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'AI Paste',
      message: 'Result copied to clipboard!'
    });
  } catch (error) {
    console.error('AI processing failed:', error);
  }
});

// Process text with AI
async function processWithAI(text, action) {
  const { settings } = await chrome.storage.local.get('settings');

  if (!settings.apiKey) {
    throw new Error('API key not configured');
  }

  const prompts = {
    'translate': `Translate the following text to English. Only output the translation:\n\n${text}`,
    'rewrite': `Rewrite the following text to be more clear and professional. Only output the rewritten text:\n\n${text}`,
    'summarize': `Summarize the following text into key points:\n\n${text}`,
    'fix-grammar': `Fix any grammar, spelling, or punctuation errors. Only output the corrected text:\n\n${text}`,
  };

  const prompt = prompts[action] || prompts['rewrite'];

  if (settings.apiProvider === 'anthropic') {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    return data.content[0].text;
  } else {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 4096
      })
    });

    const data = await response.json();
    return data.choices[0].message.content;
  }
}

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getHistory') {
    chrome.storage.local.get('clipboardHistory', (data) => {
      sendResponse(data.clipboardHistory || []);
    });
    return true;
  }

  if (request.action === 'addToHistory') {
    chrome.storage.local.get(['clipboardHistory', 'settings'], (data) => {
      const history = data.clipboardHistory || [];
      const maxItems = data.settings?.maxHistoryItems || 100;

      const newItem = {
        id: Date.now().toString(),
        content: request.content,
        type: detectType(request.content),
        timestamp: Date.now(),
        isFavorite: false,
        usageCount: 1
      };

      // Check for duplicates
      const existingIndex = history.findIndex(item => item.content === request.content);
      if (existingIndex >= 0) {
        history[existingIndex].timestamp = Date.now();
        history[existingIndex].usageCount++;
        const item = history.splice(existingIndex, 1)[0];
        history.unshift(item);
      } else {
        history.unshift(newItem);
        if (history.length > maxItems) {
          history.pop();
        }
      }

      chrome.storage.local.set({ clipboardHistory: history });
      sendResponse(true);
    });
    return true;
  }

  if (request.action === 'processAI') {
    processWithAI(request.text, request.type)
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'getSettings') {
    chrome.storage.local.get('settings', (data) => {
      sendResponse(data.settings || {});
    });
    return true;
  }

  if (request.action === 'saveSettings') {
    chrome.storage.local.set({ settings: request.settings }, () => {
      sendResponse(true);
    });
    return true;
  }
});

function detectType(content) {
  const urlPattern = /^(https?:\/\/|www\.)[^\s]+$/i;
  if (urlPattern.test(content.trim())) {
    return 'link';
  }

  const codePatterns = [
    /^(function|const|let|var|class|import|export|def|public|private)\s/m,
    /[{}\[\]();]=>/,
    /^\s*(if|for|while|switch|try|catch)\s*\(/m,
  ];

  if (codePatterns.some(pattern => pattern.test(content))) {
    return 'code';
  }

  return 'text';
}
