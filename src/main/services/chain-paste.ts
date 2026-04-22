/**
 * Chain Paste Service
 * Allows sequential pasting of multiple clipboard items
 */

export interface ChainItem {
  id: string;
  content: string;
  order: number;
  separator?: string;
}

export interface ChainConfig {
  id: string;
  name: string;
  items: ChainItem[];
  separator: string;
  createdAt: number;
  updatedAt: number;
}

export class ChainPasteService {
  private chains: Map<string, ChainConfig> = new Map();
  private activeChain: string | null = null;
  private currentIndex: number = 0;

  /**
   * Create a new chain
   */
  createChain(name: string, items: string[], separator: string = '\n'): ChainConfig {
    const id = `chain_${Date.now()}`;
    const chain: ChainConfig = {
      id,
      name,
      items: items.map((content, index) => ({
        id: `item_${Date.now()}_${index}`,
        content,
        order: index,
      })),
      separator,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.chains.set(id, chain);
    return chain;
  }

  /**
   * Get a chain by ID
   */
  getChain(id: string): ChainConfig | null {
    return this.chains.get(id) || null;
  }

  /**
   * Get all chains
   */
  getAllChains(): ChainConfig[] {
    return Array.from(this.chains.values());
  }

  /**
   * Update a chain
   */
  updateChain(id: string, updates: Partial<ChainConfig>): ChainConfig | null {
    const chain = this.chains.get(id);
    if (!chain) return null;

    const updated = {
      ...chain,
      ...updates,
      updatedAt: Date.now(),
    };

    this.chains.set(id, updated);
    return updated;
  }

  /**
   * Delete a chain
   */
  deleteChain(id: string): boolean {
    if (this.activeChain === id) {
      this.stopChain();
    }
    return this.chains.delete(id);
  }

  /**
   * Add item to chain
   */
  addItemToChain(chainId: string, content: string): ChainItem | null {
    const chain = this.chains.get(chainId);
    if (!chain) return null;

    const item: ChainItem = {
      id: `item_${Date.now()}`,
      content,
      order: chain.items.length,
    };

    chain.items.push(item);
    chain.updatedAt = Date.now();

    return item;
  }

  /**
   * Remove item from chain
   */
  removeItemFromChain(chainId: string, itemId: string): boolean {
    const chain = this.chains.get(chainId);
    if (!chain) return false;

    const index = chain.items.findIndex(item => item.id === itemId);
    if (index === -1) return false;

    chain.items.splice(index, 1);
    // Reorder remaining items
    chain.items.forEach((item, i) => {
      item.order = i;
    });
    chain.updatedAt = Date.now();

    return true;
  }

  /**
   * Reorder items in chain
   */
  reorderChainItems(chainId: string, itemIds: string[]): boolean {
    const chain = this.chains.get(chainId);
    if (!chain) return false;

    const newItems: ChainItem[] = [];
    for (let i = 0; i < itemIds.length; i++) {
      const item = chain.items.find(it => it.id === itemIds[i]);
      if (item) {
        newItems.push({ ...item, order: i });
      }
    }

    if (newItems.length !== chain.items.length) {
      return false;
    }

    chain.items = newItems;
    chain.updatedAt = Date.now();

    return true;
  }

  /**
   * Start a chain paste sequence
   */
  startChain(chainId: string): boolean {
    const chain = this.chains.get(chainId);
    if (!chain || chain.items.length === 0) return false;

    this.activeChain = chainId;
    this.currentIndex = 0;

    return true;
  }

  /**
   * Get the next item in the chain
   */
  getNextItem(): { content: string; index: number; total: number; isLast: boolean } | null {
    if (!this.activeChain) return null;

    const chain = this.chains.get(this.activeChain);
    if (!chain || this.currentIndex >= chain.items.length) {
      this.stopChain();
      return null;
    }

    const item = chain.items[this.currentIndex];
    const result = {
      content: item.content,
      index: this.currentIndex,
      total: chain.items.length,
      isLast: this.currentIndex === chain.items.length - 1,
    };

    this.currentIndex++;

    return result;
  }

  /**
   * Peek at current item without advancing
   */
  peekCurrentItem(): { content: string; index: number; total: number } | null {
    if (!this.activeChain) return null;

    const chain = this.chains.get(this.activeChain);
    if (!chain || this.currentIndex >= chain.items.length) return null;

    const item = chain.items[this.currentIndex];
    return {
      content: item.content,
      index: this.currentIndex,
      total: chain.items.length,
    };
  }

  /**
   * Go to previous item
   */
  previousItem(): boolean {
    if (!this.activeChain || this.currentIndex <= 0) return false;
    this.currentIndex--;
    return true;
  }

  /**
   * Reset chain to beginning
   */
  resetChain(): boolean {
    if (!this.activeChain) return false;
    this.currentIndex = 0;
    return true;
  }

  /**
   * Stop the current chain
   */
  stopChain(): void {
    this.activeChain = null;
    this.currentIndex = 0;
  }

  /**
   * Check if a chain is active
   */
  isChainActive(): boolean {
    return this.activeChain !== null;
  }

  /**
   * Get active chain info
   */
  getActiveChainInfo(): { chain: ChainConfig; currentIndex: number } | null {
    if (!this.activeChain) return null;

    const chain = this.chains.get(this.activeChain);
    if (!chain) return null;

    return {
      chain,
      currentIndex: this.currentIndex,
    };
  }

  /**
   * Get all content as single string
   */
  getChainAsString(chainId: string): string {
    const chain = this.chains.get(chainId);
    if (!chain) return '';

    return chain.items
      .sort((a, b) => a.order - b.order)
      .map(item => item.content)
      .join(chain.separator);
  }

  /**
   * Create chain from clipboard history
   */
  createChainFromHistory(name: string, contents: string[], separator: string = '\n'): ChainConfig {
    return this.createChain(name, contents, separator);
  }

  /**
   * Export chains
   */
  exportChains(): ChainConfig[] {
    return this.getAllChains();
  }

  /**
   * Import chains
   */
  importChains(chains: ChainConfig[]): void {
    for (const chain of chains) {
      this.chains.set(chain.id, chain);
    }
  }
}

export const chainPaste = new ChainPasteService();
