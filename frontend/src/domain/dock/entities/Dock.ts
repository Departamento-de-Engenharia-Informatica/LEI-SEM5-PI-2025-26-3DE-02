export interface Dock {
  id?: number;
  name: string;
  terminal: string;
  berth: string;
  x: number;
  y: number;
  z: number;
  rotation: number;
  length: number;
  depth: number;
  maxDraft: number;
  numberOfSTSCranes: number;
  allowedVesselTypeIds?: number[];
}

export interface DockLocation {
  terminal: string;
  berth: string;
  x: number;
  y: number;
  z: number;
}

export interface DockSpecifications {
  length: number;
  depth: number;
  maxDraft: number;
  numberOfSTSCranes: number;
}

