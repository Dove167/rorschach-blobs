import { distance } from './mathHelpers';
import * as fs from 'fs';
import * as path from 'path';

// Function to process input
function processInput(input: string[]): void {
    const dataDir: string = path.join(__dirname, 'dataPoints');
    const filePath: string = path.join(dataDir, 'points.txt');
    
    // Ensure the folder exists
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir);
    }
    
    // Write user input to file
    const userInput: string = input.join(' ');
    fs.writeFileSync(filePath, userInput);
    console.log('Content saved');
    
    // Calculate distance
    const [x1, y1, x2, y2] = input.map(Number);
    const dist: number = distance(x1, y1, x2, y2);
    
    // Append distance calculation to file
    const distanceMessage: string = `The distance between your two points: (${x1},${y1}), (${x2},${y2}) is ${dist}`;
    fs.appendFileSync(filePath, `\n${distanceMessage}`);
}

// Main logic
const args: string[] = process.argv.slice(2); // Get user input
if (args.length === 4) {
    processInput(args);
} else {
    console.error('Please provide exactly four arguments (x1, y1, x2, y2).');
}
