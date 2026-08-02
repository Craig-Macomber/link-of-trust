// This demonstrates loading a script from JavaScript, and validating its hash.

// https://github.com/whatwg/html/issues/12091
console.log("isSecureContext " + isSecureContext);

/**
 * JavaScript re-implementation of `integrity` (https://developer.mozilla.org/en-US/docs/Web/API/HTMLScriptElement/integrity).
 * 
 * This exists because the above mentioned browse provided option can't be used to integrity dynamically loaded JavaScript dependencies,
 * like WebAssembly files.
 * Dynamically loaded scripts can be `integrity` using the browser provided mechanism by dynamically creating a new script tag using it,
 * but thats messy and doesn't generalize to supporting WebAssembly or other resource types.
 * 
 * Supports only "SHA-256".
 */
async function checked_fetch(url, integrity_hash) {
    const script = await fetch(url);
    const bytes = await script.bytes();
    
    // Can't use crypto.subtle, see note on sha256.
    // const hash = await crypto.subtle.digest("SHA-256", bytes);
    const hash = sha256(bytes);

    const base64Hash = new Uint8Array(hash).toBase64();
    if (base64Hash === integrity_hash) {
        return bytes;
    } else {
        throw new Error("Resource " + url + " did not have expected hash:\n" + integrity_hash + "\nInstead had hash:\n" + base64Hash);
    }
}

function assert(condition) {
    if (!condition) {
        debugger;
        throw new Error("assert");
    }
}

/**
 * Adapted from https://en.wikipedia.org/wiki/SHA-2#Pseudocode
 * 
 * Replaces `crypto.subtle.digest("SHA-256", bytes)` which can't be used when not in a secure context.
 * 
 * Due to [what seems like a bug in major browsers](https://github.com/whatwg/html/issues/12091), the context this project cares about,
 * top level data urls, are not considered a secure context.
 * This means that `crypto.subtle` is not available so we have to implement our own hash function.
 * 
 * 
 * @param {Uint8Array<ArrayBuffer>} bytes 
 */
function sha256(bytes) {
    assert(bytes.length < 1 << 28);

    // Note 1: All variables are 32 bit unsigned integers and addition is calculated modulo 2^32
    // Note 2: For each round, there is one round constant k[i] and one entry in the message schedule array w[i], 0 ≤ i ≤ 63
    // Note 3: The compression function uses 8 working variables, a through h
    // Note 4: Big-endian convention is used when expressing the constants in this pseudocode,
    //     and when parsing message block data from bytes to words, for example,
    //     the first word of the input message "abc" after padding is 0x61626380

    // Initialize hash values:
    // (first 32 bits of the fractional parts of the square roots of the first 8 primes 2..19):
    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    // Initialize array of round constants:
    // (first 32 bits of the fractional parts of the cube roots of the first 64 primes 2..311):
    const k = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]

    // Pre-processing (Padding):
    // begin with the original message of length L bits
    const L = bytes.length * 8;
    // append a single '1' bit
    let padding = BigInt(1);
    // append K '0' bits, where K is the minimum number >= 0 such that (L + 1 + K + 64) is a multiple of 512
    let K = (512 - ((L + 1 + 64) % 512)) % 512;
    assert((L + 1 + K + 64) % 512 === 0);
    assert(K < 512);
    padding <<= BigInt(K);
    // append L as a 64-bit big-endian integer, making the total post-processed length a multiple of 512 bits
    padding <<= 64n;
    padding |= BigInt(L);
    const padding_byte_count = (1 + K + 64) >> 3;
    const padding_bytes = new Uint8Array(padding_byte_count);
    for (let i = padding_byte_count - 1; i >= 0; i--) {
        padding_bytes[i] = Number(BigInt.asUintN(8, padding));
        padding >>= 8n;
    }
    // such that the bits in the message are: ⟨original message of length L⟩ 1 ⟨K zeros⟩ ⟨L as 64 bit integer⟩ , (the number of bits will be a multiple of 512)
    const chunk = new Uint32Array(64);
    const chunk_count = (bytes.length + padding_bytes.length) >> 6;
    assert((chunk_count * 512 / 8) === bytes.length + padding_bytes.length);

    const padded = new Uint8Array(bytes.length + padding_bytes.length);
    for (let i = 0; i < bytes.length; i++) {
        padded[i] = bytes[i];
    }
    for (let i = 0; i < padding_bytes.length; i++) {
        padded[i + bytes.length] = padding_bytes[i];
    }
    const padded_view = new DataView(padded.buffer);

    // Process the message in successive 512-bit chunks:
    // break message into 512-bit chunks
    // for each chunk
    for (let chunk_index = 0; chunk_index < chunk_count; chunk_index++) {
        // create a 64-entry message schedule array w[0..63] of 32-bit words
        // (The initial values in w[0..63] don't matter, so many implementations zero them here)
        const w = new Uint32Array(64);
        // copy chunk into first 16 words w[0..15] of the message schedule array
        for (let i = 0; i < 16; i++) {
            w[i] = padded_view.getUint32(i * 4);
        }

        // Extend the first 16 words into the remaining 48 words w[16..63] of the message schedule array:
        // for i from 16 to 63
        for (let i = 16; i < 64; i++) {
            // s0 := (w[i-15] rightrotate 7) xor (w[i-15] rightrotate 18) xor (w[i-15] rightshift 3)
            const s0 = rotate_right(w[i - 15], 7) ^ rotate_right(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            // s1 := (w[i-2] rightrotate 17) xor (w[i-2] rightrotate 19) xor (w[i-2] rightshift 10)
            const s1 = rotate_right(w[i - 2], 17) ^ rotate_right(w[i - 2], 19) ^ (w[i - 2] >>> 10)
            // w[i] := w[i-16] + s0 + w[i-7] + s1
            w[i] = w[i - 16] + s0 + w[i - 7] + s1;
        }

        // Initialize working variables to current hash value:
        let a = h0 >>> 0;
        let b = h1 >>> 0;
        let c = h2 >>> 0;
        let d = h3 >>> 0;
        let e = h4 >>> 0;
        let f = h5 >>> 0;
        let g = h6 >>> 0;
        let h = h7 >>> 0;

        // Compression function main loop:
        // for i from 0 to 63
        for (let i = 0; i < 64; i++) {
            // S1 := (e rightrotate 6) xor (e rightrotate 11) xor (e rightrotate 25)
            const S1 = rotate_right(e, 6) ^ rotate_right(e, 11) ^ rotate_right(e, 25)
            // ch := (e and f) xor ((not e) and g)
            const ch = (e & f) ^ ((~e) & g)
            // temp1 := h + S1 + ch + k[i] + w[i]
            const temp1 = (h + S1 + ch + k[i] + w[i]) >>> 0;
            // S0 := (a rightrotate 2) xor (a rightrotate 13) xor (a rightrotate 22)
            const S0 = rotate_right(a, 2) ^ rotate_right(a, 13) ^ rotate_right(a, 22);
            // maj := (a and b) xor (a and c) xor (b and c)
            const maj = (a & b) ^ (a & c) ^ (b & c)
            // temp2 := S0 + maj
            const temp2 = (S0 + maj) >>> 0;

            h = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;


        }
        // Add the compressed chunk to the current hash value:
        h0 = (h0 + a) >>> 0;
        h1 = (h1 + b) >>> 0;
        h2 = (h2 + c) >>> 0;
        h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0;
        h5 = (h5 + f) >>> 0;
        h6 = (h6 + g) >>> 0;
        h7 = (h7 + h) >>> 0;
    }

    // Produce the final hash value (big-endian):
    // digest := hash := h0 append h1 append h2 append h3 append h4 append h5 append h6 append h7
    const digest = new DataView(new Uint32Array(8).buffer);
    digest.setUint32(0 * 4, h0);
    digest.setUint32(1 * 4, h1);
    digest.setUint32(2 * 4, h2);
    digest.setUint32(3 * 4, h3);
    digest.setUint32(4 * 4, h4);
    digest.setUint32(5 * 4, h5);
    digest.setUint32(6 * 4, h6);
    digest.setUint32(7 * 4, h7);

    return digest.buffer;
}

