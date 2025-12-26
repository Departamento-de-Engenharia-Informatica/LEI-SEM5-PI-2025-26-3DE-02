/**
 * Placement3DModal - Modal component for interactive 3D placement
 * Renders a 3D view with placement editor for docks and storage areas
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { Sky } from 'three/examples/jsm/objects/Sky';
import { PlacementEditor, Placement, PlaceableType } from './PlacementEditor';
import { Button } from '@/presentation/components/ui/button';
import { X, Save, RotateCcw, Dock, Warehouse, Box } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// ============================================================================
// TYPES
// ============================================================================

export interface Placement3DModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (position: [number, number, number], rotation: number) => void;
    placementType: PlaceableType;
    initialRotation?: number;
    initialPosition?: [number, number, number];
    existingPlacements?: Placement[];
}

// ============================================================================
// COMPONENT
// ============================================================================

export function Placement3DModal({
    isOpen,
    onClose,
    onSave,
    placementType,
    initialPosition,
    initialRotation = 0,
    existingPlacements = [],
}: Placement3DModalProps) {
    const { t } = useTranslation();
    const containerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<PlacementEditor | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

    const [currentPlacement, setCurrentPlacement] = useState<Placement | null>(null);
    const [isPlacing, setIsPlacing] = useState(false);
    const [editorMode, setEditorMode] = useState<'translate' | 'rotate'>('translate');

    // Use refs for props that shouldn't trigger re-initialization
    const propsRef = useRef({ placementType, initialPosition, initialRotation, existingPlacements });

    // Update refs when props change
    useEffect(() => {
        propsRef.current = { placementType, initialPosition, initialRotation, existingPlacements };
    }, [placementType, initialPosition, initialRotation, existingPlacements]);

    // Initialize Three.js scene - Run once on mount
    // Initialize Three.js scene - Run when container is ready
    useEffect(() => {
        if (!isOpen || !containerRef.current) return;

        const container = containerRef.current;
        let resizeObserver: ResizeObserver | null = null;
        let animationFrameId: number;
        let isInitialized = false;

        const init = () => {
            if (isInitialized) return;
            const { clientWidth, clientHeight } = container;

            // Prevent initialization with invalid dimensions
            if (clientWidth === 0 || clientHeight === 0) return;

            const { placementType: type, initialPosition: initPos, initialRotation: initRot, existingPlacements: existing } = propsRef.current;
            console.log('[Placement3DModal] Initializing. Existing placements:', existing);

            // Renderer
            const renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: false,
            });
            renderer.setSize(clientWidth, clientHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.2;
            container.appendChild(renderer.domElement);
            rendererRef.current = renderer;

            // Scene
            const scene = new THREE.Scene();
            scene.background = new THREE.Color('#8ec5ff');
            scene.fog = new THREE.Fog(0x8ec5ff, 200, 1000);
            sceneRef.current = scene;

            // Camera
            const camera = new THREE.PerspectiveCamera(60, clientWidth / clientHeight, 0.1, 2000);
            camera.position.set(150, 120, 150);

            // Controls
            const controls = new OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.05;
            controls.minDistance = 50;
            controls.maxDistance = 500;
            controls.maxPolarAngle = Math.PI / 2.1;
            controls.target.set(0, 0, 0);

            // Lighting
            const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
            scene.add(ambientLight);

            const sunLight = new THREE.DirectionalLight(0xfff5e6, 2.0);
            sunLight.position.set(100, 80, 50);
            sunLight.castShadow = true;
            sunLight.shadow.mapSize.set(2048, 2048);
            sunLight.shadow.camera.near = 0.5;
            sunLight.shadow.camera.far = 500;
            const shadowCam = sunLight.shadow.camera as THREE.OrthographicCamera;
            shadowCam.left = -150;
            shadowCam.right = 150;
            shadowCam.top = 150;
            shadowCam.bottom = -150;
            scene.add(sunLight);

            const hemisphereLight = new THREE.HemisphereLight('#87CEEB', '#8B7355', 0.5);
            scene.add(hemisphereLight);

            // Sky
            const sky = new Sky();
            sky.scale.setScalar(450000);
            sky.material.uniforms.sunPosition.value.set(100, 20, 100);
            sky.material.uniforms.turbidity.value = 10;
            sky.material.uniforms.rayleigh.value = 2;
            scene.add(sky);

            // Water plane
            const waterGeometry = new THREE.PlaneGeometry(2000, 2000);
            const waterMaterial = new THREE.MeshStandardMaterial({
                color: '#1e90ff',
                transparent: true,
                opacity: 0.8,
                roughness: 0.3,
                metalness: 0.1,
            });
            const water = new THREE.Mesh(waterGeometry, waterMaterial);
            water.rotation.x = -Math.PI / 2;
            water.position.y = -0.5;
            water.receiveShadow = true;
            scene.add(water);

            // Port platform
            const platformSize = 220;
            const platformHeight = 3;
            const platformGeometry = new THREE.BoxGeometry(platformSize, platformHeight, platformSize);
            const platformMaterial = new THREE.MeshStandardMaterial({
                color: '#555555',
                roughness: 0.9,
                metalness: 0.1,
            });
            const platform = new THREE.Mesh(platformGeometry, platformMaterial);
            platform.position.y = platformHeight / 2;
            platform.receiveShadow = true;
            platform.castShadow = true;
            scene.add(platform);

            // Roads (visual indicators)
            const roadMaterial = new THREE.MeshStandardMaterial({
                color: '#333333',
                roughness: 0.95,
            });

            // Horizontal road
            const hRoad = new THREE.Mesh(
                new THREE.BoxGeometry(platformSize - 10, 0.2, 10),
                roadMaterial
            );
            hRoad.position.set(0, platformHeight + 0.1, 0);
            hRoad.receiveShadow = true;
            scene.add(hRoad);

            // Vertical road
            const vRoad = new THREE.Mesh(
                new THREE.BoxGeometry(10, 0.2, platformSize - 10),
                roadMaterial
            );
            vRoad.position.set(0, platformHeight + 0.1, 0);
            vRoad.receiveShadow = true;
            scene.add(vRoad);

            // Grid helper for placement
            const gridHelper = new THREE.GridHelper(platformSize, 44, 0x888888, 0x444444);
            gridHelper.position.y = platformHeight + 0.15;
            scene.add(gridHelper);

            // Edge indicators (where docks can be placed)
            const edgeIndicatorMaterial = new THREE.MeshBasicMaterial({
                color: '#00ff00',
                transparent: true,
                opacity: 0.3,
            });

            const edgeThickness = 15;
            const edges = [
                // North
                { pos: [0, platformHeight + 0.2, -platformSize / 2 - edgeThickness / 2], size: [platformSize, 0.5, edgeThickness] },
                // South
                { pos: [0, platformHeight + 0.2, platformSize / 2 + edgeThickness / 2], size: [platformSize, 0.5, edgeThickness] },
                // East
                { pos: [platformSize / 2 + edgeThickness / 2, platformHeight + 0.2, 0], size: [edgeThickness, 0.5, platformSize] },
                // West
                { pos: [-platformSize / 2 - edgeThickness / 2, platformHeight + 0.2, 0], size: [edgeThickness, 0.5, platformSize] },
            ];

            edges.forEach(({ pos, size }) => {
                const edgeIndicator = new THREE.Mesh(
                    new THREE.BoxGeometry(size[0], size[1], size[2]),
                    edgeIndicatorMaterial
                );
                edgeIndicator.position.set(pos[0], pos[1], pos[2]);
                scene.add(edgeIndicator);
            });

            // Initialize placement editor
            const editor = new PlacementEditor(scene, camera, renderer, controls, {
                platformSize,
                platformHeight,
                dockOffset: 12,
                gridSize: 5,
                roads: [
                    { cx: 0, cz: 0, halfWidth: 105, halfDepth: 5 },
                    { cx: 0, cz: 0, halfWidth: 5, halfDepth: 105 },
                ],
            }, {
                onPlacementChange: (placements) => {
                    const latest = placements[placements.length - 1];
                    if (latest) {
                        setCurrentPlacement(latest);
                    }
                },
                onSelect: (placement) => {
                    setCurrentPlacement(placement);
                },
                onPlacementUpdate: (placement) => {
                    setCurrentPlacement(placement);
                },
            });

            // Load existing placements as obstacles
            const obstacles = [...(existing || [])];
            editor.loadPlacements(obstacles);

            // If we have an initial position, add it as a SELECTED but NORMAL placement
            if (initPos && (initPos[0] !== 0 || initPos[2] !== 0)) {
                const initialPlacement: Placement = {
                    id: 'initial-placement',
                    type: type,
                    position: initPos,
                    rotation: initRot || 0,
                    dimensions: type === 'dock' ? [25, 2.4, 12] : [20, 10, 25],
                };

                // Add as a normal placement (isObstacle = false)
                editor.addPlacement(initialPlacement, false, false);
                editor.select(initialPlacement);
                setCurrentPlacement(initialPlacement);
                setIsPlacing(false);
            } else {
                // Start placing a new object immediately
                editor.startPlacement(type);
                setIsPlacing(true);
            }

            editor.enable();
            editorRef.current = editor;

            // Animation loop
            const animate = () => {
                controls.update();
                renderer.render(scene, camera);
                animationFrameId = requestAnimationFrame(animate);
            };
            animate();

            isInitialized = true;
        };

        // ResizeObserver to handle both initial load and window resizing
        resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
                if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
                    if (!isInitialized) {
                        init();
                    } else if (rendererRef.current) {
                        const w = entry.contentRect.width;
                        const h = entry.contentRect.height;
                        rendererRef.current.setSize(w, h);
                        // We rely on window resize listener for camera update typically, 
                        // but here we are observing the container directly.
                        if (sceneRef.current) {
                            // Find camera? We didn't keep a ref, but editor has it.
                            // Basic resize handling is already in window listener below, 
                            // but that listener uses containerRef.current.
                            // We can trigger it manually or just let it be.
                        }
                    }
                }
            }
        });

        resizeObserver.observe(container);

        // Immediate check in case it's already sized (e.g. re-opening)
        if (container.clientWidth > 0 && container.clientHeight > 0) {
            init();
        }

        // Cleanup
        return () => {
            if (resizeObserver) resizeObserver.disconnect();
            cancelAnimationFrame(animationFrameId);

            if (editorRef.current) {
                editorRef.current.dispose();
                editorRef.current = null;
            }
            if (rendererRef.current) {
                rendererRef.current.dispose();
                if (rendererRef.current.domElement && container.contains(rendererRef.current.domElement)) {
                    container.removeChild(rendererRef.current.domElement);
                }
                rendererRef.current = null;
            }
            sceneRef.current = null;
        };
    }, [isOpen]); // Only re-run if open state changes (or on mount/unmount)

    // Handle updates to existing placements (e.g. after async load)
    useEffect(() => {
        if (editorRef.current && existingPlacements) {
            editorRef.current.updateObstacles(existingPlacements);
        }
    }, [existingPlacements]);

    // Handle save
    const handleSave = useCallback(() => {
        if (currentPlacement) {
            onSave(currentPlacement.position, currentPlacement.rotation);
        }
    }, [currentPlacement, onSave]);

    // Handle restart placement
    const handleRestart = useCallback(() => {
        if (editorRef.current) {
            // Clear current and restart
            if (currentPlacement) {
                editorRef.current.deletePlacement(currentPlacement.id);
            }
            editorRef.current.startPlacement(placementType);
            setIsPlacing(true);
            setCurrentPlacement(null);
        }
    }, [currentPlacement, placementType]);

    if (!isOpen) return null;

    const typeIcons: Record<PlaceableType, React.ReactNode> = {
        dock: <Dock className="w-5 h-5" />,
        warehouse: <Warehouse className="w-5 h-5" />,
        yard: <Box className="w-5 h-5" />,
    };

    const typeLabels: Record<PlaceableType, string> = {
        dock: t('placement.types.dock', 'Dock'),
        warehouse: t('placement.types.warehouse', 'Warehouse'),
        yard: t('placement.types.yard', 'Container Yard'),
    };


    return createPortal(
        <div
            className="fixed inset-0 z-[9999] bg-black flex flex-col pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
        >
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-900 relative">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                            {typeIcons[placementType]}
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">
                                {t('placement.title', 'Place {{type}} in 3D View', { type: typeLabels[placementType] })}
                            </h2>
                            <p className="text-sm text-slate-400">
                                {placementType === 'dock'
                                    ? t('placement.hint.dock', 'Click on the green edge areas to place the dock')
                                    : t('placement.hint.storage', 'Click inside the platform to place (avoiding roads)')}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* 3D View */}
                <div ref={containerRef} className="flex-1 relative">
                    {/* Controls overlay */}
                    <div className="absolute top-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 text-white text-sm space-y-1 z-10">
                        <p className="font-medium text-slate-300">{t('placement.controls.title', 'Controls')}</p>
                        <p>🖱️ {t('placement.controls.rotate', 'Right-click + drag to rotate view')}</p>
                        <p>🔍 {t('placement.controls.zoom', 'Scroll to zoom')}</p>
                        <p>📍 {t('placement.controls.place', 'Click to place object')}</p>
                    </div>

                    {/* Position display */}
                    {currentPlacement && (
                        <div className="absolute top-4 right-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 text-white text-sm z-10">
                            <p className="font-medium text-slate-300 mb-2">{t('placement.position', 'Position')}</p>
                            <div className="font-mono space-y-1">
                                <p>X: <span className="text-blue-400">{currentPlacement!.position[0].toFixed(1)}</span></p>
                                <p>Y: <span className="text-green-400">{currentPlacement!.position[1].toFixed(1)}</span></p>
                                <p>Z: <span className="text-red-400">{currentPlacement!.position[2].toFixed(1)}</span></p>
                                <p className="border-t border-slate-600 pt-1 mt-1">
                                    {t('placement.rotation', 'Rotation')}: <span className="text-yellow-400">{(currentPlacement!.rotation * 180 / Math.PI).toFixed(0)}°</span>
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Legend */}
                    <div className="absolute bottom-4 left-4 bg-slate-800/90 backdrop-blur-sm rounded-lg p-3 text-white text-xs z-10">
                        <p className="font-medium text-slate-300 mb-2">{t('placement.legend', 'Legend')}</p>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-green-500/50 rounded" />
                                <span>{t('placement.legend.dockZone', 'Dock placement zone')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-gray-600 rounded" />
                                <span>{t('placement.legend.platform', 'Port platform')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-red-900/80 rounded" />
                                <span>{t('placement.legend.occupied', 'Obstacle / Occupied')}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-700 bg-slate-800 shrink-0">
                    <div className="flex gap-4 text-white text-sm">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleRestart}
                            className="text-slate-300 hover:text-white hover:bg-slate-700 p-0 h-auto"
                        >
                            <RotateCcw className="w-4 h-4 mr-2" />
                            {t('placement.restart', 'Restart')}
                        </Button>
                        <div className="flex items-center gap-2 border-l border-slate-600 pl-4 ml-2">
                            <kbd className="px-2 py-1 bg-gray-800 rounded border border-gray-600 text-xs">R</kbd>
                            <span>{t('placement.rotate', 'Rotate 90°')}</span>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="text-slate-300 border-slate-600 hover:bg-slate-700"
                        >
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleSave}
                            disabled={!currentPlacement}
                            className="bg-blue-600 hover:bg-blue-700 text-white min-w-[140px]"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            {t('placement.confirm', 'Confirm Position')}
                        </Button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );

}

export default Placement3DModal;
