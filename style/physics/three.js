// Адаптер до Three.js: колайдери з мешів сцени, поза персонажа → Object3D.
// Використання в scene.js:
//   import { colliderFromObject, poseToRig, syncProps, cameraGuard } from '../style/physics/three.js';
//
// Ядро фізики (style/physics/*.js) не залежить від three: його можна ганяти в node
// для запікання доріжки і перевірок, а цей модуль лише з'єднує його з рендером.

import * as THREE from 'three';
import { BoxCollider, CylinderCollider } from './colliders.js';
import { bodyPose, DUCK } from './body.js';

const _box = new THREE.Box3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

/**
 * Колайдер-коробка з Object3D (меблі, фасад, машина). Поворот береться лише навколо Y.
 * Межі рахуються з геометрії всіх мешів у системі координат, повернутій на yaw об'єкта,
 * тому коробка щільна навіть для повернутої шафи. Перед викликом — updateMatrixWorld(true) (А.13).
 */
export function colliderFromObject(obj, { id = obj.name || obj.uuid, tags = ['solid'], group = null, seat = null, pad = 0 } = {}) {
  obj.updateMatrixWorld(true);
  obj.getWorldQuaternion(_q);
  _e.setFromQuaternion(_q, 'YXZ');
  const yaw = _e.y;
  const inv = new THREE.Matrix4().makeRotationY(-yaw);
  const bb = new THREE.Box3();
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    _box.copy(m.geometry.boundingBox);
    const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < 8; i++) {
      _v.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).applyMatrix4(M);
      bb.expandByPoint(_v);
    }
  });
  if (bb.isEmpty()) throw new Error(`colliderFromObject: у «${id}» немає геометрії`);
  const c = bb.getCenter(new THREE.Vector3()), h = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const wc = c.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(yaw));
  return new BoxCollider({ id, name: obj.name || id, center: { x: wc.x, y: wc.y, z: wc.z },
    half: { x: h.x + pad, y: h.y + pad, z: h.z + pad }, yaw, tags, group, seat });
}

/** Циліндр з Object3D (стовбур, стовп): радіус — півширина в XZ. */
export function cylinderFromObject(obj, { id = obj.name || obj.uuid, tags = ['solid'] } = {}) {
  const bb = new THREE.Box3().setFromObject(obj, true);
  const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
  return new CylinderCollider({ id, name: obj.name || id, x: c.x, z: c.z, radius: Math.max(s.x, s.z) / 2, yMin: bb.min.y, yMax: bb.max.y, tags });
}

/**
 * Поставити риг персонажа за позою фізики.
 * rig: { root, body?, head?, legL?, legR?, thighs?, shins?, handL?, handR? } — будь-які з Object3D.
 *  root   — група персонажа: позиція = основа, обертання = yaw (картки повертайте до камери окремо, лише навколо Y, §8.2б);
 *  legL/R — ноги-палички: ставимо від тазу до стопи (масштаб по Y = довжина);
 *  thighs / shins — смуги сидячого (А.9): вмикаються лише сидячи.
 * Стопи беруться з фізики, тому на сходинці кожна стопа на своїй опорі.
 */
export function poseToRig(world, body, rig, { cameraPos = null } = {}) {
  const s = body.state;
  const seat = world.seatOf(body);
  const pose = bodyPose(body, s, seat, world.floorAt(s.x, s.z), (x, z, maxY) => world.groundAt(x, z, maxY).y);
  const sitting = s.mode === 'sit' || s.mode === 'sitting';
  if (rig.root) {
    rig.root.position.set(s.x, sitting ? pose.pelvis.y - 0.86 * body.p.sc : s.y + pose.bodyLift, s.z);
    rig.root.rotation.set(0, s.yaw, sitting ? 0 : pose.tilt, 'YXZ'); // нахил ходьби ±6° (§11.8)
    if (cameraPos && rig.card) rig.card.rotation.y = Math.atan2(cameraPos.x - s.x, cameraPos.z - s.z) - s.yaw; // білборд лише навколо Y
  }
  const legTo = (leg, foot) => {
    if (!leg) return;
    leg.visible = !sitting;
    if (sitting) return;
    const hip = { x: pose.pelvis.x, y: pose.pelvis.y + pose.bodyLift, z: pose.pelvis.z };
    placeSegment(leg, hip, foot);
  };
  legTo(rig.legR, pose.feet[0]);
  legTo(rig.legL, pose.feet[1]);
  if (rig.thighs) { rig.thighs.visible = s.mode === 'sit'; if (pose.thigh) placeSegment(rig.thighs, pose.thigh[0], pose.thigh[1]); }
  if (rig.shins) { rig.shins.visible = s.mode === 'sit'; if (pose.shin) placeSegment(rig.shins, pose.shin[0], pose.shin[1]); }
  if (rig.handR) rig.handR.position.copy(toLocal(rig.root, pose.hands.right));
  if (rig.handL) rig.handL.position.copy(toLocal(rig.root, pose.hands.left));
  return pose;
}

/** Предмети (склянка, табличка) — за станом фізики: у руці предмет іде за кистю (§9.4). */
export function syncProps(world, objects) {
  for (const [id, obj] of Object.entries(objects)) {
    const p = world.props.get(id);
    if (!p) continue;
    obj.position.set(p.state.x, p.state.y, p.state.z);
    obj.rotation.set(0, p.state.yaw, 0);
  }
}

/** Відрізок-циліндр висотою 1 по Y, з центром у нулі → від a до b (у світових координатах). */
function placeSegment(obj, a, b) {
  const pa = toLocal(obj.parent, a), pb = toLocal(obj.parent, b);
  const dir = new THREE.Vector3().subVectors(pb, pa), L = dir.length();
  obj.position.copy(pa).addScaledVector(dir, 0.5);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  obj.scale.set(1, Math.max(1e-4, L), 1);
}

function toLocal(parent, p) {
  const v = new THREE.Vector3(p.x, p.y, p.z);
  if (!parent) return v;
  parent.updateMatrixWorld(true);
  return parent.worldToLocal(v);
}

/**
 * Підготовка/відскок (§11.3) зі збереженням об'єму (А.10: sx = 1/√sy) і опорою на стопи
 * або на таз сидячого: точка опори не зрушує, тож стопи не відриваються від підлоги,
 * а таз — від подушки. Викликати після poseToRig. sy — масштаб по висоті (0,97 … 1,05).
 */
export function applySquash(root, pose, sy) {
  sy *= 1 - DUCK * (pose.duck || 0); // пригнувся — фігура нижча (а колайдер уже нижчий у фізиці)
  const sx = 1 / Math.sqrt(sy);
  const sitting = pose.mode === 'sit' || pose.mode === 'sitting';
  const pivotY = sitting ? pose.pelvis.y : pose.origin.y;
  const baseY = root.position.y;
  root.scale.set(sx, sy, sx);
  // масштаб іде від початку root; зсуваємо root так, щоб точка опори лишилась на місці
  root.position.y = pivotY - (pivotY - baseY) * sy;
}
