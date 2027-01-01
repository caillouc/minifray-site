# Minifray: the showcase website

**Minifray** is an original mobile auto-battler for Android and iOS. You pick a
hero, build a squad of minis around it, place them on a small board and watch the fight play out.
The game is in **open beta**, free: on iPhone through TestFlight, on Android as a file to download.

Minifray is inspired by Clash Mini. It is an independent, original game (its own characters, art
and code). It is not affiliated with, endorsed, sponsored, or specifically approved by Supercell,
and Supercell is not responsible for it. Clash Mini is a trademark of Supercell Oy. The site names
Clash Mini only as the inspiration, in plain text: no Supercell logo, font, art or characters, and
never as a sequel or an official game.

This repository is the game's **showcase website**: a single page with the heroes on their little
dioramas, a short battle video, a note for players who miss Clash Mini, a few of the minis and two
buttons, *Play now on iPhone* (TestFlight) and *Download for Android*. The characters are
drawn live in the browser by the game's own voxel kit (WebGL2). The
site is a plain static folder: no framework, no build step, no cookies, no trackers, no external
fonts or CDNs.

![The page on a phone](screenshots/phone.jpg)

## Folder layout

```
public/                    the site, exactly as served (the web root)
  index.html               the page
  config.js                TESTFLIGHT_URL, ANDROID_URL and DISCORD_URL: the links every button uses
  assets/css/site.css      the look: colours, type, layout
  assets/js/site.js        the heroes carousel, the video, the minis grid, the buttons
  assets/video/            the battle video (battle.mp4, no sound) and its first picture (battle.jpg)
  assets/vox/              the game's voxel kit and the model files the page uses (copied, never edited)
  assets/img/              icons; the still pictures shown without WebGL (heroes/, minis.webp)
  og.jpg                   the link-preview image (1200x630)
  robots.txt, favicon.png, apple-touch-icon.png
deploy/
  compose.yml              the site's container: a tiny Caddy that serves public/
  Caddyfile                that Caddy's settings: compression, caching, security headers
  minifray-site.caddy      the site file for the edge Caddy (the reverse proxy in front)
tools/
  sync_vox.sh              copies the voxel kit and models from the game's repository
  shoot.js                 screenshots, still pictures and og.jpg, in a headless browser
  og.html                  the page og.jpg is a screenshot of
  weigh.js                 the page weight, file by file
screenshots/               the page on a phone and on a desktop (made by tools/shoot.js)
LICENSE                    all rights reserved
```

## Look at it on your computer

```sh
# (computer) go to the web root
cd public
# (computer) a small web server on port 8000 (Ctrl-C stops it); python3 comes with macOS and Linux
python3 -m http.server 8000
```

Then open <http://localhost:8000>. On a phone on the same Wi-Fi, open
`http://<computer's address>:8000` (on a Mac, `ipconfig getifaddr en0` prints the address). A page
opened straight from the file manager (`file://`) cannot load its scripts: use the server.

## Set the links

They are in `public/config.js`: every button reads them.

- `TESTFLIGHT_URL`: the public link of the iPhone beta (App Store Connect › TestFlight › the
  testers' group › Public Link).
- `DISCORD_URL`: an invite that never expires (Discord: Invite people › Edit invite link › Expire
  after: Never).
- `ANDROID_URL`: the Android app, `/beta/….apk` on the site's own server. The file is not in this
  repository: the game's own deploy script uploads it, always under the same name. Without
  JavaScript the buttons use the address written in `index.html`: change both together.

## How the page works

- **Heroes**: each hero stands on its own diorama, as on the game's home screen (`VOX.view` with
  the hero's environment). Every 6.6 seconds the next one fades in, plays its Super, then an
  attack. Arrows, dots and a horizontal swipe change heroes; the card and the glow take the hero's
  element colour.
- **Buttons**: iPhone first, Android second. On an Android phone, the other way round.
- **Battle video**: a muted loop, downloaded and played only while it is on screen; a button stops
  it. Replace `battle.mp4` (720x1040, under 2.5 MB) and `battle.jpg` together.
- **Clash Mini**: named as the inspiration under the title, in the "Missed Clash Mini?" note and in
  the page's title and description (what search engines and link previews show). The head also
  describes the game as schema.org `VideoGame` data; keep it in step with the visible text.
- **Minis**: twelve of the thirty, two per element, each turning on its own card. Hover (mouse) or
  tap (touch) shows its element and role and plays its attack.
- **Light**: the kit draws only what is on screen, in one shared WebGL context, with a time budget
  per frame. `node tools/weigh.js` prints the page's weight.
- **Without WebGL** (or JavaScript), still pictures replace the live drawing; they are made by
  `tools/shoot.js`.
- **Reduced motion** (the system setting): nothing turns, no automatic attacks, the heroes change
  and the video plays only on demand.

The heroes and their lines are listed at the top of `public/assets/js/site.js`; the minis are the
`<li>` items in `public/index.html`.

## Update the characters

The voxel kit and the models come from the game's repository, which is separate from this one (it
is not public). With a checkout of it next to this folder:

