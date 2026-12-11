// Фізична модель персонажів і предметів — точка входу.
// Книга правил v2.1: §7.2, §9.3–§9.6, §11.3, §11.8, §13.10, §23.2, А.9.
export * from './colliders.js';
export * from './furniture.js';
export * from './body.js';
export { PhysicsWorld, Prop } from './world.js';
export { planPath } from './planner.js';
export { Simulation, Track } from './sim.js';
export { checkFrame, checkTrack, formatIssue, summarize, TOL } from './guards.js';
