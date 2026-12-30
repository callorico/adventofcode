// import * as fs from 'fs'
// import { parseArgs } from "node:util";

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

function parseValues(content: string): Promise<Array<Location>> {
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

function getCoordinate(target: string, locations: Map<string, Location>, cache: Map<string, [number, number]>): [number, number] | undefined {
    const coordinate: [number, number] | undefined = cache.get(target);
    if (coordinate) {
        return coordinate!;
    }

    const loc: Location | undefined = locations.get(target);
    if (loc === undefined) {
        return;
    }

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
        if (coord === undefined || coord2 === undefined) {
            return;
        }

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

// const { values, positionals } = parseArgs({
//     args: process.argv.slice(2),
//     options: {
//         path: { type: "string", required: true },
//     }
// });


export function getCoordinates(content: string): Map<string, [number, number]> {
    const raw: Array<Location> = parseValues(content);
    const locationMap: Map<string, Array<Location>> = new Map(raw.map((loc) => [loc.name, loc]));
    // raw.forEach((loc) => {
    //     const locations: Array<Location> = locationMap.getOrInsertComputed(loc.name, () => []);
    //     locations.push(loc);

    // });
    // const locationMap: Map<string, Location> = new Map(raw.map((loc) => [loc.name, loc]));
    console.log(raw.length);
    console.log(locationMap);

    console.log("Got here!");

    // TODO: Do I need to create additional instructions here?

    const coordinateCache: Map<string, [number, number]> = new Map();

    // console.log(getCoordinate("SHOVEL", locationMap, coordinateCache));

    for (const location of locationMap.keys()) {
        getCoordinate(location, locationMap, coordinateCache);
    }

    // for (const location of locationMap.keys()) {
    //     let logLine = location + " ";
    //     const coord = coordinateCache.get(location);
    //     logLine += coord;
    //     console.log(logLine);
    // }
    return coordinateCache;
}

export function getBounds(coordinateMap: Map<string, [number, number]>): [[number, number], [number, number]] {
    let minX: number | undefined;
    let maxX: number | undefined;

    let minY: number | undefined;
    let maxY: number | undefined;

    coordinateMap.entries().forEach(([loc, [x,y]]) => {
        if (minX === undefined || x < minX) {
            minX = x;
        }
        if (maxX === undefined || x > maxX) {
            maxX = x;
        };
        if (minY === undefined || y < minY) {
            minY = y;
        }
        if (maxY === undefined || y > maxY) {
            maxY = y;
        }
    });

    return [[minX!, minY!], [maxX!, maxY!]];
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

export function getCoordinates2(content: string): Map<string, [number, number]> {
    const rawLocations: Array<Location> = parseValues(content);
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

    return coordinateCache;
}
// const locWidth: number = maxX! - minX!;
// const locHeight: number = maxY! - minY!;
// // const screenRatio: number = locHeight / locWidth;

// console.log(`${locWidth} x ${locHeight}`);

// const coordToLocation = new Map(coordinateCache.entries().map(([k, v]) => [JSON.stringify(v), k]));
// // console.log(coordToLocation);

// const content: Array<string> = [];
// for (let y = maxY!; y >= minY!; y--) {
//     let row: string = "";
//     for (let x = minX!; x <= maxX!; x++) {
//         const location: string | undefined = coordToLocation.get(JSON.stringify([x, y]));
//         if (location !== undefined) {
//             row += "*";
//         } else {
//             row += ".";
//         }
//     }
//     content.push(row);
// }


// for (const row of content) {
//     console.log(row);
// }

// Whenever a user selects a cell in the tui grid, display the location coordinates that are binned at that
// point.

// const term = terminalKit.terminal;

// // 1. Create the Document (automatically manages widget focus & mouse routing)
// const document = term.createDocument();


// // 2. Create a scrollable TextBox
// const textBox = new terminalKit.TextBox({
//     parent: document,
//     x: 2,
//     y: 2,
//     width: term.width - 2,
//     height: term.height - 2,
//     scrollable: true,
//     vScrollBar: true, // Adds a clickable/draggable vertical scrollbar
//     hScrollBar: true,
//     // lineWrap: true,
//     // wordWrap: true,
//     content: content.join('\n')
// });

// // 3. Detect clicks directly on the TextBox
// textBox.on('click', (data) => {
//     // 'data' contains { x, y, ctrl, alt, shift }
//     term.moveTo(2, 14).eraseLine().green(`TextBox clicked at x:${data.x}, y:${data.y}`);
// });

// // Optional: Detect when the TextBox gains focus (via click or Tab)
// textBox.on('focus', (hasFocus) => {
//     if (hasFocus) {
//         term.moveTo(2, 15).eraseLine().cyan('TextBox is now focused');
//     }
// });

// // 4. Enable mouse button/drag tracking on the terminal
// term.grabInput({ mouse: 'drag' });

// // Clean exit on Ctrl+C
// term.on('key', (name) => {
//     if (name === 'CTRL_C') {
//         term.grabInput(false);
//         term.clear();
//         process.exit();
//     }
// });

// const ScreenBuffer = terminalKit.ScreenBuffer;

// const viewport = new ScreenBuffer({
//     dst: term,
//     width: term.width,
//     height: term.height
// });

// // // 2. Create a larger off-screen buffer to slide around
// const canvas = new ScreenBuffer({
//     dst: viewport,
//     width: locWidth,
//     height: locHeight
// });

// const HEADER_HEIGHT: number = 1;

// // Fill canvas with sample content
// // canvas.fill({ char: '.', attr: { color: 'gray' } });
// // canvas.put({ x: 10, y: 5, attr: { color: 'cyan', bold: true } }, 'Sliding Content!');

// const tuiLocationMap: Map<string, Array<string>> = new Map();

// for (const [name, [locX, locY]] of coordinateCache.entries()) {
//     const termX: number = locX - minX!;
//     const termY: number = locY - minY!;

//     // const termX = 1 + Math.floor(termWidth * ((maxX! - locX) / locWidth));
//     // const termY = 2 + Math.floor(termHeight * ((maxY! - locY) / locHeight));
//     // term.moveTo(termX, termY);
//     // term("*");
//     canvas.put({ x: termX, y: termY, attr: { color: 'cyan', bold: true } }, '*');

//     // Map tui coordinate to the location
//     const locations: Array<string> = tuiLocationMap.getOrInsertComputed(JSON.stringify([termX, termY]), (x) => []);
//     locations.push(name);
// }

// // let offsetX = 0;
// // let offsetY = 0;

// let scrollX = 0;
// let scrollY = 0;
// let scrollXIncrement = Math.floor(term.width / 2);
// let scrollYIncrement = Math.floor(term.height / 2);
// let mouseX = 0;
// let mouseY = 0;

// function render() {
//     viewport.clear();

//     canvas.draw({
//         dst: viewport,
//         x: -scrollX,
//         y: HEADER_HEIGHT - scrollY,
//         dstClipRect: {
//             x: 0,
//             y: HEADER_HEIGHT,
//             width: viewport.width,
//             height: viewport.height - HEADER_HEIGHT
//         }
//     });


//     viewport.put(
//         { x: 0, y: 0, attr: { bgColor: 'blue', color: 'white', bold: true } },
//         `(${scrollX}, ${HEADER_HEIGHT - scrollY}) (${mouseX}, ${mouseY})`
//     );

//     // viewport.draw({ delta: true });
//     viewport.draw();
// }


// term.grabInput({ mouse: 'button' });
// term.on('key', (name: string) => {
//     // Subtract HEADER_HEIGHT from viewport.height so you can still scroll to the very bottom
//     const maxScrollX = Math.max(0, canvas.width - viewport.width);
//     const maxScrollY = Math.max(0, canvas.height - (viewport.height - HEADER_HEIGHT));

//     if (name === 'UP') scrollY = Math.max(0, scrollY - scrollYIncrement);
//     if (name === 'DOWN') scrollY = Math.min(maxScrollY, scrollY + scrollYIncrement);
//     if (name === 'LEFT') scrollX = Math.max(0, scrollX - scrollXIncrement);
//     if (name === 'RIGHT') scrollX = Math.min(maxScrollX, scrollX + scrollXIncrement);
//     if (name === 'CTRL_C' || name === 'q') {
//         term.grabInput(false);
//         term.clear();
//         process.exit();
//     }

//     render();
// });

// term.on('mouse', (name, data) => {
//   if (name === 'MOUSE_LEFT_BUTTON_PRESSED') {
//     // TODO: Click coordinates do not take the scrollable area into account
//     mouseX = data.x;
//     mouseY = data.y;
//     render();

//     // term.moveTo(1, 1);
//     // term.eraseLine();
//     // term(`Left click at column: ${data.x}, row: ${data.y}`);
//   }
// });

// // term.on('resize', (width: number, height: number) => {
// //     viewport.resize({width: width, height: height});
// //     term.clear();
// //     render();
// // });

// term.clear();
// render();

// // // Slide the buffer using arrow keys
// // term.grabInput(true);
// // term.on('key', (name: string) => {
// //     if (name === 'RIGHT') offsetX = Math.min(offsetX + 2, locWidth - term.width);
// //     if (name === 'LEFT')  offsetX = Math.max(offsetX - 2, 0);
// //     if (name === 'DOWN')  offsetY = Math.min(offsetY + 1, locHeight - term.height);
// //     if (name === 'UP')    offsetY = Math.max(offsetY - 1, 0);
// //     if (name === 'CTRL_C') process.exit();
// //     render();
// // });

// // render();

// // const COLS = 5;
// // const ROWS = 5;
// // const CELL_W = 4; // "[ ]" + space
// // let selected = { r: 0, c: 0 };

// // let termWidth: number = term.width;
// // // let termHeight: number = term.height;

// // const tuiLocationMap: Map<string, Array<string>> = new Map();

// // function draw() {
// //     term.clear();
// //     tuiLocationMap.clear();

// //     const termHeight: number = Math.floor(termWidth * screenRatio);

// //     // Top row left open to show the selection
// //     term.moveTo(1, 1);


// //     // Height should be dynamic and relative to the coordinates?

// //     // Project the coordinates onto the tui grid
// //     for (const [name, [locX, locY]] of coordinateCache.entries()) {
// //         const termX = 1 + Math.floor(termWidth * ((maxX! - locX) / locWidth));
// //         const termY = 2 + Math.floor(termHeight * ((maxY! - locY) / locHeight));
// //         term.moveTo(termX, termY);
// //         term("*");

// //         // Map tui coordinate to the location
// //         const locations: Array<string> = tuiLocationMap.getOrInsertComputed(JSON.stringify([termX, termY]), (x) => []);
// //         locations.push(name);
// //     }

// // //   for (let r = 0; r < ROWS; r++) {
// // //     for (let c = 0; c < COLS; c++) {
// // //       term.moveTo(1 + c * CELL_W, 1 + r);
// // //       const isSelected = r === selected.r && c === selected.c;
// // //       term(isSelected ? '[X]' : '[ ]');
// // //     }
// // //   }
// // }

// // term.grabInput({ mouse: 'button' }); // Use 'drag' if you want click-and-drag
// // term.hideCursor();
// // draw();

// // term.on('resize', (width: number, height: number) => {
// //     termWidth = width;
// //     draw();

// //     // term.clear();
// //     // term(`New terminal size: ${width}x${height}\n`);
// // });

// // term.on('mouse', (name: string, data: { x: number; y: number }) => {
// //   if (name === 'MOUSE_LEFT_BUTTON_PRESSED') {
// //     // const c = Math.floor((data.x - 1) / CELL_W);
// //     // const r = data.y - 1;
// //     // if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
// //     //   selected = { r, c };
// //     //   draw();
// //     // }
// //   }
// // });

// // term.on('key', (key: string) => {
// //   if (key === 'CTRL_C') {
// //     term.grabInput(false);
// //     term.hideCursor(false);
// //     process.exit();
// //   }
// // });