```sh
# (computer) copies the kit, the model files the page uses and the icons; writes
# public/assets/vox/SOURCE.txt (the game commit and a checksum per file)
tools/sync_vox.sh
# (computer) or from a checkout somewhere else
tools/sync_vox.sh /path/to/the/game
```

Then preview the page, and retake the pictures (next section) so that the still pictures and
og.jpg show the new looks. To show a mini from another model file, add the file to `MODELS` at the
top of `tools/sync_vox.sh`, add a `<script>` for it in `index.html`, then an `<li>` like the others.

## Screenshots, still pictures, link preview

```sh
# (computer) everything below, in a headless browser (a minute or two)
node tools/shoot.js
# (computer) only some of it: phone desktop heroes fallback og
node tools/shoot.js --only phone,og
# (computer) the page weight, file by file
node tools/weigh.js
```

`shoot.js` writes `screenshots/phone.jpg`, `phone-full.jpg`, `desktop.jpg`, `desktop-full.jpg`,
`heroes.jpg` (all eight heroes), the still pictures in `public/assets/img/` and `public/og.jpg`.
It needs Node.js, a Chromium-based browser (Brave by default: `--browser PATH` or `MF_BROWSER` for
another) and `playwright-core` (`MF_PLAYWRIGHT=/path/to/playwright-core`). The options are listed
at the top of the file.

## Store listings

Apple and Google forbid other apps' names in a store listing's title, subtitle and keywords (and
treat them as keyword spam in the description). Keep "Clash Mini" out of the App Store and Google
Play metadata: mention it only on this website and on Discord.

## Deploy

This guide puts the site on a Linux server **behind an existing Caddy reverse proxy in Docker**:
an "edge" Caddy that alone publishes ports 80 and 443, gets the HTTPS certificates, and forwards
each domain to an app container over a Docker network of its own. The site is one more app:

```
internet ──443──▶ edge Caddy (/opt/edge) ──network edge-minifray-site──▶ minifray-site:8080
                                                                        a tiny Caddy serving
                                                                        /opt/minifray-site/public
```

