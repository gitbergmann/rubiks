import { OrbitControls, PerspectiveCamera } from "@react-three/drei"
import { Canvas } from "@react-three/fiber"
import { useContext, useEffect, useRef, useState } from "react";
import RubiksCube, { type ScrambleHandle } from "./components/RubiksCube";
import { InputContext } from "./components/InputProvider";


export default function App() {
    const { looking, setLooking } = useContext(InputContext);
    const [controlsEnabled, setControlsEnabled] = useState(false)
    const scrambleRef = useRef<ScrambleHandle>(null);

    useEffect(() => {
        setControlsEnabled(looking);
    }, [looking])

    /**
     * Trigger scramble and blur so [space] doesn't trigger another scramble.
     * @param event 
     */
    function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
        event.currentTarget.blur();
        scrambleRef.current!.startScramble();
    }

    return (
        <div className="h-svh w-full bg-gray-950">
            <Canvas>
                <OrbitControls enabled={controlsEnabled} />
                <PerspectiveCamera makeDefault position={[0, 0, 15]} />
                <ambientLight intensity={Math.PI / 2} />
                <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} decay={0} intensity={Math.PI} />
                <pointLight position={[-10, -10, -10]} decay={0} intensity={Math.PI} />
                <RubiksCube ref={scrambleRef} />
            </Canvas>
            <p className="hidden lg:block absolute bottom-10 text-white text-center w-full">Hold <strong>Space</strong> to rotate.</p>
            <div className="absolute bottom-10 flex justify-center lg:justify-start lg:pl-4 gap-4 w-full">
                <button className="text-white px-4 py-2 rounded bg-gray-900 hover:bg-cyan-600 cursor-pointer" onClick={handleClick}>Scramble</button>
                <button className={`block lg:hidden text-white px-4 py-2 rounded ${looking ? 'bg-cyan-600': 'bg-gray-900'}`} onClick={() => setLooking(prev => !prev)}>Rotate</button>
            </div>
        </div>
    )
}