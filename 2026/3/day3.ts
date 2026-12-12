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


        if (isTree(grid, row + step, col) && isTree(grid, row, col + step) && isTree(grid, row + step, col + step)) {
            total += 1;
        }

        step += 1;
    }

    return total;
}

let numTrees: number = 0
for (let r: number = 0; r < grid.length; r++) {
    for (let c: number = 0; c < grid[0]!.length; c++) {
        if (isTree(grid, r, c)) {
            numTrees += trees(grid, r, c);
        }
    }
}

console.log(numTrees);

