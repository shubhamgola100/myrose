# A little surprise for you

A peony-rose drawn entirely with sentences that mean "I love you" in 117 languages, each in its native script.
About 23,000 sentences gather out of the dark. They form a tiny closed bud, which rises on a growing stem and opens layer by layer into a full bloom above a glossy black mirror. The whole sequence takes about 30 seconds.

There is no flower mesh anywhere. Every petal, sepal, leaf, the stem and the spiral centre are sentence quads. The parametric surfaces in `src/utils/petalCoordinates.js` only tell sentences where to stand and are never rendered. Remove the text and nothing remains.

## Run

```bash
npm start              # installs, then starts Vite and opens the browser
npm run dev              # dev server only
npm run build:single   # one self-contained HTML file in dist-single/
npm run build          # production build
npm run serve          # reply server + online replies dashboard
```

The project now has a romantic landing page in `index.html`. The main button opens
`love-flower-standalone.html`, which contains the self-contained 3D flower.

After the 30-second flower sequence, a **Reply** button appears. It opens
`reply.html`, where the visitor can choose one of three quick replies or write a
custom reply.

## Reply dashboard

The reply dashboard requires the local Node server:

```powershell
$env:DASHBOARD_PASSWORD="your-private-password"
npm run serve
```

Open:

```text
http://localhost:4173/dashboard.html
```

The reply form posts to `/api/replies`. Replies are stored in
`data/replies.json`, and the dashboard refreshes every five seconds.

Dashboard access uses HTTP Basic authentication. The username is
`developer`, and the password comes from `DASHBOARD_PASSWORD`.

> The server is intended for local or self-hosted use. Deploying it publicly
> requires a Node-capable host and persistent storage.

## Vercel deployment

Vercel deployment uses serverless APIs and Upstash Redis:

1. Add a Redis integration to the Vercel project.
2. Set `DASHBOARD_PASSWORD` in Vercel Environment Variables.
3. Confirm the Redis integration provides `KV_REST_API_URL` and
   `KV_REST_API_TOKEN`. Upstash's `UPSTASH_REDIS_REST_URL` and
   `UPSTASH_REDIS_REST_TOKEN` names are also supported.
4. Deploy the project.

The public reply form can submit replies, but `/dashboard.html` and reply
listing are available only to the developer username and dashboard password.

After the 30-second sequence you can drag to orbit and scroll to zoom. Press
**R** to replay the flower and hide the reply button until the sequence ends.
Dev-only URL helpers: `?seek=18&pause` freezes a moment, and `&view=radius,azimuth,elevation,targetY` sets the camera.

## Structure

```text
src/
  App.jsx                         fonts -> atlas -> flower guides -> <Experience>
  components/
    Experience.jsx                scene, lights, fog, post-processing, master timeline
    TypographyFlower.jsx          all sentences: one instanced geometry, 2 draw calls
    ReflectiveFloor.jsx           real planar reflection (drei MeshReflectorMaterial) + contact shadows
    ParticleSystem.jsx            fine floating light motes
    CameraController.jsx          scripted cinematography, then OrbitControls
  animations/growthTimeline.js    the 30 s GSAP timeline (flower + camera in one)
  shaders/wordShaders.js          flight, assembly, unfolding, bending, growth, sway, lighting
  utils/
    languageData.json             117 verified translations
    petalCoordinates.js           invisible guides: stem, leaves, sepals, 72 phyllotaxis petals, spiral centre
    typographyPlacement.js        lays sentences end-to-end along guide lines, packs GPU attributes
    textAtlas.js / fonts.js       shaped multilingual glyph atlas from subsetted Noto fonts
tools/build_fonts.py              re-subsets fonts after editing languageData.json
server.mjs                       Node server for reply submission and dashboard API
api/replies.js                   Vercel serverless reply API
api/dashboard.js                 password-protected dashboard route
dashboard.html                   online reply dashboard
reply.html                       reply options and custom text form
flower.html                      Vite entry used to generate the standalone flower
love-flower-standalone.html      self-contained generated flower page
data/replies.json                stored reply data (created by the server)
vercel.json                      Vercel build, rewrite and function settings
```

### Timeline

| s | What happens |
|---|---|
| 0–5 | A tiny closed bud of sentences appears on a short stem |
| 5–10 | The bud grows and rises, sepals and leaves form, the camera follows |
| 10–16 | Outer petals unfold one at a time |
| 16–23 | Inner petals assemble and bloom, and the spiral centre closes in |
| 23–27 | Full bloom settles and starts a gentle sway |
| 27–30 | The camera pulls back to reveal the flower and its reflection, then hands over to free orbit |

### Why not troika-three-text for the sentences

troika doesn't apply full OpenType shaping to Indic and Southeast Asian scripts, so Hindi, Bengali, Tamil, Telugu, Khmer, Burmese and others would render incorrectly. Each sentence is shaped once by the browser into a texture atlas. It is then drawn as a real 3D quad, bent onto its guide surface, which keeps every script correct and the whole flower to two draw calls.

## Tuning

- Petal count, shape and opening: the `NP` loop in `petalCoordinates.js` (`phi` / `bend` are bud→bloom angles)
- Density: `buildFlower(..., { density })` in `App.jsx` (phones use 0.6 automatically)
- Timing and camera: `growthTimeline.js`
- Mirror: `ReflectiveFloor.jsx` (`mixStrength`, `blur`, `mixBlur`)
