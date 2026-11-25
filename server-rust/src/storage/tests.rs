use super::*;
use serde_json::json;

const ACCOUNT: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const ISLAND: &str = "ABCDEFG.json";

fn record(key: &str, island_revision: u64, character_revision: u64) -> Vec<u8> {
    serde_json::to_vec(&json!({
        "format": 1, "code": &key[..7], "seed": "test", "generator": 65, "islandRevision": island_revision,
        "deltas": [1, 2, 3], "players": { ACCOUNT: { "revision": character_revision, "inventory": [island_revision] } }
    })).unwrap()
}

fn save(store: &mut Store, key: &str, base: u64, contents: &[u8]) -> io::Result<u64> {
    store.commit(key, base, false, contents.len() as u64, &mut &contents[..])
}

#[test]
fn incomplete_or_stale_commits_leave_the_persisted_state_unchanged() {
    let directory = tempfile::tempdir().unwrap();
    let mut store = Store::open(directory.path().to_owned(), false).unwrap();
    let original = record(ISLAND, 2, 7);
    assert_eq!(save(&mut store, ISLAND, 0, &original).unwrap(), 1);
    assert!(save(&mut store, ISLAND, 0, &record(ISLAND, 3, 8)).is_err());
    assert!(save(&mut store, ISLAND, 1, &record(ISLAND, 1, 8)).is_err());
    assert!(
        store
            .commit(ISLAND, 1, false, 100, &mut &b"{}"[..])
            .is_err()
    );
    assert_eq!(fs::read(directory.path().join(ISLAND)).unwrap(), original);
    assert_eq!(store.character(ACCOUNT).unwrap().unwrap()["revision"], 7);
}

#[test]
fn latest_character_follows_between_islands_after_reopening_the_store() {
    let directory = tempfile::tempdir().unwrap();
    let other = "ZBCDEFG.json";
    {
        let mut store = Store::open(directory.path().to_owned(), false).unwrap();
        save(&mut store, ISLAND, 0, &record(ISLAND, 7, 6)).unwrap();
        save(&mut store, other, 0, &record(other, 1, 9)).unwrap();
        save(&mut store, ISLAND, 1, &record(ISLAND, 8, 7)).unwrap();
    }
    let mut store = Store::open(directory.path().to_owned(), false).unwrap();
    for key in store.keys().unwrap() {
        store.index(&key).unwrap();
    }
    let newest = store.character(ACCOUNT).unwrap().unwrap();
    assert_eq!(newest["revision"], 9);
    assert_eq!(newest["inventory"], json!([1]));
}

#[test]
fn an_older_s3_upload_cannot_promote_a_newer_pending_file() {
    let directory = tempfile::tempdir().unwrap();
    let mut store = Store::open(directory.path().to_owned(), true).unwrap();
    let first = save(&mut store, ISLAND, 0, &record(ISLAND, 1, 1)).unwrap();
    let newest = record(ISLAND, 1, 2);
    save(&mut store, ISLAND, first, &newest).unwrap();
    store.uploaded(ISLAND, first, true).unwrap();
    assert!(!directory.path().join(ISLAND).exists());
    drop(store);
    let mut store = Store::open(directory.path().to_owned(), true).unwrap();
    let [(key, version)] = store.pending()[..] else {
        panic!("missing pending save")
    };
    assert_eq!(key, ISLAND);
    store.uploaded(ISLAND, version, true).unwrap();
    assert_eq!(fs::read(directory.path().join(ISLAND)).unwrap(), newest);
}
