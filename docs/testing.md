# Testing

## Automated checks

```sh
npm test
npm run build
docker compose up -d
npx playwright install chromium   # first time
npm run test:e2e
```

The Node tests exercise movement helpers, save validation, the registry and level geometry. Playwright tests run Chromium against the already-running Nginx server at `http://127.0.0.1:3344`. Browser traces and screenshots are retained on failure in `test-results/`. Menu and control tests use keyboard, mouse and touch input. Focused integration fixtures also reposition the player or directly defeat the boss to reach recovery and completion cases quickly; these are not substitutes for playing the levels normally.

`tests/browser/ground-collision.spec.js` samples the player body and visual anchor throughout repeated crouches, jumps and running in both levels. It also covers elevated platforms, crouch-tunnel clearance, a moving platform, and touch input. Run it alone with `npx playwright test tests/browser/ground-collision.spec.js`.

The release loads Phaser from its CDN; network access is required for normal browser tests. If the CDN is unavailable, confirm the explanatory failure screen manually. Use a network route or local fixture only for deterministic isolated tests, and keep a separate test against the actual CDN.

## Manual acceptance checklist

- Start each unlocked level directly; move, jump, crouch, shoot and pause using keyboard and touch.
- Try releasing crouch under a low obstacle, at its edges and under a moving platform. Claudia must remain crouched until there is clearance.
- Check pit recovery, checkpoint persistence after a reload, unlimited retries, restart and return-to-menu.
- Defeat each enemy type and the factory boss; finish both levels and verify progression and score.
- Test multiple simultaneous touch buttons, releasing/cancelling touches, focus loss and pause/resume.
- Review desktop and phone/landscape screenshots for legibility, character scale, parallax seams and gaps in scenery.
- Reload with local storage blocked, toggle sound, and test the CDN failure message. Inspect the browser console for errors and repeated transitions for leaked objects or listeners.

`?touch=1` forces touch controls and `?debug=1` displays collision bodies. Automated coverage does not replace an end-to-end human playthrough or testing on physical mobile hardware.
