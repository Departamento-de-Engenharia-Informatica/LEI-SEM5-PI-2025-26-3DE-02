/**
 * PlacementEditor - Interactive 3D Object Placement System
 * Allows drag-and-drop placement of docks and storage areas
 * with intelligent snapping:
 * - Docks snap to ocean edges adjacent to port
 * - Storage areas snap inside port, avoiding roads and overlaps
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

// ============================================================================
// TYPES
// ============================================================================

export type PlaceableType = 'dock' | 'warehouse' | 'yard';

export interface Placement {
    id: string;
    type: PlaceableType;
    position: [number, number, number];
    rotation: number;
    dimensions: [number, number, number];
    entityId?: number;
    name?: string;
}

export interface PlacementEditorConfig {
    platformSize: number;
    platformHeight: number;
    dockOffset: number;
    gridSize: number;
    roads: Array<{ cx: number; cz: number; halfWidth: number; halfDepth: number }>;
}

export interface PlacementEditorCallbacks {
    onPlacementChange?: (placements: Placement[]) => void;
    onSelect?: (placement: Placement | null) => void;
    onPlacementUpdate?: (placement: Placement) => void;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

const DEFAULT_CONFIG: PlacementEditorConfig = {
    platformSize: 220,
    platformHeight: 3,
    dockOffset: 12,
    gridSize: 5,
    roads: [
        // Main horizontal road
        { cx: 0, cz: 0, halfWidth: 110, halfDepth: 5 },
        // Main vertical road
        { cx: 0, cz: 0, halfWidth: 5, halfDepth: 110 },
    ],
};

// ============================================================================
// PLACEMENT SNAP HELPERS
// ============================================================================

export class PlacementSnapHelper {
    private config: PlacementEditorConfig;
    private existingPlacements: Placement[] = [];

    constructor(config: PlacementEditorConfig = DEFAULT_CONFIG) {
        this.config = config;
    }

    setExistingPlacements(placements: Placement[]): void {
        this.existingPlacements = placements;
    }

    /**
     * Snap dock position to ocean edge
     * Docks can only be placed on the perimeter of the platform, facing outward
     */
    snapDockToEdge(worldPos: THREE.Vector3, dockWidth: number, dockDepth: number): {
        position: [number, number, number];
        rotation: number;
        side: 'north' | 'south' | 'east' | 'west';
    } {
        const platformHalf = this.config.platformSize / 2;
        const offset = this.config.dockOffset + dockDepth / 2;

        // Determine which edge is closest
        const distToNorth = Math.abs(worldPos.z - (-platformHalf));
        const distToSouth = Math.abs(worldPos.z - platformHalf);
        const distToEast = Math.abs(worldPos.x - platformHalf);
        const distToWest = Math.abs(worldPos.x - (-platformHalf));

        const minDist = Math.min(distToNorth, distToSouth, distToEast, distToWest);

        let x = worldPos.x;
        let z = worldPos.z;
        let rotation = 0;
        let side: 'north' | 'south' | 'east' | 'west' = 'north';

        // Snap to grid along the edge
        const snapToGrid = (value: number, max: number) => {
            const gridSnapped = Math.round(value / this.config.gridSize) * this.config.gridSize;
            const halfWidth = dockWidth / 2;
            return Math.max(-max + halfWidth, Math.min(max - halfWidth, gridSnapped));
        };

        if (minDist === distToNorth) {
            side = 'north';
            x = snapToGrid(x, platformHalf);
            z = -platformHalf - offset;
            rotation = 0;
        } else if (minDist === distToSouth) {
            side = 'south';
            x = snapToGrid(x, platformHalf);
            z = platformHalf + offset;
            rotation = Math.PI;
        } else if (minDist === distToEast) {
            side = 'east';
            x = platformHalf + offset;
            z = snapToGrid(z, platformHalf);
            rotation = Math.PI / 2;
        } else {
            side = 'west';
            x = -platformHalf - offset;
            z = snapToGrid(z, platformHalf);
            rotation = -Math.PI / 2;
        }

        // Check for overlaps with existing docks on same side and nudge if needed
        const sameSideDocks = this.existingPlacements.filter(
            p => p.type === 'dock' && this.getDockSide(p.position, p.rotation) === side
        );

        // Robust overlap avoidance
        if (sameSideDocks.length > 0) {
            let collision = this.checkDockCollision(x, z, dockWidth, sameSideDocks, side);
            if (collision) {
                // Try +gridSize
                const xPlus = this.nudgePos(x, z, this.config.gridSize, side);
                if (!this.checkDockCollision(xPlus.x, xPlus.z, dockWidth, sameSideDocks, side)) {
                    x = xPlus.x;
                    z = xPlus.z;
                } else {
                    // Try -gridSize
                    const xMinus = this.nudgePos(x, z, -this.config.gridSize, side);
                    if (!this.checkDockCollision(xMinus.x, xMinus.z, dockWidth, sameSideDocks, side)) {
                        x = xMinus.x;
                        z = xMinus.z;
                    }
                }
            }
        }

        return {
            position: [x, this.config.platformHeight / 2, z],
            rotation,
            side,
        };
    }

    private nudgePos(x: number, z: number, amount: number, side: string) {
        if (side === 'north' || side === 'south') {
            return { x: x + amount, z };
        } else {
            return { x, z: z + amount };
        }
    }

    private checkDockCollision(x: number, z: number, width: number, docks: Placement[], side: string): boolean {
        for (const dock of docks) {
            if (this.docksOverlap(x, z, width, dock, side as any)) return true;
        }
        return false;
    }

    /**
     * Snap storage area position inside the platform
     * Avoids roads and overlapping with other storage areas
     */
    snapStorageInside(
        worldPos: THREE.Vector3,
        width: number,
        depth: number
    ): { position: [number, number, number]; valid: boolean } {
        const platformHalf = this.config.platformSize / 2;
        const margin = 4;
        const maxX = platformHalf - width / 2 - margin;
        const maxZ = platformHalf - depth / 2 - margin;

        // Snap to grid
        let x = Math.round(worldPos.x / this.config.gridSize) * this.config.gridSize;
        let z = Math.round(worldPos.z / this.config.gridSize) * this.config.gridSize;

        // Clamp to platform bounds
        x = Math.max(-maxX, Math.min(maxX, x));
        z = Math.max(-maxZ, Math.min(maxZ, z));

        // Check road collisions and nudge
        let attempts = 0;
        const maxAttempts = 20;

        while (this.collidesWithRoads(x, z, width / 2, depth / 2) && attempts < maxAttempts) {
            // Nudge away from road center
            const nudgeAmount = this.config.gridSize;
            if (Math.abs(x) < Math.abs(z)) {
                x += Math.sign(x || 1) * nudgeAmount;
            } else {
                z += Math.sign(z || 1) * nudgeAmount;
            }
            x = Math.max(-maxX, Math.min(maxX, x));
            z = Math.max(-maxZ, Math.min(maxZ, z));
            attempts++;
        }

        // Check for overlaps with existing storage areas
        const storageAreas = this.existingPlacements.filter(
            p => p.type === 'warehouse' || p.type === 'yard'
        );

        attempts = 0;
        while (this.collidesWithPlacements(x, z, width / 2, depth / 2, storageAreas) && attempts < maxAttempts) {
            // Spiral outward to find free space
            const angle = attempts * 0.5;
            const radius = (attempts + 1) * this.config.gridSize;
            x = worldPos.x + Math.cos(angle) * radius;
            z = worldPos.z + Math.sin(angle) * radius;
            x = Math.round(x / this.config.gridSize) * this.config.gridSize;
            z = Math.round(z / this.config.gridSize) * this.config.gridSize;
            x = Math.max(-maxX, Math.min(maxX, x));
            z = Math.max(-maxZ, Math.min(maxZ, z));
            attempts++;
        }

        const valid = !this.collidesWithRoads(x, z, width / 2, depth / 2) &&
            !this.collidesWithPlacements(x, z, width / 2, depth / 2, storageAreas);

        return {
            position: [x, this.config.platformHeight, z],
            valid,
        };
    }

    /**
     * Check if position collides with roads
     */
    private collidesWithRoads(x: number, z: number, halfW: number, halfD: number): boolean {
        for (const road of this.config.roads) {
            if (this.rectsOverlap(
                { cx: x, cz: z, halfW, halfD },
                { cx: road.cx, cz: road.cz, halfW: road.halfWidth + 2, halfD: road.halfDepth + 2 }
            )) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if position collides with existing placements
     */
    private collidesWithPlacements(
        x: number,
        z: number,
        halfW: number,
        halfD: number,
        placements: Placement[]
    ): boolean {
        for (const p of placements) {
            const pHalfW = (p.dimensions?.[0] || 20) / 2;
            const pHalfD = (p.dimensions?.[2] || 20) / 2;
            if (this.rectsOverlap(
                { cx: x, cz: z, halfW: halfW + 2, halfD: halfD + 2 },
                { cx: p.position[0], cz: p.position[2], halfW: pHalfW, halfD: pHalfD }
            )) {
                return true;
            }
        }
        return false;
    }

    private rectsOverlap(
        a: { cx: number; cz: number; halfW: number; halfD: number },
        b: { cx: number; cz: number; halfW: number; halfD: number }
    ): boolean {
        return !(
            a.cx + a.halfW < b.cx - b.halfW ||
            a.cx - a.halfW > b.cx + b.halfW ||
            a.cz + a.halfD < b.cz - b.halfD ||
            a.cz - a.halfD > b.cz + b.halfD
        );
    }

    private getDockSide(position: [number, number, number], rotation: number): 'north' | 'south' | 'east' | 'west' {
        if (Math.abs(rotation) < 0.1) return 'north';
        if (Math.abs(rotation - Math.PI) < 0.1) return 'south';
        if (Math.abs(rotation - Math.PI / 2) < 0.1) return 'east';
        return 'west';
    }

    private docksOverlap(
        x: number,
        z: number,
        width: number,
        other: Placement,
        side: 'north' | 'south' | 'east' | 'west'
    ): boolean {
        const otherWidth = other.dimensions?.[0] || 25;
        const tolerance = 2;

        if (side === 'north' || side === 'south') {
            return Math.abs(x - other.position[0]) < (width + otherWidth) / 2 + tolerance;
        } else {
            return Math.abs(z - other.position[2]) < (width + otherWidth) / 2 + tolerance;
        }
    }
}

// ============================================================================
// PLACEMENT EDITOR
// ============================================================================

export class PlacementEditor {
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private renderer: THREE.WebGLRenderer;
    private orbitControls: OrbitControls;
    private snapHelper: PlacementSnapHelper;
    private callbacks: PlacementEditorCallbacks;

    private placements: Placement[] = [];
    private placementObjects: Map<string, THREE.Object3D> = new Map();
    private selectedPlacement: Placement | null = null;
    private isPlacingNew: boolean = false;
    private placingType: PlaceableType | null = null;
    private ghostObject: THREE.Group | null = null;
    private manualRotationOffset: number = 0;

    private raycaster: THREE.Raycaster;
    private pointer: THREE.Vector2;
    private groundPlane: THREE.Mesh;

    constructor(
        scene: THREE.Scene,
        camera: THREE.PerspectiveCamera,
        renderer: THREE.WebGLRenderer,
        orbitControls: OrbitControls,
        config?: PlacementEditorConfig,
        callbacks?: PlacementEditorCallbacks
    ) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.orbitControls = orbitControls;
        this.callbacks = callbacks || {};
        this.snapHelper = new PlacementSnapHelper(config);

        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();

        // Create ground plane for raycasting
        this.groundPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(1000, 1000),
            new THREE.MeshBasicMaterial({ visible: false })
        );
        this.groundPlane.rotation.x = -Math.PI / 2;
        this.groundPlane.position.y = config?.platformHeight || 3;
        this.scene.add(this.groundPlane);

        // Bind event handlers
        this.handlePointerMove = this.handlePointerMove.bind(this);
        this.handleClick = this.handleClick.bind(this);
        this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    /**
     * Enable the placement editor
     */
    enable(): void {
        this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
        this.renderer.domElement.addEventListener('click', this.handleClick);
        window.addEventListener('keydown', this.handleKeyDown);
    }

    /**
     * Disable the placement editor
     */
    disable(): void {
        this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
        this.renderer.domElement.removeEventListener('click', this.handleClick);
        window.removeEventListener('keydown', this.handleKeyDown);
        this.cancelPlacement();
        this.deselect();
    }

    /**
     * Start placing a new object
     */
    startPlacement(type: PlaceableType): void {
        this.isPlacingNew = true;
        this.placingType = type;
        this.manualRotationOffset = 0;

        // Create ghost object for preview
        this.ghostObject = this.createGhostObject(type);
        this.ghostObject.visible = false;
        this.scene.add(this.ghostObject);
    }

    /**
     * Cancel current placement
     */
    cancelPlacement(): void {
        this.isPlacingNew = false;
        this.placingType = null;

        if (this.ghostObject) {
            this.scene.remove(this.ghostObject);
            this.ghostObject = null;
        }
    }

    /**
     * Load existing placements
     */
    loadPlacements(placements: Placement[]): void {
        // Clear existing
        this.placementObjects.forEach((obj) => this.scene.remove(obj));
        this.placementObjects.clear();
        this.placements = [];

        // Add placements - mark them as obstacles
        placements.forEach((p) => this.addPlacement(p, false, true));
        this.snapHelper.setExistingPlacements(this.placements);
    }

    /**
     * Get all placements
     */
    getPlacements(): Placement[] {
        return [...this.placements];
    }

    /**
     * Select a placement for editing
     */
    select(placement: Placement): void {
        this.selectedPlacement = placement;
        this.callbacks.onSelect?.(placement);
    }

    /**
     * Deselect current selection
     */
    deselect(): void {
        this.selectedPlacement = null;
        this.callbacks.onSelect?.(null);
    }

    /**
     * Delete a placement
     */
    deletePlacement(id: string): void {
        const index = this.placements.findIndex(p => p.id === id);
        if (index !== -1) {
            this.placements.splice(index, 1);

            const obj = this.placementObjects.get(id);
            if (obj) {
                this.scene.remove(obj);
                this.placementObjects.delete(id);
            }

            if (this.selectedPlacement?.id === id) {
                this.deselect();
            }

            this.snapHelper.setExistingPlacements(this.placements);
            this.callbacks.onPlacementChange?.([...this.placements]);
        }
    }

    /**
     * Update existing obstacle placements (e.g. from async fetch)
     */
    updateObstacles(placements: Placement[]): void {
        console.log('[PlacementEditor] Updating obstacles:', placements.length);

        // Strategy: Clear ALL placements except the one currently being placed (if any)
        const currentId = this.isPlacingNew ? null : this.selectedPlacement?.id;

        // Remove objects from scene
        this.placements.forEach(p => {
            // If it's the one we are placing/editing, keep it
            if (currentId && p.id === currentId) return;
            // If we are placing NEW, we might have a ghost object which is separate.
            // But if we confirmed it, it has an ID.

            const obj = this.placementObjects.get(p.id);
            if (obj) {
                this.scene.remove(obj);
                this.placementObjects.delete(p.id);
            }
        });

        // Filter out stored placements
        this.placements = this.placements.filter(p => currentId && p.id === currentId);

        // Add new obstacles
        placements.forEach(p => {
            if (currentId && p.id === currentId) return;
            this.addPlacement(p, false, true);
        });

        this.snapHelper.setExistingPlacements(this.placements);
    }

    /**
     * Dispose of editor resources
     */
    dispose(): void {
        this.disable();
        this.scene.remove(this.groundPlane);
        this.placementObjects.forEach((obj) => this.scene.remove(obj));
        this.placementObjects.clear();
    }

    // ========================================
    // PRIVATE METHODS
    // ========================================

    private handlePointerMove(event: PointerEvent): void {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        if (this.isPlacingNew && this.ghostObject && this.placingType) {
            this.updateGhostPosition();
        }
    }

    private handleClick(event: MouseEvent): void {
        if (this.isPlacingNew && this.placingType) {
            this.confirmPlacement();
        } else {
            this.handleSelection(event);
        }
    }

    private handleKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            if (this.isPlacingNew) {
                this.cancelPlacement();
            } else {
                this.deselect();
            }
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
            if (this.selectedPlacement) {
                this.deletePlacement(this.selectedPlacement.id);
            }
        } else if (event.key.toLowerCase() === 'r') {
            this.manualRotationOffset = (this.manualRotationOffset + Math.PI / 2) % (Math.PI * 2);
            this.updateGhostPosition();
        }
    }

    private validatePlacement(position: [number, number, number], dimensions: [number, number, number], rotation: number, ignoreId?: string): boolean {
        const box = new THREE.Box3();
        const center = new THREE.Vector3(...position);

        // Calculate size based on rotation (swap width/depth if rotated 90/270 degrees)
        const isRotated = Math.abs(Math.cos(rotation)) < 0.5;
        const width = isRotated ? dimensions[2] : dimensions[0];
        const depth = isRotated ? dimensions[0] : dimensions[2];
        const height = dimensions[1];

        box.setFromCenterAndSize(center, new THREE.Vector3(width - 0.1, height - 0.1, depth - 0.1));

        for (const p of this.placements) {
            if (p.id === ignoreId) continue;

            const pBox = new THREE.Box3();
            const pCenter = new THREE.Vector3(...p.position);
            const pRotated = Math.abs(Math.cos(p.rotation)) < 0.5;
            const pWidth = pRotated ? p.dimensions[2] : p.dimensions[0];
            const pDepth = pRotated ? p.dimensions[0] : p.dimensions[2];
            const pHeight = p.dimensions[1];

            pBox.setFromCenterAndSize(pCenter, new THREE.Vector3(pWidth - 0.1, pHeight - 0.1, pDepth - 0.1));

            if (box.intersectsBox(pBox)) {
                return false;
            }
        }
        return true;
    }

    private updateGhostPosition(): void {
        if (!this.ghostObject || !this.placingType) return;

        this.raycaster.setFromCamera(this.pointer, this.camera);
        const intersects = this.raycaster.intersectObject(this.groundPlane);

        if (intersects.length > 0) {
            const point = intersects[0].point;
            const dims = this.getDefaultDimensions(this.placingType);
            let isValid = true;

            if (this.placingType === 'dock') {
                const snapped = this.snapHelper.snapDockToEdge(
                    point,
                    dims[0],
                    dims[2]
                );
                this.ghostObject.position.set(...snapped.position);
                this.ghostObject.rotation.y = snapped.rotation + this.manualRotationOffset;

                // Validate collision
                isValid = this.validatePlacement(snapped.position, dims, this.ghostObject.rotation.y);

            } else {
                const snapped = this.snapHelper.snapStorageInside(
                    point,
                    dims[0],
                    dims[2]
                );
                this.ghostObject.position.set(...snapped.position);
                // Storage not rotated initially

                isValid = snapped.valid && this.validatePlacement(
                    snapped.position,
                    dims,
                    this.ghostObject.rotation.y
                );
            }

            // Visual feedback
            const color = isValid ? 0x00ff00 : 0xff0000;
            this.ghostObject.traverse((child) => {
                if ((child as THREE.Mesh).material) {
                    const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
                    mat.color.setHex(color);
                }
            });
            this.ghostObject.userData.isValid = isValid;

            this.ghostObject.visible = true;
        } else {
            if (Math.random() < 0.05) console.log('[PlacementEditor] No intersection found in updateGhostPosition');
        }
    }

    private confirmPlacement(): void {
        console.log('[PlacementEditor] Confirming placement');
        if (!this.ghostObject || !this.placingType || !this.ghostObject.visible) {
            console.warn('[PlacementEditor] Cannot confirm: ghost not visible or type missing', { ghost: !!this.ghostObject, type: this.placingType, visible: this.ghostObject?.visible });
            return;
        }

        if (this.ghostObject.userData.isValid === false) {
            console.warn('[PlacementEditor] Placement invalid - collision detected');
            return;
        }

        const dims = this.getDefaultDimensions(this.placingType);
        const position: [number, number, number] = [
            this.ghostObject.position.x,
            this.ghostObject.position.y,
            this.ghostObject.position.z,
        ];

        const placement: Placement = {
            id: `placement-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: this.placingType,
            position,
            rotation: this.ghostObject.rotation.y,
            dimensions: dims,
        };

        this.addPlacement(placement, true, false); // New placements are NOT obstacles immediately? Or yes? 
        // When we confirm, it becomes part of "existing". 
        // But for visual purposes, the user just placed it. It should look "normal" (not red), unless we want to show it as "placed".
        // The requirement "Display already existing docks in red" refers to "obstacles".
        // The one we JUST placed is arguably an obstacle for the NEXT one?
        // But usually, the one we are editing is the "current" one.
        // Once confirmed, it's done. 
        // So passing isObstacle=false ensures it renders with normal colors.

        this.cancelPlacement();

        // Auto-select the newly added placement so the user can immediately refine it
        this.select(placement);
    }

    public addPlacement(placement: Placement, notify: boolean, isObstacle: boolean = false): void {
        // Create visual representation
        const obj = this.createPlacementObject(placement, isObstacle);
        obj.position.set(...placement.position);
        obj.rotation.y = placement.rotation;

        this.scene.add(obj);
        this.placementObjects.set(placement.id, obj);
        this.placements.push(placement);
        this.snapHelper.setExistingPlacements(this.placements);

        if (notify) {
            this.callbacks.onPlacementChange?.([...this.placements]);
        }
    }

    private handleSelection(event: MouseEvent): void {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.pointer, this.camera);
        const objects = Array.from(this.placementObjects.values());
        const intersects = this.raycaster.intersectObjects(objects, true);

        if (intersects.length > 0) {
            // Find the placement that was clicked
            let clickedObj = intersects[0].object;
            let foundId = this.findPlacementId(clickedObj);
            while (clickedObj.parent && !foundId) {
                clickedObj = clickedObj.parent;
                foundId = this.findPlacementId(clickedObj);
            }

            if (foundId) {
                const placement = this.placements.find(p => p.id === foundId);
                if (placement) {
                    this.select(placement);
                }
            }
        } else {
            this.deselect();
        }
    }

    private findPlacementId(obj: THREE.Object3D): string | undefined {
        for (const [id, placementObj] of this.placementObjects.entries()) {
            if (placementObj === obj || this.isDescendant(obj, placementObj)) {
                return id;
            }
        }
        return undefined;
    }

    private isDescendant(child: THREE.Object3D, parent: THREE.Object3D): boolean {
        let current: THREE.Object3D | null = child;
        while (current) {
            if (current === parent) return true;
            current = current.parent;
        }
        return false;
    }

    private updatePlacementFromObject(placement: Placement): void {
        const obj = this.placementObjects.get(placement.id);
        if (!obj) return;

        const dims = placement.dimensions;

        // Apply snapping based on type
        if (placement.type === 'dock') {
            const snapped = this.snapHelper.snapDockToEdge(
                obj.position,
                dims[0],
                dims[2]
            );
            obj.position.set(...snapped.position);
            obj.rotation.y = snapped.rotation;
            placement.position = snapped.position;
            placement.rotation = snapped.rotation;
        } else {
            const snapped = this.snapHelper.snapStorageInside(
                obj.position,
                dims[0],
                dims[2]
            );
            obj.position.set(...snapped.position);
            placement.position = snapped.position;
        }

        this.callbacks.onPlacementChange?.([...this.placements]);
        this.callbacks.onPlacementUpdate?.({ ...placement });
    }

    private createGhostObject(type: PlaceableType): THREE.Group {
        const group = new THREE.Group();
        const dims = this.getDefaultDimensions(type);

        const material = new THREE.MeshStandardMaterial({
            color: type === 'dock' ? 0x8B7355 : (type === 'yard' ? 0x3B82F6 : 0xD2691E),
            transparent: true,
            opacity: 0.6,
        });

        const geometry = new THREE.BoxGeometry(dims[0], dims[1], dims[2]);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = dims[1] / 2;

        group.add(mesh);
        return group;
    }

    private createPlacementObject(placement: Placement, isObstacle: boolean): THREE.Group {
        const group = new THREE.Group();
        const dims = placement.dimensions;

        const colorMap: Record<PlaceableType, number> = {
            'dock': 0x8B7355,
            'warehouse': 0xD2691E,
            'yard': 0x3B82F6,
        };

        // If it's an obstacle, use Red/DarkRed to indicate "Occupied"
        const color = isObstacle ? 0x8B0000 : colorMap[placement.type];

        const material = new THREE.MeshStandardMaterial({
            color: color,
            metalness: 0.2,
            roughness: 0.8,
            transparent: isObstacle, // Slightly transparent if it's an obstacle? Or opaque but red?
            opacity: isObstacle ? 0.9 : 1.0,
        });

        const geometry = new THREE.BoxGeometry(dims[0], dims[1], dims[2]);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = dims[1] / 2;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (isObstacle) {
            // Add a red outline to emphasize it's blocked
            const edges = new THREE.EdgesGeometry(geometry);
            const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xff0000 }));
            line.position.y = dims[1] / 2;
            group.add(line);
        }

        group.add(mesh);
        group.userData.placementId = placement.id;

        return group;
    }

    private getDefaultDimensions(type: PlaceableType): [number, number, number] {
        switch (type) {
            case 'dock':
                return [25, 2.4, 12];
            case 'warehouse':
                return [20, 10, 25];
            case 'yard':
                return [30, 5, 30];
            default:
                return [20, 10, 20];
        }
    }
}

export default PlacementEditor;
