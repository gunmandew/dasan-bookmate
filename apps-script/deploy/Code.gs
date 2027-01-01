"use strict";
var BookmateGas = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // apps-script/gas.ts
  var gas_exports = {};
  __export(gas_exports, {
    bookmate: () => bookmate,
    createGasHost_: () => createGasHost_,
    decodeDatabaseRows: () => decodeDatabaseRows,
    doGet: () => doGet,
    doPost: () => doPost,
    encodeDatabaseRows: () => encodeDatabaseRows,
    resetPassword_: () => resetPassword_,
    setup_: () => setup_
  });

  // src/kori-colors.ts
  var COAT_COLORS = [
    { name: "\uBE14\uB8E8", value: "#344d81" },
    { name: "\uBC84\uAC74\uB514", value: "#7c3545" },
    { name: "\uADF8\uB9B0", value: "#42624e" },
    { name: "\uC610\uB85C", value: "#c4a25e" },
    { name: "\uADF8\uB808\uC774", value: "#78838c" },
    { name: "\uD551\uD06C", value: "#c8899d" },
    { name: "\uC624\uB80C\uC9C0", value: "#bd7958" },
    { name: "\uD37C\uD50C", value: "#8876a4" }
  ];
  var DEFAULT_COAT = COAT_COLORS[0].value;
  function validCoatColor(value) {
    return COAT_COLORS.some((color) => color.value === value);
  }

  // node_modules/@noble/hashes/utils.js
  function isBytes(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
  }
  var atitle = (title) => title ? `"${title}" ` : "";
  function anumber(n, title = "") {
    if (typeof n !== "number")
      throw new TypeError(atitle(title) + "expected number, got " + typeof n);
    if (!Number.isSafeInteger(n) || n < 0)
      throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
    return n;
  }
  function abytes(value, length, title = "") {
    if (isBytes(value) && (length === void 0 || value.length === length))
      return value;
    if (length !== void 0)
      anumber(length, "length");
    const bytes = isBytes(value);
    const ofLen = length !== void 0 ? ` of length ${length}` : "";
    const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
    const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
    if (!bytes)
      throw new TypeError(message);
    throw new RangeError(message);
  }
  function ahash(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new TypeError("expected hash wrapped by utils.createHasher");
    anumber(h.outputLen);
    anumber(h.blockLen);
    if (h.outputLen < 1 || h.blockLen < 1)
      throw new Error("hash blockLen / outputLen must be >= 1");
  }
  var aobject = (value, label) => {
    if (value === null || typeof value !== "object" || Array.isArray(value))
      throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
  };
  var aopts = (value, label) => {
    aobject(value, label);
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null)
      throw new TypeError(`"${label}" expected plain object`);
    if (Object.hasOwn(value, "__proto__"))
      throw new TypeError(`"${label}.__proto__" is not allowed`);
  };
  function aexists(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("hash was destroyed");
    if (checkFinished && instance.finished)
      throw new Error("digest() was already called");
  }
  function aoutput(out, instance) {
    abytes(out, void 0, "output");
    const min = instance.outputLen;
    if (!(out.length >= min)) {
      throw new RangeError('"output" expected length >= ' + min);
    }
  }
  function clean(...arrays) {
    for (let i = 0; i < arrays.length; i++) {
      arrays[i].fill(0);
    }
  }
  function createView(arr) {
    return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  }
  function rotr(word, shift) {
    return word << 32 - shift | word >>> shift;
  }
  var hasHexBuiltin = /* @__PURE__ */ (() => (
    // @ts-ignore
    typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
  ))();
  var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  function bytesToHex(bytes) {
    abytes(bytes);
    if (hasHexBuiltin)
      return bytes.toHex();
    let hex = "";
    for (let i = 0; i < bytes.length; i++) {
      hex += hexes[bytes[i]];
    }
    return hex;
  }
  function utf8ToBytes(str) {
    if (typeof str !== "string")
      throw new TypeError("string expected");
    const encoded = new TextEncoder().encode(str);
    try {
      return new Uint8Array(encoded);
    } finally {
      clean(encoded);
    }
  }
  function kdfInputToBytes(data, errorTitle = "") {
    if (typeof data === "string")
      return utf8ToBytes(data);
    return abytes(data, void 0, errorTitle);
  }
  function checkOpts(defaults, opts, title = "opts") {
    aopts(defaults, "defaults");
    if (opts !== void 0)
      aopts(opts, title);
    const merged = Object.assign(/* @__PURE__ */ Object.create(null), defaults, opts);
    return merged;
  }
  function createHasher(hashCons, info = {}) {
    if (typeof hashCons !== "function")
      throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
    info = checkOpts({}, info, "info");
    const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
    const tmp = hashCons(void 0);
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.canXOF = tmp.canXOF;
    hashC.create = (opts) => hashCons(opts);
    Object.assign(hashC, info);
    return Object.freeze(hashC);
  }
  var oidNist = (suffix) => ({
    // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
    // Larger suffix values would need base-128 OID encoding and a different length byte.
    oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
  });

  // node_modules/@noble/hashes/hmac.js
  var _HMAC = class {
    constructor(hash, key) {
      __publicField(this, "oHash");
      __publicField(this, "iHash");
      __publicField(this, "blockLen");
      __publicField(this, "outputLen");
      __publicField(this, "canXOF", false);
      __publicField(this, "finished", false);
      __publicField(this, "destroyed", false);
      ahash(hash);
      abytes(key, void 0, "key");
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("expected Hash instance");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      clean(pad);
    }
    update(buf) {
      aexists(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists(this);
      aoutput(out, this);
      this.finished = true;
      const buf = out.subarray(0, this.outputLen);
      this.iHash.digestInto(buf);
      this.oHash.update(buf);
      this.oHash.digestInto(buf);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to || (to = Object.create(Object.getPrototypeOf(this), {}));
      const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.canXOF = canXOF;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac = /* @__PURE__ */ (() => {
    const hmac_ = ((hash, key, message) => new _HMAC(hash, key).update(message).digest());
    hmac_.create = (hash, key) => new _HMAC(hash, key);
    return hmac_;
  })();

  // node_modules/@noble/hashes/pbkdf2.js
  function pbkdf2Init(hash, _password, _salt, _opts) {
    ahash(hash);
    const opts = checkOpts({ dkLen: 32, asyncTick: 10 }, _opts);
    const { c, dkLen, asyncTick } = opts;
    anumber(c, "c");
    anumber(dkLen, "dkLen");
    anumber(asyncTick, "asyncTick");
    if (c < 1)
      throw new Error('"c" (iterations) must be >= 1');
    if (dkLen < 1)
      throw new Error('"dkLen" must be >= 1');
    if (dkLen > (2 ** 32 - 1) * hash.outputLen)
      throw new Error("derived key too long");
    const p = kdfInputToBytes(_password, "password");
    try {
      const s = kdfInputToBytes(_salt, "salt");
      try {
        const DK = new Uint8Array(dkLen);
        const { iHash, oHash, outputLen } = hmac.create(hash, p);
        const u = new Uint8Array(outputLen);
        const eng = pbkdf2Engine(iHash, oHash, s, u);
        return { c, dkLen, asyncTick, DK, outputLen, eng };
      } finally {
        if (typeof _salt === "string")
          clean(s);
      }
    } finally {
      if (typeof _password === "string")
        clean(p);
    }
  }
  function pbkdf2Engine(iHash, oHash, salt, u) {
    const counter = new Uint8Array(4);
    const view = createView(counter);
    const salted = iHash._cloneInto().update(salt);
    const work = oHash._cloneInto();
    const iClone = iHash._cloneInto;
    const oClone = oHash._cloneInto;
    return {
      u1: (ti, Ti) => {
        view.setInt32(0, ti, false);
        salted._cloneInto(work).update(counter).digestInto(u);
        oHash._cloneInto(work).update(u).digestInto(u);
        Ti.set(u.subarray(0, Ti.length));
      },
      // Whole `F` inner loop for the sync variant: one optimized function owns the hot loop.
      rounds: (c, Ti) => {
        for (let ui = 1; ui < c; ui++) {
          iClone.call(iHash, work).update(u).digestInto(u);
          oClone.call(oHash, work).update(u).digestInto(u);
          for (let i = 0; i < Ti.length; i++)
            Ti[i] ^= u[i];
        }
      },
      output: (DK) => {
        iHash.destroy();
        oHash.destroy();
        salted.destroy();
        work.destroy();
        clean(u);
        return DK;
      }
    };
  }
  function pbkdf2(hash, password2, salt, opts) {
    const { c, dkLen, DK, outputLen, eng } = pbkdf2Init(hash, password2, salt, opts);
    for (let ti = 1, pos = 0; pos < dkLen; ti++, pos += outputLen) {
      const Ti = DK.subarray(pos, pos + outputLen);
      eng.u1(ti, Ti);
      eng.rounds(c, Ti);
    }
    return eng.output(DK);
  }

  // node_modules/@noble/hashes/_u64.js
  var fromNumH = (n) => n / 2 ** 32 | 0;
  var fromNumL = (n) => n >>> 0;
  function setU64FromNum(view, byteOffset, n, isLE) {
    const h = fromNumH(n);
    const l = fromNumL(n);
    view.setUint32(byteOffset, isLE ? l : h, isLE);
    view.setUint32(byteOffset + 4, isLE ? h : l, isLE);
  }

  // node_modules/@noble/hashes/_md.js
  function Chi(a, b, c) {
    return a & b ^ ~a & c;
  }
  function Maj(a, b, c) {
    return a & b ^ a & c ^ b & c;
  }
  var HashMD = class {
    constructor(blockLen, outputLen, padOffset, isLE) {
      __publicField(this, "blockLen");
      __publicField(this, "outputLen");
      __publicField(this, "canXOF", false);
      __publicField(this, "padOffset");
      __publicField(this, "isLE");
      // For partial updates less than block size
      __publicField(this, "buffer");
      __publicField(this, "view");
      __publicField(this, "finished", false);
      __publicField(this, "length", 0);
      __publicField(this, "pos", 0);
      __publicField(this, "destroyed", false);
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView(this.buffer);
    }
    update(data) {
      aexists(this);
      abytes(data);
      const { view, buffer, blockLen } = this;
      const len = data.length;
      let processed = false;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          processed = true;
          continue;
        }
        buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view, 0);
          this.pos = 0;
          processed = true;
        }
      }
      this.length += data.length;
      if (processed)
        this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists(this);
      aoutput(out, this);
      this.finished = true;
      const { buffer, view, blockLen, isLE } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      buffer.fill(0, pos);
      if (this.padOffset > blockLen - pos) {
        this.process(view, 0);
        buffer.fill(0);
      }
      setU64FromNum(view, blockLen - 8, this.length * 8, isLE);
      this.process(view, 0);
      this.roundClean();
      const oview = out === buffer ? view : createView(out);
      const len = this.outputLen;
      const outLen = len / 4;
      const state = this.get();
      if (len % 4 || outLen > state.length)
        throw new Error("invalid outputLen");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneIntoMeta(to) {
      const { buffer, length, finished, destroyed, pos } = this;
      to.destroyed = destroyed;
      to.finished = finished;
      to.length = length;
      to.pos = pos;
      if (pos)
        to.buffer.set(buffer);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
  };
  var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);

  // node_modules/@noble/hashes/sha2.js
  var SHA256_K = /* @__PURE__ */ Uint32Array.from([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
  var SHA2_32B = class extends HashMD {
    constructor(outputLen, IV) {
      super(64, outputLen, 8, false);
      // We cannot use array here since array allows indexing by variable
      // which means optimizer/compiler cannot use registers.
      // Numeric initializers matter: starting the fields as `undefined` changes
      // V8's field representation and makes sha256 3x slower (measured).
      __publicField(this, "A", 0);
      __publicField(this, "B", 0);
      __publicField(this, "C", 0);
      __publicField(this, "D", 0);
      __publicField(this, "E", 0);
      __publicField(this, "F", 0);
      __publicField(this, "G", 0);
      __publicField(this, "H", 0);
      this.A = IV[0] | 0;
      this.B = IV[1] | 0;
      this.C = IV[2] | 0;
      this.D = IV[3] | 0;
      this.E = IV[4] | 0;
      this.F = IV[5] | 0;
      this.G = IV[6] | 0;
      this.H = IV[7] | 0;
    }
    get() {
      const { A, B, C, D, E, F, G, H } = this;
      return [A, B, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    _cloneInto(to) {
      (to || (to = new this.constructor())).set(...this.get());
      return this._cloneIntoMeta(to);
    }
    process(view, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W[i] = view.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W[i - 15];
        const W2 = SHA256_W[i - 2];
        const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
        const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
        SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
      }
      let { A, B, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
        const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
        const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
        const T2 = sigma0 + Maj(A, B, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B;
        B = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B = B + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B, C, D, E, F, G, H);
    }
    roundClean() {
      clean(SHA256_W);
    }
    destroy() {
      this.destroyed = true;
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      clean(this.buffer);
    }
  };
  var _SHA256 = class extends SHA2_32B {
    constructor() {
      super(32, SHA256_IV);
    }
  };
  var sha256 = /* @__PURE__ */ createHasher(
    () => new _SHA256(),
    /* @__PURE__ */ oidNist(1)
  );

  // src/content.ts
  var SITE = {
    title: "\uB2E4\uC0B0\uC758 \uC11C\uC7AC",
    menus: { memos: "\uCC45 \uC18D \uBA54\uBAA8", board: "\uAC8C\uC2DC\uD310", marathon: "\uBA85\uC608\uC758 \uC804\uB2F9", guest: "\uBC29\uBA85\uB85D", records: "\uB3C5\uC11C \uAE30\uB85D" },
    panels: { desk: "\uAE30\uB85D \uB0A8\uAE30\uAE30", memos: "\uCC45 \uC18D \uBA54\uBAA8", board: "\uAC8C\uC2DC\uD310", marathon: "\uBA85\uC608\uC758 \uC804\uB2F9", guest: "\uBC29\uBA85\uB85D", records: "\uB3C5\uC11C \uAE30\uB85D", profile: "\uD504\uB85C\uD544", settings: "\uC124\uC815", help: "\uB3C4\uC6C0\uB9D0", seats: "\uC88C\uC11D", recover: "\uC9C4\uD589 \uC911 \uB3C5\uC11C", export: "\uB0B4\uBCF4\uB0B4\uAE30", operator: "\uC6B4\uC601\uC790 \uD398\uC774\uC9C0" }
  };

  // src/core.ts
  var DEFAULT_ORBIT = { yaw: Math.atan2(4.7, 11.3), pitch: 0.55 };
  var TABLES = [-4.5, 4.5].flatMap((x) => [-4, 1, 6].map((z) => ({ x, z })));
  var SEATS = TABLES.flatMap((t, i) => [-0.72, 0.72].flatMap((dx, j) => [-1, 1].map((side, k) => ({ id: `${i + 1}-${j * 2 + k + 1}`, x: t.x + dx, z: t.z + side * 1.32, rotation: side < 0 ? 0 : Math.PI, exit: { x: t.x + dx, z: t.z + side * 1.95 } }))));
  var BEANBAGS = [-5.6, -2, 2, 5.6].map((x, i) => ({ id: `beanbag-${i + 1}`, kind: "beanbag", x, z: 12.8, rotation: [0.14, 0.06, -0.06, -0.14][i], exit: { x, z: 12.8 + 1.8 } }));
  var ALL_SEATS = [...SEATS, ...BEANBAGS];
  var STATIONS = [
    { id: "board", label: SITE.menus.board, x: 0, z: -7.4, rotation: 0, width: 5.6, depth: 0.4, approach: { x: 0, z: -6.1 } },
    { id: "marathon", label: "\uBA85\uC608\uC758 \uC804\uB2F9", x: -8.35, z: -4.2, rotation: Math.PI / 2, width: 3.5, depth: 0.4, approach: { x: -7, z: -4.2 } },
    { id: "memos", label: SITE.menus.memos, x: 5.35, z: -7.4, rotation: 0, width: 4.6, depth: 0.4, approach: { x: 5.35, z: -6.2 } },
    { id: "guest", label: SITE.menus.guest, x: 10.8, z: 1.5, rotation: -Math.PI / 2, width: 1.5, depth: 1, approach: { x: 9.8, z: 1.5 } },
    { id: "records", label: SITE.menus.records, x: 11.7, z: 10.5, rotation: -Math.PI / 2, width: 1.5, depth: 1, approach: { x: 10.7, z: 10.5 } }
  ];
  function seoulDay(time = Date.now()) {
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
  }
  var normalizeBookTitle = (value) => typeof value === "string" ? value.trim().slice(0, 200) || void 0 : void 0;
  var validPagesRead = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

  // src/reading.ts
  function changeReadingRecord(sessions, id2, change) {
    const target = sessions.find((session) => session.id === id2);
    if (!target) return sessions;
    const book = normalizeBookTitle(target.bookTitle);
    const changed = sessions.flatMap((session) => {
      if (session.id !== id2) return [session];
      if ("remove" in change) return [];
      return [{ ...session, pageReached: change.pageReached ?? void 0, pagesRead: void 0 }];
    });
    if (!book) return changed;
    const updates = /* @__PURE__ */ new Map();
    let previous;
    const ordered = changed.filter((session) => normalizeBookTitle(session.bookTitle) === book).sort((a, b) => a.startedAt - b.startedAt);
    for (const session of ordered) {
      const page = session.pageReached;
      if (validPagesRead(page)) {
        if (session.startedAt >= target.startedAt) updates.set(session.id, {
          ...session,
          pagesRead: previous !== void 0 && page >= previous ? page - previous : void 0
        });
        previous = page;
      }
    }
    return changed.map((session) => updates.get(session.id) ?? session);
  }

  // src/exchange.ts
  var validMemoPage = (page) => typeof page === "number" && Number.isSafeInteger(page) && page >= 1 && page <= 1e5;
  function memoInputError(page, quote, required = false) {
    if (required && !page.trim()) return "\uBA54\uBAA8\uB97C \uB0A8\uAE38 \uCABD\uC218\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694.";
    if (page.trim() && (!/^\d+$/.test(page.trim()) || !validMemoPage(Number(page)))) return "\uCABD\uC218\uB294 1~100,000 \uC0AC\uC774\uC758 \uC815\uC218\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.";
    if (quote.length > 200) return "\uCC45 \uC18D \uBB38\uC7A5\uC740 200\uC790\uAE4C\uC9C0 \uC801\uC744 \uC218 \uC788\uC5B4\uC694.";
    return null;
  }

  // src/board-form.ts
  function defaultBoardForm() {
    return { showType: true, typeLabel: "", defaultType: "reading", labels: { title: "\uC81C\uBAA9", page: "\uCABD\uC218", quote: "\uCC45 \uC18D \uBB38\uC7A5", body: "\uB0B4\uC6A9" }, types: { reading: { title: "required", page: "optional", quote: "optional" }, mission: { title: "required", page: "optional", quote: "optional" }, memo: { title: "hidden", page: "required", quote: "optional" } } };
  }
  function normalizeBoardForm(input) {
    const d = defaultBoardForm();
    if (!input || typeof input !== "object") return d;
    const v = input;
    if (typeof v.showType === "boolean") d.showType = v.showType;
    if (typeof v.typeLabel === "string") d.typeLabel = v.typeLabel.trim().slice(0, 30);
    if (v.defaultType && ["reading", "mission"].includes(v.defaultType)) d.defaultType = v.defaultType;
    for (const k of ["title", "page", "quote", "body"]) {
      const label = v.labels?.[k];
      if (typeof label === "string" && label.trim()) d.labels[k] = label.trim().slice(0, 30);
    }
    for (const type of ["reading", "mission", "memo"]) for (const field of ["title", "page", "quote"]) {
      const mode = v.types?.[type]?.[field];
      if (mode && ["hidden", "optional", "required"].includes(mode)) d.types[type][field] = mode;
    }
    d.types.memo.title = "hidden";
    return d;
  }
  function postFieldRules(type, form) {
    return type !== "memo" ? { title: "required", page: "hidden", quote: "hidden" } : form.types.memo;
  }
  function postInputError(post, form) {
    const rules = postFieldRules(post.type, form);
    if (rules.title === "required" && !post.title.trim()) return `${form.labels.title}\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.`;
    if (!post.body.trim() || post.body.length > 1e4) return `${form.labels.body}\uC740 1~10,000\uC790\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.`;
    const pageError = memoInputError(post.pageNumber === void 0 ? "" : String(post.pageNumber), post.quote ?? "", rules.page === "required");
    if (pageError) return pageError;
    if (rules.quote === "required" && !post.quote?.trim()) return `${form.labels.quote}\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694.`;
    return null;
  }

  // src/marathon.ts
  function seoulWeek(now) {
    const today = seoulDay(now);
    const weekday = (/* @__PURE__ */ new Date(`${today}T00:00:00Z`)).getUTCDay();
    const start = Date.parse(`${today}T00:00:00+09:00`) - (weekday + 6) % 7 * 864e5;
    return { start, end: start + 7 * 864e5, startDay: seoulDay(start), endDay: seoulDay(start + 6 * 864e5) };
  }
  function weeklyReadingSeconds(sessions, active, now, options = {}) {
    const week = seoulWeek(now);
    const completed = new Map(sessions.filter((s) => s.endedAt !== null).map((s) => [s.id, s]));
    const all = [...completed.values()];
    if (active && !completed.has(active.id)) all.push(active);
    return all.reduce((total, s) => {
      const end = s.endedAt ?? (options.capActiveAtCheckpoint ? Number.isFinite(s.lastSeenAt) ? s.lastSeenAt : s.startedAt : now);
      if (!Number.isFinite(s.startedAt) || !Number.isFinite(end)) return total;
      return total + Math.max(0, Math.floor((Math.min(end, now, week.end) - Math.max(s.startedAt, week.start)) / 1e3));
    }, 0);
  }

  // apps-script/backend.ts
  function utf8Bytes(value) {
    const bytes = [];
    for (const character of value) {
      let n = character.codePointAt(0);
      if (n >= 55296 && n <= 57343) n = 65533;
      if (n <= 127) bytes.push(n);
      else if (n <= 2047) bytes.push(192 | n >> 6, 128 | n & 63);
      else if (n <= 65535) bytes.push(224 | n >> 12, 128 | n >> 6 & 63, 128 | n & 63);
      else bytes.push(240 | n >> 18, 128 | n >> 12 & 63, 128 | n >> 6 & 63, 128 | n & 63);
    }
    return new Uint8Array(bytes);
  }
  var passwordCrypto = { password: (p, s) => bytesToHex(pbkdf2(sha256, utf8Bytes(p), utf8Bytes(s), { c: 6e5, dkLen: 32 })), hash: (t) => bytesToHex(sha256(utf8Bytes(t))) };
  var clone = (v) => JSON.parse(JSON.stringify(v));
  var RpcError = class extends Error {
    constructor(code, message) {
      super(message);
      __publicField(this, "code", code);
    }
  };
  function fail(code, message = "\uC694\uCCAD\uC744 \uCC98\uB9AC\uD560 \uC218 \uC5C6\uC5B4\uC694.") {
    throw new RpcError(code, message);
  }
  function text(v, max, min = 0) {
    if (typeof v !== "string" || v.length > max || v.trim().length < min) fail("VALIDATION", "\uC785\uB825 \uB0B4\uC6A9\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    return v.trim();
  }
  function id(v) {
    const s = text(v, 120, 1);
    if (!/^[\p{L}\p{N}_:.-]+$/u.test(s)) fail("VALIDATION");
    return s;
  }
  function student(v) {
    const s = text(v, 12, 3).normalize("NFKC");
    if (!/^\d{3,12}$/.test(s)) fail("VALIDATION");
    return s;
  }
  function password(v, min = 8) {
    if (typeof v !== "string" || v.length < min || v.length > 128) fail("VALIDATION", `\uBE44\uBC00\uBC88\uD638\uB294 ${min}~128\uC790\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.`);
    return v;
  }
  function integer(v, min, max) {
    if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max) fail("VALIDATION");
    return v;
  }
  function object(v) {
    if (!v || typeof v !== "object" || Array.isArray(v)) fail("VALIDATION");
    return v;
  }
  function list(v, max = 2e3) {
    if (!Array.isArray(v) || v.length > max) fail("VALIDATION");
    return v;
  }
  function same(a, b) {
    let n = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) n |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return n === 0;
  }
  var member = (m) => ({ studentId: m.studentId, name: m.name, nickname: m.nickname, role: m.role });
  var author = (m) => m.nickname || m.name;
  var cohortId = (p) => p.cohortId || "cohort-default";
  var normalizeTitle = (s) => typeof s === "string" ? s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase() : "";
  function initialSettings() {
    return { version: 1, revision: 0, defaultCohortId: "cohort-default", boardForm: normalizeBoardForm(void 0), site: { title: "\uB2E4\uC0B0\uC758 \uC11C\uC7AC", menus: { board: "\uAC8C\uC2DC\uD310", marathon: "\uBA85\uC608\uC758 \uC804\uB2F9", guest: "\uBC29\uBA85\uB85D", records: "\uB0B4 \uB3C5\uC11C \uAE30\uB85D", memos: "\uBA54\uBAA8 \uAD50\uD658" }, footer: "\uD568\uAED8 \uC77D\uB294 \uC2DC\uAC04", descriptions: { board: "\uD568\uAED8 \uC77D\uACE0 \uB098\uB220\uC694.", guest: "\uC778\uC0AC\uB97C \uB0A8\uACA8 \uC8FC\uC138\uC694.", records: "\uB0B4 \uB3C5\uC11C \uAE30\uB85D", marathon: "\uD568\uAED8 \uC77D\uB294 \uC2DC\uAC04" } }, cohorts: [{ id: "cohort-default", title: "\uB3C5\uC11C\uD074\uB7FD 1\uAE30", bookTitle: "", requiredWeeks: [1, 2, 3], participantIds: [], archived: false }] };
  }
  function emptyDb() {
    return { version: 1, members: [], allowedStudents: [], invites: [], tokens: [], failures: [], personal: [], posts: [], postLikes: [], guestbook: [], comments: [], requests: [], settings: initialSettings(), garbagePhotos: [] };
  }
  function emptyPersonal(m) {
    return { version: 1, profile: { studentId: m.studentId, name: m.name, nickname: author(m), color: m.initialCoat ?? DEFAULT_COAT }, posts: [], guestbook: [], sessions: [], active: null };
  }
  function cleanSettings(input) {
    const v = object(input), site = object(v.site), menus = object(site.menus), descriptions = object(site.descriptions);
    if (v.version !== 1) fail("VALIDATION");
    const cohorts = list(v.cohorts, 100).map((c0) => {
      const c = object(c0), weeks = [...new Set(list(c.requiredWeeks, 12).map((w) => integer(w, 1, 12)))];
      if (!weeks.length) fail("VALIDATION");
      return { id: id(c.id), title: text(c.title, 60, 1), bookTitle: text(c.bookTitle, 200), bookAuthor: c.bookAuthor === void 0 ? void 0 : text(c.bookAuthor, 100), bookIsbn: c.bookIsbn === void 0 ? void 0 : text(c.bookIsbn, 32), bookCoverUrl: safeUrl(c.bookCoverUrl), bookSourceUrl: safeUrl(c.bookSourceUrl), requiredWeeks: weeks.sort((a, b) => a - b), participantIds: [...new Set(list(c.participantIds, 1e4).map(student))], archived: c.archived === true };
    });
    if (!cohorts.length || new Set(cohorts.map((c) => c.id)).size !== cohorts.length || !cohorts.some((c) => c.id === "cohort-default")) fail("VALIDATION");
    const defaults = initialSettings().site;
    return { version: 1, cohorts, defaultCohortId: (cohorts.find((c) => c.id === v.defaultCohortId && !c.archived) || cohorts.find((c) => !c.archived) || cohorts[0]).id, boardForm: normalizeBoardForm(v.boardForm), site: { title: text(site.title, 40, 1), footer: text(site.footer, 240), menus: Object.fromEntries(Object.keys(defaults.menus).map((k) => [k, text(menus[k] ?? defaults.menus[k], 24, 1)])), descriptions: Object.fromEntries(Object.keys(defaults.descriptions).map((k) => [k, text(descriptions[k], 500)])) } };
  }
  function safeUrl(v) {
    if (v === void 0 || v === "") return void 0;
    const s = text(v, 2e3);
    if (!/^https:\/\/[^\s]+$/i.test(s)) fail("VALIDATION");
    return s;
  }
  function cleanSession(v0, m, active) {
    const v = object(v0);
    const startedAt = integer(v.startedAt, 1, Number.MAX_SAFE_INTEGER), endedAt = active ? null : integer(v.endedAt, startedAt, Number.MAX_SAFE_INTEGER);
    if (active && v.endedAt !== null) fail("VALIDATION");
    if (v.studentId !== void 0 && v.studentId !== m.studentId) fail("FORBIDDEN");
    const s = { id: id(v.id), studentId: m.studentId, startedAt, endedAt, seconds: integer(v.seconds, 0, 31536e4), day: text(v.day, 10, 10) };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.day)) fail("VALIDATION");
    for (const k of ["seatId", "cohortId", "bookTitle"]) if (v[k] !== void 0) s[k] = text(v[k], k === "bookTitle" ? 200 : 120);
    for (const k of ["lastSeenAt", "pagesRead", "pageReached"]) if (v[k] !== void 0) s[k] = integer(v[k], 0, Number.MAX_SAFE_INTEGER);
    return s;
  }
  function cleanPersonal(v0, m, previous) {
    const v = object(v0), p = object(v.profile);
    if (v.version !== 1) fail("VALIDATION");
    if (p.studentId !== void 0 && p.studentId !== m.studentId) fail("FORBIDDEN");
    const sessions = list(v.sessions, 1e4).map((s) => cleanSession(s, m, false));
    const historical = new Map(previous.sessions.map((s) => [s.id, s]));
    for (const s of sessions) {
      if (!historical.has(s.id)) historical.set(s.id, s);
    }
    const active = v.active === null || v.active === void 0 ? null : cleanSession(v.active, m, true);
    const state = emptyPersonal(m);
    state.profile.color = validCoatColor(p.color) ? p.color : previous.profile.color;
    if (typeof p.koriId === "string" && /^kori-[a-z-]+$/.test(p.koriId)) state.profile.koriId = p.koriId;
    state.sessions = [...historical.values()];
    state.active = active && !historical.has(active.id) ? active : null;
    if (v.lastBookTitle !== void 0) state.lastBookTitle = text(v.lastBookTitle, 200);
    if (v.currentCohortId !== void 0) state.currentCohortId = id(v.currentCohortId);
    if (v.marathonGoalHours !== void 0) state.marathonGoalHours = integer(v.marathonGoalHours, 1, 1e4);
    if (v.memoReadPages !== void 0) {
      const pages = object(v.memoReadPages);
      if (Object.keys(pages).length > 1e4) fail("VALIDATION");
      state.memoReadPages = Object.fromEntries(Object.entries(pages).map(([k, n]) => [text(k, 200, 1), integer(n, 0, 1e7)]));
    }
    return state;
  }
  function createBookmateBackend(host) {
    const crypto2 = host.crypto ?? passwordCrypto, reserved = host.reservedAdminId ?? "20250105";
    const random = (n = 32) => bytesToHex(host.randomBytes(n));
    const getDb = () => {
      var _a;
      const d = host.read();
      if (!d) fail("NOT_CONFIGURED", "\uC6B4\uC601\uC790\uAC00 \uC11C\uBC84 \uCD08\uAE30 \uC124\uC815\uC744 \uC644\uB8CC\uD574\uC57C \uD574\uC694.");
      const result = clone(d);
      result.invites ?? (result.invites = []);
      result.postLikes ?? (result.postLikes = []);
      result.allowedStudents ?? (result.allowedStudents = []);
      for (const account of result.members) account.publicId ?? (account.publicId = crypto2.hash("bookmate-public:" + account.salt + ":" + account.studentId).slice(0, 32));
      (_a = result.settings).revision ?? (_a.revision = 0);
      for (const post of result.posts) if (post.type === "notice" && post.ownerId === reserved && post.publicNotice === void 0) post.publicNotice = true;
      if (["\uB3C5\uC11C\uB9C8\uB77C\uD1A4", "\uB3C5\uC11C \uB9C8\uB77C\uD1A4"].includes(result.settings.site.menus.marathon)) result.settings.site.menus.marathon = "\uBA85\uC608\uC758 \uC804\uB2F9";
      return result;
    };
    function createAccount(d, v, role) {
      const sid = student(v.studentId), salt = random(16);
      const m = { studentId: sid, name: text(v.name, 60, 1), nickname: v.nickname === void 0 ? "" : text(v.nickname, 30), role, salt, publicId: random(16), passwordHash: crypto2.password(password(v.password, role === "operator" ? 12 : 8), salt) };
      if (role === "student") m.initialCoat = COAT_COLORS[host.randomBytes(1)[0] % COAT_COLORS.length].value;
      d.members.push(m);
      return m;
    }
    function issue(d, m, rememberMe = false) {
      const token = random(), expiresAt = host.now() + (rememberMe ? 28 : 7) * 864e5;
      d.tokens = d.tokens.filter((t) => t.expiresAt > host.now());
      d.tokens.push({ hash: crypto2.hash(token), studentId: m.studentId, expiresAt });
      return { member: member(m), token, expiresAt };
    }
    function authenticate(d, token) {
      if (typeof token !== "string" || token.length < 32 || token.length > 200) fail("AUTH_EXPIRED", "\uB2E4\uC2DC \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.");
      const hashed = crypto2.hash(token), t = d.tokens.find((t2) => same(t2.hash, hashed) && t2.expiresAt > host.now()), m = t && d.members.find((m2) => m2.studentId === t.studentId);
      if (!m || m.deletedAt !== void 0) fail("AUTH_EXPIRED", "\uB2E4\uC2DC \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.");
      return m;
    }
    function operator(m) {
      if (m.role !== "operator") fail("FORBIDDEN", "\uC6B4\uC601\uC790\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC5B4\uC694.");
    }
    function cohort(d, cid, write = false) {
      const c = d.settings.cohorts.find((c2) => c2.id === cid);
      if (!c) fail("VALIDATION", "\uAE30\uC218\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694.");
      if (write && c.archived) fail("ARCHIVED", "\uBCF4\uAD00\uD55C \uAE30\uC218\uB294 \uBCC0\uACBD\uD560 \uC218 \uC5C6\uC5B4\uC694.");
      return c;
    }
    function postAccess(d, pid, write = false, visitor = false) {
      const p = d.posts.find((p2) => p2.id === id(pid));
      if (!p || visitor && (p.owner === "sample" || p.publicNotice === false)) fail("NOT_FOUND");
      if (p.type === "memo") fail("FORBIDDEN", "\uBA54\uBAA8\uC5D0\uB294 \uB313\uAE00\uC744 \uB0A8\uAE38 \uC218 \uC5C6\uC5B4\uC694.");
      cohort(d, cohortId(p), write);
      return p;
    }
    function enroll(d, m, cid) {
      const c = cohort(d, cid, true);
      if (m.role === "student" && !m.studentId.startsWith("visitor-") && !c.participantIds.includes(m.studentId)) {
        c.participantIds.push(m.studentId);
        d.settings.revision = (d.settings.revision ?? 0) + 1;
      }
    }
    function removeComments(d, pid, deleted) {
      const removed = d.comments.filter((c) => c.postId === pid);
      deleted.push(...removed.flatMap((c) => c.photoId ? [c.photoId] : []));
      d.comments = d.comments.filter((c) => c.postId !== pid);
    }
    function putPost(d, m, v0, uploaded, deleted) {
      const v = object(v0), pid = id(v.id), old = d.posts.find((p2) => p2.id === pid), revision = integer(v.revision ?? 0, 0, Number.MAX_SAFE_INTEGER);
      if ((old?.revision ?? 0) !== revision) fail("CONFLICT", "\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uBC14\uB010 \uAE00\uC774\uC5D0\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
      if (old) {
        if (m.role !== "operator" && old.ownerId !== m.studentId) fail("FORBIDDEN");
        cohort(d, cohortId(old), true);
        if (m.role !== "operator" && (old.type === "notice" || old.type === "prompt")) fail("FORBIDDEN");
      }
      const type = v.type;
      if (!["notice", "prompt", "mission", "reading", "memo"].includes(type)) fail("VALIDATION");
      if (m.role !== "operator" && (type === "notice" || type === "prompt")) fail("FORBIDDEN");
      if (v.ownerId !== void 0 && v.ownerId !== m.studentId && (!old || v.ownerId !== old.ownerId)) fail("FORBIDDEN");
      if (v.owner !== void 0 && v.owner !== "local") fail("FORBIDDEN");
      const cid = v.cohortId === void 0 ? old?.cohortId || "cohort-default" : id(v.cohortId);
      if (m.role !== "operator" && old && (old.type !== type || cohortId(old) !== cid)) fail("FORBIDDEN");
      const scope = type === "memo" && v.scope === "library" ? "library" : void 0;
      if (v.scope !== void 0 && v.scope !== "library") fail("VALIDATION");
      if (scope === void 0) cohort(d, cid, true);
      else if (old && old.scope !== "library" && m.role !== "operator") fail("FORBIDDEN");
      const p = { id: pid, owner: old?.owner ?? "local", ownerId: old?.ownerId ?? m.studentId, author: old?.author ?? author(m), type, title: text(v.title, 300), body: text(v.body, 1e4, 1), week: integer(v.week, 0, 12), createdAt: old?.createdAt ?? host.now(), cohortId: cid, revision: revision + 1 };
      if (scope) p.scope = scope;
      if (typeof v.publicNotice === "boolean") p.publicNotice = v.publicNotice;
      for (const k of ["bookTitle", "quote", "koriId"]) if (v[k] !== void 0) p[k] = text(v[k], k === "quote" || k === "bookTitle" ? 200 : 120);
      const bookIsbn = m.role === "operator" && v.bookIsbn !== void 0 ? text(v.bookIsbn, 120) : m.role === "operator" ? void 0 : old?.bookIsbn;
      if (bookIsbn !== void 0) p.bookIsbn = bookIsbn;
      if (v.bookCoverUrl !== void 0) p.bookCoverUrl = safeUrl(v.bookCoverUrl);
      if (v.pageNumber !== void 0) p.pageNumber = integer(v.pageNumber, 0, 1e7);
      if (v.readingSessionId !== void 0) p.readingSessionId = id(v.readingSessionId);
      const err = postInputError(p, normalizeBoardForm(d.settings.boardForm));
      if (err) fail("VALIDATION", err);
      if (v.clearPhoto !== void 0 && typeof v.clearPhoto !== "boolean") fail("VALIDATION");
      if (v.photoId !== void 0 && v.photoId !== old?.photoId) fail("FORBIDDEN");
      if (v.photoUpload !== void 0 && v.clearPhoto === true) fail("VALIDATION");
      if (type === "memo" && (v.photoUpload !== void 0 || v.photoId !== void 0 || v.photoDataUrl !== void 0)) fail("VALIDATION", "\uBA54\uBAA8\uC5D0\uB294 \uC0AC\uC9C4\uC744 \uCCA8\uBD80\uD560 \uC218 \uC5C6\uC5B4\uC694.");
      if (type !== "memo") {
        p.photoId = old?.photoId;
        if (v.clearPhoto === true) delete p.photoId;
        if (v.photoUpload !== void 0) p.photoId = uploadPhoto(v.photoUpload, cid, uploaded);
      }
      if (old?.photoId && old.photoId !== p.photoId) deleted.push(old.photoId);
      if (old) d.posts[d.posts.indexOf(old)] = p;
      else d.posts.push(p);
      if (type === "reading" || type === "mission") enroll(d, m, cid);
    }
    function uploadPhoto(input, cid, uploaded) {
      const photo = object(input), mime = text(photo.mime, 40, 1), base64 = text(photo.base64, 1398104, 1);
      if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) fail("VALIDATION");
      const bytes = host.decodeBase64(base64);
      if (!bytes.length || bytes.length > 1048576) fail("VALIDATION", "\uC0AC\uC9C4\uC740 1MiB \uC774\uD558\uC5EC\uC57C \uD574\uC694.");
      if (!photoMime(bytes) || mime !== photoMime(bytes)) fail("VALIDATION", "JPEG, PNG, WebP \uC0AC\uC9C4\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC5B4\uC694.");
      const key = host.createPhoto(bytes, mime, cid);
      uploaded.push(key);
      return key;
    }
    function currentGuests(d) {
      return d.guestbook.map((g) => {
        const owner = d.members.find((m) => m.studentId === g.ownerId);
        return owner ? { ...g, author: author(owner) } : g;
      });
    }
    function putGuest(d, m, v0) {
      const v = object(v0), gid = id(v.id), old = d.guestbook.find((g2) => g2.id === gid), rev = integer(v.revision ?? 0, 0, Number.MAX_SAFE_INTEGER);
      if ((old?.revision ?? 0) !== rev) fail("CONFLICT");
      if (old && m.role !== "operator" && old.ownerId !== m.studentId) fail("FORBIDDEN");
      if (v.ownerId !== void 0 && v.ownerId !== m.studentId && v.ownerId !== old?.ownerId) fail("FORBIDDEN");
      if (v.owner !== void 0 && v.owner !== "local") fail("FORBIDDEN");
      const g = { id: gid, owner: old?.owner ?? "local", ownerId: old?.ownerId ?? m.studentId, author: old?.author ?? author(m), body: text(v.body, 2e3, 1), createdAt: old?.createdAt ?? host.now(), revision: rev + 1 };
      if (old) d.guestbook[d.guestbook.indexOf(old)] = g;
      else d.guestbook.push(g);
    }
    function stateFor(d, m) {
      const row = d.personal.find((p) => p.studentId === m.studentId);
      const state = clone(row?.state ?? emptyPersonal(m));
      state.profile = { ...state.profile, studentId: m.studentId, name: m.name, nickname: author(m) };
      state.posts = d.posts;
      state.guestbook = currentGuests(d);
      return { state, revision: row?.revision ?? 0 };
    }
    function transferVisitor(d, account, visitor) {
      var _a;
      const source = d.personal.find((row) => row.studentId === visitor.studentId);
      if (source?.state.sessions.length) {
        let target = d.personal.find((row) => row.studentId === account.studentId);
        if (!target) {
          target = { studentId: account.studentId, state: emptyPersonal(account), revision: 0 };
          d.personal.push(target);
        }
        const ids = new Set(target.state.sessions.map((session) => session.id));
        if (target.state.active) ids.add(target.state.active.id);
        for (const session of source.state.sessions) {
          if (ids.has(session.id)) continue;
          const { visitorNickname, ...record } = session;
          target.state.sessions.push({ ...record, studentId: account.studentId });
          ids.add(session.id);
        }
        target.state.sessions.sort((a, b) => b.startedAt - a.startedAt);
        (_a = target.state).lastBookTitle ?? (_a.lastBookTitle = target.state.sessions.find((s) => s.bookTitle)?.bookTitle);
        target.revision++;
        source.state.sessions = [];
        source.revision++;
      }
      for (const post of d.posts) {
        if (post.ownerId !== visitor.studentId) continue;
        post.ownerId = account.studentId;
        post.author = author(account);
        post.revision++;
        const club = d.settings.cohorts.find((c) => c.id === cohortId(post));
        if (club && !club.archived && (post.type === "reading" || post.type === "mission")) enroll(d, account, club.id);
      }
      for (const guest of d.guestbook) {
        if (guest.ownerId !== visitor.studentId) continue;
        guest.ownerId = account.studentId;
        guest.revision++;
      }
    }
    function dispatch(d, r, uploaded, deleted) {
      const p = object(r.payload ?? {});
      if (r.action === "auth.enter") {
        let rejected2 = function(code, message) {
          if (!f || now - f.windowAt > 9e5) {
            f = { key, count: 0, windowAt: now, blockedUntil: 0 };
            d.failures = d.failures.filter((x) => x.key !== key);
            d.failures.push(f);
          }
          f.count++;
          if (f.count >= 5) f.blockedUntil = now + 9e5;
          host.write(d);
          return fail(code, message);
        };
        var rejected = rejected2;
        const sid = student(p.studentId), key = crypto2.hash(sid), now = host.now();
        let f = d.failures.find((f2) => f2.key === key);
        if (f && f.blockedUntil > now) fail("THROTTLED", "\uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.");
        let account = d.members.find((m2) => m2.studentId === sid);
        const pw = password(p.password), name = text(p.name, 60, 1);
        if (account?.deletedAt !== void 0) fail("AUTH_INVALID", "\uC785\uC7A5\uD560 \uC218 \uC5C6\uC5B4\uC694. \uD559\uBC88\uACFC \uBE44\uBC00\uBC88\uD638\uB97C \uD655\uC778\uD558\uAC70\uB098 \uC6B4\uC601\uC790\uC5D0\uAC8C \uBB38\uC758\uD574 \uC8FC\uC138\uC694.");
        if (p.resetCode !== void 0) {
          const code = text(p.resetCode, 128, 1);
          const reset = d.invites.find((i) => i.purpose === "reset" && i.studentId === sid && i.expiresAt > now && (same(i.hash, crypto2.hash(code)) || same(i.hash, crypto2.hash(code.toUpperCase()))));
          if (!account || account.role !== "student" || account.name !== name || !reset) rejected2("RESET_INVALID", "\uD559\uBC88, \uC774\uB984, \uC7AC\uC124\uC815 \uCF54\uB4DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
          const target = account;
          target.salt = random(16);
          target.passwordHash = crypto2.password(pw, target.salt);
          d.tokens = d.tokens.filter((token) => token.studentId !== sid);
          d.invites = d.invites.filter((i) => i !== reset);
          rotatePresenceEpoch();
        } else {
          if (!account && sid === reserved || account && (!same(account.passwordHash, crypto2.password(pw, account.salt)) || account.name !== name)) rejected2("AUTH_INVALID", "\uD559\uBC88, \uC774\uB984, \uBE44\uBC00\uBC88\uD638\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
          if (!account) {
            if (p.inviteCode !== void 0 && !d.allowedStudents.includes(sid) && !d.settings.cohorts.some((c) => !c.archived && c.participantIds.includes(sid))) {
              const code = text(p.inviteCode, 128, 1);
              const invite = d.invites.find((i) => !i.purpose && i.studentId === sid && i.expiresAt > now && same(i.hash, crypto2.hash(code)));
              if (!invite) rejected2("INVITE_INVALID", "\uCD08\uB300 \uCF54\uB4DC\uC640 \uD559\uBC88\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
            }
            account = createAccount(d, p, "student");
            d.invites = d.invites.filter((i) => i.studentId !== sid);
          }
        }
        d.failures = d.failures.filter((f2) => f2.key !== key);
        if (p.visitorKey !== void 0) transferVisitor(d, account, visitorIdentity(p));
        const auth = issue(d, account, p.rememberMe === true);
        if (p.includeLibrary !== true) return auth;
        const library = publicResponse(d, { ...stateFor(d, account), settings: d.settings }, account);
        return { ...auth, library };
      }
      const m = authenticate(d, r.token);
      switch (r.action) {
        case "post.likes":
          return postLikes(d, m);
        case "post.like":
          return setPostLike(d, m, p);
        case "operator.visitors":
          operator(m);
          return visitorStats(d);
        case "operator.members":
          operator(m);
          return { members: d.members.filter((a) => a.role === "student").map((a) => ({ ...member(a), publicId: a.publicId, deletedAt: a.deletedAt })), allowedStudents: d.allowedStudents };
        case "operator.deleteMember": {
          operator(m);
          const sid = student(p.studentId);
          const account = d.members.find((a) => a.role === "student" && a.studentId === sid);
          if (!account) fail("NOT_FOUND", "\uC774\uC6A9\uC790 \uBAA9\uB85D\uC744 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
          if (account.publicId !== p.publicId) fail("CONFLICT", "\uACC4\uC815\uC774 \uBCC0\uACBD\uB410\uC5B4\uC694. \uC774\uC6A9\uC790 \uBAA9\uB85D\uC744 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
          const archiveId = "anonymous-" + random(16), anonymous = "\uC775\uBA85 \uC774\uC6A9\uC790";
          for (const row of d.personal.filter((row2) => row2.studentId === sid)) {
            row.studentId = archiveId;
            row.state = {
              version: 1,
              profile: { nickname: anonymous, color: DEFAULT_COAT },
              posts: [],
              guestbook: [],
              active: null,
              sessions: row.state.sessions.map((session) => ({ ...session, studentId: void 0 }))
            };
          }
          for (const entries of [d.posts, d.guestbook]) {
            for (const entry of entries.filter((entry2) => entry2.ownerId === sid)) {
              entry.ownerId = archiveId;
              entry.author = anonymous;
              entry.revision++;
              if ("koriId" in entry) delete entry.koriId;
            }
          }
          for (const comment of d.comments.filter((comment2) => comment2.authorId === sid)) {
            comment.authorId = archiveId;
            comment.author = anonymous;
          }
          const cohorts = d.settings.cohorts.filter((c) => c.participantIds.includes(sid));
          for (const c of cohorts) c.participantIds = c.participantIds.filter((id2) => id2 !== sid);
          if (cohorts.length) d.settings.revision = (d.settings.revision ?? 0) + 1;
          d.allowedStudents = d.allowedStudents.filter((id2) => id2 !== sid);
          d.invites = d.invites.filter((invite) => invite.studentId !== sid);
          d.requests = d.requests.filter((request) => request.studentId !== sid);
          d.failures = d.failures.filter((entry) => entry.key !== crypto2.hash(sid));
          for (const token of d.tokens.filter((token2) => token2.studentId === sid)) host.cachePut("bookmate-presence-auth:" + token.hash, "null", 1);
          d.tokens = d.tokens.filter((token) => token.studentId !== sid);
          d.members = d.members.filter((member2) => member2 !== account);
          removePresence(sid);
          rotatePresenceEpoch();
          return { deleted: true };
        }
        case "operator.setMemberDeleted": {
          operator(m);
          const sid = student(p.studentId);
          if (typeof p.deleted !== "boolean") fail("VALIDATION");
          const account = d.members.find((a) => a.role === "student" && a.studentId === sid);
          if (!account) fail("NOT_FOUND", "\uAC00\uC785\uD55C \uD559\uC0DD \uD559\uBC88\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
          if (p.deleted) {
            account.deletedAt ?? (account.deletedAt = host.now());
            d.tokens = d.tokens.filter((token) => token.studentId !== sid);
            d.invites = d.invites.filter((invite) => invite.studentId !== sid);
            removePresence(sid);
          } else delete account.deletedAt;
          rotatePresenceEpoch();
          return { ...member(account), publicId: account.publicId, deletedAt: account.deletedAt };
        }
        case "operator.allowStudents": {
          operator(m);
          const ids = [...new Set(list(p.studentIds, 1e3).map(student))];
          if (ids.includes(reserved)) fail("VALIDATION", "\uC6B4\uC601\uC790 \uD559\uBC88\uC740 \uAC00\uC785 \uBA85\uB2E8\uC5D0 \uCD94\uAC00\uD560 \uC218 \uC5C6\uC5B4\uC694.");
          const next = [.../* @__PURE__ */ new Set([...d.allowedStudents, ...ids])];
          if (next.length > 1e4) fail("VALIDATION", "\uAC00\uC785 \uBA85\uB2E8\uC740 10,000\uBA85\uAE4C\uC9C0 \uB4F1\uB85D\uD560 \uC218 \uC788\uC5B4\uC694.");
          d.allowedStudents = next;
          return d.allowedStudents;
        }
        case "operator.removeAllowed": {
          operator(m);
          const sid = student(p.studentId);
          if (d.settings.cohorts.some((c) => !c.archived && c.participantIds.includes(sid))) fail("VALIDATION", "\uC774 \uD559\uBC88\uC740 \uCC38\uC5EC \uC911\uC778 \uAE30\uC218\uC758 \uBA85\uB2E8\uC5D0\uC11C\uB3C4 \uC81C\uAC70\uD574\uC57C \uD574\uC694.");
          d.allowedStudents = d.allowedStudents.filter((id2) => id2 !== sid);
          d.invites = d.invites.filter((i) => i.studentId !== sid || i.purpose === "reset");
          return d.allowedStudents;
        }
        case "operator.issueReset": {
          operator(m);
          const sid = student(p.studentId);
          if (!d.members.some((a) => a.role === "student" && a.studentId === sid && a.deletedAt === void 0)) fail("NOT_FOUND", "\uAC00\uC785\uD55C \uD559\uC0DD \uD559\uBC88\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
          const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          const code = Array.from(host.randomBytes(8), (byte) => alphabet[byte % alphabet.length]).join("");
          const expiresAt = host.now() + 864e5;
          d.invites = d.invites.filter((i) => i.expiresAt > host.now() && (i.studentId !== sid || i.purpose !== "reset"));
          d.invites.push({ studentId: sid, hash: crypto2.hash(code), expiresAt, purpose: "reset" });
          d.failures = d.failures.filter((f) => f.key !== crypto2.hash(sid));
          return { code, expiresAt };
        }
        case "invite.issue": {
          operator(m);
          const sid = student(p.studentId);
          if (sid === reserved) fail("FORBIDDEN");
          if (d.members.some((account) => account.studentId === sid)) fail("ALREADY_REGISTERED", "\uC774\uBBF8 \uB4F1\uB85D\uD55C \uD559\uBC88\uC774\uC5D0\uC694.");
          const code = random(16);
          d.invites = d.invites.filter((i) => i.studentId !== sid && i.expiresAt > host.now());
          d.invites.push({ studentId: sid, hash: crypto2.hash(code), expiresAt: host.now() + 864e5 });
          return { code };
        }
        case "presence.sync":
          return syncPresence(m, p);
        case "auth.current":
          return p.includeLibrary === true ? { member: member(m), library: { ...stateFor(d, m), settings: d.settings } } : member(m);
        case "auth.leave":
          d.tokens = d.tokens.filter((t) => !same(t.hash, crypto2.hash(r.token)));
          removePresence(m.studentId);
          return null;
        case "auth.password":
          if (!same(m.passwordHash, crypto2.password(password(p.oldPassword), m.salt))) fail("AUTH_INVALID");
          m.salt = random(16);
          m.passwordHash = crypto2.password(password(p.newPassword, m.role === "operator" ? 12 : 8), m.salt);
          d.tokens = d.tokens.filter((t) => t.studentId !== m.studentId);
          return issue(d, m);
        case "member.update":
          m.nickname = text(p.nickname, 30);
          return member(m);
        case "member.list":
          operator(m);
          return d.members.map(member);
        case "library.load":
          return stateFor(d, m);
        case "library.shared":
          return { posts: d.posts, guestbook: currentGuests(d), settings: d.settings };
        case "marathon.list":
          return marathonSnapshot(d, m);
        case "library.session.patch":
          return patchReading(d, m, p);
        case "library.save": {
          const previous = d.personal.find((x) => x.studentId === m.studentId);
          if (integer(p.expectedRevision, 0, Number.MAX_SAFE_INTEGER) !== (previous?.revision ?? 0)) fail("CONFLICT", "\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uB3C5\uC11C \uAE30\uB85D\uC774 \uBC14\uB00C\uC5C8\uC5B4\uC694.");
          const personal = cleanPersonal(p.personal, m, previous?.state ?? emptyPersonal(m));
          for (const kind of ["posts", "guestbook"]) {
            const changes = object(p[kind] ?? {});
            const puts = list(changes.put ?? []), removes = list(changes.remove ?? []);
            const touched = /* @__PURE__ */ new Set();
            for (const v of [...puts, ...removes]) {
              const key = id(object(v).id);
              if (touched.has(key)) fail("VALIDATION");
              touched.add(key);
            }
            for (const v of puts) kind === "posts" ? putPost(d, m, v, uploaded, deleted) : putGuest(d, m, v);
            for (const v0 of removes) {
              const v = object(v0), rows = d[kind], row2 = rows.find((x) => x.id === id(v.id));
              if (!row2) fail("CONFLICT");
              if (row2.revision !== integer(v.revision, 1, Number.MAX_SAFE_INTEGER)) fail("CONFLICT");
              if (m.role !== "operator" && row2.ownerId !== m.studentId) fail("FORBIDDEN");
              if (kind === "posts") {
                const post = row2;
                if (m.role !== "operator" && (post.type === "notice" || post.type === "prompt")) fail("FORBIDDEN");
                cohort(d, cohortId(post), true);
                removeComments(d, row2.id, deleted);
                d.postLikes = d.postLikes.filter((like) => like.postId !== row2.id);
                if (post.photoId) deleted.push(post.photoId);
              }
              rows.splice(rows.indexOf(row2), 1);
            }
          }
          const row = { studentId: m.studentId, state: personal, revision: (previous?.revision ?? 0) + 1 };
          if (previous) d.personal[d.personal.indexOf(previous)] = row;
          else d.personal.push(row);
          return stateFor(d, m);
        }
        case "operator.load":
          return d.settings;
        case "operator.save": {
          operator(m);
          const settings = object(p.settings);
          if (integer(settings.revision ?? 0, 0, Number.MAX_SAFE_INTEGER) !== (d.settings.revision ?? 0)) fail("CONFLICT", "\uB2E4\uB978 \uACF3\uC5D0\uC11C \uC6B4\uC601 \uC124\uC815\uC774\uB098 \uCC38\uC5EC\uC790\uAC00 \uBC14\uB00C\uC5C8\uC5B4\uC694. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uC800\uC7A5\uD574 \uC8FC\uC138\uC694.");
          const cleaned = cleanSettings(settings);
          cleaned.revision = (d.settings.revision ?? 0) + 1;
          d.settings = cleaned;
          return d.settings;
        }
        case "cohort.join":
          enroll(d, m, id(p.cohortId));
          return d.settings;
        case "comments.list":
        case "comments.add":
        case "comments.remove":
        case "comments.removeForPost":
          return dispatchComments(d, r, m, uploaded, deleted);
        case "photo.get": {
          const photoId = id(p.id), post = d.posts.find((post2) => post2.photoId === photoId && post2.type !== "memo"), c = d.comments.find((c2) => c2.photoId === photoId);
          if (post) postAccess(d, post.id);
          else if (c) postAccess(d, c.postId);
          else fail("NOT_FOUND");
          const file = host.readPhoto(photoId);
          return { base64: host.encodeBase64(file.bytes), mime: file.mime };
        }
        case "report.collect": {
          operator(m);
          const c = cohort(d, id(p.cohortId));
          const posts = d.posts.filter((post) => cohortId(post) === c.id && post.type !== "memo" && (post.owner !== "sample" || p.includeSamples === true));
          const selected = new Set(posts.map((p2) => p2.id));
          const bookMemos = d.posts.filter((p2) => p2.type === "memo").map((p2) => ({ ...p2, bookTitle: normalizeTitle(p2.bookTitle) ? p2.bookTitle : d.settings.cohorts.find((c2) => c2.id === cohortId(p2))?.bookTitle })).filter((p2) => normalizeTitle(p2.bookTitle) === normalizeTitle(c.bookTitle) && !!normalizeTitle(c.bookTitle));
          return { cohort: c, createdAt: host.now(), posts, students: [], sessions: [], includeSamples: p.includeSamples === true, comments: d.comments.filter((c2) => selected.has(c2.postId)), bookMemos };
        }
        default:
          fail("UNKNOWN_ACTION", "\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uC694\uCCAD\uC774\uC5D0\uC694.");
      }
    }
    const presenceTtl = 1e4, presenceCache = "bookmate-presence-v1";
    function livePresence(now) {
      try {
        const cached = JSON.parse(host.cacheGet(presenceCache) || "[]");
        if (Array.isArray(cached)) return cached.filter((row) => row && typeof row.accountId === "string" && row.expiresAt > now);
      } catch {
      }
      return [];
    }
    function writePresence(rows) {
      host.cachePut(presenceCache, JSON.stringify(rows.slice(-80)), presenceTtl / 1e3);
    }
    function presenceLease(value) {
      if (typeof value !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)) fail("VALIDATION");
      return value;
    }
    const closedPresenceKey = (leaseId) => "bookmate-presence-closed:" + leaseId;
    function closePresence(leaseId) {
      const rows = livePresence(host.now());
      const remaining = rows.filter((row) => row.leaseId !== leaseId);
      if (remaining.length === rows.length) return;
      host.cachePut(closedPresenceKey(leaseId), "1", 60);
      writePresence(remaining);
    }
    function syncPresence(m, p, visitor = false) {
      const leaseId = p.leaseId === void 0 ? void 0 : presenceLease(p.leaseId);
      const now = host.now(), rows = livePresence(now);
      if (leaseId && !rows.some((row) => row.accountId === m.studentId && row.leaseId === leaseId) && host.cacheGet(closedPresenceKey(leaseId))) return [];
      const finite = (v, min, max) => {
        if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) fail("VALIDATION");
        return v;
      };
      const x = finite(p.x, -10, 20), z = finite(p.z, -10, 22), yaw = finite(p.yaw, -1e6, 1e6);
      if (typeof p.reading !== "boolean") fail("VALIDATION");
      const color = validCoatColor(p.color) ? p.color : DEFAULT_COAT, seatId = p.seatId === null || p.seatId === void 0 ? null : text(p.seatId, 40);
      if (seatId && !/^(?:[1-6]-[1-4]|beanbag-[1-4])$/.test(seatId)) fail("VALIDATION");
      const peer = { id: m.publicId, nickname: author(m), x, z, yaw, color, seatId, reading: p.reading, bookTitle: p.reading && p.bookTitle !== void 0 ? text(p.bookTitle, 200) : "" };
      const previous = rows.find((row) => row.accountId === m.studentId);
      const waveId = p.waveId === void 0 ? previous?.waveId : presenceLease(p.waveId);
      const waveUntil = waveId && waveId !== previous?.waveId ? now + 4e3 : previous?.waveUntil;
      const live = rows.filter((row) => row.accountId !== m.studentId);
      const peers = live.map((row) => ({ ...row.peer, remainingMs: Math.min(presenceTtl, row.expiresAt - now), ...row.waveUntil && row.waveUntil > now ? { waving: true } : {}, ...visitor ? { nickname: row.nickname || "\uC811\uC18D\uC790", bookTitle: "" } : {} }));
      writePresence([...live, { accountId: m.studentId, nickname: m.nickname, expiresAt: now + presenceTtl, leaseId, peer, waveId, waveUntil }]);
      return peers;
    }
    function presenceEpoch() {
      let epoch = host.cacheGet("bookmate-presence-epoch");
      if (!epoch) {
        epoch = random();
        host.cachePut("bookmate-presence-epoch", epoch, 21600);
      }
      return epoch;
    }
    function removePresence(studentId) {
      writePresence(livePresence(host.now()).filter((row) => row.accountId !== studentId));
    }
    function rotatePresenceEpoch() {
      host.cachePut("bookmate-presence-epoch", random(), 21600);
    }
    function presenceRequest(r) {
      const p = object(r.payload ?? {});
      if (typeof r.token !== "string" || r.token.length < 32 || r.token.length > 200) fail("AUTH_EXPIRED", "\uB2E4\uC2DC \uB85C\uADF8\uC778\uD574 \uC8FC\uC138\uC694.");
      const key = "bookmate-presence-auth:" + crypto2.hash(r.token), epoch = presenceEpoch();
      let ticket;
      try {
        const cached = JSON.parse(host.cacheGet(key) || "null");
        if (cached && cached.epoch === epoch && cached.expiresAt > host.now() && cached.identity && typeof cached.identity.publicId === "string" && typeof cached.identity.studentId === "string") ticket = cached;
      } catch {
      }
      if (!ticket) {
        const d = getDb(), account = authenticate(d, r.token), session = d.tokens.find((t) => same(t.hash, crypto2.hash(r.token)) && t.studentId === account.studentId);
        ticket = { identity: { ...member(account), publicId: account.publicId }, expiresAt: Math.min(session.expiresAt, host.now() + 6e4), epoch };
        host.cachePut(key, JSON.stringify(ticket), Math.max(1, Math.ceil((ticket.expiresAt - host.now()) / 1e3)));
      }
      return syncPresence(ticket.identity, p);
    }
    function dispatchComments(d, r, m, uploaded, deleted, visitor = false) {
      const p = object(r.payload ?? {});
      switch (r.action) {
        case "comments.list":
          postAccess(d, p.postId, false, visitor);
          return d.comments.filter((c) => c.postId === p.postId);
        case "comments.add": {
          const post = postAccess(d, p.postId, true, visitor), requestId = text(p.requestId ?? r.requestId, 120, 1), body = text(p.body, 2e3), photo = p.photo === void 0 ? void 0 : object(p.photo);
          if (!body && !photo) fail("VALIDATION");
          const fingerprint = crypto2.hash(JSON.stringify({ postId: post.id, body, photo }));
          const prior = d.requests.find((x) => x.studentId === m.studentId && x.requestId === requestId);
          if (prior) {
            if (prior.fingerprint !== fingerprint) fail("CONFLICT", "\uAC19\uC740 \uC694\uCCAD ID\uC758 \uB0B4\uC6A9\uC774 \uB2EC\uB77C\uC694.");
            const c2 = d.comments.find((c3) => c3.id === prior.commentId);
            if (!c2) fail("CONFLICT");
            return c2;
          }
          const c = { id: random(16), postId: post.id, author: author(m), authorId: m.studentId, body, createdAt: host.now() };
          if (photo) c.photoId = uploadPhoto(photo, cohortId(post), uploaded);
          d.comments.push(c);
          d.requests.push({ studentId: m.studentId, requestId, commentId: c.id, fingerprint });
          return c;
        }
        case "comments.remove": {
          const c = d.comments.find((c2) => c2.id === id(p.id));
          if (!c) fail("NOT_FOUND");
          postAccess(d, c.postId, true, visitor);
          if (c.authorId !== m.studentId && m.role !== "operator") fail("FORBIDDEN");
          if (c.photoId) deleted.push(c.photoId);
          d.comments = d.comments.filter((x) => x.id !== c.id);
          return null;
        }
        case "comments.removeForPost": {
          const post = postAccess(d, p.postId, true);
          if (post.ownerId !== m.studentId && m.role !== "operator") fail("FORBIDDEN");
          removeComments(d, post.id, deleted);
          return null;
        }
        default:
          fail("UNKNOWN_ACTION");
      }
    }
    function visitorIdentity(p) {
      const key = text(p.visitorKey, 36, 36);
      if (!/^[0-9a-f-]{36}$/.test(key)) fail("VALIDATION");
      const publicId = crypto2.hash("visitor:" + key).slice(0, 32);
      return { studentId: "visitor-" + publicId, publicId, nickname: p.nickname === void 0 ? "\uBC29\uBB38\uC790" : text(p.nickname, 16) || "\uBC29\uBB38\uC790", name: "\uBC29\uBB38\uC790", role: "student" };
    }
    function marathonSnapshot(d, m) {
      const asOf = host.now(), week = seoulWeek(asOf);
      const rows = d.members.filter((member2) => member2.deletedAt === void 0).flatMap((member2) => {
        const personal = d.personal.find((row) => row.studentId === member2.studentId)?.state;
        const seconds = weeklyReadingSeconds(personal?.sessions ?? [], personal?.active ?? null, asOf, { capActiveAtCheckpoint: true });
        if (member2.role === "operator" && seconds === 0) return [];
        const isMe = member2.studentId === m?.studentId;
        return [{ id: isMe ? "local" : member2.publicId, nickname: author(member2), koriId: personal?.profile.koriId, seconds, isMe }];
      }).sort((a, b) => b.seconds - a.seconds || a.id.localeCompare(b.id));
      const guests = d.personal.filter((row) => row.studentId.startsWith("visitor-")).map(({ state }) => ({
        nickname: state.profile.nickname + " \xB7 \uBC29\uBB38\uC790",
        seconds: weeklyReadingSeconds(state.sessions, null, asOf),
        isMe: false
      })).filter((row) => row.seconds > 0).map((row, index) => ({ ...row, id: "visitor-" + index }));
      const visible = m ? rows : rows.filter((row) => row.seconds > 0).map((row, index) => ({ id: String(index + 1), nickname: "\uB3C5\uC790 " + (index + 1), seconds: row.seconds, isMe: false }));
      return { rows: [...visible, ...guests].sort((a, b) => b.seconds - a.seconds || a.id.localeCompare(b.id)), startDay: week.startDay, endDay: week.endDay, asOf };
    }
    function publicOperatorPhoto(d, post) {
      return post.type !== "memo" && post.owner !== "sample" && post.publicNotice !== false && d.members.some((member2) => member2.role === "operator" && member2.studentId === post.ownerId) ? post.photoId : void 0;
    }
    function readPublicPhoto(d, p) {
      const photoId = id(p.id);
      const comment = d.comments.find((c) => c.photoId === photoId);
      if (comment) postAccess(d, comment.postId, false, true);
      else if (!d.posts.some((post) => post.photoId === photoId && publicOperatorPhoto(d, post) === photoId)) fail("NOT_FOUND", "\uACF5\uAC1C\uB41C \uAC8C\uC2DC\uAE00 \uC0AC\uC9C4\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694.");
      const file = host.readPhoto(photoId);
      return { base64: host.encodeBase64(file.bytes), mime: file.mime };
    }
    function publicLibrary(d, visitor) {
      const settings = initialSettings();
      settings.site = d.settings.site;
      settings.defaultCohortId = d.settings.defaultCohortId;
      settings.cohorts = d.settings.cohorts.map(({ id: id2, title, requiredWeeks, archived, bookTitle, bookIsbn, bookCoverUrl }) => ({
        id: id2,
        title,
        requiredWeeks,
        archived,
        bookTitle,
        bookIsbn,
        bookCoverUrl,
        participantIds: []
      }));
      const posts = d.posts.filter((p) => p.owner !== "sample" && p.publicNotice !== false).map((p) => ({
        id: p.id,
        cohortId: p.cohortId,
        owner: "public",
        author: p.type === "notice" || p.type === "prompt" ? "\uC6B4\uC601\uC790" : p.ownerId?.startsWith("visitor-") ? p.author : d.members.find((member2) => member2.studentId === p.ownerId)?.nickname || "\uC775\uBA85 \uB3C5\uC790",
        title: p.title,
        body: p.body,
        createdAt: p.createdAt,
        type: p.type,
        week: p.type === "notice" || p.type === "prompt" ? 0 : p.week,
        scope: p.scope,
        bookTitle: p.bookTitle,
        pageNumber: p.pageNumber,
        quote: p.quote,
        bookIsbn: p.bookIsbn,
        bookCoverUrl: p.bookCoverUrl,
        photoId: publicOperatorPhoto(d, p),
        ...visitor && p.ownerId === visitor.studentId ? { visitorOwned: true, revision: p.revision } : {}
      }));
      const guestbook = d.guestbook.filter((g) => g.owner === "visitor").map((g) => ({ id: g.id, body: g.body, createdAt: g.createdAt, owner: "public", author: g.author, ...visitor && g.ownerId === visitor.studentId ? { visitorOwned: true, revision: g.revision } : {} }));
      return { posts, guestbook, settings };
    }
    function recordVisitor(d, p, wrote = false) {
      const actor = visitorIdentity(p), day = seoulDay(host.now());
      const cutoff = seoulDay(host.now() - 29 * 864e5);
      let row = d.personal.find((record) => record.studentId === actor.studentId);
      if (!row) {
        row = { studentId: actor.studentId, state: emptyPersonal(actor), revision: 0 };
        d.personal.push(row);
      }
      const visited = row.visitDays?.includes(day);
      const written = row.writeDays?.includes(day);
      if (!visited) row.visitDays = [...(row.visitDays ?? []).filter((date) => date >= cutoff), day];
      if (wrote && !written) row.writeDays = [...(row.writeDays ?? []).filter((date) => date >= cutoff), day];
      return !visited || wrote && !written;
    }
    function likedPost(post, visitor) {
      return post.owner !== "sample" && (!visitor || post.publicNotice !== false);
    }
    function voterId(d, m) {
      const account = d.members.find((account2) => account2.studentId === m.studentId);
      return crypto2.hash("post-like:" + (account?.publicId ?? m.studentId));
    }
    function likeSummary(voters, key) {
      return { count: voters.length, liked: voters.includes(key) };
    }
    function postLikes(d, m, visitor = false) {
      const visible = new Set(d.posts.filter((post) => likedPost(post, visitor)).map((post) => post.id));
      const key = voterId(d, m);
      return Object.fromEntries(d.postLikes.filter((row) => visible.has(row.postId)).map((row) => [row.postId, likeSummary(row.voters, key)]));
    }
    function setPostLike(d, m, input, visitor = false) {
      const postId = id(input.postId), post = d.posts.find((post2) => post2.id === postId);
      if (!post || !likedPost(post, visitor)) fail("NOT_FOUND", "\uAC8C\uC2DC\uAE00\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694.");
      if (typeof input.liked !== "boolean") fail("VALIDATION");
      const likes = d.postLikes;
      const old = likes.find((row) => row.postId === postId);
      const voters = old?.voters ?? [], key = voterId(d, m);
      const next = input.liked ? [.../* @__PURE__ */ new Set([...voters, key])] : voters.filter((voter) => voter !== key);
      if (old) old.voters = next;
      else if (next.length) likes.push({ postId, voters: next });
      return likeSummary(next, key);
    }
    function visitorStats(d) {
      const now = host.now();
      const visitors = d.personal.filter((row) => row.studentId.startsWith("visitor-"));
      return [1, 7, 30].map((days) => {
        const start = seoulDay(now - (days - 1) * 864e5);
        return {
          days,
          visitors: visitors.filter((row) => row.visitDays?.some((day) => day >= start)).length,
          writers: visitors.filter((row) => row.writeDays?.some((day) => day >= start)).length
        };
      });
    }
    function saveVisitorPost(d, p) {
      storeVisitorPost(d, p);
      recordVisitor(d, p, true);
      host.write(d);
      return publicLibrary(d, visitorIdentity(p)).posts;
    }
    function storeVisitorPost(d, p) {
      const visitor = visitorIdentity(p), input = object(p.post), pid = id(input.id);
      if (!["reading", "mission", "memo"].includes(input.type)) fail("FORBIDDEN");
      const existing = d.posts.find((post2) => post2.id === pid);
      if (existing) {
        if (existing.ownerId !== visitor.studentId) fail("CONFLICT");
        return;
      }
      const recent = d.posts.filter((post2) => post2.ownerId?.startsWith("visitor-") && host.now() - post2.createdAt < 6e4);
      if (recent.length >= 20 || recent.some((post2) => post2.ownerId === visitor.studentId && host.now() - post2.createdAt < 1e4)) fail("THROTTLED", "\uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uB0A8\uACA8 \uC8FC\uC138\uC694.");
      const post = {
        id: pid,
        owner: "local",
        ownerId: visitor.studentId,
        revision: 0,
        type: input.type,
        title: input.title,
        body: input.body,
        cohortId: input.cohortId,
        week: input.week,
        bookTitle: input.bookTitle,
        pageNumber: input.pageNumber,
        quote: input.quote,
        scope: input.scope,
        publicNotice: true
      };
      putPost(d, visitor, post, [], []);
    }
    function changeVisitorPost(d, p, remove) {
      const visitor = visitorIdentity(p), input = object(p.post);
      const old = d.posts.find((post) => post.id === id(input.id));
      if (!old) fail("NOT_FOUND");
      if (old.ownerId !== visitor.studentId || !["reading", "mission", "memo"].includes(old.type)) fail("FORBIDDEN");
      if (old.revision !== integer(input.revision, 1, Number.MAX_SAFE_INTEGER)) fail("CONFLICT", "\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uAE00\uC774 \uBCC0\uACBD\uB410\uC5B4\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
      if (old.scope !== "library") cohort(d, cohortId(old), true);
      const deleted = [];
      if (remove) {
        removeComments(d, old.id, deleted);
        d.postLikes = d.postLikes.filter((like) => like.postId !== old.id);
        if (old.photoId) deleted.push(old.photoId);
        d.posts = d.posts.filter((post) => post.id !== old.id);
      } else {
        putPost(d, visitor, { ...old, title: input.title, body: input.body, week: input.week, bookTitle: input.bookTitle, pageNumber: input.pageNumber, quote: input.quote }, [], deleted);
      }
      d.garbagePhotos = [.../* @__PURE__ */ new Set([...d.garbagePhotos, ...deleted])];
      host.write(d);
      for (const photo of deleted) {
        try {
          host.deletePhoto(photo);
        } catch {
        }
      }
      return publicLibrary(d, visitor).posts;
    }
    function patchReading(d, m, p, visitor = false) {
      const row = d.personal.find((personal) => personal.studentId === m.studentId);
      const sessionId = id(p.sessionId);
      if (!visitor && integer(p.expectedRevision, 0, Number.MAX_SAFE_INTEGER) !== (row?.revision ?? 0)) fail("CONFLICT", "\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uAE30\uB85D\uC774 \uBC14\uB00C\uC5C8\uC5B4\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
      if (!row || !row.state.sessions.some((session) => session.id === sessionId)) fail("NOT_FOUND", "\uD574\uB2F9 \uB3C5\uC11C \uAE30\uB85D\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694.");
      const change = p.remove === true ? { remove: true } : { pageReached: p.pageReached === null ? null : integer(p.pageReached, 0, Number.MAX_SAFE_INTEGER) };
      row.state.sessions = changeReadingRecord(row.state.sessions, sessionId, change);
      row.revision++;
      return { sessions: row.state.sessions, revision: row.revision };
    }
    function visitorReading(d, p, save = false) {
      const actor = visitorIdentity(p);
      let row = d.personal.find((record) => record.studentId === actor.studentId);
      if (!save) return row?.state.sessions ?? [];
      const input = object(p.session);
      const session = cleanSession({ ...input, studentId: actor.studentId }, actor, false);
      const now = host.now(), end = session.endedAt;
      if (end > now + 6e4 || end < now - 864e5 || end - session.startedAt > 432e5) fail("VALIDATION", "\uB3C5\uC11C \uC2DC\uAC01\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
      session.seconds = Math.floor((end - session.startedAt) / 1e3);
      const prior = row?.state.sessions ?? [];
      if (prior.some((s) => s.id === session.id)) return prior;
      if (prior.length >= 1e4 || prior.some((s) => s.startedAt < end && (s.endedAt ?? 0) > session.startedAt)) fail("CONFLICT", "\uACB9\uCE58\uB294 \uB3C5\uC11C \uC2DC\uAC04\uC774 \uC774\uBBF8 \uC800\uC7A5\uB410\uC5B4\uC694.");
      session.visitorNickname = actor.nickname;
      if (p.post !== void 0) storeVisitorPost(d, p);
      if (!row) {
        row = { studentId: actor.studentId, state: emptyPersonal(actor), revision: 0 };
        d.personal.push(row);
      }
      row.state.profile.nickname = actor.nickname;
      row.state.sessions = [session, ...prior];
      row.revision++;
      recordVisitor(d, p, p.post !== void 0);
      host.write(d);
      return row.state.sessions;
    }
    function visit(d, p) {
      const actor = visitorIdentity(p), gid = id(p.id), body = text(p.body, 300, 1);
      const nickname = p.nickname === void 0 ? "" : text(p.nickname, 16);
      const author2 = nickname && nickname !== "\uBC29\uBB38\uC790" ? `${nickname} \xB7 \uBC29\uBB38\uC790` : "\uBC29\uBB38\uC790";
      const existing = d.guestbook.find((g) => g.id === gid);
      if (existing) {
        if (existing.ownerId !== actor.studentId || existing.body !== body) fail("CONFLICT");
        return publicLibrary(d, actor).guestbook;
      }
      if (d.guestbook.filter((g) => g.owner === "visitor" && host.now() - g.createdAt < 6e4).length >= 20 || d.guestbook.some((g) => g.ownerId === actor.studentId && host.now() - g.createdAt < 3e4)) fail("THROTTLED", "\uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uB0A8\uACA8 \uC8FC\uC138\uC694.");
      recordVisitor(d, p, true);
      d.guestbook.push({ id: gid, owner: "visitor", ownerId: actor.studentId, author: author2, body, createdAt: host.now(), revision: 1 });
      host.write(d);
      return publicLibrary(d, actor).guestbook;
    }
    function changeVisitorGuest(d, p, remove) {
      const visitor = visitorIdentity(p), entry = d.guestbook.find((g) => g.id === id(p.id));
      if (!entry) fail("NOT_FOUND");
      if (entry.owner !== "visitor" || entry.ownerId !== visitor.studentId) fail("FORBIDDEN");
      if (entry.revision !== integer(p.revision, 1, Number.MAX_SAFE_INTEGER)) fail("CONFLICT", "\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uAE00\uC774 \uBCC0\uACBD\uB410\uC5B4\uC694. \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.");
      if (remove) d.guestbook = d.guestbook.filter((g) => g.id !== entry.id);
      else {
        entry.body = text(p.body, 300, 1);
        entry.revision++;
      }
      host.write(d);
      return publicLibrary(d, visitor).guestbook;
    }
    function publicResponse(d, value, actor) {
      if (!actor || actor.role === "operator") return clone(value);
      const opaque = (sid) => {
        if (typeof sid !== "string" || sid === actor.studentId) return sid;
        return d.members.find((account) => account.studentId === sid)?.publicId ?? crypto2.hash("legacy-public:" + d.members[0].salt + ":" + sid).slice(0, 32);
      };
      function project(v) {
        if (Array.isArray(v)) return v.map(project);
        if (!v || typeof v !== "object") return v;
        return Object.fromEntries(Object.entries(v).map(([key, child]) => [key, key === "participantIds" ? Array.isArray(child) ? child.filter((sid) => sid === actor.studentId) : [] : ["ownerId", "authorId", "studentId"].includes(key) ? opaque(child) : project(child)]));
      }
      return project(value);
    }
    function limitRequests(limits) {
      const window = Math.floor(host.now() / 6e4);
      const counters = limits.map(([key, limit]) => {
        const cacheKey = "bookmate-rate:" + key + ":" + window;
        const count = Number(host.cacheGet(cacheKey) || 0);
        if (count >= limit) fail("THROTTLED", "\uC694\uCCAD\uC774 \uB108\uBB34 \uB9CE\uC544\uC694. \uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.");
        return { cacheKey, count };
      });
      for (const { cacheKey, count } of counters) host.cachePut(cacheKey, String(count + 1), 120);
    }
    function bookmate2(request) {
      const uploaded = [], deleted = [];
      try {
        const r = object(request);
        if (typeof r.action !== "string" || !ACTIONS.has(r.action)) fail("UNKNOWN_ACTION");
        const presence = r.action.startsWith("presence.") || r.action.startsWith("visitor.presence");
        return host.withLock(() => {
          if (r.action === "presence.leave") {
            closePresence(presenceLease(object(r.payload).leaseId));
            return { ok: true, data: null };
          }
          if (r.action === "presence.sync") return { ok: true, data: clone(presenceRequest(r)) };
          if (r.action === "visitor.presence.leave") {
            removePresence(visitorIdentity(object(r.payload)).studentId);
            return { ok: true, data: null };
          }
          if (r.action === "visitor.presence") {
            const p = object(r.payload);
            return { ok: true, data: syncPresence(visitorIdentity(p), { ...p, reading: false, bookTitle: "" }, true) };
          }
          if (r.action === "auth.enter") {
            const sid = student(object(r.payload).studentId);
            limitRequests([[sid === reserved ? "operator-login" : "login", sid === reserved ? 15 : 90]]);
          }
          if (VISITOR_WRITE_ACTIONS.has(r.action)) {
            const visitor2 = visitorIdentity(object(r.payload));
            limitRequests([["visitor-write", 240], [visitor2.studentId, 30]]);
          }
          if (VISITOR_READ_ACTIONS.has(r.action)) {
            const p = object(r.payload ?? {});
            const limits = [r.action === "visitor.photo" ? ["visitor-photo", 600] : ["visitor-read", 360]];
            if (p.visitorKey !== void 0) limits.push(["read:" + visitorIdentity(p).studentId, 60]);
            limitRequests(limits);
          }
          const trackKey = r.action === "visitor.track" ? "bookmate-visit:" + visitorIdentity(object(r.payload)).studentId + ":" + seoulDay(host.now()) : void 0;
          if (trackKey && host.cacheGet(trackKey)) return { ok: true, data: null };
          if (trackKey) limitRequests([["visitor-track", 180]]);
          const d = getDb();
          if (r.action === "visitor.likes" || r.action === "visitor.like") {
            const p = object(r.payload), visitor2 = visitorIdentity(p);
            if (r.action === "visitor.likes") return { ok: true, data: postLikes(d, visitor2, true) };
            const data2 = setPostLike(d, visitor2, p, true);
            host.write(d);
            return { ok: true, data: data2 };
          }
          if (r.action === "visitor.photo") return { ok: true, data: readPublicPhoto(d, object(r.payload)) };
          if (r.action === "visitor.marathon") return { ok: true, data: marathonSnapshot(d) };
          if (r.action === "visitor.library") {
            const p = object(r.payload ?? {});
            return { ok: true, data: publicLibrary(d, p.visitorKey === void 0 ? void 0 : visitorIdentity(p)) };
          }
          if (r.action === "visitor.track") {
            if (recordVisitor(d, object(r.payload))) host.write(d);
            host.cachePut(trackKey, "1", 21600);
            return { ok: true, data: null };
          }
          if (r.action === "visitor.session.patch") {
            const p = object(r.payload);
            const data2 = patchReading(d, visitorIdentity(p), p, true);
            host.write(d);
            return { ok: true, data: data2 };
          }
          if (r.action === "visitor.reading") return { ok: true, data: visitorReading(d, object(r.payload)) };
          if (r.action === "visitor.reading.save") return { ok: true, data: visitorReading(d, object(r.payload), true) };
          if (r.action === "visitor.post.update" || r.action === "visitor.post.delete") return { ok: true, data: changeVisitorPost(d, object(r.payload), r.action === "visitor.post.delete") };
          if (r.action === "visitor.guestbook.update" || r.action === "visitor.guestbook.delete") return { ok: true, data: changeVisitorGuest(d, object(r.payload), r.action === "visitor.guestbook.delete") };
          if (r.action === "visitor.post") return { ok: true, data: saveVisitorPost(d, object(r.payload)) };
          if (r.action === "visitor.guestbook") return { ok: true, data: visit(d, object(r.payload)) };
          const visitorComments = ["visitor.comments.list", "visitor.comments.add", "visitor.comments.remove"].includes(r.action);
          const visitor = visitorComments ? visitorIdentity(object(r.payload)) : void 0;
          const actor = visitorComments || r.action === "auth.enter" ? void 0 : authenticate(d, r.token);
          const result = visitor ? dispatchComments(d, { ...r, action: r.action.slice("visitor.".length) }, visitor, uploaded, deleted, true) : dispatch(d, r, uploaded, deleted);
          const projectComment = (c) => ({
            id: c.id,
            postId: c.postId,
            body: c.body,
            createdAt: c.createdAt,
            photoId: c.photoId,
            author: c.authorId.startsWith("visitor-") ? c.author + " \xB7 \uBC29\uBB38\uC790" : d.members.find((m) => m.studentId === c.authorId)?.nickname || "\uC775\uBA85 \uB3C5\uC790",
            visitorOwned: c.authorId === visitor?.studentId
          });
          const data = visitorComments ? Array.isArray(result) ? result.map(projectComment) : result ? projectComment(result) : null : publicResponse(d, result, actor);
          if (["auth.leave", "auth.password", "member.update"].includes(r.action)) rotatePresenceEpoch();
          if (READ_ACTIONS.has(r.action) || r.action === "visitor.comments.list") return { ok: true, data: clone(data) };
          d.garbagePhotos = d.garbagePhotos.filter((photo) => {
            try {
              host.deletePhoto(photo);
              return false;
            } catch {
              return true;
            }
          });
          d.garbagePhotos = [.../* @__PURE__ */ new Set([...d.garbagePhotos, ...deleted])];
          host.write(d);
          for (const photo of d.garbagePhotos) {
            try {
              host.deletePhoto(photo);
            } catch {
            }
          }
          return { ok: true, data: clone(data) };
        }, presence ? 350 : 5e3);
      } catch (e) {
        console.error("[bookmate \uC800\uC7A5 \uC624\uB958]", e instanceof RpcError ? e.code : "INTERNAL", e instanceof Error ? e.stack : String(e));
        for (const photo of uploaded) {
          try {
            host.deletePhoto(photo);
          } catch {
          }
        }
        return { ok: false, error: { code: e instanceof RpcError ? e.code : "INTERNAL", message: e instanceof RpcError ? e.message : "\uC11C\uBC84 \uC800\uC7A5 \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC5B4\uC694. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." } };
      }
    }
    function setup_2(config) {
      host.assertOwner();
      return host.withLock(() => {
        if (host.read()) fail("ALREADY_CONFIGURED");
        if (config.studentId !== void 0 && config.studentId !== reserved) fail("VALIDATION");
        const d = emptyDb();
        createAccount(d, { ...config, studentId: reserved }, "operator");
        host.write(d);
        return { configured: true };
      });
    }
    function resetPassword_2(sid, newPassword) {
      host.assertOwner();
      return host.withLock(() => {
        const d = getDb(), m = d.members.find((m2) => m2.studentId === student(sid));
        if (!m) fail("NOT_FOUND");
        m.salt = random(16);
        m.passwordHash = crypto2.password(password(newPassword, m.role === "operator" ? 12 : 8), m.salt);
        d.tokens = d.tokens.filter((t) => t.studentId !== m.studentId);
        rotatePresenceEpoch();
        host.write(d);
        return { reset: true };
      });
    }
    return { bookmate: bookmate2, setup_: setup_2, resetPassword_: resetPassword_2 };
  }
  var READ_ACTIONS = /* @__PURE__ */ new Set(["post.likes", "operator.visitors", "operator.members", "presence.sync", "auth.current", "member.list", "library.load", "library.shared", "marathon.list", "operator.load", "comments.list", "photo.get", "report.collect"]);
  var VISITOR_WRITE_ACTIONS = /* @__PURE__ */ new Set(["visitor.comments.add", "visitor.comments.remove", "visitor.like", "visitor.session.patch", "visitor.reading.save", "visitor.post", "visitor.post.update", "visitor.post.delete", "visitor.guestbook", "visitor.guestbook.update", "visitor.guestbook.delete"]);
  var VISITOR_READ_ACTIONS = /* @__PURE__ */ new Set(["visitor.comments.list", "visitor.library", "visitor.likes", "visitor.reading", "visitor.marathon", "visitor.photo"]);
  var ACTIONS = /* @__PURE__ */ new Set(["visitor.comments.list", "visitor.comments.add", "visitor.comments.remove", "visitor.post.update", "visitor.post.delete", "visitor.guestbook.update", "visitor.guestbook.delete", "presence.leave", "visitor.presence.leave", "library.session.patch", "visitor.session.patch", "visitor.photo", "post.likes", "post.like", "visitor.likes", "visitor.like", "operator.visitors", "visitor.track", "visitor.reading", "visitor.reading.save", "visitor.post", "visitor.marathon", "visitor.library", "visitor.guestbook", "visitor.presence", "operator.deleteMember", "operator.setMemberDeleted", "operator.members", "operator.allowStudents", "operator.removeAllowed", "operator.issueReset", "presence.sync", "invite.issue", "auth.enter", "auth.current", "auth.leave", "auth.password", "member.update", "member.list", "library.load", "library.shared", "marathon.list", "library.save", "operator.load", "operator.save", "cohort.join", "comments.list", "comments.add", "comments.remove", "comments.removeForPost", "photo.get", "report.collect"]);
  function photoMime(bytes) {
    if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v)) return "image/png";
    if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
    if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
    return void 0;
  }

  // apps-script/gas.ts
  var TABLES2 = ["members", "allowedStudents", "invites", "failures", "personal", "posts", "postLikes", "guestbook", "comments", "requests", "garbagePhotos", "settings", "tokens"];
  function encodeDatabaseRows(db) {
    const rows = [], counts = {};
    for (const table of TABLES2) {
      const records = table === "settings" ? [db.settings] : db[table] ?? [];
      counts[table] = records.length;
      records.forEach((record, index) => {
        const json = JSON.stringify(record), chunks = Math.ceil(json.length / 35e3);
        for (let i = 0; i < chunks; i++) rows.push([table, `${index}/${chunks}`, i, json.slice(i * 35e3, (i + 1) * 35e3)]);
      });
    }
    return [["meta", "0/1", 0, JSON.stringify({ version: 1, counts })], ...rows];
  }
  function decodeDatabaseRows(rows) {
    const metadata = rows.find((row) => row[0] === "meta");
    if (!metadata || typeof metadata[3] !== "string") throw Error("Missing database manifest");
    const manifest = JSON.parse(metadata[3]);
    if (manifest.version !== 1) throw Error("Unsupported database version");
    const byRecord = /* @__PURE__ */ new Map();
    for (const row of rows) {
      const [table, label] = row;
      if (typeof table !== "string" || typeof label !== "string") continue;
      const slash = label.indexOf("/");
      if (slash < 1) continue;
      const key = table + ":" + label.slice(0, slash);
      const found = byRecord.get(key);
      if (found) found.push(row);
      else byRecord.set(key, [row]);
    }
    const db = { version: 1 };
    for (const table of TABLES2) {
      const count = manifest.counts[table] ?? (table === "invites" || table === "allowedStudents" || table === "postLikes" ? 0 : void 0);
      if (!Number.isSafeInteger(count) || count < 0) throw Error("Invalid record count");
      const records = [];
      for (let i = 0; i < count; i++) {
        const chunks = byRecord.get(table + ":" + i) ?? [];
        const total = Number(String(chunks[0]?.[1]).split("/")[1]);
        if (!Number.isSafeInteger(total) || total < 1 || chunks.length !== total) throw Error("Incomplete database record");
        chunks.sort((a, b) => Number(a[2]) - Number(b[2]));
        if (chunks.some((row, j) => row[2] !== j || row[1] !== `${i}/${total}` || typeof row[3] !== "string" || row[3].length > 35e3)) throw Error("Corrupt database record");
        records.push(JSON.parse(chunks.map((row) => row[3]).join("")));
      }
      db[table] = table === "settings" ? records[0] : records;
    }
    if (!db.settings) throw Error("Missing settings");
    return db;
  }
  var KEYS = { sheet: "BOOKMATE_DATABASE_ID", folder: "BOOKMATE_PHOTO_ROOT_ID", owner: "BOOKMATE_OWNER_EMAIL", password: "BOOKMATE_INITIAL_PASSWORD", name: "BOOKMATE_OPERATOR_NAME", nickname: "BOOKMATE_OPERATOR_NICKNAME", resetStudent: "BOOKMATE_RESET_STUDENT_ID", resetPassword: "BOOKMATE_RESET_PASSWORD" };
  function properties_() {
    return PropertiesService.getScriptProperties();
  }
  function owner_() {
    const active = Session.getActiveUser().getEmail(), effective = Session.getEffectiveUser().getEmail(), configured = properties_().getProperty(KEYS.owner);
    if (!active || !effective || active !== effective || configured && active !== configured) throw Error("Only the script owner may run this helper");
    return effective;
  }
  function privateFile_(file) {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    return file;
  }
  function photoFolder_(cohortId2) {
    const rootId = properties_().getProperty(KEYS.folder);
    if (!rootId) throw Error("Private photo storage is not configured");
    const root = DriveApp.getFolderById(rootId), safe = cohortId2.replace(/[^a-zA-Z0-9_-]/g, "_");
    const folders = root.getFoldersByName(safe);
    return folders.hasNext() ? folders.next() : root.createFolder(safe);
  }
  function createGasHost_() {
    let spreadsheetId;
    let sheet;
    let sheetGrid;
    let previousRows;
    const fetchGrid = () => {
      const result = Sheets.Spreadsheets.get(spreadsheetId, {
        ranges: ["A:D"],
        fields: "sheets(properties(sheetId,index,gridProperties(rowCount)),data(rowData(values(effectiveValue))))"
      });
      const first = result.sheets?.[0];
      const props = first?.properties;
      if (!props || (props.index ?? 0) !== 0 || !Number.isSafeInteger(props.sheetId) || !Number.isSafeInteger(props.gridProperties?.rowCount)) return;
      const gridRows = first.data?.[0]?.rowData;
      if (!Array.isArray(gridRows) || !gridRows.length) return;
      const values = gridRows.map((row) => Array.from({ length: 4 }, (_, column) => {
        const cell = row.values?.[column]?.effectiveValue;
        return cell?.numberValue ?? cell?.stringValue ?? cell?.boolValue ?? "";
      }));
      while (values.length && values[values.length - 1].every((cell) => cell === "")) values.pop();
      if (!values.some((row) => row[0] === "meta")) return;
      sheetGrid = { id: props.sheetId, rowCount: props.gridProperties.rowCount };
      return values;
    };
    const getSheet = () => {
      spreadsheetId ?? (spreadsheetId = properties_().getProperty(KEYS.sheet));
      if (!spreadsheetId) throw Error("Server is not configured");
      return sheet ?? (sheet = SpreadsheetApp.openById(spreadsheetId).getSheets()[0]);
    };
    return {
      now: () => Date.now(),
      crypto: passwordCrypto,
      randomBytes: (n) => {
        const values = [];
        while (values.length < n) {
          const uuid = Utilities.getUuid().replace(/-/g, "");
          for (let i = 0; i < uuid.length && values.length < n; i += 2) values.push(parseInt(uuid.slice(i, i + 2), 16));
        }
        return new Uint8Array(values);
      },
      assertOwner: owner_,
      withLock: (fn, waitMs = 3e4) => {
        const lock = LockService.getScriptLock();
        if (!lock.tryLock(waitMs)) throw new RpcError("BUSY", "\uC811\uC18D\uC774 \uB9CE\uC544\uC694. \uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.");
        try {
          return fn();
        } finally {
          lock.releaseLock();
        }
      },
      read: () => {
        spreadsheetId ?? (spreadsheetId = properties_().getProperty(KEYS.sheet));
        if (!spreadsheetId) return null;
        let rows;
        try {
          rows = fetchGrid();
        } catch {
        }
        if (!rows) {
          const sheet2 = getSheet(), last = sheet2.getLastRow();
          rows = last ? sheet2.getRange(1, 1, last, 4).getValues() : [];
        }
        previousRows = rows;
        return rows.length ? decodeDatabaseRows(rows) : null;
      },
      write: (db) => {
        const rows = encodeDatabaseRows(db);
        const last = Math.max(rows.length, previousRows?.length ?? getSheet().getLastRow());
        const requests = [], sheetId = sheetGrid?.id ?? getSheet().getSheetId();
        const maxRows = sheetGrid?.rowCount ?? getSheet().getMaxRows();
        if (last > maxRows) requests.push({ updateSheetProperties: { properties: { sheetId, gridProperties: { rowCount: last } }, fields: "gridProperties.rowCount" } });
        const unchanged = (index) => {
          const row = rows[index], before = previousRows?.[index];
          return !!row && !!before && row.every((value, column) => value === before[column]);
        };
        for (let start = 0; start < last; ) {
          if (unchanged(start)) {
            start++;
            continue;
          }
          let end = start + 1;
          while (end < last && !unchanged(end)) end++;
          requests.push({ updateCells: {
            range: { sheetId, startRowIndex: start, endRowIndex: end, startColumnIndex: 0, endColumnIndex: 4 },
            rows: rows.slice(start, end).map((row) => ({ values: row.map((value) => ({ userEnteredValue: typeof value === "number" ? { numberValue: value } : { stringValue: value } })) })),
            fields: "userEnteredValue"
          } });
          start = end;
        }
        if (requests.length) Sheets.Spreadsheets.batchUpdate({ requests }, spreadsheetId);
        if (sheetGrid && last > maxRows) sheetGrid.rowCount = last;
        previousRows = rows;
      },
      cacheGet: (key) => CacheService.getScriptCache().get(key),
      cachePut: (key, value, ttlSeconds) => CacheService.getScriptCache().put(key, value, ttlSeconds),
      decodeBase64: (s) => new Uint8Array(Utilities.base64Decode(s).map((n) => (n + 256) % 256)),
      encodeBase64: (b) => Utilities.base64Encode(Array.from(b, (n) => n > 127 ? n - 256 : n)),
      createPhoto: (bytes, mime, cohortId2) => {
        const blob = Utilities.newBlob(Array.from(bytes, (n) => n > 127 ? n - 256 : n), mime, `photo-${Utilities.getUuid()}`);
        const file = photoFolder_(cohortId2).createFile(blob);
        try {
          privateFile_(file);
          return file.getId();
        } catch (e) {
          file.setTrashed(true);
          throw e;
        }
      },
      readPhoto: (id2) => {
        const file = DriveApp.getFileById(id2), blob = file.getBlob();
        return { bytes: new Uint8Array(blob.getBytes().map((n) => (n + 256) % 256)), mime: blob.getContentType() };
      },
      deletePhoto: (id2) => {
        try {
          DriveApp.getFileById(id2).setTrashed(true);
        } catch (e) {
          if (!String(e).includes("No item with the given ID")) throw e;
        }
      }
    };
  }
  function bookmate(request) {
    return createBookmateBackend(createGasHost_()).bookmate(request);
  }
  function doGet() {
    const output = HtmlService.createHtmlOutputFromFile("Index").setTitle("\uB2E4\uC0B0\uC758 \uC11C\uC7AC");
    const url = ScriptApp.getService().getUrl();
    if (url) output.setContent(output.getContent().replace("<head>", `<head><script>window.__BOOKMATE_WEB_APP_URL__=${JSON.stringify(url)};</script>`));
    return output;
  }
  function doPost(event) {
    const leaseId = event?.postData?.contents;
    if (typeof leaseId === "string" && leaseId.length === 36) bookmate({ action: "presence.leave", payload: { leaseId } });
    return ContentService.createTextOutput("");
  }
  function setup_() {
    const owner = owner_(), props = properties_(), lock = LockService.getScriptLock();
    if (!lock.tryLock(3e4)) throw Error("Server busy");
    let spreadsheet, folder;
    try {
      if (props.getProperty(KEYS.sheet)) throw Error("Already configured; use resetPassword_ for account recovery");
      const secret = props.getProperty(KEYS.password), name = props.getProperty(KEYS.name);
      if (!secret || secret.length < 12 || !name) throw Error("Set BOOKMATE_INITIAL_PASSWORD and BOOKMATE_OPERATOR_NAME in private Script Properties first");
      spreadsheet = SpreadsheetApp.create("Bookmate private database");
      folder = DriveApp.createFolder("Bookmate private photos");
      privateFile_(DriveApp.getFileById(spreadsheet.getId()));
      folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      props.setProperties({ [KEYS.sheet]: spreadsheet.getId(), [KEYS.folder]: folder.getId(), [KEYS.owner]: owner });
      const host = createGasHost_();
      host.withLock = (fn) => fn();
      createBookmateBackend(host).setup_({ name, nickname: props.getProperty(KEYS.nickname) || "", password: secret });
      props.deleteProperty(KEYS.password);
      return { configured: true };
    } catch (e) {
      if (spreadsheet) {
        props.deleteProperty(KEYS.sheet);
        DriveApp.getFileById(spreadsheet.getId()).setTrashed(true);
      }
      if (folder) {
        props.deleteProperty(KEYS.folder);
        folder.setTrashed(true);
      }
      throw e;
    } finally {
      lock.releaseLock();
    }
  }
  function resetPassword_() {
    owner_();
    const props = properties_(), secret = props.getProperty(KEYS.resetPassword), studentId = props.getProperty(KEYS.resetStudent) || "20250105";
    if (!secret) throw Error("Set BOOKMATE_RESET_PASSWORD and optionally BOOKMATE_RESET_STUDENT_ID in private Script Properties first");
    const result = createBookmateBackend(createGasHost_()).resetPassword_(studentId, secret);
    props.deleteProperty(KEYS.resetPassword);
    props.deleteProperty(KEYS.resetStudent);
    return result;
  }
  return __toCommonJS(gas_exports);
})();

function bookmate(request){return BookmateGas.bookmate(request)}
function doGet(){return BookmateGas.doGet()}
function doPost(event){return BookmateGas.doPost(event)}
function setupBookmate_(){return BookmateGas.setup_()}
function resetStudentPassword_(){return BookmateGas.resetPassword_()}
function initializeBookmate(){return setupBookmate_()}
function resetStudentPassword(){return resetStudentPassword_()}
