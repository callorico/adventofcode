import sys
from typing import List, Tuple, Optional, Set
import heapq
from collections import defaultdict
from dataclasses import dataclass, replace
from functools import total_ordering


def load_data(input_path: str) -> List[str]:
    maze = []
    with open(input_path, "rt") as f:
        for line in f:
            cleaned = line.strip()
            if cleaned:
                maze.append(cleaned)

    return maze


def find_endpoints(maze: List[str]) -> Tuple[Tuple[int, int], Tuple[int, int]]:
    start = None
    end = None
    for r in range(len(maze)):
        for c in range(len(maze[0])):
            if maze[r][c] == "S":
                start = (r, c)
            elif maze[r][c] == "E":
                end = (r, c)

    assert start is not None
    assert end is not None

    return start, end


DIRECTIONS = (
    # Up
    (-1, 0),
    # Down
    (1, 0),
    # Left
    (0, -1),
    # Right
    (0, 1),
)


@dataclass
@total_ordering
class Cheat:
    start_time: Optional[int] = None
    start_pos: Optional[Tuple[int, int]] = None
    end_pos: Optional[Tuple[int, int]] = None

    def is_active(self):
        return self.start_time is not None and self.end_pos is None

    def remaining_cheat_time(self, curr_time: int, max_cheat_time: int) -> int:
        if not self.is_active():
            # Have not enabled cheat mode yet
            return max_cheat_time

        if self.end_pos is not None:
            # Have already used cheat
            return 0

        cheat_time = curr_time - self.start_time
        assert cheat_time >= 0

        remaining_time = max(0, max_cheat_time - cheat_time)
        assert remaining_time >= 0

        return remaining_time

    def start(self, curr_time: int, pos: Tuple[int, int]):
        assert self.start_time is None
        return Cheat(start_time=curr_time, start_pos=pos, end_pos=self.end_pos)

    def end(self, curr_time: int, pos: Tuple[int, int]):
        assert self.end_pos is None
        return Cheat(start_time=self.start_time, start_pos=self.start_pos, end_pos=pos)

    def copy(self):
        return replace(self)

    def _comparable(self):
        return (
            self.start_time or -1,
            self.start_pos or (-1, -1),
            self.end_pos or (-1, -1)
        )

    def __lt__(self, other) -> bool:
        return self._comparable() < other._comparable()

    def __eq__(self, other) -> bool:
        return (
            self.start_time == other.start_time and
            self.start_pos == other.start_pos and
            self.end_pos == other.end_pos
        )



def print_maze(maze: List[str]):
    for r in maze:
        print(r)


def best_path_with_cheat(
        maze: List[str],
        start: Tuple[int, int],
        end: Tuple[int, int],
        max_score: int,
        max_cheat_time: Optional[int] = 0,
) -> int:
    frontier = [(0, start, Cheat())]
    best_score = {}
    heapq.heapify(frontier)
    while frontier:
        score, pos, cheat = heapq.heappop(frontier)

        # if score > max_score:
        #     # No point in continuing on this path
        #     continue

        # TODO: This is an issue since the we might want to continue along
        # a non optimal path as long as the final score will end up being under
        # the threshold
        if pos in best_score and best_score[pos] <= score:
            # No point in continuing on this path
            continue

        best_score[pos] = score
        print(f"{pos}: {score}")

        cell = maze[pos[0]][pos[1]]
        if cheat.is_active() and cell != "#":
            print(f"Ending cheat at {pos}")
            cheat = cheat.end(score, pos)
        elif not cheat.is_active() and cell == "#":
            print(f"Starting cheat at {pos}")
            cheat = cheat.start(score, pos)

        if pos == end:
            print(f"Found solution")
            continue

        # Next positions
        for dir in DIRECTIONS:
            next_pos = (pos[0] + dir[0], pos[1] + dir[1])
            # TODO: Can cheats run along the edge of the maze?
            if next_pos[0] < 0 or next_pos[0] >= len(maze):
                continue

            if next_pos[1] < 0 or next_pos[1] >= len(maze[0]):
                continue

            cheat_time = cheat.remaining_cheat_time(score, max_cheat_time)
            # print(f"Remaining cheat time: {cheat_time}")
            if maze[next_pos[0]][next_pos[1]] == "#" and cheat_time <= 1:
                continue

            new_score = score + 1
            heapq.heappush(frontier, (new_score, next_pos, cheat))

    return 0
    # return best_score.get(end)

def best_path(maze: List[str], start: Tuple[int, int], end: Tuple[int, int]) -> int:
    frontier = [(0, start)]
    best_score = {}
    heapq.heapify(frontier)
    while frontier:
        score, pos = heapq.heappop(frontier)

        if pos in best_score and best_score[pos] <= score:
            # No point in continuing on this path
            continue

        best_score[pos] = score
        # print(f"{pos}: {score}")

        if pos == end:
            break

        # Next positions
        for dir in DIRECTIONS:
            next_pos = (pos[0] + dir[0], pos[1] + dir[1])
            if next_pos[0] < 0 or next_pos[0] >= len(maze):
                continue

            if next_pos[1] < 0 or next_pos[1] >= len(maze[0]):
                continue

            if maze[next_pos[0]][next_pos[1]] == "#":
                    continue

            new_score = score + 1
            heapq.heappush(frontier, (new_score, next_pos))

    return best_score.get(end)


def cheat_maze(maze: List[str], hole: Tuple[int, int]) -> List[str]:
    copy = []
    hole_row, hole_col = hole
    for r in range(len(maze)):
        row = maze[r]
        if r == hole_row:
            copy.append(row[:hole_col] + "." + row[hole_col+1:])
        else:
            copy.append(row)

    return copy


def main(input_path: str):
    maze = load_data(input_path)
    start, end = find_endpoints(maze)
    print(start, end)
    print(f"rows: {len(maze)}, cols: {len(maze[0])}")

    control_score = best_path(maze, start, end)
    print(control_score)

    print_maze(maze)

    # Part 1
    # total = defaultdict(int)
    # for r in range(1, len(maze) - 1):
    #     for c in range(1, len(maze[0]) - 1):
    #         if maze[r][c] == "#":
    #             modified = cheat_maze(maze, (r, c))
    #             score = best_path(modified, start, end)
    #             diff = control_score - score
    #             if diff > 0:
    #                 total[diff] += 1

    # total_cheats = 0
    # best_savings = sorted(total.items(), key=lambda k: k[0])
    # for savings, count in best_savings:
    #     print(f"{count} cheats that save {savings}")
    #     if savings >= 100:
    #         total_cheats += count

    # print(total_cheats)

    # Part 2: Save 100ps with 20ps of cheats
    threshold = control_score - 50
    print(f"Total score not to exceed: {threshold}")
    cheats = best_path_with_cheat(maze, start, end, threshold, 20)
    print(cheats)


if __name__ == "__main__":
    main(sys.argv[1])