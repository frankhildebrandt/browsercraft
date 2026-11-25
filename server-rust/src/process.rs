use std::{
    env, io,
    os::unix::{io::AsRawFd, net::UnixStream},
    path::Path,
    process::{ExitStatus, Stdio},
    time::Duration,
};
use tokio::{
    process::{Child, ChildStdin, Command},
    signal::unix::{SignalKind, signal},
    time::{sleep, timeout},
};

pub struct RealmProcess {
    child: Child,
    lifetime: Option<ChildStdin>,
}

impl RealmProcess {
    pub fn start(directory: &Path) -> io::Result<Self> {
        let node = env::var_os("WUERFELWILD_NODE").unwrap_or_else(|| "node".into());
        let data = env::var_os("WUERFELWILD_DATA").unwrap_or_else(|| ".multiplayer".into());
        let s3 = env::var("WUERFELWILD_S3_BUCKET").is_ok_and(|bucket| !bucket.trim().is_empty());
        let (storage, socket) = UnixStream::pair()?;
        let fd = socket.as_raw_fd();
        let mut command = Command::new(node);
        command
            .arg("dist-server/index.js")
            .env("WUERFELWILD_REALM_IPC", directory)
            .env("WUERFELWILD_STORE_FD", fd.to_string())
            .stdin(Stdio::piped())
            .kill_on_drop(true);
        // The child inherits just this end of the private, blocking storage channel.
        unsafe {
            command.pre_exec(move || {
                if libc::fcntl(fd, libc::F_SETFD, 0) == -1 {
                    return Err(io::Error::last_os_error());
                }
                Ok(())
            });
        }
        let mut child = command.spawn()?;
        drop(socket);
        crate::storage::start(storage, data.into(), s3)?;
        // Keep the pipe open separately because Child::wait closes its own stdin.
        let lifetime = child.stdin.take();
        Ok(Self { child, lifetime })
    }

    pub async fn ready(&mut self, sockets: [&Path; 2]) -> io::Result<()> {
        let ready = async {
            while !sockets.iter().all(|path| path.exists()) {
                sleep(Duration::from_millis(25)).await;
            }
        };
        tokio::select! {
            status = self.wait() => Err(io::Error::other(format!("Node-Spielprozess konnte nicht starten: {}", status?))),
            _ = ready => Ok(()),
        }
    }

    pub async fn wait(&mut self) -> io::Result<ExitStatus> {
        self.child.wait().await
    }

    pub async fn stop(&mut self) -> io::Result<()> {
        drop(self.lifetime.take());
        match timeout(Duration::from_secs(9), self.wait()).await {
            Ok(status) => {
                let status = status?;
                if status.success() {
                    Ok(())
                } else {
                    Err(io::Error::other(format!(
                        "Node-Spielprozess wurde beendet: {status}"
                    )))
                }
            }
            Err(_) => {
                self.child.kill().await?;
                Err(io::Error::new(
                    io::ErrorKind::TimedOut,
                    "Node-Spielprozess konnte nicht rechtzeitig speichern und beenden",
                ))
            }
        }
    }
}

pub async fn shutdown_signal() -> io::Result<()> {
    let mut terminate = signal(SignalKind::terminate())?;
    let mut interrupt = signal(SignalKind::interrupt())?;
    tokio::select! {
        _ = terminate.recv() => Ok(()),
        _ = interrupt.recv() => Ok(()),
    }
}
