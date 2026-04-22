import * as http from 'http';
import { ClipboardManager } from '../clipboard-manager';
import Store from 'electron-store';

const API_PORT = 21547;

export class APIServer {
  private server: http.Server | null = null;
  private clipboardManager: ClipboardManager;
  private store: Store;

  constructor(clipboardManager: ClipboardManager, store: Store) {
    this.clipboardManager = clipboardManager;
    this.store = store;
  }

  start(): void {
    if (this.server) return;

    this.server = http.createServer((req, res) => {
      // CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      const url = new URL(req.url || '/', `http://localhost:${API_PORT}`);
      const path = url.pathname;

      // Route handling
      this.handleRequest(req, res, path);
    });

    this.server.listen(API_PORT, '127.0.0.1', () => {
      console.log(`API Server running on http://127.0.0.1:${API_PORT}`);
    });

    this.server.on('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`Port ${API_PORT} is already in use`);
      } else {
        console.error('API Server error:', err);
      }
    });
  }

  stop(): void {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse, path: string): Promise<void> {
    res.setHeader('Content-Type', 'application/json');

    try {
      // GET /api/history - Get clipboard history
      if (path === '/api/history' && req.method === 'GET') {
        const history = this.clipboardManager.getHistory();
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: history }));
        return;
      }

      // GET /api/favorites - Get favorites
      if (path === '/api/favorites' && req.method === 'GET') {
        const favorites = this.clipboardManager.getFavorites();
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: favorites }));
        return;
      }

      // GET /api/templates - Get templates
      if (path === '/api/templates' && req.method === 'GET') {
        const templates = this.store.get('templates', []);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: templates }));
        return;
      }

      // GET /api/settings - Get settings
      if (path === '/api/settings' && req.method === 'GET') {
        const settings = this.store.get('settings', {});
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: settings }));
        return;
      }

      // POST /api/favorite/:id - Add to favorites
      if (path.startsWith('/api/favorite/') && req.method === 'POST') {
        const id = path.split('/').pop();
        if (id) {
          this.clipboardManager.addToFavorites(id);
          res.writeHead(200);
          res.end(JSON.stringify({ success: true }));
          return;
        }
      }

      // DELETE /api/favorite/:id - Remove from favorites
      if (path.startsWith('/api/favorite/') && req.method === 'DELETE') {
        const id = path.split('/').pop();
        if (id) {
          this.clipboardManager.removeFromFavorites(id);
          res.writeHead(200);
          res.end(JSON.stringify({ success: true }));
          return;
        }
      }

      // DELETE /api/item/:id - Delete item
      if (path.startsWith('/api/item/') && req.method === 'DELETE') {
        const id = path.split('/').pop();
        if (id) {
          this.clipboardManager.deleteItem(id);
          res.writeHead(200);
          res.end(JSON.stringify({ success: true }));
          return;
        }
      }

      // GET /api/search?q=query - Search history
      if (path === '/api/search' && req.method === 'GET') {
        const url = new URL(req.url || '/', `http://localhost:${API_PORT}`);
        const query = url.searchParams.get('q') || '';
        const results = this.clipboardManager.search(query);
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, data: results }));
        return;
      }

      // GET /api/ping - Health check
      if (path === '/api/ping' && req.method === 'GET') {
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, message: 'pong', timestamp: Date.now() }));
        return;
      }

      // 404 Not Found
      res.writeHead(404);
      res.end(JSON.stringify({ success: false, error: 'Not found' }));

    } catch (error) {
      res.writeHead(500);
      res.end(JSON.stringify({ success: false, error: String(error) }));
    }
  }

  getPort(): number {
    return API_PORT;
  }
}
