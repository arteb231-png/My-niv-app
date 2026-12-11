# My-niv-app

Інструменти для вертикальних анімаційних історій у стилізованому 3D (Three.js) за «Єдиною книгою правил» v2.1.

## Фізична модель персонажів — `style/physics/`

Персонажі й реквізит не проходять крізь стіни, меблі й одне одного. Вони стоять стопами на підлозі, сидять НА сидінні й тримають предмет У руці (§9.4–§9.6, А.9). Камера не входить у геометрію (§13.10). Кожен кадр перевіряють сторожі рівня A (§23.2).

```bash
npm install
npm test                                                   # 27 тестів моделі
node demo/bake.mjs                                         # запекти демо-сцену
node style/physics/cli.js demo/out/physics.json --cam demo/out/cam.json   # сторожі: 0 A
node tools/shot.mjs demo/out/frames.png 20 70 150 260      # скріншоти (Playwright)
npm run demo                                               # http://localhost:8080/demo/
```

- Документація й аналіз правил — [docs/PHYSICS.md](docs/PHYSICS.md).
- Скіл для Claude Code — [.claude/skills/character-physics](.claude/skills/character-physics/SKILL.md).
