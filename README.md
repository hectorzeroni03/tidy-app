# Tidy

A small web app that helps keep a place calm and tidy: a 5-minute nightly reset, a streak heatmap,
rewards, before-and-after photos, and a 2D/3D map of every room that shows where each thing lives.

Rooms can start from a template (living room, bedroom, kitchen, bathroom, closet). To set up someone else's place, build it in My space and
tap "Send these rooms". The link carries the rooms after the `#`, so they are never uploaded or stored in this repo.
On iPhone, the other person copies the link and taps "Paste my rooms" in the home screen app, which keeps its data apart from Safari's.

It is a static site with no build step and no server. Data is saved on the device (localStorage, photos in IndexedDB).
Add it to the iPhone home screen from Safari (Share, then Add to Home Screen) or install it from Chrome or Safari on a Mac.

Run it locally: `python3 -m http.server 8000` in this folder, then open http://localhost:8000.

3D uses [three.js](https://threejs.org) (MIT), bundled in `vendor/three-bundle.js`.
