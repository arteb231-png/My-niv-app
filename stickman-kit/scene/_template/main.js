// Stage, props and camera for the film. Story (poses/emotions) lives in story.js.
import * as S from '../../engine/stage.js';
import * as STORY from './story.js';
export const { TOTAL, KEYF } = STORY;
S.init(1080, 1920);
S.hills(); S.bgTrees(-80, 80, -60, -30, 30);
S.buildSetting(STORY.SETTING, { x: 0, z: 0 });
S.foregroundClumps([[3.2, 3.6], [-3.4, 3.8]]);
S.setCamera(STORY.CAM);
const q = new URLSearchParams(location.search), cards = {};
for (const [role, file] of Object.entries(STORY.CAST)) cards[role] = S.makeCard(await (await fetch('../../' + (q.get(role) || file))).json());
export async function frame(f) {
  for (const c of Object.values(cards)) c.show(false);
  S.updateCamera(f);
  for (const a of STORY.actors(f)) cards[a.role].draw(a.st, f, S.cardYaw(), a.extra);
  S.render(f);
}
