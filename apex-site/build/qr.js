/* A small QR encoder: byte mode, EC level M, versions 1-20, mask 0.
   Returns a matrix of true/false. No library, no network. */
function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text)));

  /* error-correction level M: [ec codewords per block, blocks, data per block, blocks2, data2] */
  const EC = {
    1: [10, 1, 16, 0, 0], 2: [16, 1, 28, 0, 0], 3: [26, 1, 44, 0, 0], 4: [18, 2, 32, 0, 0],
    5: [24, 2, 43, 0, 0], 6: [16, 4, 27, 0, 0], 7: [18, 4, 31, 0, 0], 8: [22, 2, 38, 2, 39],
    9: [22, 3, 36, 2, 37], 10: [26, 4, 43, 1, 44], 11: [30, 1, 50, 4, 51], 12: [22, 6, 36, 2, 37],
    13: [22, 8, 37, 1, 38], 14: [24, 4, 40, 5, 41], 15: [24, 5, 41, 5, 42], 16: [28, 7, 45, 3, 46],
    17: [28, 10, 46, 1, 47], 18: [26, 9, 43, 4, 44], 19: [26, 3, 44, 11, 45], 20: [26, 3, 41, 13, 42],
  };
  const ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42],
    9: [6, 26, 46], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62],
    14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78],
    18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90],
  };

  const countBits = (v) => (v <= 9 ? 8 : 16);
  const dataCodewords = (v) => {
    const [, b1, d1, b2, d2] = EC[v];
    return b1 * d1 + b2 * d2;
  };

  let version = 0;
  for (let v = 1; v <= 20; v++) {
    const need = 4 + countBits(v) + bytes.length * 8;
    if (need <= dataCodewords(v) * 8) { version = v; break; }
  }
  if (!version) throw new Error("qr_too_long");

  /* --- bit stream --- */
  const bits = [];
  const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  push(4, 4);
  push(bytes.length, countBits(version));
  for (const b of bytes) push(b, 8);
  const capacity = dataCodewords(version) * 8;
  for (let i = 0; i < 4 && bits.length < capacity; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    data.push(byte);
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (data.length < dataCodewords(version)) data.push(pads[p++ % 2]);

  /* --- Reed-Solomon --- */
  const exp = new Array(512), log = new Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a === 0 || b === 0 ? 0 : exp[log[a] + log[b]]);
  const rs = (block, ecLen) => {
    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= mul(gen[j], exp[i]);
      }
      gen = next;
    }
    const res = new Array(ecLen).fill(0);
    for (const b of block) {
      const factor = b ^ res[0];
      res.shift();
      res.push(0);
      for (let i = 0; i < ecLen; i++) res[i] ^= mul(gen[i + 1], factor);
    }
    return res;
  };

  const [, b1, d1, b2, d2] = EC[version];
  const ecLen = EC[version][0];
  const blocks = [];
  let offset = 0;
  for (let i = 0; i < b1; i++) { blocks.push(data.slice(offset, offset + d1)); offset += d1; }
  for (let i = 0; i < b2; i++) { blocks.push(data.slice(offset, offset + d2)); offset += d2; }
  const eccs = blocks.map((b) => rs(b, ecLen));

  const maxData = Math.max(...blocks.map((b) => b.length));
  const final = [];
  for (let i = 0; i < maxData; i++) for (const b of blocks) if (i < b.length) final.push(b[i]);
  for (let i = 0; i < ecLen; i++) for (const e of eccs) final.push(e[i]);

  /* --- matrix --- */
  const size = version * 4 + 17;
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r, c, v) => { if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = v; fn[r][c] = true; } };

  const finder = (r, c) => {
    for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
      const rr = r + i, cc = c + j;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inside = i >= 0 && i <= 6 && j >= 0 && j <= 6;
      const dark = inside && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4));
      set(rr, cc, dark);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }

  for (const r of ALIGN[version]) {
    for (const c of ALIGN[version]) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const dark = Math.max(Math.abs(i), Math.abs(j)) !== 1;
        set(r + i, c + j, dark);
      }
    }
  }

  const put = (v, len, r, c) => { for (let i = 0; i < len; i++) set(r, c, ((v >>> i) & 1) === 1) && 0; };

  /* format info: EC M (00) + mask 0, BCH(15,5), xor 0x5412 */
  const formatBits = (ecBits, mask) => {
    let d = (ecBits << 3) | mask;
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((d << 10) | rem) ^ 0x5412;
  };
  const fmt = formatBits(0b00, 0);
  const fbit = (i) => ((fmt >>> i) & 1) === 1;

  /* format info, first copy down column 8, second copy along row 8 */
  for (let i = 0; i < 15; i++) {
    const bit = fbit(i);
    if (i < 6) set(i, 8, bit);
    else if (i < 8) set(i + 1, 8, bit);
    else set(size - 15 + i, 8, bit);
  }
  for (let i = 0; i < 15; i++) {
    const bit = fbit(i);
    if (i < 8) set(8, size - 1 - i, bit);
    else if (i === 8) set(8, 7, bit);
    else set(8, 14 - i, bit);
  }
  set(size - 8, 8, true); /* the dark module */

  /* version info for v7+ */
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vbits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = ((vbits >>> i) & 1) === 1;
      const a = i % 3, b = Math.floor(i / 3);
      set(size - 11 + a, b, bit);
      set(b, size - 11 + a, bit);
    }
  }

  /* data placement, two columns at a time, right to left */
  const totalBits = final.length * 8;
  let inc = -1, row = size - 1, bitPos = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (;;) {
      for (let c = 0; c < 2; c++) {
        const cc = col - c;
        if (!fn[row][cc]) {
          let dark = false;
          if (bitPos < totalBits) {
            const b = final[bitPos >> 3];
            dark = ((b >>> (7 - (bitPos & 7))) & 1) === 1;
          }
          bitPos++;
          if (((row + cc) & 1) === 0) dark = !dark;
          m[row][cc] = dark;
        }
      }
      row += inc;
      if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
    }
  }

  return m;
}

