/**
 * Multi-Clipboard Service
 * Manages 9 clipboard slots (1-9) for quick access
 */

export interface ClipboardSlot {
  id: number;
  content: string;
  type: 'text' | 'image';
  timestamp: number;
  label?: string;
}

export class MultiClipboardService {
  private slots: Map<number, ClipboardSlot> = new Map();
  private maxSlots = 9;

  constructor() {
    // Initialize empty slots
    for (let i = 1; i <= this.maxSlots; i++) {
      this.slots.set(i, {
        id: i,
        content: '',
        type: 'text',
        timestamp: 0,
      });
    }
  }

  /**
   * Set content in a specific slot
   */
  setSlot(slotId: number, content: string, type: 'text' | 'image' = 'text', label?: string): boolean {
    if (slotId < 1 || slotId > this.maxSlots) {
      return false;
    }

    this.slots.set(slotId, {
      id: slotId,
      content,
      type,
      timestamp: Date.now(),
      label,
    });

    return true;
  }

  /**
   * Get content from a specific slot
   */
  getSlot(slotId: number): ClipboardSlot | null {
    if (slotId < 1 || slotId > this.maxSlots) {
      return null;
    }

    return this.slots.get(slotId) || null;
  }

  /**
   * Get all slots
   */
  getAllSlots(): ClipboardSlot[] {
    return Array.from(this.slots.values()).sort((a, b) => a.id - b.id);
  }

  /**
   * Clear a specific slot
   */
  clearSlot(slotId: number): boolean {
    if (slotId < 1 || slotId > this.maxSlots) {
      return false;
    }

    this.slots.set(slotId, {
      id: slotId,
      content: '',
      type: 'text',
      timestamp: 0,
    });

    return true;
  }

  /**
   * Clear all slots
   */
  clearAllSlots(): void {
    for (let i = 1; i <= this.maxSlots; i++) {
      this.clearSlot(i);
    }
  }

  /**
   * Find first empty slot
   */
  findEmptySlot(): number | null {
    for (let i = 1; i <= this.maxSlots; i++) {
      const slot = this.slots.get(i);
      if (!slot?.content) {
        return i;
      }
    }
    return null;
  }

  /**
   * Auto-save to next available slot
   */
  autoSave(content: string, type: 'text' | 'image' = 'text'): number | null {
    const emptySlot = this.findEmptySlot();
    if (emptySlot) {
      this.setSlot(emptySlot, content, type);
      return emptySlot;
    }

    // If no empty slot, use the oldest one
    let oldestSlot = 1;
    let oldestTimestamp = Infinity;

    for (const [id, slot] of this.slots) {
      if (slot.timestamp < oldestTimestamp) {
        oldestTimestamp = slot.timestamp;
        oldestSlot = id;
      }
    }

    this.setSlot(oldestSlot, content, type);
    return oldestSlot;
  }

  /**
   * Swap content between two slots
   */
  swapSlots(slotA: number, slotB: number): boolean {
    const a = this.getSlot(slotA);
    const b = this.getSlot(slotB);

    if (!a || !b) return false;

    this.slots.set(slotA, { ...b, id: slotA });
    this.slots.set(slotB, { ...a, id: slotB });

    return true;
  }

  /**
   * Get slot statistics
   */
  getStats(): { total: number; used: number; empty: number } {
    let used = 0;
    for (const slot of this.slots.values()) {
      if (slot.content) used++;
    }

    return {
      total: this.maxSlots,
      used,
      empty: this.maxSlots - used,
    };
  }

  /**
   * Export slots data
   */
  export(): ClipboardSlot[] {
    return this.getAllSlots().filter(slot => slot.content);
  }

  /**
   * Import slots data
   */
  import(slots: ClipboardSlot[]): void {
    for (const slot of slots) {
      if (slot.id >= 1 && slot.id <= this.maxSlots) {
        this.slots.set(slot.id, slot);
      }
    }
  }
}

export const multiClipboard = new MultiClipboardService();
