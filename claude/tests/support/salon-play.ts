import { Salon, nextTask } from '../../src/core/salon';

/** Does what the help says, step by step, until all wishes have come true. Returns the number of steps. */
export function followHelp(salon: Salon, limit = 1500): number {
  for (let step = 0; step < limit; step++) {
    const task = nextTask(salon.state);
    if (!task) return step;
    if (salon.state.view !== task.view) salon.dispatch({ type: 'look', view: task.view });
    salon.dispatch({ type: 'takeTool', tool: task.tool });
    if (task.choice !== null) salon.dispatch({ type: 'choose', choice: task.choice });
    salon.dispatch({ type: 'pointer', ...task.at, down: true });
    for (let i = 0; i < 30; i++) salon.tick();
    // Things that take longer go on while the help keeps pointing at them.
    for (let i = 0; i < 120; i++) {
      const next = nextTask(salon.state);
      if (!next || next.tool !== task.tool || next.view !== task.view || next.at.x !== task.at.x || next.at.y !== task.at.y || !salon.state.tool.working) break;
      salon.tick();
    }
    salon.dispatch({ type: 'pointer', ...task.at, down: false });
  }
  return limit;
}

/** Holds a tool at a place. */
export function hold(salon: Salon, x: number, y: number, seconds: number): void {
  salon.dispatch({ type: 'pointer', x, y, down: true });
  for (let i = 0; i < seconds * 120; i++) salon.tick();
  salon.dispatch({ type: 'pointer', x, y, down: false });
}
