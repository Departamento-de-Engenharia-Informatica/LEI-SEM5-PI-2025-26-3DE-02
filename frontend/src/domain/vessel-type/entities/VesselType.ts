export interface VesselType {
  id?: number;
  name: string;
  description?: string;
  capacity: number;
  length: number;
  beam: number;
  draft: number;
  maxNumberOfRows: number;
  maxNumberOfBays: number;
  maxNumberOfTiers: number;
}

export interface VesselTypeDimensions {
  length: number;
  beam: number;
  draft: number;
}

export interface VesselTypeCargoConfiguration {
  maxNumberOfRows: number;
  maxNumberOfBays: number;
  maxNumberOfTiers: number;
}