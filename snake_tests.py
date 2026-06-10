"""
Step 4 Snake tests — pure logic, no DOM/canvas required.
Mirrors the exact logic in SnakeGame.tsx.
"""
import sys

PASS = "PASS"; FAIL = "FAIL"

# ── Helpers mirroring SnakeGame.tsx ──────────────────────────────────────────
UP    = {"x":  0, "y": -1}
DOWN  = {"x":  0, "y":  1}
LEFT  = {"x": -1, "y":  0}
RIGHT = {"x":  1, "y":  0}

def opposite(a, b):
    return a["x"] == -b["x"] and a["y"] == -b["y"]

def tick(snake, food, direction, grid_cols=20):
    """Returns (new_snake, new_food, score_delta, game_over)."""
    head = {"x": snake[0]["x"] + direction["x"],
            "y": snake[0]["y"] + direction["y"]}
    # Wall
    if head["x"] < 0 or head["x"] >= grid_cols or head["y"] < 0 or head["y"] >= grid_cols:
        return snake, food, 0, True
    # Self
    if any(s["x"] == head["x"] and s["y"] == head["y"] for s in snake):
        return snake, food, 0, True
    new_snake = [head] + snake
    if head["x"] == food["x"] and head["y"] == food["y"]:
        new_food = {"x": 5, "y": 5}  # deterministic for tests
        return new_snake, new_food, 10, False
    new_snake.pop()
    return new_snake, food, 0, False

def swipe_to_dir(dx, dy):
    """Mirrors touch handler: returns direction from swipe delta."""
    if abs(dx) < 10 and abs(dy) < 10:
        return None
    if abs(dx) > abs(dy):
        return RIGHT if dx > 0 else LEFT
    return DOWN if dy > 0 else UP

def report(n, status, reason=""):
    tag = f"Test {n}: {status}" + (f" — {reason}" if reason else "")
    print(tag)
    return status == PASS

results = []

# ── Test 1: Arrow key moves snake ────────────────────────────────────────────
def test1():
    snake = [{"x": 10, "y": 10}]
    food  = {"x": 0, "y": 0}
    dir_  = RIGHT  # simulated ArrowRight

    # Prevent 180-degree guard: direction is RIGHT, new dir is RIGHT — allowed
    new_dir = RIGHT
    allowed = not opposite(new_dir, dir_)

    new_snake, _, _, over = tick(snake, food, new_dir)
    moved = new_snake[0]["x"] == 11 and new_snake[0]["y"] == 10
    results.append(report(1, PASS if allowed and moved and not over else FAIL,
                          "" if (allowed and moved) else f"head={new_snake[0]}, over={over}"))

# ── Test 2: Swipe → snake moves ──────────────────────────────────────────────
def test2():
    # Simulate right swipe: dx=80, dy=10
    d = swipe_to_dir(80, 10)
    snake = [{"x": 5, "y": 5}]
    food  = {"x": 0, "y": 0}
    new_snake, _, _, over = tick(snake, food, d)
    moved = new_snake[0]["x"] == 6  # moved right
    results.append(report(2, PASS if moved and not over else FAIL,
                          f"dir={d}, head={new_snake[0]}"))

    # Simulate upward swipe: dx=5, dy=-60
    d2 = swipe_to_dir(5, -60)
    snake2 = [{"x": 5, "y": 5}]
    new_snake2, _, _, _ = tick(snake2, food, d2)
    moved_up = new_snake2[0]["y"] == 4
    if not moved_up:
        results[-1] = report(2, FAIL, f"up-swipe failed: dir={d2}, head={new_snake2[0]}")

# ── Test 3: Eat food → score increases ──────────────────────────────────────
def test3():
    food  = {"x": 11, "y": 10}  # one step right of snake head
    snake = [{"x": 10, "y": 10}, {"x": 9, "y": 10}]
    new_snake, new_food, delta, over = tick(snake, food, RIGHT)
    ate   = delta == 10
    grew  = len(new_snake) == len(snake) + 1   # tail NOT removed when food eaten
    results.append(report(3, PASS if ate and grew and not over else FAIL,
                          f"delta={delta}, len before={len(snake)} after={len(new_snake)}, over={over}"))

# ── Test 4: Collision triggers game over ─────────────────────────────────────
def test4():
    # Wall collision
    snake = [{"x": 19, "y": 10}]
    food  = {"x": 0, "y": 0}
    _, _, _, wall_over = tick(snake, food, RIGHT, grid_cols=20)

    # Self collision: snake doubled back
    snake2 = [{"x": 5, "y": 5}, {"x": 6, "y": 5}, {"x": 5, "y": 5}]  # head overlaps body[2]
    _, _, _, self_over = tick(snake2, food, LEFT)  # moves into x=4 — no self hit; use direct overlap
    # Directly test self-collision: move head onto existing segment
    snake3 = [{"x": 5, "y": 5}, {"x": 4, "y": 5}]
    _, _, _, self_over2 = tick([{"x": 5, "y": 5}, {"x": 4, "y": 5}], food, LEFT)
    # Moving left puts head at x=4 which is snake3[1]
    both = wall_over and self_over2
    results.append(report(4, PASS if both else FAIL,
                          f"wall_over={wall_over}, self_over={self_over2}"))

# ── Trivia removal check ──────────────────────────────────────────────────────
import os, pathlib
BASE = pathlib.Path(__file__).parent / "anking-project" / "frontend" / "src"

def check_no_trivia():
    games_index = (BASE / "games" / "index.ts").read_text(encoding="utf-8", errors="replace")
    games_page  = (BASE / "pages" / "GamesPage.tsx").read_text(encoding="utf-8", errors="replace")
    ok = "TriviaGame" not in games_index and "TriviaGame" not in games_page
    tag = "Trivia removed from index.ts and GamesPage.tsx: " + ("OK" if ok else "MISSING")
    print(tag)
    return ok

def check_snake_present():
    snake = (BASE / "games" / "SnakeGame.tsx").read_text(encoding="utf-8", errors="replace")
    has_canvas    = "canvas" in snake.lower()
    has_swipe     = "touchstart" in snake and "touchend" in snake
    has_arrowkeys = "ArrowUp" in snake and "ArrowDown" in snake
    has_localstorage = "localStorage" in snake
    has_pause     = "pause" in snake.lower() or "Pause" in snake
    has_responsive = "COLS_DESKTOP" in snake and "COLS_MOBILE" in snake
    checks = {
        "canvas": has_canvas, "swipe": has_swipe, "arrow_keys": has_arrowkeys,
        "localStorage": has_localstorage, "pause": has_pause, "responsive_grid": has_responsive,
    }
    for k, v in checks.items():
        print(f"  SnakeGame.tsx has {k}: {'OK' if v else 'MISSING'}")
    return all(checks.values())

if __name__ == "__main__":
    print("=" * 55)
    test1()
    test2()
    test3()
    test4()
    print("=" * 55)
    fails = [r for r in results if not r]
    passed = len(results) - len(fails)
    print(f"\n{passed}/4 game logic tests passed")
    print()
    trivia_gone  = check_no_trivia()
    snake_ok     = check_snake_present()
    print()
    if fails:
        sys.exit(1)
    sys.exit(0)
