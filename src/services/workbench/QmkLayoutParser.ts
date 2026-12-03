import KeyModel from '../../models/KeyModel';
import { KeyOp } from '../../gen/types/KeyboardDefinition';

const DEFAULT_KEY_COLOR = '#cccccc';

export const KEY_WIDTH_PRESETS = [
  1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 6, 6.25, 6.5, 7,
];
export const KEY_HEIGHT_PRESETS = [1, 1.25, 1.5, 2];

const SIGNED_DECIMAL_RE = /^-?\d+(\.\d+)?$/;

export function parseRotationAngle(raw: string): number | null {
  const trimmed = raw.trim();
  if (!SIGNED_DECIMAL_RE.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) {
    return null;
  }
  return parsed === 0 ? 0 : parsed;
}

export function parseRotationOrigin(raw: string): number | null {
  const trimmed = raw.trim();
  if (!SIGNED_DECIMAL_RE.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < -100 || parsed > 100) {
    return null;
  }
  return parsed === 0 ? 0 : parsed;
}

export function applyKeySize(
  key: QmkLayoutKey,
  w: number,
  h: number
): QmkLayoutKey {
  const next: QmkLayoutKey = { ...key };
  if (w === 1) {
    delete next.w;
  } else {
    next.w = w;
  }
  if (h === 1) {
    delete next.h;
  } else {
    next.h = h;
  }
  return next;
}

export function applyKeyRotation(
  key: QmkLayoutKey,
  r: number,
  rx: number,
  ry: number
): QmkLayoutKey {
  const next: QmkLayoutKey = { ...key };
  if (r === 0) {
    delete next.r;
    delete next.rx;
    delete next.ry;
    return next;
  }
  next.r = r;
  if (rx === 0) {
    delete next.rx;
  } else {
    next.rx = rx;
  }
  if (ry === 0) {
    delete next.ry;
  } else {
    next.ry = ry;
  }
  return next;
}

export type QmkLayoutKey = {
  matrix: [number, number]; // [row, col]
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
  rx?: number;
  ry?: number;
};

type QmkLayoutDefinition = {
  layout: QmkLayoutKey[];
};

type QmkLayouts = {
  [layoutName: string]: QmkLayoutDefinition;
};

export type LayoutViewContent = {
  keyModels: KeyModel[];
  width: number;
  height: number;
  left: number;
  top: number;
};

export function qmkLayoutKeyToKeyModel(key: QmkLayoutKey): KeyModel {
  const [row, col] = key.matrix;
  const location = `${row},${col}`;

  const op: KeyOp = {
    w: key.w ?? 1,
    h: key.h ?? 1,
  };

  return new KeyModel(
    op,
    location,
    key.x,
    key.y,
    DEFAULT_KEY_COLOR,
    key.r ?? 0,
    key.rx ?? 0,
    key.ry ?? 0,
    null
  );
}

export function qmkLayoutToKeyModels(layout: QmkLayoutKey[]): KeyModel[] {
  return layout.map(qmkLayoutKeyToKeyModel);
}

export function getLayoutViewContent(keyModels: KeyModel[]): LayoutViewContent {
  let right = 0;
  let bottom = 0;
  let left = Infinity;
  let top = Infinity;

  keyModels.forEach((model) => {
    right = Math.max(right, model.endRight);
    bottom = Math.max(bottom, model.endBottom);
    left = Math.min(left, model.startLeft);
    top = Math.min(top, model.top);
  });

  return {
    keyModels,
    width: right - left,
    height: bottom - top,
    left,
    top,
  };
}

export function parseQmkKeyboardJson(content: string): {
  layoutNames: string[];
  getKeyModels: (layoutName: string) => KeyModel[];
  getLayoutKeys: (layoutName: string) => QmkLayoutKey[];
  getLayoutViewContent: (layoutName: string) => LayoutViewContent;
} {
  const json = JSON.parse(content);
  const layouts: QmkLayouts = json.layouts ?? {};
  const layoutNames = Object.keys(layouts);

  return {
    layoutNames,
    getKeyModels(layoutName: string): KeyModel[] {
      const layoutDef = layouts[layoutName];
      if (!layoutDef) {
        throw new Error(`Layout "${layoutName}" not found`);
      }
      return qmkLayoutToKeyModels(layoutDef.layout);
    },
    getLayoutKeys(layoutName: string): QmkLayoutKey[] {
      const layoutDef = layouts[layoutName];
      if (!layoutDef) {
        throw new Error(`Layout "${layoutName}" not found`);
      }
      return layoutDef.layout;
    },
    getLayoutViewContent(layoutName: string): LayoutViewContent {
      const keyModels = this.getKeyModels(layoutName);
      return getLayoutViewContent(keyModels);
    },
  };
}
