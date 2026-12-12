use axum::{body::Bytes, extract::ws::Utf8Bytes};
use std::{
    collections::HashMap,
    future::pending,
    io,
    sync::{Arc, Mutex, Weak},
};
use tokio::sync::watch;

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
pub struct Scope([u8; 7], u64);

impl Scope {
    pub fn split(bytes: Bytes) -> io::Result<(Self, Bytes)> {
        if bytes.len() < 15 {
            return Err(io::Error::other("missing room state scope"));
        }
        let code = bytes[..7].try_into().unwrap();
        let revision = u64::from_be_bytes(bytes[7..15].try_into().unwrap());
        Ok((Self(code, revision), bytes.slice(15..)))
    }
}

type Sender = watch::Sender<Utf8Bytes>;

#[derive(Default)]
pub struct Rooms(Mutex<HashMap<Scope, Weak<Sender>>>);

pub struct Subscription {
    pub scope: Scope,
    sender: Arc<Sender>,
    receiver: watch::Receiver<Utf8Bytes>,
}

impl Rooms {
    pub fn subscribe(&self, scope: Scope) -> Subscription {
        let mut rooms = self.0.lock().unwrap();
        rooms.retain(|_, channel| channel.strong_count() > 0);
        let sender = rooms
            .get(&scope)
            .and_then(Weak::upgrade)
            .unwrap_or_else(|| {
                let sender = Arc::new(watch::Sender::new(Utf8Bytes::default()));
                rooms.insert(scope, Arc::downgrade(&sender));
                sender
            });
        let receiver = sender.subscribe();
        Subscription {
            scope,
            sender,
            receiver,
        }
    }
}

impl Subscription {
    pub fn publish(&self, snapshot: Bytes) -> io::Result<()> {
        // Validate once, then share the same text allocation across all peers.
        let text = Utf8Bytes::try_from(snapshot).map_err(io::Error::other)?;
        self.sender.send_replace(text);
        Ok(())
    }
}

pub async fn next_state(subscription: &mut Option<Subscription>) -> Utf8Bytes {
    match subscription {
        Some(subscription) => {
            // The subscription holds a sender for as long as the receiver is alive.
            subscription
                .receiver
                .changed()
                .await
                .expect("live room state channel");
            subscription.receiver.borrow_and_update().clone()
        }
        None => pending().await,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn sends_only_the_latest_snapshot_and_isolates_reset_revisions() {
        let rooms = Rooms::default();
        let scope = Scope(*b"ABCDEFG", 1);
        let source = rooms.subscribe(scope);
        let mut reader = Some(rooms.subscribe(scope));
        let replacement = rooms.subscribe(Scope(*b"ABCDEFG", 2));
        source.publish(Bytes::from_static(b"previous")).unwrap();
        source.publish(Bytes::from_static(b"latest")).unwrap();
        assert_eq!(next_state(&mut reader).await, "latest");
        assert!(!replacement.receiver.has_changed().unwrap());
    }

    #[tokio::test]
    async fn shares_validated_text_and_rejects_invalid_snapshots_before_fanout() {
        let rooms = Rooms::default();
        let scope = Scope(*b"ABCDEFG", 1);
        let source = rooms.subscribe(scope);
        let mut first = Some(rooms.subscribe(scope));
        let mut second = Some(rooms.subscribe(scope));
        let bytes = Bytes::from(String::from("Bergsee 🏔"));
        let address = bytes.as_ptr();
        source.publish(bytes).unwrap();
        assert!(source.publish(Bytes::from_static(&[0xff])).is_err());
        for reader in [&mut first, &mut second] {
            let text = next_state(reader).await;
            assert_eq!(text, "Bergsee 🏔");
            assert_eq!(text.as_ptr(), address);
        }
    }
}
