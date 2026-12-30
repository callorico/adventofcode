import './App.css';
import { useRef, useEffect } from 'react';
import { getCoordinates, getBounds } from './day7.js';
import input from '/data/input.txt?raw';

export default function App() {
  const coordinates = getCoordinates(input);
  console.log(coordinates.get("SHOVEL"));

  const [[minX, minY], [maxX, maxY]] = getBounds(coordinates);
  const pixelSize: number = 2;
  const canvasWidth: number = (maxX - minX) * pixelSize;
  const canvasHeight: number = (maxY - minY) * pixelSize;

  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    console.log(`${canvas.width}, ${canvas.height}`);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#000000';
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Plot points?
    const coordToLocation = new Map(coordinates.entries().map(([k, v]) => [JSON.stringify(v), k]));
    console.log(coordToLocation);

    // for (let y = maxY; y >= minY; y--) {
    //     for (let x = minX; x <= maxX; x++) {
    //         const location: string | undefined = coordToLocation.get(JSON.stringify([x, y]));
    //         if (location !== undefined) {
    //           context.fillStyle = '#FFFFFF';
    //           const canvasX = (x - minX) * pixelSize;
    //           const canvasY = (y - minY) * pixelSize;
    //           context.fillRect(canvasX, canvasY, pixelSize, pixelSize);
    //         }
    //     }
    // }

  });

  return (
    <>
      <h1 className="greeting">Day 7</h1>
      <div>
        Some content here
      </div>
      <div>
        <canvas ref={canvasRef} width={canvasWidth} height={canvasHeight}></canvas>
      </div>
    </>
  );
}