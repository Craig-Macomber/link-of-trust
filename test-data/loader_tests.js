// This demonstrates loading a script from JavaScript, and validating its hash.

// https://github.com/whatwg/html/issues/12091
console.log("isSecureContext " + isSecureContext);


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

checked_eval(base + "demo.js", "dBjY6L01Bez5XhkEHqCuxyLanU/Y++Rc0iKlZsKwOeU=");

async function wasm_demo() {
    const module = await check_WebAssembly_instantiate(base + "add.wasm", "9h/WL1fEEmnDwj82DurxCQsducOGURBmdNSLxl26iLo=");
    const value = module.instance.exports.add(5, 2);
    alert("Value:" + value);
}

wasm_demo();
