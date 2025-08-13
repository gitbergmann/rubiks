import * as THREE from "three";
import { useFrame } from "@react-three/fiber"
import { useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import Cube from "./Cube";
import type { Group, Object3DEventMap } from "three";
import { InputContext } from "./InputProvider";
import Faces from "./Faces";

type CubeType = {
    x: number;
    y: number;
    z: number;
    id: number,
    position: THREE.Vector3,
    quaternion: THREE.Quaternion;
    materials: THREE.MeshStandardMaterial[];
}

export type ScrambleHandle = {
    startScramble: () => void;
};

// slight gap between cubes
const OFFSET = 0.02;
// center rubiks
const CENTER_OFFSET = 1.02;

// index + rotationAxis identify 9 cubes that make up 1 face of the rubiks cube
const groups: { index: number, rotationAxis: 'x' | 'y' | 'z' }[] = [
    { index: 2, rotationAxis: 'x' },
    { index: 0, rotationAxis: 'x' },
    { index: 2, rotationAxis: 'y' },
    { index: 0, rotationAxis: 'y' },
    { index: 2, rotationAxis: 'z' },
    { index: 0, rotationAxis: 'z' },
];

/**
 * Find the desired rotation direction.
 * 
 * @param rotationAxis 
 * @param cube 
 * @param cube2 
 */
function findDirection(rotationAxis: 'x' | 'y' | 'z', cube: CubeType, cube2: CubeType): boolean {
    let clockwise = true;
    if (rotationAxis === "x") {
        if (cube.y < cube2.y) {
            clockwise = 2 === cube.z;
        }
        else if (cube.y > cube2.y) {
            clockwise = 0 === cube.z;
        }
        else if (cube.z < cube2.z) {
            clockwise = 0 === cube.y;
        }
        else if (cube.z > cube2.z) {
            clockwise = 2 === cube.y;
        }
    }
    else if (rotationAxis === "y") {
        if (cube.x < cube2.x) {
            clockwise = 0 === cube.z;
        }
        else if (cube.x > cube2.x) {
            clockwise = 2 === cube.z;
        }
        else if (cube.z < cube2.z) {
            clockwise = 2 === cube.x;
        }
        else if (cube.z > cube2.z) {
            clockwise = 0 === cube.x;
        }
    }
    else if (rotationAxis === "z") {
        if (cube.x < cube2.x) {
            clockwise = 2 === cube.y;
        }
        else if (cube.x > cube2.x) {
            clockwise = 0 === cube.y;
        }
        else if (cube.y < cube2.y) {
            clockwise = 0 === cube.x;
        }
        else if (cube.y > cube2.y) {
            clockwise = 2 === cube.x;
        }
    }

    return clockwise;
}

/**
 * The rotation animation was done with a group,
 * when the group is removed all cubes within it snap back
 * to their original position/rotation. 
 * This function "commits" the rotation by setting the 
 * position/rotation of each individual cube of the group.
 * 
 * @param rotationAxis 
 * @param clockwise 
 * @param cube 
 */
function commitRotation(rotationAxis: 'x' | 'y' | 'z', clockwise: boolean, cube: CubeType): CubeType {
    const quartAxis = {
        x: new THREE.Vector3(1, 0, 0),
        y: new THREE.Vector3(0, 1, 0),
        z: new THREE.Vector3(0, 0, 1)
    };

    const axis = quartAxis[rotationAxis];
    const angle = clockwise ? -Math.PI / 2 : Math.PI / 2;
    const quaternion = new THREE.Quaternion().setFromAxisAngle(axis, angle);

    const positionVector = new THREE.Vector3(cube.x - 1, cube.y - 1, cube.z - 1);
    positionVector.applyQuaternion(quaternion);

    const x = Math.round(positionVector.x) + 1;
    const y = Math.round(positionVector.y) + 1;
    const z = Math.round(positionVector.z) + 1;

    const newQuaternion = quaternion.clone().multiply(cube.quaternion);

    return {
        ...cube,
        x: x,
        y: y,
        z: z,
        quaternion: newQuaternion,
        position: new THREE.Vector3(
            x + x * OFFSET - CENTER_OFFSET,
            y + y * OFFSET - CENTER_OFFSET,
            z + z * OFFSET - CENTER_OFFSET
        )
    }
}

export default function RubiksCube({ ref }: { ref: React.Ref<ScrambleHandle | null> }) {
    const groupRef = useRef<Group<Object3DEventMap> | null>(null);
    const activeGroupRef = useRef<Group<Object3DEventMap> | null>(null);
    const targetRotation = useRef(0);
    const [cubes, setCubes] = useState<CubeType[]>([]);
    const [activeCubes, setActiveCubes] = useState<CubeType[]>([]);
    const [inactiveCubes, setInactiveCubes] = useState<CubeType[]>([]);
    const [rotate, setRotate] = useState(false);
    const [clockwise, setClockwise] = useState(true);
    const { mouseDown, mouseUp, reset, clickedCubeId, enteredCubeIds } = useContext(InputContext)
    const [rotationAxis, setRotationAxis] = useState<'x' | 'y' | 'z'>('x');
    const [clickedFace, setClickedFace] = useState(0);
    const [activeGroupIndex, setActiveGroupIndex] = useState(-1);
    const [scramble, setScramble] = useState(false);
    const [scrambleCounter, setScrambleCounter] = useState(15);

    useImperativeHandle(ref, () => ({
        startScramble
    }));

    /**
     * Start scrambling.
     */
    function startScramble() {
        setScramble(true);
    }

    /**
     * Scramble the cube.
     */
    function doScramble(): void {
        if (scramble && !rotate) {
            if (0 === scrambleCounter) {
                setScramble(false);
                setScrambleCounter(15);
                return;
            }

            const clockwise = Math.random() < 0.5;
            const group = groups[Math.floor(Math.random() * groups.length)];

            setActiveGroupIndex(group.index);
            setRotationAxis(group.rotationAxis);
            splitCubes(group.index, group.rotationAxis);
            setClockwise(clockwise);
            calculateTargetRotation(clockwise);
            setRotate(true);
            setScrambleCounter(prevCounter => --prevCounter);
        }
    }

    /**
     * Set which cubes should be rotated
     * in what direction.
     */
    useEffect(() => {
        if (null !== mouseDown &&
            null !== mouseUp &&
            activeGroupRef.current &&
            !rotate) {

            if (1 > enteredCubeIds.length) {
                reset();
                return;
            }

            const group = groups[clickedFace];

            console.log('enteredCubeIds', enteredCubeIds);
            // find last entered cube on face
            const enteredCubes = enteredCubeIds.filter(id => id !== clickedCubeId);
            const lastEnteredCubes = cubes.filter(cube => enteredCubes.includes(cube.id));
            const lastEnteredCube = lastEnteredCubes.reverse().find(cube => group.index === cube[group.rotationAxis]);
            console.log('lastEnteredCube', lastEnteredCube);
            if (!lastEnteredCube) {
                reset();
                return;
            }

            // find start cube
            const cube = cubes.find(cube => cube.id === clickedCubeId);
            console.log('startCube', cube);

            // find direction
            const clockwise = findDirection(group.rotationAxis, cube!, lastEnteredCube);

            setActiveGroupIndex(group.index);
            setRotationAxis(group.rotationAxis);
            splitCubes(group.index, group.rotationAxis);

            setClockwise(clockwise);
            calculateTargetRotation(clockwise);

            setRotate(true);
            reset();
        }
    }, [mouseUp]);

    /**
     * Init cubes.
     */
    useEffect(() => {
        const cubes: CubeType[] = [];

        for (let x = 0; x < 3; x++) {
            for (let y = 0; y < 3; y++) {
                for (let z = 0; z < 3; z++) {
                    const cube = {
                        x: x, y: y, z: z,
                        id: x * 9 + y * 3 + z,
                        position: new THREE.Vector3(
                            x + x * OFFSET - CENTER_OFFSET,
                            y + y * OFFSET - CENTER_OFFSET,
                            z + z * OFFSET - CENTER_OFFSET
                        ),
                        quaternion: new THREE.Quaternion(),
                        materials: [
                            new THREE.MeshStandardMaterial({ color: 2 === x ? "hotpink" : "black" }), // right 
                            new THREE.MeshStandardMaterial({ color: 0 === x ? "orange" : "black" }), // left 
                            new THREE.MeshStandardMaterial({ color: 2 === y ? "beige" : "black" }), // top
                            new THREE.MeshStandardMaterial({ color: 0 === y ? "yellow" : "black" }), // bottom
                            new THREE.MeshStandardMaterial({ color: 2 === z ? "green" : "black" }), // front 
                            new THREE.MeshStandardMaterial({ color: 0 === z ? "blue" : "black" }), // back
                        ]
                    }
                    cubes.push(cube);
                }
            }
        }

        setInactiveCubes(cubes);
        setCubes(cubes);
    }, []);

    /**
     * Reset activeGroupRef, actives/inactives split.
     */
    useEffect(() => {
        if (0 < activeCubes.length) {
            setInactiveCubes(cubes);
            setActiveCubes([]);

            activeGroupRef.current!.rotation.set(0, 0, 0);
        }
    }, [cubes]);

    /**
     * Animate & commit rotation.
     */
    useFrame((_, delta) => {
        if (scramble && !rotate) doScramble();

        if (rotate && activeGroupRef.current) {
            const speed = Math.PI * (scramble ? 8 : 4);
            const step = speed * delta;

            // Clockwise
            if (clockwise && activeGroupRef.current.rotation[rotationAxis] > targetRotation.current) {
                activeGroupRef.current.rotation[rotationAxis] = Math.max(
                    activeGroupRef.current.rotation[rotationAxis] - step,
                    targetRotation.current
                );
            }
            // Counter-Clockwise
            else if (!clockwise && activeGroupRef.current.rotation[rotationAxis] < targetRotation.current) {
                activeGroupRef.current.rotation[rotationAxis] = Math.min(
                    activeGroupRef.current.rotation[rotationAxis] + step,
                    targetRotation.current
                );
            }
            // Target reached
            else {
                setRotate(false);
                setCubes(prevCubes =>
                    prevCubes.map(cube => {
                        if (activeGroupIndex !== cube[rotationAxis]) {
                            return { ...cube }
                        }

                        return commitRotation(rotationAxis, clockwise, cube);
                    })
                );
            }
        }
    });

    /**
     * Split cubes into active and inactive.
     * 
     * @param index 
     * @param rotationAxis 
     */
    function splitCubes(index: number, rotationAxis: 'x' | 'y' | 'z'): void {
        const actives: CubeType[] = []
        const inactives: CubeType[] = [];

        cubes.map(cube => {
            if (index === cube[rotationAxis]) {
                actives.push(cube);
            }
            else {
                inactives.push(cube);
            }
        })

        setActiveCubes(actives);
        setInactiveCubes(inactives);
    }

    /**
     * Calculates a quater rotation.
     * 
     * @param clockwise 
     */
    function calculateTargetRotation(clockwise: boolean): void {
        if (activeGroupRef.current) {
            if (clockwise) {
                targetRotation.current = activeGroupRef.current.rotation[rotationAxis] - Math.PI / 2;
            }
            else {
                targetRotation.current = activeGroupRef.current.rotation[rotationAxis] + Math.PI / 2;
            }
        }
    }

    return (
        <>
            <group ref={groupRef}>
                {inactiveCubes.map(({ id, position, quaternion, materials }) => (
                    <Cube
                        key={id}
                        cubeId={id}
                        position={position}
                        quaternion={quaternion}
                        materials={materials}
                    />
                ))}
                <group ref={activeGroupRef}>
                    {activeCubes.map(({ id, position, quaternion, materials }) => (
                        <Cube
                            key={id}
                            cubeId={id}
                            position={position}
                            quaternion={quaternion}
                            materials={materials}
                        />
                    ))}
                </group>
            </group>
            <Faces onPointerDown={setClickedFace} />
        </>
    )
}