export type StorageAreaType = 'Yard' | 'Warehouse';

export interface StorageArea {
    id: string;
    type: StorageAreaType;
    location: string;
    maxCapacityTEU: number;
    currentOccupancyTEU: number;
    servesAllDocks: boolean;
    associatedDocks: number[];
    distanceToDock: Record<number, number>;
}