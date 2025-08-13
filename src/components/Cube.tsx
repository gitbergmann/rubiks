import * as THREE from 'three';
import type { ThreeEvent } from "@react-three/fiber";
import { useContext, useRef, type JSX } from "react";
import { InputContext } from "./InputProvider";

type CubeProps = {
    cubeId: number;
    materials: THREE.MeshStandardMaterial[];
    quaternion: THREE.Quaternion;
} & JSX.IntrinsicElements["mesh"];

export default function Cube({ cubeId, materials, quaternion, ...props }: CubeProps) {
    const { looking, setMouseDown, setClickedCubeId, addEnteredCubeId } = useContext(InputContext);
    const myRef = useRef(null);

    /**
     * Handle user starting the click on this cube.
     * @param event 
     */
    function handlePointerDown(event: ThreeEvent<MouseEvent>): void {
        event.stopPropagation();
        console.log(cubeId);
        if(!looking) {
            setMouseDown({ x: event.clientX, y: event.clientY });
            setClickedCubeId(cubeId);
        }
    }

    /**
     * Handle entering pointers.
     * @param event 
     */
    function handlePointerEnter(event: ThreeEvent<MouseEvent>): void {
        event.stopPropagation();
        addEnteredCubeId(cubeId);
    }

    return (
        <mesh
            {...props}
            ref={myRef}
            onPointerDown={handlePointerDown}
            onPointerEnter={handlePointerEnter}
            quaternion={quaternion}
        >
            <boxGeometry args={[1, 1, 1]} />
            {materials.map((material, i) => (
                <primitive key={i} attach={`material-${i}`} object={material} />
            ))}
        </mesh>
    )
}