import * as fs from 'fs'
import { parseArgs } from "node:util";

function parseValues(inputPath: string): string[] {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    return content.trim().split(" ");
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const APPEND: RegExp = /\[(\d+)\]/;
const MULT: RegExp = /\[\*(\d+)\]/;
const DIV: RegExp = /\[\/(\d+)\]/;
const REPLACE: RegExp = /\[(\d+)->(\d+)\]/;

function applyButton(value: number, button: string): number {
    let match: RegExpMatchArray | null;

    if (button === "[oct]") {
        return Number(value.toString(8));
    } else if (button === "[bksp]") {
        if (value < 10) {
            return 0;
        }

        const tempVal = value.toString();
        return Number(tempVal.slice(0, tempVal.length - 1));
    } else if (match = button.match(APPEND)) {
        return Number(value.toString() + match[1]!);
    } else if (match = button.match(MULT)) {
        return value * Number(match[1]!);
    } else if (match = button.match(DIV)) {
        return Math.trunc(value / Number(match[1]!));
    } else if (match = button.match(REPLACE)) {
        return Number(value.toString().replaceAll(match[1]!, match[2]!));
    } else {
        throw new Error(`Unexpected button: ${button}`);
    }

}
const buttons: string[] = parseValues(values.path!);

const possibleValues: Map<number, Array<string>> = new Map();

const stack: Array<[number, Array<string>]> = [];
stack.push([0, []]);

// Part 1
// while (stack.length > 0) {
//     const [displayValue, buttonSequence] = stack.pop()!;
//     if (buttonSequence.length > 3) {
//         continue;
//     }

//     if (!possibleValues.has(displayValue)) {
//         possibleValues.set(displayValue, buttonSequence);
//     }

//     for (const button of buttons) {
//         let newValue: number = applyButton(displayValue, button);
//         stack.push([newValue, [...buttonSequence, button]]);
//     }
// }

// Part 2
while (stack.length > 0) {
    const [displayValue, buttonSequence] = stack.pop()!;
    if (displayValue >= 10000) {
        continue;
    }

    if (!possibleValues.has(displayValue)) {
        possibleValues.set(displayValue, buttonSequence);

        for (const button of buttons) {
            let newValue: number = applyButton(displayValue, button);
            stack.push([newValue, [...buttonSequence, button]]);
        }
    }
}

const test = Array.from(possibleValues.entries());
test.sort((a, b) => a[0] - b[0]);
console.log(test);

const sum: number = possibleValues.keys().reduce((acc, curr) => {
    return acc + curr;
}, 0);

console.log(sum);
