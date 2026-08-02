// This demonstrates loading a script from JavaScript, and validating its hash.

const base = "http://127.0.0.1:8000/";

checked_eval(base + "demo.js", "dBjY6L01Bez5XhkEHqCuxyLanU/Y++Rc0iKlZsKwOeU=");

async function wasm_demo() {
    const module = await check_WebAssembly_instantiate(base + "add.wasm", "9h/WL1fEEmnDwj82DurxCQsducOGURBmdNSLxl26iLo=");
    const value = module.instance.exports.add(5, 2);
    alert("Value from trusted WebAssembly:" + value);
}

wasm_demo();
