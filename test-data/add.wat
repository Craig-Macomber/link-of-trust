;; Source for add.wasm. Simple had written wasm file based on https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Understanding_the_text_format
;; compiled using `wat2wasm add.wat -o add.wasm`
(module
  (func $add (param $lhs i32) (param $rhs i32) (result i32)
    local.get $lhs
    local.get $rhs
    i32.add
  )
  (export "add" (func $add))
)