- `/opt/minifray-site/` holds `compose.yml`, `Caddyfile` and `public/`. The container
  (`caddy:2.11.4`, the edge's image, so nothing more to download) reads `public/` read-only,
  publishes no port, and is limited to 64 MB of memory and a quarter of a CPU.
- Updating the site means copying `public/` again: no restart.

The commands assume the edge Caddy's compose project is in `/opt/edge`, that its Caddyfile imports
the site files `/opt/edge/caddy/sites/*.caddy` and defines a `(common)` snippet (shared settings
for every site). Adapt the paths if yours differ; without a `common` snippet, remove the
`import common` line from `deploy/minifray-site.caddy`.

Placeholders: `<user>` is your login on the server (with sudo), `<server>` its address or SSH
name, `<site-domain>` the site's domain. Lines marked *(computer)* run in this folder on your
computer; *(server)* lines run on the server, logged in with `ssh <user>@<server>`.

### First time

**1. DNS.** At your DNS provider, for `<site-domain>`: an `A` record with the server's IPv4 and an
`AAAA` record with its IPv6.

```sh
# (computer) both print the server's addresses once the records are live
dig +short A <site-domain>
dig +short AAAA <site-domain>
```

**2. The folder, and the files in it.**

```sh
# (server) the site's folder, owned by you: copies need no sudo afterwards
sudo install -d -o <user> -g <user> /opt/minifray-site
```

```sh
# (computer) the container's files and the edge site file
scp deploy/compose.yml deploy/Caddyfile deploy/minifray-site.caddy <user>@<server>:/opt/minifray-site/
# (computer) the site itself (-a keeps dates and permissions, -z compresses on the way, --delete
# removes files deleted here except beta/, whose files live on the server only, the trailing slashes
# copy the folder's contents)
rsync -az --delete --exclude .DS_Store --exclude /beta/ public/ <user>@<server>:/opt/minifray-site/public/
```

**3. The network.** In `/opt/edge/compose.yml`, add `edge-minifray-site` exactly like the
existing `edge-<app>` networks: once under the caddy service's `networks:`, once in the top-level
`networks:`. If you are adding another app's network at the same time, do both in the same edit:
the next command makes every site blink once.

```yaml
services:
  caddy:
    networks:
      - edge-minifray-site     # next to the other edge-<app> lines

networks:
  edge-minifray-site:          # next to the other edge-<app> networks
    name: edge-minifray-site
    enable_ipv6: true
```

```sh
# (server) the edit above
sudo nano /opt/edge/compose.yml
# (server) checks it: prints nothing when the file is valid
cd /opt/edge && sudo docker compose config -q
# (server) creates the network and recreates the edge Caddy on it: every site blinks for a second
sudo docker compose up -d
# (server) prints edge-minifray-site
sudo docker network ls --filter name=edge-minifray-site --format '{{.Name}}'
```

**4. Start the site's container** (other sites untouched).

```sh
# (server) starts it in the background and waits until its health check passes
cd /opt/minifray-site && sudo docker compose up -d --wait
# (server) "Up … (healthy)"
sudo docker compose ps
```

**5. The edge site file** (a reload: other sites untouched).

```sh
# (server) writes the site file with your domain (here minifray.example.com) in place of
#          <site-domain>, and shows it
sed 's/<site-domain>/minifray.example.com/g' /opt/minifray-site/minifray-site.caddy | sudo tee /opt/edge/caddy/sites/minifray-site.caddy
# (server) the edge Caddy loads it; a broken file is refused and the running config stays
cd /opt/edge && sudo docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

**6. Check.**

```sh
# (computer) HTTP/2 200 (the very first request waits for the certificate)
curl -sI https://<site-domain>/
# (computer) the link preview carries the domain: prints og:image with https://<site-domain>/og.jpg
curl -s https://<site-domain>/ | grep og:image
```

### Update the site

```sh
# (computer) sends what changed in public/; live at once, no restart
rsync -az --delete --exclude .DS_Store --exclude /beta/ public/ <user>@<server>:/opt/minifray-site/public/
```

The page, scripts and styles are revalidated on every visit, so visitors get the new version on
their next page load; pictures are cached for a day. Keep sending into the same folder: if
`/opt/minifray-site/public` were deleted and created again, the container would keep showing the
old one until `sudo docker compose restart`.

### Other commands

```sh
# (computer) after changing deploy/Caddyfile: send it…
scp deploy/Caddyfile <user>@<server>:/opt/minifray-site/
# (server) …and restart the container (the site is away for a second)
cd /opt/minifray-site && sudo docker compose restart
# (server) its state, and its last log lines (Caddy only logs errors here; the edge logs requests)
sudo docker compose ps
sudo docker compose logs --tail 30
# (server) its memory use (limit 64 MB)
sudo docker stats --no-stream minifray-site-web-1
# (server) remove it: stop the container, then delete the site file and reload the edge
cd /opt/minifray-site && sudo docker compose down
sudo rm /opt/edge/caddy/sites/minifray-site.caddy
cd /opt/edge && sudo docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

## License

All rights reserved: see [LICENSE](LICENSE). The repository is public so the site can be read and
reviewed, not reused.
