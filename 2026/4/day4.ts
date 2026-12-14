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

function getInstructionFast(barcode: string): string {
    const instruction: Array<string> = [];

    for (const c of barcode) {
        instruction.push(c);

        // Check if instruction can satisfy barcode
        let matches: boolean = true;
        for (let i: number = 0; i < instruction.length; i++) {
            // Collect barcode characters at this offset
            const barcodeValues: Set<string> = new Set();
            for (let j = i; j < barcode.length; j += instruction.length) {
                if (barcode[j] !== "?") {
                    barcodeValues.add(barcode[j]!);
                }
            }

            if (barcodeValues.size === 0) {
                // Placeholder everywhere
            } else if (barcodeValues.size > 1) {
                // Instruction cannot satisfy current barcode as there are multiple
                // possible codes for this instruction position.
                matches = false;
                break;
            } else if (barcodeValues.size === 1) {
                if (instruction[i] !== "?" && !barcodeValues.has(instruction[i]!)) {
                    matches = false;
                    break;
                }
            }
        }

        if (matches) {
            break;
        }
    }

    return instruction.join("");
}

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

// let total: number = 0;
// for (let barcode of barcodes) {
//     const instruction: string = getInstruction("", barcode)!;
//     total += instruction.length;
// }

// console.log(total);

const barcode: string = barcodes.join("");
const instruction: string = getInstructionFast(barcode);
console.log(instruction);
console.log(instruction.length);