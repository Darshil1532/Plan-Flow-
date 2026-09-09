/**
 * Keyboard Shortcuts Registry and Event Dispatcher for PlanFlow
 * 
 * Provides unified mapping, category grouping, and key combination matching
 * for architectural drawing and CAD navigation workflows.
 */

export type ShortcutCategory = 'tools' | 'editing' | 'view' | 'navigation';

export interface KeyboardShortcut {
  id: string;
  action: string;
  category: ShortcutCategory;
  keys: string[];
  description: string;
  ctrlOrCmd?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export const SHORTCUT_REGISTRY: KeyboardShortcut[] = [
  // Tool Selection
  {
    id: 'tool-select',
    action: 'Select Tool',
    category: 'tools',
    keys: ['v'],
    description: 'Switch to selection and transform pointer',
  },
  {
    id: 'tool-wall',
    action: 'Draw Wall',
    category: 'tools',
    keys: ['w'],
    description: 'Activate continuous wall drawing tool',
  },
  {
    id: 'tool-door',
    action: 'Place Door',
    category: 'tools',
    keys: ['d'],
    description: 'Select door placement tool',
  },
  {
    id: 'tool-window',
    action: 'Place Window',
    category: 'tools',
    keys: ['n'],
    description: 'Select window placement tool',
  },
  {
    id: 'tool-measure',
    action: 'Measure Dimension',
    category: 'tools',
    keys: ['m'],
    description: 'Measure distance between two points',
  },
  {
    id: 'tool-pan',
    action: 'Pan Tool',
    category: 'tools',
    keys: ['h'],
    description: 'Activate viewport hand/pan tool',
  },

  // Editing & History
  {
    id: 'edit-undo',
    action: 'Undo',
    category: 'editing',
    keys: ['z'],
    ctrlOrCmd: true,
    description: 'Undo the previous canvas action',
  },
  {
    id: 'edit-redo',
    action: 'Redo',
    category: 'editing',
    keys: ['y'],
    ctrlOrCmd: true,
    description: 'Redo previously reverted canvas action',
  },
  {
    id: 'edit-delete',
    action: 'Delete Selected',
    category: 'editing',
    keys: ['Backspace', 'Delete'],
    description: 'Remove highlighted elements from the canvas',
  },
  {
    id: 'edit-duplicate',
    action: 'Duplicate Selection',
    category: 'editing',
    keys: ['d'],
    ctrlOrCmd: true,
    description: 'Duplicate selected elements with offset',
  },
  {
    id: 'edit-deselect',
    action: 'Deselect / Cancel',
    category: 'editing',
    keys: ['Escape'],
    description: 'Clear current tool or active selection',
  },

  // View & Snapping Controls
  {
    id: 'view-zoom-in',
    action: 'Zoom In',
    category: 'view',
    keys: ['='],
    ctrlOrCmd: true,
    description: 'Magnify canvas viewport zoom level',
  },
  {
    id: 'view-zoom-out',
    action: 'Zoom Out',
    category: 'view',
    keys: ['-'],
    ctrlOrCmd: true,
    description: 'Decrease canvas viewport zoom level',
  },
  {
    id: 'view-zoom-reset',
    action: 'Reset View / Fit to Screen',
    category: 'view',
    keys: ['0'],
    ctrlOrCmd: true,
    description: 'Reset zoom level to 100% and center canvas',
  },
  {
    id: 'view-toggle-grid',
    action: 'Toggle Grid',
    category: 'view',
    keys: ['g'],
    description: 'Show or hide the background coordinate grid',
  },
  {
    id: 'view-toggle-snap',
    action: 'Toggle Snapping',
    category: 'view',
    keys: ['s'],
    description: 'Enable or disable point and wall alignment snapping',
  },
];

/**
 * Checks if a keyboard event matches a registered shortcut definition.
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: KeyboardShortcut): boolean {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  const modifierActive = isMac ? event.metaKey : event.ctrlKey;

  if (shortcut.ctrlOrCmd && !modifierActive) return false;
  if (!shortcut.ctrlOrCmd && modifierActive) return false;
  if (shortcut.shift && !event.shiftKey) return false;
  if (shortcut.alt && !event.altKey) return false;

  const key = event.key.toLowerCase();
  return shortcut.keys.some(k => k.toLowerCase() === key);
}

/**
 * Returns a human-readable display string for a shortcut (e.g., "Ctrl + Z" or "⌘ + Z").
 */
export function formatShortcutDisplay(shortcut: KeyboardShortcut): string {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  const parts: string[] = [];

  if (shortcut.ctrlOrCmd) parts.push(isMac ? '⌘' : 'Ctrl');
  if (shortcut.alt) parts.push(isMac ? '⌥' : 'Alt');
  if (shortcut.shift) parts.push('Shift');

  const mainKey = shortcut.keys[0].toUpperCase();
  parts.push(mainKey === ' ' ? 'Space' : mainKey);

  return parts.join(' + ');
}

/**
 * Groups all registered shortcuts by functional category.
 */
export function getShortcutsByCategory(): Record<ShortcutCategory, KeyboardShortcut[]> {
  const grouped: Record<ShortcutCategory, KeyboardShortcut[]> = {
    tools: [],
    editing: [],
    view: [],
    navigation: [],
  };

  for (const shortcut of SHORTCUT_REGISTRY) {
    grouped[shortcut.category].push(shortcut);
  }

  return grouped;
}