/**
 * 
 * @param {number} bytes
 * @param {number} shift 
 */
function rotate_right(value, shift) {
    let shifted = value >>> shift;
    const overflow = 32 - shift;
    shifted |= value << overflow;
    return shifted;
}

/**
 * 
 * @param {number} length
 * @param {number} block_size 
 */
function padding_size(length, block_size) {
    return 511 - ((length - 1) % 512);
}

/**
 * Fetch url. If it matches the hash, eval it, returning the result.
 * 
 * Since script tags natively support `integrity`, this is only needed for loading additional scripts from inside a script.
 */
async function checked_eval(url, integrity_hash) {
    const bytes = await checked_fetch(url, integrity_hash);
    const scriptString = new TextDecoder("utf-8").decode(bytes);
    return eval(scriptString);
}

/**
 * Fetch url. If it matches the hash, instantiate a WebAssembly module and return it.
 * 
 * There isn't a built in way to load WebAssembly with an integrity check, so this provides a way in JavaScript to load WebAssembly with an integrity check.
 */
async function check_WebAssembly_instantiate(url, integrity_hash, importObject, compileOptions) {
    const bytes = await checked_fetch(url, integrity_hash);
    return await WebAssembly.instantiate(bytes, importObject, compileOptions);
}

function buffer_to_hex(buffer) {
    return new Uint8Array(buffer).reduce((a, b) => a + b.toString(16).padStart(2, '0'), '');
}

async function compare(s) {
    const buffer = new TextEncoder().encode(s);
    const bytes = new Uint8Array(buffer);
    const built_in = await crypto.subtle.digest("SHA-256", bytes);
    const custom = sha256(bytes);
    const s1 = buffer_to_hex(built_in);
    const s2 = buffer_to_hex(custom);
    assert(s1 === s2);
}

compare("");

compare("XXXX");


compare("😀");

const base = "http://127.0.0.1:8000/";

checked_eval(base + "demo.js", "hwiBiBsi+DSUejzif8I++bJQ8c03Q8bhT1qVAuoM/H0=");

async function wasm_demo() {
    const module = await check_WebAssembly_instantiate(base + "add.wasm", "9h/WL1fEEmnDwj82DurxCQsducOGURBmdNSLxl26iLo=");
    const value = module.instance.exports.add(5, 2);
    alert("Value:" + value);
}

wasm_demo();
