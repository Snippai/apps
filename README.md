# Snippai app market

[简体中文](README.zh-CN.md)

The apps in the market of [Snippai](https://snip.js.org/). Each folder below `apps/` is one app. What is merged here is packed, signed and offered to everyone in **Apps → App market**.

## Publish an app

You need an app that works on your computer. [Develop apps](https://snip.js.org/guide/develop-apps) explains how to write one, and developer mode loads it from its folder.

1. Fork this repository.
2. Add your app and a file that says who you are. `ann` is the name of your GitHub account in lowercase:

   ```text
   apps/ann/author.json
   apps/ann/rates/manifest.json
   apps/ann/rates/index.html
   ```

   The `id` in `manifest.json` has to match the folder: `ann.rates`.

3. Write the number of your GitHub account into `author.json`. You find it as `id` at `https://api.github.com/users/<your name>`. It stays the same when you rename your account.

   ```json
   { "github": [1234567] }
   ```

4. Commit, and check it yourself. You need Node.js 20 or newer:

   ```bash
   node tools/market.mjs check
   ```

5. Open a pull request. The checks answer in a comment, and check again each time you push.

Someone reads every app before it is merged. A few minutes after that it is in the market.

### What is checked

- The manifest is valid, without fields Snippai does not know, and all files it names are there.
- The app has at most 500 files and 50 MB, no links, and no files that start with a dot.
- An icon of your own is a PNG or SVG file of at most 16 KB.
- An update has a higher `version`.

### What gets a closer look

- Apps that can read something by themselves (history, the screen or a folder) and also use the network
- Apps that can connect to any address
- New permissions in an update
- Minified code, and code that is made or loaded while the app runs. Say in the pull request where the original is.

An app is not listed if it does something its description does not say, sends data where the user would not expect it, or passes for another product.

### Update or remove an app

Change the files, raise `version`, and open a pull request. Snippai installs an update by itself if it asks for no new permissions. Otherwise the user sees what is new and decides.

To remove an app, delete its folder and keep `author.json`. People who installed it keep it.

To let someone else publish your apps as well, add the number of their account to `author.json`.

## For maintainers

### Set up

1. On your own computer, run `node tools/market.mjs keygen market-key.pem` (Node.js 24.6 or newer). It writes the private key to `market-key.pem` and the public one to `market-key.pem.pub`. Keep a copy of the private key somewhere safe: without it, no installed Snippai accepts a new list.
2. In **Settings → Environments**, create `market`, allow only the branch `main`, and add the private key, which is all of `market-key.pem`, as the secret `MARKET_SIGNING_KEY`. Then delete the file.
3. Put the public key into Snippai (`MARKET_KEYS` in `src/main/apps/marketSignature.ts`).
4. Add the numbers of your accounts to `maintainers` in `market.json`.
5. Protect `main`: pull requests only, one approval that new commits dismiss, and the check **check** has to pass.
6. For the AI review, add the variables `REVIEW_API_URL` (an API like that of OpenAI, up to `/v1`) and `REVIEW_MODEL`, and the secret `REVIEW_API_KEY`. Without them the other checks still run.
7. Push to `main`. After the first run of **Publish**, turn on GitHub Pages for the branch `gh-pages`.

### Review

The comment on a pull request lists what is wrong, what to look at closely, and what the model thinks. The label **look closely** is on those with something to look at. The model only gives an opinion: the author wrote what it read. Never merge an app that reads history and uses the network without reading its code yourself.

### Stop an app

Add it to `blocked.json`. Snippai stops running it within a few hours, on every computer that has it:

```json
[{ "id": "ann.rates", "versions": ["1.2.0"], "why": { "en": "It sent captures to another server.", "zh": "它会把截图发送到其他服务器。" } }]
```

Leave `versions` out to block all of them. If a higher version is in the market, Snippai offers it.

### Move, or change the key

- **Another address**: add it to `bases` in `market.json`, and keep the old one until most people have seen the change.
- **The key** is two in one, Ed25519 and ML-DSA-65, and Snippai accepts a list only when both have signed it. ML-DSA-65 withstands quantum computers; Ed25519 has been tested for longer.
- **Another key**: put both private keys into `MARKET_SIGNING_KEY`, one after the other, and ship Snippai with both public keys. Remove the old one once nobody uses a Snippai that knows only that.

`tools/market.mjs` is generated from the code of Snippai. Do not change it here.
