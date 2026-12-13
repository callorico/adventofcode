import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): string[] {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    const lines: string[] = content.split('\n');

    const grid: string[] = [];
    for (const line of lines) {
        const trimmed: string = line.trim();
        if (trimmed.length === 0) {
            continue;
        }

        grid.push(trimmed);
    }

    return grid;
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const grid: string[] = parseValues(values.path!);

function isTree(grid: string[], row: number, col: number): boolean {
    return grid[row]![col]! === "#";
}

function trees(grid: string[], row: number, col: number): number {
    let step: number = 1;
    let total = 0;
    while (true) {
        // Bounds check
        if (row + step >= grid[0]!.length || col + step >= grid.length) {
            break;
        }

        // This should become a loop where we rotate around the starting point.
        let run: number = 0;
        if (isTree(grid, row + step, col) && isTree(grid, row, col + step) && isTree(grid, row + step, col + step)) {
            total += 1;
        }

        step += 1;
    }

    return total;
}

function canonicalPolygon(points: Array<[number, number]>) {
    const copy: Array<[number, number]> = Array.from(points);
    return copy.sort(([r1,c1],[r2,c2]) => {
        if (r1 !== r2) {
            return r2 - r1;
        } else {
            return c2 - c1;
        }
    });
}

// Part 1
// let numTrees: number = 0
// for (let r: number = 0; r < grid.length; r++) {
//     for (let c: number = 0; c < grid[0]!.length; c++) {
//         if (isTree(grid, r, c)) {
//             numTrees += trees(grid, r, c);
//         }
//     }
// }
// console.log(numTrees);

const treeCoordinates: Array<[number, number]> = [];
const treeSet: Set<string> = new Set();
for (let r: number = 0; r < grid.length; r++) {
    for (let c: number = 0; c < grid[0]!.length; c++) {
        if (isTree(grid, r, c)) {
            treeCoordinates.push([r, c]);
            treeSet.add(JSON.stringify([r, c]));
        }
    }
}

// console.log(treeCoordinates);

const squareSet: Set<String> = new Set();
for (let i: number = 0; i < treeCoordinates.length - 1; i++) {
    for (let j: number = i + 1; j < treeCoordinates.length; j++) {
        // Go through each pair and assume that is part of a square. Look for the other
        // two corners and check to see if a tree exists at the point.

        const [r1, c1] = treeCoordinates[i]!;
        const [r2, c2] = treeCoordinates[j]!;

        const rDelta: number = r2 - r1;
        const cDelta: number = c2 - c1;

        // console.log(`${r1},${c1} -> ${r2},${c2} [${rDelta},${cDelta}]`);

        const r3: number = r1 - cDelta;
        const c3: number = c1 + rDelta;

        const r4: number = r2 - cDelta;
        const c4: number = c2 + rDelta;

        if (treeSet.has(JSON.stringify([r3, c3])) && treeSet.has(JSON.stringify([r4, c4]))) {
            // console.log(`SQUARE: ${r1},${c1} ${r2},${c2}, ${r3},${c3}, ${r4},${c4}`);
            // Tree square exists. Convert it to canonical format and save it if we didn't already count it.
            // Create a canonical square serialization
            const square = canonicalPolygon([[r1, c1], [r2, c2], [r3, c3], [r4, c4]]);
            squareSet.add(JSON.stringify(square));
        }
    }
}


console.log(squareSet);
console.log(squareSet.size);
