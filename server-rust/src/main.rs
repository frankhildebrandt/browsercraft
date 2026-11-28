mod http;
mod ipc;
mod live;
mod process;
mod rooms;
mod storage;

use axum::{
    Router,
    extract::{Request, State},
    response::Response,
    routing::get,
};
use std::{env, io, path::PathBuf, sync::Arc, time::Duration};
use tokio::{
    net::TcpListener,
    sync::{Semaphore, watch},
    time::timeout,
};

#[derive(Clone)]
struct App {
    game_socket: PathBuf,
    http_socket: PathBuf,
    clients: Arc<Semaphore>,
    rooms: Arc<rooms::Rooms>,
    shutdown: watch::Receiver<bool>,
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> io::Result<()> {
    let host = env::var("HOST").unwrap_or_else(|_| "127.0.0.1".into());
    let port = env::var("PORT")
        .unwrap_or_else(|_| "4180".into())
        .parse::<u16>()
        .map_err(|_| {
            io::Error::new(
                io::ErrorKind::InvalidInput,
                "PORT muss eine gültige Portnummer sein",
            )
        })?;
    let listener = TcpListener::bind((host.as_str(), port)).await?;
    let address = listener.local_addr()?;

    let directory = tempfile::Builder::new().prefix("wuerfelwild-").tempdir()?;
    let (stop, shutdown) = watch::channel(false);
    let state = App {
        game_socket: directory.path().join("game.sock"),
        http_socket: directory.path().join("http.sock"),
        clients: Arc::new(Semaphore::new(live::MAX_CLIENTS)),
        rooms: Arc::default(),
        shutdown,
    };
    let mut realm = process::RealmProcess::start(directory.path())?;
    let shutdown_signal = process::shutdown_signal();
    tokio::pin!(shutdown_signal);
    tokio::select! {
        ready = realm.ready([&state.game_socket, &state.http_socket]) => ready?,
        signal = &mut shutdown_signal => { signal?; return realm.stop().await; }
    }

    let mut shutdown_http = state.shutdown.clone();
    let router = Router::new()
        .route("/live", get(live::upgrade))
        .fallback(request)
        .with_state(state);
    let server = axum::serve(listener, router).with_graceful_shutdown(async move {
        let _ = shutdown_http.wait_for(|stopping| *stopping).await;
    });
    let mut server = tokio::spawn(async move { server.await });
    println!("Browsercraft Rust-Server läuft auf http://{address}/");
    tokio::select! {
        signal = &mut shutdown_signal => {
            let _ = stop.send(true);
            let (realm, _) = tokio::join!(realm.stop(), timeout(Duration::from_secs(4), &mut server));
            signal?;
            realm
        }
        result = &mut server => {
            let _ = stop.send(true);
            realm.stop().await?;
            result.map_err(io::Error::other)?
        }
        status = realm.wait() => {
            let _ = stop.send(true);
            Err(io::Error::other(format!("Node-Spielprozess beendet: {}", status?)))
        }
    }
}

async fn request(State(app): State<App>, request: Request) -> Response {
    http::proxy(&app.http_socket, request).await
}
