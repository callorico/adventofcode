import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): string[] {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    const lines: string[] = content.split('\n');

    const barcodes: string[] = [];
    for (const line of lines) {
        const trimmed: string = line.trim();
        if (trimmed.length === 0) {
            continue;
        }

        barcodes.push(trimmed);
    }

    return barcodes;
}

function* cycle(instruction: string): Generator<string> {
    if (instruction.length === 0) {
        return;
    }

    let index = 0;
    while (true) {
        yield instruction[index]!;
        index = (index + 1) % instruction.length;
    }
}

function isMatch(instruction: string, barcode: string): boolean {
    const generator: Generator<string> = cycle(instruction);
    for (const c of barcode) {
        const generated = generator.next();
        if (generated.done) {
            return false;
        }
        if (c !== "?" && c !== generated.value) {
            return false;
        }
    }

    return true;
}

const COLORS: string = "roygbv";

function getInstruction(instruction: string, barcode: string): string | undefined {
    // Grow the instruction one color at a time and stop as soon
    // as you get a passing evaluation.
    if (isMatch(instruction, barcode)) {
        return instruction;
    }

    for (const c of barcode.slice(instruction.length)) {
        if (c === "?") {
            let bestSoFar: string = barcode;
            for (const possibleColor of COLORS) {
                const candidateInstruction: string | undefined = getInstruction(instruction + possibleColor, barcode);
                if (candidateInstruction && candidateInstruction.length < bestSoFar.length) {
                    bestSoFar = candidateInstruction;
                }
            }

            return bestSoFar;
        } else {
            return getInstruction(instruction + c, barcode);
        }
    }
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const barcodes: string[] = parseValues(values.path!);
// console.log(barcodes);

let total: number = 0;
for (let barcode of barcodes) {
    const instruction: string = getInstruction("", barcode)!;
    // console.log(`${instruction} -> ${barcode}`);
    total += instruction.length;
}

console.log(total);