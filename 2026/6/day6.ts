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

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const connections: Array<[number, number[]]> = parseValues(values.path!);
console.log(connections);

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

console.log(edges);

// Part 1
// Remove lights that have less than 4 connections until there is just 1 left.
// That is the center.
while (edges.size > 1) {
    const perimeter: Array<number> = [];
    for (const [light, targets] of edges.entries()) {
        if (targets.size < 4) {
            perimeter.push(light);
        }

    }

    // TODO: Muddle through the syntax here...
    // const perimeter: Array<number> = edges.entries().filter(
    //     ([light, targets], _a) => targets.size < 4
    // ).map(
    //     ([number, _b], _c) => number
    // );

    for (const light of perimeter) {
        removeLight(edges, light);
    }
}

console.log(edges);


