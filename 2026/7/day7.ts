import * as fs from 'fs'
import { parseArgs } from "node:util";

type Location = Readonly<{
    name: string,
    coordinate: [number, number] | null,
    relativeTo: [string?, string?]
}>;

function parseCoordinate(raw: string): [number, number] | null {
    const tokens = raw.split(",", 2);
    if (tokens.length != 2) {
        return null;
    }

    return [parseInt(tokens[0]!), parseInt(tokens[1]!)];
}

function parseValues(inputPath: string): Array<Location> {
    const content: string = fs.readFileSync(inputPath, 'utf-8');
    const lines: string[] = content.split('\n');

    const locations: Array<Location> = [];
    for (const line of lines) {
        const trimmed: string = line.trim();
        if (trimmed.length === 0) {
            continue;
        }

        const [target, rest] = trimmed.split(" is ", 2)!;
        let coordinate: [number, number] | null = null;
        const relativeTo: [string?, string?] = [];

        const tokens = rest!.split(" ");
        console.log(tokens);
        if (tokens[0] == "at") {
            coordinate = parseCoordinate(tokens[1]!)!;
        } else if (tokens[1] == "from") {
            coordinate = parseCoordinate(tokens[0]!)!;
            relativeTo.push(tokens[2]);
        } else if (tokens[0] == "between") {
            relativeTo.push(tokens[1]!);
            relativeTo.push(tokens[3]!);
        } else {
            throw new Error(`Unexpected input: ${trimmed}`);
        }

        locations.push({name: target!, coordinate: coordinate, relativeTo: relativeTo});

    }

    return locations;
}

function getCoordinate(target: string, locations: Map<string, Location>, cache: Map<string, [number, number]>): [number, number] {
    const coordinate: [number, number] | undefined = cache.get(target);
    if (coordinate) {
        return coordinate!;
    }

    const loc: Location = locations.get(target)!;
    if (loc.relativeTo.length == 0) {
        // The coordinate represents an absolute position for this target
        cache.set(target, loc.coordinate!);
        return loc.coordinate!;
    } else if (loc.relativeTo.length === 1) {
        // This is an offset
        const fromCoordinate: [number, number] = getCoordinate(loc.relativeTo[0]!, locations, cache);
        const targetCoordinate: [number, number] = [
            fromCoordinate[0] + loc.coordinate[0]!,
            fromCoordinate[1] + loc.coordinate[1]!
        ];
        cache.set(target, targetCoordinate);
        return targetCoordinate;
    } else if (loc.relativeTo.length === 2) {
        // Target is between two points
        const coord: [number, number] = getCoordinate(loc.relativeTo[0]!, locations, cache);
        const coord2: [number, number] = getCoordinate(loc.relativeTo[1]!, locations, cache);
        const targetCoordinate: [number, number] = [
            coord[0] + Math.floor((coord2[0] - coord[0]) / 2),
            coord[1] + Math.floor((coord2[1] - coord[1]) / 2)
        ];
        cache.set(target, targetCoordinate);
        return targetCoordinate;
    } else {
        throw new Error(`Unexpected location: ${loc}`);
    }
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const locationMap: Map<string, Location> = new Map(parseValues(values.path!).map((loc) => [loc.name, loc]));
console.log(locationMap);

const coordinateCache: Map<string, [number, number]> = new Map();

console.log(getCoordinate("SHOVEL", locationMap, coordinateCache));