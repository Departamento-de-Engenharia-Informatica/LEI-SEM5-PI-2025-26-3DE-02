/**
 * ModelLoader - GLTF/GLB 3D Model Loading Service
 * Loads external 3D models with caching and procedural fallback support
 */

import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';

// ============================================================================
// TYPES
// ============================================================================

export type ModelType =
    | 'dock'
    | 'warehouse'
    | 'yard'
    | 'vessel-cargo'
    | 'vessel-container'
    | 'vessel-tanker'
    | 'vessel-passenger'
    | 'crane'
    | 'truck'
    | 'port-platform';

export interface ModelConfig {
    path: string;
    scale: number;
    rotationY?: number;
    offsetY?: number;
}

export interface LoadedModel {
    scene: THREE.Group;
    animations: THREE.AnimationClip[];
}

// ============================================================================
// MODEL CONFIGURATION
// Sources: Sketchfab (CC), Kenney.nl, Poly Pizza
// ============================================================================

const MODEL_CONFIGS: Record<ModelType, ModelConfig> = {
    // Port infrastructure
    'dock': {
        path: '/models/dock.glb',
        scale: 1.0,
        offsetY: 0,
    },
    'warehouse': {
        path: '/models/warehouse.glb',
        scale: 1.0,
        offsetY: 0,
    },
    'yard': {
        path: '/models/yard.glb',
        scale: 1.0,
        offsetY: 0,
    },
    'port-platform': {
        path: '/models/port-platform.glb',
        scale: 1.0,
        offsetY: 0,
    },

    // Vessels
    'vessel-cargo': {
        path: '/models/vessel-cargo.glb',
        scale: 1.0,
        rotationY: Math.PI / 2,
        offsetY: 0,
    },
    'vessel-container': {
        path: '/models/vessel-container.glb',
        scale: 1.0,
        rotationY: Math.PI / 2,
        offsetY: 0,
    },
    'vessel-tanker': {
        path: '/models/vessel-tanker.glb',
        scale: 1.0,
        rotationY: Math.PI / 2,
        offsetY: 0,
    },
    'vessel-passenger': {
        path: '/models/vessel-passenger.glb',
        scale: 1.0,
        rotationY: Math.PI / 2,
        offsetY: 0,
    },

    // Resources
    'crane': {
        path: '/models/crane.glb',
        scale: 1.0,
        offsetY: 0,
    },
    'truck': {
        path: '/models/truck.glb',
        scale: 1.0,
        offsetY: 0,
    },
};

// ============================================================================
// MODEL LOADER CLASS
// ============================================================================

class ModelLoaderService {
    private cache: Map<string, LoadedModel> = new Map();
    private loadingPromises: Map<string, Promise<LoadedModel | null>> = new Map();
    private gltfLoader: GLTFLoader;
    private dracoLoader: DRACOLoader;
    private initialized = false;

    constructor() {
        this.gltfLoader = new GLTFLoader();
        this.dracoLoader = new DRACOLoader();

        // Use CDN for Draco decoder (for compressed GLTF files)
        this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
        this.gltfLoader.setDRACOLoader(this.dracoLoader);
    }

    /**
     * Initialize the loader (call once at app startup)
     */
    async initialize(): Promise<void> {
        if (this.initialized) return;

        // Preload commonly used models
        await Promise.allSettled([
            this.loadModel('dock'),
            this.loadModel('warehouse'),
            this.loadModel('yard'),
        ]);

        this.initialized = true;
    }

    /**
     * Load a model by type, with caching
     */
    async loadModel(type: ModelType): Promise<LoadedModel | null> {
        const config = MODEL_CONFIGS[type];
        if (!config) {
            console.warn(`[ModelLoader] Unknown model type: ${type}`);
            return null;
        }

        const cacheKey = config.path;

        // Return cached model
        if (this.cache.has(cacheKey)) {
            return this.cloneModel(this.cache.get(cacheKey)!);
        }

        // Return existing loading promise to avoid duplicate loads
        if (this.loadingPromises.has(cacheKey)) {
            const result = await this.loadingPromises.get(cacheKey);
            return result ? this.cloneModel(result) : null;
        }

        // Start loading
        const loadPromise = this.loadGLTF(config);
        this.loadingPromises.set(cacheKey, loadPromise);

        try {
            const model = await loadPromise;
            if (model) {
                this.cache.set(cacheKey, model);
                return this.cloneModel(model);
            }
            return null;
        } finally {
            this.loadingPromises.delete(cacheKey);
        }
    }

    /**
     * Load GLTF file and apply configuration
     */
    private async loadGLTF(config: ModelConfig): Promise<LoadedModel | null> {
        return new Promise((resolve) => {
            this.gltfLoader.load(
                config.path,
                (gltf: GLTF) => {
                    const scene = gltf.scene.clone();

                    // Apply scale
                    scene.scale.setScalar(config.scale);

                    // Apply rotation if specified
                    if (config.rotationY) {
                        scene.rotation.y = config.rotationY;
                    }

                    // Apply Y offset
                    if (config.offsetY) {
                        scene.position.y = config.offsetY;
                    }

                    // Enable shadows on all meshes
                    scene.traverse((child) => {
                        if ((child as THREE.Mesh).isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                        }
                    });

                    console.log(`[ModelLoader] Successfully loaded: ${config.path}`);
                    resolve({
                        scene,
                        animations: gltf.animations || [],
                    });
                },
                (progress) => {
                    // Optional: track loading progress
                    const percent = (progress.loaded / progress.total * 100).toFixed(1);
                    console.debug(`[ModelLoader] Loading ${config.path}: ${percent}%`);
                },
                (error) => {
                    console.warn(`[ModelLoader] Failed to load ${config.path}:`, error);
                    resolve(null);
                }
            );
        });
    }

    /**
     * Clone a loaded model for reuse
     */
    private cloneModel(model: LoadedModel): LoadedModel {
        return {
            scene: model.scene.clone(),
            animations: model.animations.map(clip => clip.clone()),
        };
    }

    /**
     * Check if a model type has an available GLTF file
     */
    async isModelAvailable(type: ModelType): Promise<boolean> {
        const config = MODEL_CONFIGS[type];
        if (!config) return false;

        // Check cache first
        if (this.cache.has(config.path)) return true;

        // Try to load
        const model = await this.loadModel(type);
        return model !== null;
    }

    /**
     * Get configuration for a model type
     */
    getConfig(type: ModelType): ModelConfig | undefined {
        return MODEL_CONFIGS[type];
    }

    /**
     * Clear the model cache
     */
    clearCache(): void {
        this.cache.forEach((model) => {
            model.scene.traverse((child) => {
                if ((child as THREE.Mesh).geometry) {
                    (child as THREE.Mesh).geometry.dispose();
                }
                if ((child as THREE.Mesh).material) {
                    const mesh = child as THREE.Mesh;
                    const materials = Array.isArray(mesh.material)
                        ? mesh.material as THREE.Material[]
                        : [mesh.material as THREE.Material];
                    materials.forEach((mat) => mat.dispose());
                }
            });
        });
        this.cache.clear();
    }

    /**
     * Dispose of the loader
     */
    dispose(): void {
        this.clearCache();
        this.dracoLoader.dispose();
    }
}

// Export singleton instance
export const modelLoader = new ModelLoaderService();

export default modelLoader;
