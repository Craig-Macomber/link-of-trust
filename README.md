# link-of-trust

A tool for using a link as a root of trust.

If you have some html which you want to trust the current version, but not modified versions, you can of course save a copy of the current version, and just use that.
If you want to store that in the form of a link you can using a [data URI](https://en.wikipedia.org/wiki/Data_URI_scheme).

Another approach is store a hash of the current version, and store that alongside a link to the content.
Browsers have [built in support for validating such hashes](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity).

Use this for the content of a `<script>` tag and it into a [data URI](https://en.wikipedia.org/wiki/Data_URI_scheme), and you have a `<script>` loader with an integrity check.
This allows you to store (in some trusted system) a relatively small url which can be used to load and validate a script from an untrusted host before running it.

This scheme is especially useful when dealing with scripts that implement end-to-end encrypted services.
Such a service will have access your encryption key and decrypted content, and is trusted to not disclose those secrets.
When such a system is hosted as a website using traditional approaches, nothing prevents the host from serving different code to a specific targeted user session which when run leaks the key or content to the host.
Even a host which is not malicious could end up doing this if compromised.
Given that vectors for compromise include things beyond the host's control, like legal action to seize their domain, or compromising their CDN, simply trusting such a host is not a good idea.

This tool explores one possible solution, where you don't have to trust the host to server the exact same script every time (which ideally someone has given a security review),
and you instead just trust a specific version of the script, and any change to it will automatically be rejected.

This approach is not all novel, as its basically the same strategy used by many software distribution tools.
Lock files for dependency management containing package hashes are a common example of this.
link-of-trust simply applies this approach to URLs which are commonly used to access software without a mechanism to pin specific versions.

Note that if using this approach, it is important to consider what would happen if resources loaded by the trusted script change.
For example if you validate, via integrity hash, a script, but that script loads another script which it does not similarly validate, that introduces a potential attack vector.

## Testing

This requires having a URL to test with, and it must be served with a `Access-Control-Allow-Origin` setting which allows use from data URIs.

Using file urls does not work as browsers typically block those in data urls, so running `./test-server.py` can be used to host test files in a compatible way.

The tool can then be run with:

`cargo run -- http://127.0.0.1:8000/demo.js`

A more complex demo with chain loaded and integrity checked JavaScript and WebAssembly files:

`cargo run -- http://127.0.0.1:8000/test2.html`

Emits:

> As Data URI: [data:text/html;charset=utf-8,%3c!DOCTYPE%20html%3e%0a%3cscript%20src%3d%22http%3a%2f%2f127.0.0.1%3a8000%2floader.js%22%20integrity%3d%22sha256-%2fMyD%2bkclUXV1MDmUrxYI6kjIxWTVPOSCECCuKD465Ho%3d%22%20crossorigin%3d%22anonymous%22%3e%3c%2fscript%3e%0a%3cscript%20src%3d%22http%3a%2f%2f127.0.0.1%3a8000%2floader_demo.js%22%20integrity%3d%22sha256-bKBA6D%2bYyPZj6p4t3nZEXBHZg3d41XGygedm3JTrZu8%3d%22%20crossorigin%3d%22anonymous%22%3e%3c%2fscript%3e](data:text/html;charset=utf-8,%3c!DOCTYPE%20html%3e%0a%3cscript%20src%3d%22http%3a%2f%2f127.0.0.1%3a8000%2floader.js%22%20integrity%3d%22sha256-%2fMyD%2bkclUXV1MDmUrxYI6kjIxWTVPOSCECCuKD465Ho%3d%22%20crossorigin%3d%22anonymous%22%3e%3c%2fscript%3e%0a%3cscript%20src%3d%22http%3a%2f%2f127.0.0.1%3a8000%2floader_demo.js%22%20integrity%3d%22sha256-bKBA6D%2bYyPZj6p4t3nZEXBHZg3d41XGygedm3JTrZu8%3d%22%20crossorigin%3d%22anonymous%22%3e%3c%2fscript%3e)

That link depends on loading the loader and demos from http://127.0.0.1:8000/, so it won't work if you don't have the server running locally.