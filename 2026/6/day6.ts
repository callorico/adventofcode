import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): Array<[number, number[]]> {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    const lines: string[] = content.split('\n');

    const connections: Array<[number, number[]]> = [];
    for (const line of lines) {
        const trimmed: string = line.trim();
        if (trimmed.length === 0) {
            continue;
        }

        const [firstLight, connectedLights] = trimmed.split("-", 2);
        connections.push([
            Number(firstLight),
            connectedLights!.split(",").map(light => Number(light))
        ]);
    }

    return connections;
}

function removeLight(edges: Map<number, Set<number>>, light: number) {
    if (edges.delete(light)) {
        // Also remove it from anything else that might be connected to it.
        for (const connections of edges.values()) {
            connections.delete(light);
        }
    }
}

function getCoordinate(grid: Map<string, number>, targetLight: number): [number, number] | undefined {
    for (const [coordinate, light] of grid.entries()) {
        if (light === targetLight) {
            return JSON.parse(coordinate)!;
        }
    }
}

function rotate(grid: Map<string, number>, side: number): Map<string, number> {
    const copy: Map<string, number> = new Map();

    for (let c = 0; c < side; c++) {
        for (let r = 0; r < side; r++) {
            const light: number = grid.get(JSON.stringify([r, c]))!;
            copy.set(JSON.stringify([side - c - 1, r]), light);
        }
    }

    return copy;
}

function flipRows(grid: Map<string, number>, side: number): Map<string, number> {
    const copy: Map<string, number> = new Map();

    for (let r = 0; r < side; r++) {
        for (let c = 0; c < side; c++) {
            const light: number = grid.get(JSON.stringify([r, c]))!;
            copy.set(JSON.stringify([side - r - 1, c]), light);
        }
    }

    return copy;
}

function flipCols(grid: Map<string, number>, side: number): Map<string, number> {
    const copy: Map<string, number> = new Map();

    for (let r = 0; r < side; r++) {
        for (let c = 0; c < side; c++) {
            const light: number = grid.get(JSON.stringify([r, c]))!;
            copy.set(JSON.stringify([r, side - c - 1]), light);
        }
    }

    return copy;
}

function delta(pt: [number, number], pt2: [number, number]): [number, number] {
    return [pt2[0] - pt[0], pt2[1] - pt[1]];
}

function printGrid(grid: Map<string, number>, side: number) {
    for (let r = side - 1; r >= 0; r--) {
        let row = [];
        for (let c = 0; c < frontier; c++) {
            row.push(grid.get(JSON.stringify([r, c]))!);
        }

        console.log(row.join(" "));
    }
}

function* adjacentLights(edges: Map<number, Set<number>>, adjacent: Set<number>) : Generator<number> {
    for (const [light, connections] of edges.entries()) {
        // console.log(`Considering ${light} ${connections} against ${adjacent}`)
        if (connections.isSupersetOf(adjacent)) {
            yield light;
        }
    }
}

