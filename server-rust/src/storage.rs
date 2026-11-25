mod index;
#[cfg(test)]
mod tests;
mod wire;

use self::index::{RoomIndex, valid_account, valid_room};
use serde_json::Value;
use std::{
    collections::BTreeMap,
    fs::{self, DirBuilder, File},
    io::{self, Read},
    os::unix::{fs::DirBuilderExt, net::UnixStream},
    path::{Path, PathBuf},
    thread,
};

#[derive(Clone, Copy)]
struct Pending {
    version: u64,
    order: u64,
}

struct Store {
    root: PathBuf,
    pending_root: PathBuf,
    staged: bool,
    clock: u64,
    pending: BTreeMap<String, Pending>,
    versions: BTreeMap<String, u64>,
    rooms: BTreeMap<String, RoomIndex>,
}

pub fn start(stream: UnixStream, root: PathBuf, s3: bool) -> io::Result<()> {
    let store = Store::open(root, s3)?;
    thread::Builder::new()
        .name("save-store".into())
        .spawn(move || {
            if let Err(error) = wire::serve(stream, store) {
                eprintln!("Spielstand-IPC beendet: {error}");
            }
        })?;
    Ok(())
}

impl Store {
    fn open(root: PathBuf, s3: bool) -> io::Result<Self> {
        create_directory(&root)?;
        let pending_root = root.join(".s3-pending");
        let staged = s3 || pending_root.try_exists()?;
        let mut store = Self {
            root,
            pending_root,
            staged,
            clock: 0,
            pending: BTreeMap::new(),
            versions: BTreeMap::new(),
            rooms: BTreeMap::new(),
        };
        if staged {
            create_directory(&store.pending_root)?;
            for key in file_keys(&store.pending_root)? {
                store.stage(key, 0);
            }
        }
        Ok(store)
    }

    fn stage(&mut self, key: String, version: u64) {
        self.clock += 1;
        self.pending.insert(
            key,
            Pending {
                version,
                order: self.clock,
            },
        );
    }

    fn keys(&self) -> io::Result<Vec<String>> {
        let mut keys = file_keys(&self.root)?;
        keys.extend(self.pending.keys().cloned());
        keys.sort_unstable();
        keys.dedup();
        Ok(keys)
    }

    fn pending(&self) -> Vec<(&str, u64)> {
        let mut entries: Vec<_> = self.pending.iter().collect();
        entries.sort_unstable_by_key(|(_, pending)| pending.order);
        entries
            .into_iter()
            .map(|(key, pending)| (key.as_str(), pending.version))
            .collect()
    }

    fn current_path(&self, key: &str) -> PathBuf {
        if self.pending.contains_key(key) {
            &self.pending_root
        } else {
            &self.root
        }
        .join(key)
    }

    fn read(&self, key: &str) -> io::Result<Option<File>> {
        optional_file(&self.current_path(key))
    }

    fn version(&self, key: &str) -> u64 {
        self.versions.get(key).copied().unwrap_or(0)
    }

    fn commit(
        &mut self,
        key: &str,
        base: u64,
        import: bool,
        length: u64,
        body: &mut impl Read,
    ) -> io::Result<u64> {
        let current = self.version(key);
        if current != base || (import && self.current_path(key).try_exists()?) {
            return Err(io::Error::other("Spielstand wurde seit dem Lesen geändert"));
        }
        let staged = self.staged && !import;
        let destination = if staged {
            &self.pending_root
        } else {
            &self.root
        }
        .join(key);
        let directory = destination.parent().expect("validated save key");
        create_directory(directory)?;
        let mut temporary = tempfile::NamedTempFile::new_in(directory)?;
        if io::copy(body, &mut temporary)? != length {
            return Err(io::Error::new(
                io::ErrorKind::UnexpectedEof,
                "Unvollständiger Spielstand",
            ));
        }
        let metadata = if import || key.contains('/') {
            None
        } else {
            let next = RoomIndex::read(temporary.reopen()?, key)?;
            if self
                .rooms
                .get(key)
                .is_some_and(|previous| next.is_older_than(previous))
            {
                return Err(io::Error::other("Veraltete Inselrevision"));
            }
            Some(next)
        };
        temporary.as_file().sync_all()?;
        temporary.persist(&destination)?;
        let version = current + 1;
        self.versions.insert(key.to_owned(), version);
        if let Some(metadata) = metadata {
            self.rooms.insert(key.to_owned(), metadata);
        }
        if staged {
            self.stage(key.to_owned(), version);
        }
        Ok(version)
    }

    fn index(&mut self, key: &str) -> io::Result<()> {
        if !key.contains('/')
            && let Some(file) = self.read(key)?
        {
            self.rooms
                .insert(key.to_owned(), RoomIndex::read(file, key)?);
        }
        Ok(())
    }

    fn character(&self, account: &str) -> io::Result<Option<Value>> {
        let newest = self
            .rooms
            .iter()
            .filter_map(|(key, room)| {
                room.player_revision(account)
                    .map(|revision| (key, revision))
            })
            .max_by(|(key_a, revision_a), (key_b, revision_b)| {
                revision_a.cmp(revision_b).then_with(|| key_b.cmp(key_a))
            });
        match newest {
            Some((key, _)) => self
                .read(key)?
                .map(|file| index::read_character(file, account))
                .transpose()
                .map(Option::flatten),
            None => Ok(None),
        }
    }

    fn uploaded(&mut self, key: &str, version: u64, success: bool) -> io::Result<()> {
        if self
            .pending
            .get(key)
            .is_none_or(|pending| pending.version != version)
        {
            return Ok(());
        }
        if success {
            let destination = self.root.join(key);
            create_directory(destination.parent().expect("validated save key"))?;
            fs::rename(self.pending_root.join(key), destination)?;
            self.pending.remove(key);
        } else {
            self.stage(key.to_owned(), version);
        }
        Ok(())
    }
}

fn optional_file(path: &Path) -> io::Result<Option<File>> {
    match File::open(path) {
        Ok(file) => Ok(Some(file)),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error),
    }
}

fn valid_key(key: &str) -> bool {
    let Some(stem) = key.strip_suffix(".json") else {
        return false;
    };
    match stem.split_once('/') {
        None => valid_room(stem),
        Some(("profiles" | "achievements", account)) => valid_account(account),
        _ => false,
    }
}

fn create_directory(path: &Path) -> io::Result<()> {
    DirBuilder::new().recursive(true).mode(0o700).create(path)
}

fn file_keys(root: &Path) -> io::Result<Vec<String>> {
    let mut keys = Vec::new();
    for scope in ["", "profiles", "achievements"] {
        let entries = match fs::read_dir(root.join(scope)) {
            Ok(entries) => entries,
            Err(error) if error.kind() == io::ErrorKind::NotFound && !scope.is_empty() => continue,
            Err(error) => return Err(error),
        };
        for entry in entries {
            let entry = entry?;
            if let Ok(name) = entry.file_name().into_string() {
                let key = if scope.is_empty() {
                    name
                } else {
                    format!("{scope}/{name}")
                };
                if valid_key(&key) && entry.file_type()?.is_file() {
                    keys.push(key);
                }
            }
        }
    }
    Ok(keys)
}
