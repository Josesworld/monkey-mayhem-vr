# Monkey Mayhem VR 🐵

A VR game that runs in the Meta Quest 2 browser. You are a monkey with no legs: your arms do all the moving.

**Play: https://josesworld.github.io/monkey-mayhem-vr/** (open it in the headset's browser and press ENTER VR)

## Controls
| Headset | Computer |
|---|---|
| Push off the ground to run, both hands down hard to jump | WASD, Space |
| Hold GRIP to climb anything | Walk into a wall |
| Swing your fists to punch, raise them to block | Click |
| Poke buttons, or point and pull the trigger | Click |
| Right stick turns | Mouse |
| Robot suit: hold a trigger to fly where that hand points (both = faster) | Hold Space |
| Weapons: right trigger shoots, or swing it (robot guns fire in the arena only) | Click |
| Super Ape: right trigger blaster, left trigger beam | Click |
| Hold B or Y to go back to the middle | Hold B |

## Where things are in the code
`js/island.js` land and signs, `js/arena.js` fights and the 16 rivals (names, health, strength, order), `js/shop.js` the shop, `js/monkey.js` colours, outfits, robot suits and prices, `js/funfair.js`, `js/waterpark.js`, `js/haunted.js`, `js/city.js` teleporters, city, houses, parcel job, `js/places.js` the rooms in the city and the £1 furniture, `js/heist.js` the bank job, police and growing giant, `js/rocket.js` the rocket, flying cars and planets, `js/cave.js` the secret tunnel and cave (picture in `img/`), `js/space.js` the Rope to Space, its slide, leaks and shops, `js/weapons.js` every weapon and the Weapon Hut, `js/powers.js` blaster, beam, balloons, `js/player.js` movement (FAST = running speed, LONG = arm length), `js/audio.js` sounds, `js/core.js` money, saving, collisions. No build step. `lib/` holds three.js and three-mesh-bvh (both MIT).
