import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { colliderFromObject, applySquash, poseToRig } from '../style/physics/three.js';
import { PhysicsWorld, CharacterBody, bodyPose, makeChair, Simulation } from '../style/physics/index.js';

test('colliderFromObject: повернута шафа дає щільну коробку з тим самим yaw', () => {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.5));
  m.position.y = 1; g.add(m);
  g.position.set(3, 0, -1); g.rotation.y = 0.7;
  const c = colliderFromObject(g, { id: 'cab' });
  assert.ok(Math.abs(c.yaw - 0.7) < 1e-6);
  assert.ok(Math.abs(c.half.x - 0.5) < 1e-6 && Math.abs(c.half.z - 0.25) < 1e-6 && Math.abs(c.half.y - 1) < 1e-6);
  assert.ok(Math.abs(c.center.x - 3) < 1e-6 && Math.abs(c.center.z + 1) < 1e-6 && Math.abs(c.center.y - 1) < 1e-6);
  // точка на локальній осі X усередині, а на «неповернутій» X — ні
  assert.ok(c.containsXZ(3 + Math.cos(0.7) * 0.45, -1 - Math.sin(0.7) * 0.45));
});

test('applySquash: стопи (стоячи) і таз (сидячи) не зрушують, об\'єм зберігається (§11.3, А.10)', () => {
  const w = new PhysicsWorld();
  w.add(makeChair({ id: 'ch', x: 0, z: 0 }));
  const b = w.addBody(new CharacterBody({ id: 'h', x: 0, z: 1.2 }));
  const root = new THREE.Group();
  let pose = poseToRig(w, b, { root });
  applySquash(root, pose, 0.97);
  assert.ok(Math.abs(root.position.y - 0) < 1e-9);
  assert.ok(Math.abs(root.scale.x * root.scale.z * root.scale.y - 1) < 1e-9);
  const t = new Simulation(w).sit('h', 'ch.seat').bake(120);
  t.apply(w, 119);
  pose = poseToRig(w, b, { root });
  const pelvisLocal = pose.pelvis.y - root.position.y;
  applySquash(root, pose, 1.05);
  assert.ok(Math.abs(root.position.y + pelvisLocal * 1.05 - pose.pelvis.y) < 1e-9, 'таз на подушці');
});
