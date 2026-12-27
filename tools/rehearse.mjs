// Exercise the generated CLI in a disposable repository. Never read a real signing key.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createPublicKey, verify } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tool = fileURLToPath(new URL("market.mjs", import.meta.url));
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "market-drill-"));
const cwd = path.join(scratch, "repo");
const env = { PATH: process.env.PATH, HOME: scratch, GIT_CONFIG_NOSYSTEM: "1",
  GITHUB_SERVER_URL: "https://github.com", GITHUB_REPOSITORY: "Snippai/apps" };
for (const key of ["SystemRoot", "ComSpec", "TEMP", "TMP"]) if (process.env[key]) env[key] = process.env[key];
const run = (exe, args, extra) => execFileSync(exe, args, {
  cwd, env: { ...env, ...extra }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
}).trim();
const git = (...args) => run("git", args);
const cli = (args, extra) => run(process.execPath, [tool, ...args], extra);
const write = (file, data) => {
  const name = path.join(cwd, file);
  fs.mkdirSync(path.dirname(name), { recursive: true });
  fs.writeFileSync(name, typeof data === "string" ? data : JSON.stringify(data));
};
const read = (name) => fs.readFileSync(name, "utf8").trim();
const commit = () => {
  git("add", "-A");
  git("-c", "user.name=Rehearsal", "-c", "user.email=market@example.invalid", "commit", "-qm", "fixture");
  return git("rev-parse", "HEAD");
};
const verifyFile = (wire, key, prefix) => {
  const parts = read(key + ".pub").split(".");
  assert.equal(parts.length, 2);
  for (const part of parts) {
    const publicKey = createPublicKey({ key: Buffer.from(part, "base64"), type: "spki", format: "der" });
    assert(wire.signatures.some((sig) => verify(null, Buffer.from(prefix + "\n" + wire.signed), publicKey, Buffer.from(sig, "base64"))));
  }
  return JSON.parse(wire.signed);
};

try {
  fs.mkdirSync(cwd);
  git("init", "-q", "-b", "main");
  const root = path.join(scratch, "root.pem");
  const first = path.join(scratch, "daily.pem");
  const second = path.join(scratch, "next.pem");
  cli(["keygen", root]);
  cli(["keygen", first]);
  env.MARKET_TEST_ROOT = read(root + ".pub");
  cli(["keys", "--root", root, "--key", first + ".pub"]);
  write("market.json", { maintainers: [9], bases: [], featured: [] });
  write("blocked.json", []);
  const base = commit();
  let previous;
  let sequence = 0;
  const check = (from, id = 7) => cli(["check", "--base", from,
    ...(previous ? ["--published", path.join(previous, "market-1.json")] : [])],
  { ACCOUNT_LOGIN: id === 7 ? "ann" : "other", ACCOUNT_ID: String(id) });
  const publish = (daily, generation, rejected = false) => {
    const out = path.join(scratch, "site-" + (++sequence));
    cli(["build", ...(previous ? ["--previous", previous] : ["--first"]), "--out", out],
      { MARKET_SIGNING_KEY: read(daily) });
    const wire = JSON.parse(read(path.join(out, "market-1.json")));
    const grant = verifyFile(wire.keys, root, "snippai-market-keys-1");
    assert.equal(grant.number, generation);
    assert.deepEqual(grant.keys, [read(daily + ".pub")]);
    const data = verifyFile(wire, daily, "snippai-market-1");
    assert.equal(fs.existsSync(out + ".problems"), rejected);
    previous = out;
    return data;
  };
  const submit = (version) => {
    write("apps/ann/author.json", { github: [7] });
    write("apps/ann/rates/index.html", "<p>Rates</p>");
    write("apps/ann/rates/manifest.json", {
      id: "ann.rates", version, sdk: 1, name: "Rates", summary: "Sample", icon: "text", main: "index.html",
      actions: [{ id: "go", title: "Go", input: ["screenshot"] }],
    });
    return commit();
  };
  const one = submit("1.0.0");
  assert.throws(() => check(base, 8), /apps\/other\//);
  check(base);
  const initial = publish(first, 1);
  const app = initial.apps[0];
  assert(app.source.includes("/tree/" + one + "/"));
  const pkg = app.releases[0].package;
  const bytes = fs.readFileSync(path.join(previous, pkg.path));
  assert.equal(bytes.length, pkg.size);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), pkg.sha256);
  const two = submit("1.2.0");
  check(one);
  const update = publish(first, 1);
  assert(update.serial > initial.serial);
  assert(fs.existsSync(path.join(previous, pkg.path)));
  cli(["rotate", root, second]);
  commit();
  assert.throws(() => publish(first, 1), /not authorized/);
  const rotated = publish(second, 2);
  assert(rotated.apps[0].source.includes("/tree/" + two + "/"));
  assert(fs.existsSync(path.join(previous, pkg.path)));
  write("blocked.json", [{ id: "Ann.rates", why: "Test" }]);
  commit();
  assert.throws(() => publish(second, 2), /blocked.json/);
  write("blocked.json", [{ id: "ann.rates", versions: ["1.2.0"], why: "Test" }]);
  commit();
  const blocked = publish(second, 2);
  assert.equal(blocked.blocked[0].id, "ann.rates");
  assert(!fs.existsSync(path.join(previous, update.apps[0].releases[0].package.path)));
  git("rm", "-qr", "apps/ann/rates");
  const off = commit();
  assert.equal(publish(second, 2).apps.length, 0);
  submit("1.2.0");
  assert.throws(() => check(off), /higher than 1.2.0/);
  assert.equal(publish(second, 2, true).apps.length, 0);
  submit("1.2.1");
  check(off);
  assert.equal(publish(second, 2).versions["ann.rates"], "1.2.1");
  console.log("Passed: ownership, two releases, rotation, blocking, delisting and version reuse.");
} catch (error) {
  console.error(error.stderr || error.message);
  process.exitCode = 1;
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
