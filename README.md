# Keyframe

**All three pods have the new file. Why does one of them still fail to sign in?**

[Replay the experiment](https://nikolatopalov.com/work/keyframe/#experiment) · [Deutsch](https://nikolatopalov.com/de/work/keyframe/#experiment) · [Run the lab](lab/) · [GitHub Actions](https://github.com/NikolaT24/Keyframe/actions/workflows/keyframe.yml)

[![At tick four, pods A and B have loaded version two. Pod C still uses version one, even though its file contains version two.](keyframe.svg)](https://nikolatopalov.com/work/keyframe/#experiment)

The upper chips show the versions in use. The lower sheets show the mounted files. At tick **4**, the issuer stops accepting **v₁**. Pod C has **v₂** on disk, but its process missed the update by one tick.

I built a [TypeScript model](model.ts) to find two runs that look identical to a file monitor. Then I used [Docker and Kubernetes](lab/) to check which readers actually notice a Secret rotation.

## Change one read

Keep file delivery fixed. Move C's polling phase while A and B keep their original schedules.

| What happens | A | B | C | At tick 4 |
| --- | ---: | ---: | ---: | --- |
| New file arrives | 1 | 2 | 4 | All files current |
| First run, new value loaded | 1 | 2 | 4 | All three sign in |
| Second run, new value loaded | 1 | 2 | 7 | C fails |

C reads at ticks 0 and 4 in the first run and at ticks 3 and 7 in the second. File delivery happens before polling within a tick. The two runs give a file monitor the same evidence and a user two different outcomes.

[Reopen the file on every request](https://nikolatopalov.com/work/keyframe/?mode=read&cut=4&rollout=0#experiment) and compare that with [waiting ten ticks for an environment variable](https://nikolatopalov.com/work/keyframe/?mode=env&cut=10&rollout=0#experiment). Try replacing the pods in the second case.

## Run locally

Use Node.js 24.3 or later on Linux or macOS. The demo, checker and tests have no package dependencies. The process tests use POSIX signals.

```sh
npm test
npm start
```

Open [the English demo](http://127.0.0.1:4173/) or [the German demo](http://127.0.0.1:4173/de/). Run `npm run build` to generate static files in `dist/`. The demo also works from a subdirectory on a static HTTP server.

### Inspect a trace

```sh
node cli.mjs poll 4
node cli.mjs read 4
node cli.mjs env 10
node cli.mjs subpath 7 --rollout
```

The CLI prints JSON. Each trace lists pods A, B and C in order. `mount` is the delivery tick for the full diagnostic volume. `phase` is the polling offset. `loaded` is the first tick a fresh request uses the new value, or `null` if it never will. The histogram counts failing schedules at each retirement tick from 0 to 10.

## Why 3,096 schedules fail

For each pod, let **d** be the file delivery tick (1–4) and **p** the polling offset (0–3). With a poll every four ticks and no pod replacement, the first poll that sees the new file occurs at tick **r**.

> **r = d + ((p − d) mod 4)**

The remainder is between 0 and 3. For example, if C receives the file at tick 4 and polls at offset 3, it waits three more ticks and loads the file at tick 7. The last of the three pods determines when every reader is ready.

> **T = max(r(A), r(B), r(C))**

A file delivered at tick 1 can be read by tick 4 with any of four polling offsets. Deliveries at ticks 2, 3 and 4 leave three, two and one successful offsets. Each pod has **4 + 3 + 2 + 1 = 10** timely choices out of 16.

Across three pods, **16³ = 4,096** schedules are possible and **10³ = 1,000** succeed by tick 4. The rest fail.

> **4,096 − 1,000 = 3,096**

The [independent replay](model.test.mjs) advances time one tick at a time. It checks all 360,448 combinations of 4,096 indexed schedules, four reader policies, two replacement settings and eleven retirement ticks. It also replays the reported examples. The counts include unused offsets so each policy gets the same inputs. They measure coverage of a finite model, not the probability of an outage.

| Mode | A and B | C | Earliest retirement safe for every schedule without replacement |
| --- | --- | --- | --- |
| `poll` | Poll | Poll | Tick 7 |
| `read` | Read on request | Read on request | Tick 4 |
| `env` | Poll | Startup environment | Never |
| `subpath` | Poll | Pinned file | Never |

The issuer accepts both versions from tick 0 until retirement of the old one. A tick processes delivery, reads, optional replacement, retirement and a fresh login for each pod in that order. With `--rollout`, A, B and C restart at ticks 5, 6 and 7 with the new value. The model assumes instantaneous, successful replacements and excludes existing sessions, draining replicas and retries.

## What a running container saw

The [cluster experiment](lab/README.md) rotates a public fixture in a disposable kind cluster. One process observes four readers. In the [recorded run](lab/observed.json), the full volume first showed the new marker at **+65 s**. The application cache followed after SIGHUP at **+66 s**. The environment and the `subPath` mount showed the new marker in the replacement pod at **+70 s**.

On a local Linux development host with Docker, kind, kubectl and Bash installed, run `npm run lab`. The [workflow](.github/workflows/keyframe.yml) also runs the experiment on GitHub Actions. The script creates and removes its own cluster and uses only synthetic markers.

The elapsed times belong to one run. Kubernetes provides no four-tick delivery bound. The lab records reader state, while the model simulates fresh authentication. Neither connects to a real credential provider.

## License

© 2026 Nikola Topalov. [Personal Portfolio Review License](LICENSE).
