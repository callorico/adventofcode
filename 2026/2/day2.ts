import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): string {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    return content.trim();
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const WAYPOINT: string = "roygbv";

function* yieldWaypoint(): Generator<string> {
    let index = 0;
    while (true) {
        yield WAYPOINT[index]!;
        index += 1;
        if (index >= WAYPOINT.length) {
            index = 0;
        }
    }
}

function distance(start: string, target: string): number {
    let index: number = WAYPOINT.indexOf(start);

    let dist: number = 0;
    while (true) {
        index += 1;
        if (index >= WAYPOINT.length) {
            index = 0;
        }

        dist += 1;
        if (WAYPOINT[index] === target) {
            return dist;
        }
    }
}

const program: string = parseValues(values.path!);

function runProgram(program: string): number {
    let distance = 0;
    const generator:Generator<string> = yieldWaypoint();
    let currentWaypoint: string = generator.next().value;
    for (let i = 0; i < program.length; i++) {
        const nextWaypoint: string = program[i]!;
        while (true) {
            currentWaypoint = generator.next().value;
            distance += 1;
            if (currentWaypoint === nextWaypoint) {
                break;
            }
        }
    }

    return distance;
}


// Part 1
// console.log(runProgram(program));

// Part 2
const frequency: Map<string, number> = new Map();
for (const val of program) {
    const freq: number = frequency.get(val) || 0;
    frequency.set(val, freq + 1);
}

let total: number = 0;
let curr = "r";
while (frequency.size > 0) {
    const distances = frequency.entries().map(([key, value]) => {
        return { key, frequency: value, distance: distance(curr, key) };
    });

    const farthest = distances.reduce((farthest, current) => {
        if (!farthest || current.distance > farthest.distance) {
            return current;
        } else {
            return farthest;
        }

    });

    console.log(farthest);
    curr = farthest.key;
    total += farthest.distance;
    if (farthest.frequency > 1) {
        total += (farthest.frequency - 1) * 6;
    }

    frequency.delete(farthest.key);
}
console.log(total);
