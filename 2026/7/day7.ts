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
        if (fromCoordinate === undefined) {
           return;
        }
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

function setCoordinate(cache: Map<string, [number, number]>, target: string, coordinate: [number, number]) {
    const existing: [number, number] | undefined = cache.get(target);
    if (existing === undefined) {
        cache.set(target, coordinate);
    } else {
        if (existing[0] !== coordinate[0] || existing[1] !== coordinate[1]) {
            throw new Error(`Inconsistent coordinates found for ${target}. Was ${existing} but now trying to set ${coordinate}`);
        }
    }
}

const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
        path: { type: "string", required: true },
    }
});

const rawLocations: Array<Location> = parseValues(values.path!);
console.log(rawLocations);

const coordinateCache: Map<string, [number, number]> = new Map();

let sizeBefore: number = 0;
do {
    sizeBefore = coordinateCache.size;
    for (const loc of rawLocations) {
        if (loc.relativeTo.length == 0) {
            // The coordinate represents an absolute position for this target
            setCoordinate(coordinateCache, loc.name, loc.coordinate!);
        } else if (loc.relativeTo.length === 1) {
            const locCoord: [number, number] | undefined = coordinateCache.get(loc.name);
            const relativeToCoord: [number, number] | undefined = coordinateCache.get(loc.relativeTo[0]!);

            if (locCoord !== undefined && relativeToCoord === undefined) {
                // Set the relativeTo position
                const targetCoordinate: [number, number] = [
                    locCoord[0] - loc.coordinate![0]!,
                    locCoord[1] - loc.coordinate![1]!
                ]
                setCoordinate(coordinateCache, loc.relativeTo[0]!, targetCoordinate);
            } else if (locCoord === undefined && relativeToCoord !== undefined) {
                // Set the locCoord position
                const targetCoordinate: [number, number] = [
                    relativeToCoord[0] + loc.coordinate![0]!,
                    relativeToCoord[1] + loc.coordinate![1]!
                ]
                setCoordinate(coordinateCache, loc.name, targetCoordinate);
            }
        } else if (loc.relativeTo.length === 2) {
            const locCoord: [number, number] | undefined = coordinateCache.get(loc.name);
            const coord: [number, number] | undefined = coordinateCache.get(loc.relativeTo[0]!);
            const coord2: [number, number] | undefined = coordinateCache.get(loc.relativeTo[1]!);

            // If any two of the points are set, the 3rd one can be determined by the other two
            if (locCoord === undefined && coord !== undefined && coord2 !== undefined) {
                const targetCoordinate: [number, number] = [
                    coord[0] + Math.floor((coord2[0] - coord[0]) / 2),
                    coord[1] + Math.floor((coord2[1] - coord[1]) / 2)
                ];

                setCoordinate(coordinateCache, loc.name, targetCoordinate);
            } else if (locCoord !== undefined && coord === undefined && coord2 !== undefined) {
                // locCoord is between coord and coord2 so coord must be at:
                const targetCoordinate: [number, number] = [
                    locCoord[0] - Math.abs(coord2[0] - locCoord[0]),
                    locCoord[1] - Math.abs(coord2[1] - locCoord[1])
                ];
                setCoordinate(coordinateCache, loc.relativeTo[0]!, targetCoordinate);
            } else if (locCoord !== undefined && coord !== undefined && coord2 === undefined) {
                // locCoord is between coord and coord2 so coord2 must be at:
                const targetCoordinate: [number, number] = [
                    locCoord[0] + Math.abs(locCoord[0] - coord[0]),
                    locCoord[1] + Math.abs(locCoord[1] - coord[1])
                ];
                setCoordinate(coordinateCache, loc.relativeTo[1]!, targetCoordinate);
            }
        }
    }
} while (coordinateCache.size > sizeBefore);

console.log(coordinateCache);

const allLocations: Set<string> = new Set(rawLocations.map((loc) => loc.name));
const missingLocations: Set<string> = allLocations.difference(new Set(coordinateCache.keys()));
console.log(missingLocations);

// const locationMap: Map<string, Location> = new Map(rawLocations.map((loc) => [loc.name, loc]));
// console.log(locationMap);
// const coordinateCache2 = new Map();
// for (const loc of locationMap.keys()) {
//     console.log(loc);
//     getCoordinate(loc, locationMap, coordinateCache2);
// }

// console.log(coordinateCache2.size);
// const locationMap: Map<string, Location> = new Map(parseValues(values.path!).map((loc) => [loc.name, loc]));
// console.log(locationMap);


// console.log(coordinateCache.get("SHOVEL"));