function* findLight(row: number, col: number, grid: Map<string, number>, edges: Map<number, Set<number>>) : Generator<number> {
    // Get lights adjacent to the specified position
    const adjacent: Set<number> = new Set();
    for (const [rowDelta, colDelta] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const adjacentLight: number | undefined = grid.get(JSON.stringify([row + rowDelta!, col + colDelta!]));
        if (adjacentLight !== undefined) {
            adjacent.add(adjacentLight);
        }
    }

    // console.log(adjacent);

    // Find candidate lights that are adjacent to each of the above lights
    for (const candidate of adjacentLights(edges, adjacent)) {
        yield candidate;
    }
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const connections: Array<[number, number[]]> = parseValues(values.path!);
// console.log(connections);

const edges: Map<number, Set<number>> = new Map();
// Create connections in both directions
for (const [source, targets] of connections) {
    const connections = edges.getOrInsertComputed(source, () => new Set());
    for (const target of targets) {
        connections.add(target);

        const reverseConnections = edges.getOrInsertComputed(target, () => new Set());
        reverseConnections.add(source);
    }
}

// console.log(edges);

// Find the corners
const corners = edges.entries().filter(([light, connections]) => connections.size == 2);

const remainingLights: Set<number> = new Set(edges.keys());

// Assume first one is bottom left and then start growing the frontier out towards the top
// right.
const bottomLeft: number = corners.next()!.value![0];
// console.log(bottomLeft);
remainingLights.delete(bottomLeft);

// Generate coordinates for each light
const grid: Map<string, number> = new Map();
grid.set(JSON.stringify([0, 0]), bottomLeft);

let frontier = 1;
while (remainingLights.size > 0) {
    for (let r = 0; r <= frontier; r++) {
        for (let c = 0; c <= frontier; c++) {
            if (!grid.get(JSON.stringify([r, c]))) {
                // console.log(`Finding light for (${r}, ${c})`);
                for (const candidate of findLight(r, c, grid, edges)) {
                    // console.log(`Candidate light is ${candidate}`)
                    if (remainingLights.has(candidate)) {
                        grid.set(JSON.stringify([r, c]), candidate);
                        remainingLights.delete(candidate);
                        // console.log(grid);
                        break;
                    }
                }
            }
        }
    }

    frontier += 1;
}
console.log(frontier);

// Expected coordinates for main input
// 1: (47. 30)
// 2: (29, 56)
// 3: (56, 35)

// For the small grid
// 1: (11, 20)
// 2: (10, 22)
// 3: (12, 20)

// Flip and rotate the grid. For each orientation check whether the deltas to the non-offset coordinate match. If so,
// then this is the right orientation.

const flippedGrids = [grid, flipRows(grid, frontier), flipCols(grid, frontier)];
let targetCoordinate: [number, number] | null = null;
for (let g of flippedGrids) {
    for (let r = 0; r < 4; r++) {
        g = rotate(g, frontier);
        // console.log("Grid orientation");
        // printGrid(g, frontier);

        const deltas: Set<string> = new Set();
        const c1 = getCoordinate(g, 1)!;
        const d1 = delta(c1, [47, 30]);
        // const d1 = delta(c1, [11, 20]);
        deltas.add(JSON.stringify(d1));
        // console.log(d1);
        const c2 = getCoordinate(g, 2)!;
        const d2 = delta(c2, [29, 59]);
        // const d2 = delta(c2, [10, 22]);
        // console.log(d2);
        deltas.add(JSON.stringify(d2));
        const c3 = getCoordinate(g, 3)!;
        const d3 = delta(c3, [56, 35]);
        // const d3 = delta(c3, [12, 20]);
        // console.log(d3);
        deltas.add(JSON.stringify(d3));


        if (deltas.size === 1) {
            // This is the right orientation!
            const target = getCoordinate(g, 2026)!
            // const target = getCoordinate(g, 7)!
            targetCoordinate = [target[0] + d1[0], target[1] + d1[1]];
            break;
        }
    }

    if (targetCoordinate !== null) {
        break;
    }
}

console.log("Found match")
console.log(targetCoordinate);

// // Part 1
// // Remove lights that have less than 4 connections until there is just 1 left.
// // That is the center.
// while (edges.size > 1) {
//     const perimeter: Array<number> = [];
//     for (const [light, targets] of edges.entries()) {
//         if (targets.size < 4) {
//             perimeter.push(light);
//         }

//     }

//     // TODO: Muddle through the syntax here...
//     // const perimeter: Array<number> = edges.entries().filter(
//     //     ([light, targets], _a) => targets.size < 4
//     // ).map(
//     //     ([number, _b], _c) => number
//     // );

//     for (const light of perimeter) {
//         removeLight(edges, light);
//     }
// }

// const centerLight: number = edges.keys().next().value!;
