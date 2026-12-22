/**
 * The event the UI is showing, and its resolved (paced, variant) task list. Set synchronously by App
 * before rendering children so helpers like taskDef()/dishName() always read the current event.
 */
import { getEvent, resolveTasks, type EventDef } from '../domain/events';
import type { TaskDef } from '../domain/model';
import type { Settings } from '../domain/state';

let current: EventDef = getEvent(undefined);
let tasks: TaskDef[] = [];

export function setCurrentEvent(ev: EventDef, settings: Settings): void {
  current = ev;
  tasks = resolveTasks(ev, settings);
}
export const currentEvent = (): EventDef => current;
export const currentTasks = (): TaskDef[] => tasks;
