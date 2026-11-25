use axum::body::Bytes;
use axum::http::StatusCode;
use futures_util::{SinkExt, StreamExt};
use std::{io, path::Path, time::Duration};
use tokio::{net::UnixStream, time::timeout};
use tokio_util::codec::{Framed, LengthDelimitedCodec};

const HELLO: u8 = 1;
pub const TEXT: u8 = 2;
pub const CLOSE: u8 = 3;
pub const WELCOME: u8 = 6;
pub const STATE: u8 = 7;
const READY: u8 = 4;
const DENIED: u8 = 5;
const MAX_COOKIE: usize = 16 * 1024;
pub const MAX_REPLY: usize = 16 * 1024 * 1024;

pub type Realm = Framed<UnixStream, LengthDelimitedCodec>;

pub fn frame(kind: u8, payload: &[u8]) -> Bytes {
    let mut bytes = Vec::with_capacity(1 + payload.len());
    bytes.push(kind);
    bytes.extend_from_slice(payload);
    Bytes::from(bytes)
}

pub async fn connect(path: &Path, cookie: &[u8]) -> Result<Realm, StatusCode> {
    if cookie.len() > MAX_COOKIE {
        return Err(StatusCode::REQUEST_HEADER_FIELDS_TOO_LARGE);
    }
    timeout(Duration::from_secs(5), admit(path, cookie))
        .await
        .unwrap_or(Err(StatusCode::SERVICE_UNAVAILABLE))
}

async fn admit(path: &Path, cookie: &[u8]) -> Result<Realm, StatusCode> {
    let unavailable = StatusCode::SERVICE_UNAVAILABLE;
    let stream = UnixStream::connect(path).await.map_err(|_| unavailable)?;
    let mut realm = LengthDelimitedCodec::builder()
        .max_frame_length(MAX_REPLY)
        .new_framed(stream);
    realm
        .send(frame(HELLO, cookie))
        .await
        .map_err(|_| unavailable)?;
    let response = realm
        .next()
        .await
        .ok_or(unavailable)?
        .map_err(|_| unavailable)?;
    match response.as_ref() {
        [READY] => Ok(realm),
        [DENIED, high, low] if u16::from_be_bytes([*high, *low]) == 401 => {
            Err(StatusCode::UNAUTHORIZED)
        }
        _ => Err(unavailable),
    }
}

pub fn split_frame(bytes: Bytes) -> io::Result<(u8, Bytes)> {
    let kind = *bytes
        .first()
        .ok_or_else(|| io::Error::other("empty realm frame"))?;
    Ok((kind, bytes.slice(1..)))
}
