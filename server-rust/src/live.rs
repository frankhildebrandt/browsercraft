use crate::{
    App,
    ipc::{self, Realm},
    rooms::{self, Rooms, Scope},
};
use axum::{
    body::Bytes,
    extract::{
        State, WebSocketUpgrade,
        ws::{CloseFrame, Message, Utf8Bytes, WebSocket},
    },
    http::{HeaderMap, StatusCode, Uri, header},
    response::{IntoResponse, Response},
};
use futures_util::{SinkExt, StreamExt};
use std::{io, time::Duration};
use tokio::{
    sync::watch,
    time::{Instant, MissedTickBehavior, interval_at, timeout},
};

pub const MAX_CLIENTS: usize = 64;
const MAX_MESSAGE: usize = 4096;
const MAX_MESSAGES_PER_SECOND: usize = 55;
const HEARTBEAT: Duration = Duration::from_secs(25);
const WRITE_TIMEOUT: Duration = Duration::from_secs(3);

pub async fn upgrade(State(app): State<App>, headers: HeaderMap, ws: WebSocketUpgrade) -> Response {
    if !same_origin(&headers) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let Ok(permit) = app.clients.clone().try_acquire_owned() else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    if *app.shutdown.borrow() {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    }
    let cookie = headers
        .get(header::COOKIE)
        .map_or(&[][..], |value| value.as_bytes());
    let realm = match ipc::connect(&app.game_socket, cookie).await {
        Ok(realm) => realm,
        Err(status) => return status.into_response(),
    };
    ws.read_buffer_size(8 * 1024)
        .write_buffer_size(8 * 1024)
        .max_write_buffer_size(ipc::MAX_REPLY + 16 * 1024)
        .max_message_size(MAX_MESSAGE)
        .max_frame_size(MAX_MESSAGE)
        .on_upgrade(move |web| async move {
            let _permit = permit;
            session(web, realm, &app.rooms, app.shutdown).await;
        })
}

fn same_origin(headers: &HeaderMap) -> bool {
    let origin = headers
        .get(header::ORIGIN)
        .and_then(|header| header.to_str().ok());
    let host = headers
        .get(header::HOST)
        .and_then(|header| header.to_str().ok());
    let (Some(origin), Some(host)) = (origin.and_then(|value| value.parse::<Uri>().ok()), host)
    else {
        return false;
    };
    matches!(origin.scheme_str(), Some("http" | "https"))
        && origin
            .authority()
            .is_some_and(|authority| authority.as_str().eq_ignore_ascii_case(host))
        && origin.path() == "/"
        && origin.query().is_none()
}

async fn session(
    mut web: WebSocket,
    mut realm: Realm,
    rooms: &Rooms,
    mut shutdown: watch::Receiver<bool>,
) {
    let result = relay(&mut web, &mut realm, rooms, &mut shutdown).await;
    drop(realm);
    if let Some(close) = result.unwrap_or(Some(close_frame(1011, "Spielserver unterbrochen"))) {
        let _ = timeout(WRITE_TIMEOUT, web.send(Message::Close(Some(close)))).await;
    }
}

async fn relay(
    web: &mut WebSocket,
    realm: &mut Realm,
    rooms: &Rooms,
    shutdown: &mut watch::Receiver<bool>,
) -> io::Result<Option<CloseFrame>> {
    if *shutdown.borrow() {
        return Ok(Some(close_frame(1012, "Server wird aktualisiert")));
    }
    let mut heartbeat = interval_at(Instant::now() + HEARTBEAT, HEARTBEAT);
    heartbeat.set_missed_tick_behavior(MissedTickBehavior::Delay);
    let mut awaiting_pong = false;
    let mut window = Instant::now();
    let mut received = 0;
    let mut subscription = None;

    loop {
        tokio::select! {
            _ = shutdown.changed() => return Ok(Some(close_frame(1012, "Server wird aktualisiert"))),
            snapshot = rooms::next_state(&mut subscription) => send(web, Message::Text(snapshot)).await?,
            _ = heartbeat.tick() => {
                if awaiting_pong { return Ok(None); }
                awaiting_pong = true;
                send(web, Message::Ping(Bytes::new())).await?;
            }
            message = web.recv() => match message {
                Some(Ok(Message::Text(text))) => {
                    let now = Instant::now();
                    if now.duration_since(window) >= Duration::from_secs(1) {
                        window = now;
                        received = 0;
                    }
                    received += 1;
                    if received > MAX_MESSAGES_PER_SECOND {
                        return Ok(Some(close_frame(1008, "Zu viele oder ungültige Daten")));
                    }
                    timeout(WRITE_TIMEOUT, realm.send(ipc::frame(ipc::TEXT, text.as_bytes()))).await??;
                }
                Some(Ok(Message::Binary(_))) => return Ok(Some(close_frame(1008, "Zu viele oder ungültige Daten"))),
                Some(Ok(Message::Pong(_))) => awaiting_pong = false,
                Some(Ok(Message::Ping(_))) => (),
                Some(Ok(Message::Close(_))) | Some(Err(_)) | None => return Ok(None),
            },
            reply = realm.next() => {
                let bytes = reply.ok_or_else(|| io::Error::other("realm disconnected"))??;
                let (kind, payload) = ipc::split_frame(bytes.freeze())?;
                match kind {
                    ipc::TEXT => send_text(web, payload).await?,
                    ipc::WELCOME => {
                        let (scope, welcome) = Scope::split(payload)?;
                        send_text(web, welcome).await?;
                        subscription = Some(rooms.subscribe(scope));
                    }
                    ipc::STATE => {
                        let (scope, snapshot) = Scope::split(payload)?;
                        if let Some(current) = &subscription && current.scope == scope {
                            current.publish(snapshot)?;
                        }
                    }
                    ipc::CLOSE if payload.len() >= 2 => {
                        let code = u16::from_be_bytes([payload[0], payload[1]]);
                        let reason = Utf8Bytes::try_from(payload.slice(2..)).map_err(io::Error::other)?;
                        return Ok(Some(CloseFrame { code, reason }));
                    }
                    _ => return Err(io::Error::other("invalid realm frame")),
                }
            }
        }
    }
}

async fn send_text(web: &mut WebSocket, payload: Bytes) -> io::Result<()> {
    let text = Utf8Bytes::try_from(payload).map_err(io::Error::other)?;
    send(web, Message::Text(text)).await
}

fn close_frame(code: u16, reason: &'static str) -> CloseFrame {
    CloseFrame {
        code,
        reason: reason.into(),
    }
}

async fn send(web: &mut WebSocket, message: Message) -> io::Result<()> {
    timeout(WRITE_TIMEOUT, web.send(message))
        .await?
        .map_err(io::Error::other)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn checks_the_public_origin_before_opening_ipc() {
        let mut headers = HeaderMap::new();
        headers.insert(header::HOST, "game.example:4180".parse().unwrap());
        assert!(!same_origin(&headers));
        for (origin, accepted) in [
            ("http://game.example:4180", true),
            ("https://GAME.EXAMPLE:4180", true),
            ("http://game.example", false),
            ("ws://game.example:4180", false),
            ("https://game.example:4180/other", false),
            ("https://other.example:4180", false),
        ] {
            headers.insert(header::ORIGIN, origin.parse().unwrap());
            assert_eq!(same_origin(&headers), accepted, "{origin}");
        }
    }
}
