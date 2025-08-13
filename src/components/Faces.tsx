import * as THREE from "three";

type FaceType = {
    position: THREE.Vector3;
    rotation: [number, number, number];
    id: number;
}

/**
 * Planes that lie on top of every face of the cube,
 * to easily identify which face was clicked.
 */
export default function Faces({ onPointerDown }: { onPointerDown: Function }) {
    const faces: FaceType[] = [
        { position: new THREE.Vector3(1.56, 0, 0), rotation: [0, Math.PI / 2, 0], id: 0 },
        { position: new THREE.Vector3(-1.56, 0, 0), rotation: [0, Math.PI / 2, 0], id: 1 },
        { position: new THREE.Vector3(0, 1.56, 0), rotation: [Math.PI / 2, 0, 0], id: 2 },
        { position: new THREE.Vector3(0, -1.56, 0), rotation: [Math.PI / 2, 0, 0], id: 3 },
        { position: new THREE.Vector3(0, 0, 1.56), rotation: [0, 0, 0], id: 4 },
        { position: new THREE.Vector3(0, 0, -1.56), rotation: [0, 0, 0], id: 5 },
    ];

    return (
        <>
            {faces.map(({ position, rotation, id }) => (
                <mesh
                    key={id}
                    position={position}
                    rotation={rotation}
                    onPointerDown={() => onPointerDown(id)}
                >
                    <planeGeometry args={[3, 3]} />
                    <meshPhongMaterial transparent opacity={0} side={2} />
                </mesh>
            ))}
        </>
    );
}