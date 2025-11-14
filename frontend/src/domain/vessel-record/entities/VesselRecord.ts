export interface VesselRecord {
  imoNumber: string;
  name: string;
  vesselOwner: string;
  vesselOperator: string;
  length: number;
  beam: number;
  draft: number;
  vesselTypeId: number;
  vesselType?: {
    id: number;
    name: string;
  };
}

export interface VesselRecordDimensions {
  length: number;
  beam: number;
  draft: number;
}

export interface VesselRecordOwnership {
  vesselOwner: string;
  vesselOperator: string;
}

