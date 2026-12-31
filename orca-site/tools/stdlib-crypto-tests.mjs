// std.crypto: the digest, a real HMAC-SHA256 and a real random source.
// The hex digests below are the published RFC/known-answer vectors, so a change
// in the digest or in HMAC shows up here instead of inside a user's key.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["crypto: sha256 of empty text", `say crypto.hex_encode(crypto.sha256(""))`, ["e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"]],
  ["crypto: sha256 of abc", `say crypto.hex_encode(crypto.sha256("abc"))`, ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"]],
  ["crypto: hmac-sha256 known answer", `say crypto.hex_encode(crypto.hmac_sha256("key", "The quick brown fox jumps over the lazy dog"))`, ["f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8"]],
  ["crypto: hmac-sha256 short message", `say crypto.hex_encode(crypto.hmac_sha256("key", "msg"))`, ["2d93cbc1be167bcb1637a4a23cbff01a7878f0c50ee833954ea5221bb1b8c628"]],
  ["crypto: hmac-sha256 long key", `say crypto.hex_encode(crypto.hmac_sha256("kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk", "msg"))`, ["bd56a1782c2830e8abc6ed866a57a1230661e650b84c62f7ee3accc5fa5af491"]],
  ["crypto: the key changes the hmac", `say crypto.hex_encode(crypto.hmac_sha256("key1", "msg")) == crypto.hex_encode(crypto.hmac_sha256("key2", "msg"))`, ["false"]],
  ["crypto: hmac is not a bare digest", `say crypto.hex_encode(crypto.hmac_sha256("key", "msg")) == crypto.hex_encode(crypto.sha256("msg"))`, ["false"]],
  ["crypto: random_bytes length", `say crypto.random_bytes(16).len()\nsay crypto.random_bytes(0).len()`, ["16", "0"]],
  ["crypto: random_bytes differs each call", `let a = crypto.random_bytes(16)\nlet b = crypto.random_bytes(16)\nsay crypto.hex_encode(a) == crypto.hex_encode(b)`, ["false"]],
  ["crypto: random_bytes stays in a byte", `let b = crypto.random_bytes(32)\nsay b.all(|x| x >= 0 and x <= 255)`, ["true"]],
  ["crypto: text to bytes and back", `say crypto.bytes("A").len()\nsay crypto.bytes("س").len()\nsay crypto.text([65, 66])\nsay crypto.text(crypto.bytes("سارة"))`, ["1", "2", "AB", "سارة"]],
  ["crypto: hex_decode", `say crypto.hex_decode("ff00")\nsay crypto.hex_decode("zz")\nsay crypto.hex_decode("abc")`, ["ok([255, 0])", "err(invalid hex)", "err(invalid hex)"]],
  ["crypto: sha256_hex", `say crypto.sha256_hex("abc")\nsay crypto.sha256_hex("")`, ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"]],
  ["crypto: hmac_sha256_hex", `say crypto.hmac_sha256_hex("key", "msg")`, ["2d93cbc1be167bcb1637a4a23cbff01a7878f0c50ee833954ea5221bb1b8c628"]],
  ["crypto: random_int stays in range", `let ok = true\nfor i in 0..300\n    let n = crypto.random_int(5, 7)\n    if n < 5 or n > 7\n        ok = false\nsay ok`, ["true"]],
  ["crypto: random_int of one value", `say crypto.random_int(4, 4)`, ["4"]],
  ["crypto: random_hex", `say crypto.random_hex(4).len()\nsay crypto.random_hex(0)\nsay crypto.random_hex() == crypto.random_hex()`, ["8", "", "false"]],
  ["crypto: equal", `say crypto.equal("abc", "abc")\nsay crypto.equal("abc", "abd")\nsay crypto.equal("abc", "abcd")`, ["true", "false", "false"]],
  ["crypto: aes_gcm says it is not implemented", `let s = crypto.aes_gcm_encrypt("k", "n", "secret") catch |e| "not implemented"\nsay s\nlet t = crypto.aes_gcm_decrypt("k", "n", [1, 2]) catch |e| "not implemented"\nsay t`, ["not implemented", "not implemented"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false;
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); }
}
console.log(`std.crypto: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
