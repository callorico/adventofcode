import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): number[] {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    const lines: string[] = content.split('\n');

    const values: number[] = [];
    for (const line of lines) {
        const trimmed: string = line.trim();
        if (trimmed.length === 0) {
            continue;
        }

        const value: number = parseInt(trimmed);
        values.push(value);
    }

    return values;
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const inputValues: number[] = parseValues(values.path!);
const frequency: Map<number, number> = new Map();
for (const val of inputValues) {
    const freq: number = frequency.get(val) || 0;
    frequency.set(val, freq + 1);
}

const sorted: Array<[number, number]> = Array.from(frequency.entries());
sorted.sort((a, b) => b[1] - a[1]);
console.log(sorted);

let product: number = 1;
for (let i = 0; i < 3; i++) {
    console.log(i, " ", sorted[i]);
    product *= sorted[i]![0];
}
console.log(product);

product = 1;
for (let i = 1; i <= 3; i++) {
    console.log(i, " ", sorted.at(-i))
    product *= sorted.at(-i)![0];
}

console.log(product);