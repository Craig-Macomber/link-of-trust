use std::env;

use base64::Engine;
use bytes::Bytes;
use sha2::Digest;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    println!("link-of-trust link generator. Provide URL as first argument");
    let args: Vec<String> = env::args().collect();
    assert_eq!(args.len(), 2);
    let url = &args[1];
    println!("Processing: \"{url}\"");


    let response = reqwest::get(url).await?;
    println!("{response:#?}");
    let bytes = response.bytes().await?;

    println!("\nAs Data URI: {}\n\n", data_url(str::from_utf8(&bytes)?));

    println!("\nAs Data URI Base64: {}\n\n", data_url_base64(&bytes));
    

    let hash = sha2::Sha256::digest(bytes);
    let base_64_hash = base64::prelude::BASE64_STANDARD.encode(hash);

    // We require the crossorigin attribute since the origin of the data URL will never match the target URL.
    // This also means the host must serve the content with `Access-Control-Allow-Origin`.
    // See https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity#subresource_integrity_and_cors
    let page = format!("<!DOCTYPE html><script src=\"{url}\" integrity=\"sha256-{base_64_hash}\" crossorigin=\"anonymous\"></script>");
    println!("Wrapped HTML: {}", page);
    println!("Wrapped as Data URI: {}", data_url_base64(&Bytes::from(page)));

    Ok(())
}

fn data_url(content: impl AsRef<str>) -> String {
    let uri_component = uri_encode::encode_uri_component(content);
    format!("data:text/html;charset=utf-8,{uri_component}")
}

fn data_url_base64(content: &Bytes) -> String {
    let uri_component = base64::prelude::BASE64_STANDARD.encode(content);
    format!("data:text/html;base64,{uri_component}")
}