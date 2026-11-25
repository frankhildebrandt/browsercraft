use axum::{
    body::Body,
    http::{HeaderMap, HeaderName, HeaderValue, Request, StatusCode, header},
    response::{IntoResponse, Response},
};
use hyper::client::conn::http1;
use hyper_util::rt::TokioIo;
use std::path::Path;
use tokio::net::UnixStream;

pub async fn proxy(path: &Path, request: Request<Body>) -> Response {
    forward(path, request)
        .await
        .unwrap_or_else(|_| StatusCode::BAD_GATEWAY.into_response())
}

async fn forward(
    path: &Path,
    mut request: Request<Body>,
) -> Result<Response, Box<dyn std::error::Error + Send + Sync>> {
    let stream = UnixStream::connect(path).await?;
    let (mut sender, connection) = http1::handshake(TokioIo::new(stream)).await?;
    tokio::spawn(async move {
        let _ = connection.await;
    });

    strip_hop_headers(request.headers_mut());
    request
        .headers_mut()
        .insert(header::CONNECTION, HeaderValue::from_static("close"));
    let upstream = request
        .uri()
        .path_and_query()
        .map(|path| path.as_str())
        .unwrap_or("/");
    *request.uri_mut() = upstream.parse()?;
    let mut response = sender.send_request(request).await?;
    strip_hop_headers(response.headers_mut());
    Ok(response.map(Body::new))
}

fn strip_hop_headers(headers: &mut HeaderMap) {
    for connection in headers
        .get_all(header::CONNECTION)
        .into_iter()
        .cloned()
        .collect::<Vec<_>>()
    {
        if let Ok(tokens) = connection.to_str() {
            for token in tokens.split(',') {
                if let Ok(name) = HeaderName::from_bytes(token.trim().as_bytes()) {
                    headers.remove(name);
                }
            }
        }
    }
    for name in [
        "connection",
        "keep-alive",
        "proxy-authenticate",
        "proxy-authorization",
        "proxy-connection",
        "te",
        "trailer",
        "transfer-encoding",
        "upgrade",
    ] {
        headers.remove(name);
    }
}
