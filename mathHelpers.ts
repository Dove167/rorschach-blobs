// Helper function: squareRoot
function squareRoot(value: number): number {
    return Math.sqrt(value);
}

// Helper function: square
function square(value: number): number {
    return value * value;
}

// Function: distance
export function distance(x1: number, y1: number, x2: number, y2: number): number {
    const deltaX: number = x2 - x1;
    const deltaY: number = y2 - y1;
    return squareRoot(square(deltaX) + square(deltaY));
}
