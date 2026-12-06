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


function* yieldWaypoint(): Generator<string> {
    const waypoint: string = "roygbv";
    let index = 0;
    while (true) {
        yield waypoint[index]!;
        index += 1;
        if (index >= waypoint.length) {
            index = 0;
        }
    }
}

const program: string = parseValues(values.path!);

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

console.log(distance);
