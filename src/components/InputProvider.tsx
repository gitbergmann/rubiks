import { createContext, useEffect, useRef, useState } from "react";

type InputContextType = {
    looking: boolean;
    setLooking: React.Dispatch<React.SetStateAction<boolean>>;
    clickedCubeId: number;
    mouseDown: { x: number; y: number } | null;
    mouseUp: { x: number; y: number } | null;
    setMouseDown: React.Dispatch<React.SetStateAction<{ x: number; y: number } | null>>;
    setClickedCubeId: (cubeId: number) => void;
    enteredCubeIds: number[],
    addEnteredCubeId: Function;
    reset: () => void;
};

export const InputContext = createContext<InputContextType>({
    looking: false,
    setLooking: () => {},
    clickedCubeId: -1,
    mouseDown: null,
    mouseUp: null,
    setMouseDown: () => { },
    setClickedCubeId: () => { },
    enteredCubeIds: [],
    addEnteredCubeId: () => { },
    reset: () => { },
});

export function InputProvider({ children }: { children: React.ReactNode }) {
    const [looking, setLooking] = useState(false);
    const [mouseDown, setMouseDown] = useState<{ x: number; y: number } | null>(null);
    const [mouseUp, setMouseUp] = useState<{ x: number; y: number } | null>(null);
    const cubeIdRef = useRef(-1);
    const [enteredCubeIds, setEnteredCubeIds] = useState<number[]>([]);

    /**
     * Set up window event listeners.
     */
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => (event.code === 'Space') ? setLooking(true) : null;
        const onKeyUp = (event: KeyboardEvent) => (event.code === 'Space') ? setLooking(false) : null;
        const onMouseUp = (event: MouseEvent) => { setMouseUp({ x: event.clientX, y: event.clientY }) };
        const onTouchEnd = (event: TouchEvent) => { setMouseUp({ x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY }) };

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("mouseup", onMouseUp);
        window.addEventListener("touchend", onTouchEnd);

        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("mouseup", onMouseUp);
        };
    }, []);

    /**
     * Reset states.
     */
    function reset(): void {
        setMouseDown(null);
        setMouseUp(null);
        setEnteredCubeIds([]);
        cubeIdRef.current = -1;
    }

    /**
     * Set ref to cube id.
     * @param id 
     */
    function setClickedCubeId(id: number): void {
        cubeIdRef.current = id;
    }

    /**
     * Add cube id to state.
     * @param id 
     */
    function addEnteredCubeId(id: number): void {
        if (-1 !== cubeIdRef.current) {
            setEnteredCubeIds(prev => {
                return [...prev, id];
            })
        }
    }

    const ctx: InputContextType = {
        looking,
        setLooking,
        clickedCubeId: cubeIdRef.current,
        mouseDown,
        mouseUp,
        setMouseDown,
        setClickedCubeId,
        enteredCubeIds,
        addEnteredCubeId,
        reset
    }

    return (
        <InputContext.Provider value={ctx}>
            {children}
        </InputContext.Provider>
    );
}