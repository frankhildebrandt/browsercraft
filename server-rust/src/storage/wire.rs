use super::{Store, valid_account, valid_key};
use serde::{Deserialize, Serialize};
use std::{
    fs::File,
    io::{self, BufReader, Read, Write},
    os::unix::net::UnixStream,
};

const MAX_HEADER: usize = 4096;

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "camelCase")]
enum Request {
    Keys,
    Pending,
    PendingVersion {
        key: String,
    },
    Rooms,
    Character {
        account: String,
    },
    Has {
        key: String,
    },
    Read {
        key: String,
    },
    Index {
        key: String,
    },
    Write {
        key: String,
        version: u64,
        import: bool,
    },
    Uploaded {
        key: String,
        version: u64,
        success: bool,
    },
}

#[derive(Default, Serialize)]
struct Header {
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    version: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    found: Option<bool>,
}

#[derive(Default)]
enum Body {
    #[default]
    Empty,
    Json(Vec<u8>),
    File(File),
}

pub fn serve(socket: UnixStream, mut store: Store) -> io::Result<()> {
    let mut input = BufReader::with_capacity(16 * 1024, socket.try_clone()?);
    let mut output = socket;
    while let Some((head, length)) = lengths(&mut input)? {
        if head == 0 || head > MAX_HEADER {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "Ungültiger Spielstand-IPC-Header",
            ));
        }
        let mut header = vec![0; head];
        input.read_exact(&mut header)?;
        let mut body = input.by_ref().take(length);
        let request = serde_json::from_slice(&header)?;
        let response = match dispatch(&mut store, request, length, &mut body) {
            Ok(response) => response,
            Err(error) => (
                Header {
                    error: Some(error.to_string()),
                    ..Header::default()
                },
                Body::Empty,
            ),
        };
        io::copy(&mut body, &mut io::sink())?;
        if body.limit() != 0 {
            return Err(io::Error::from(io::ErrorKind::UnexpectedEof));
        }
        respond(&mut output, response.0, response.1)?;
    }
    Ok(())
}

fn lengths(input: &mut impl Read) -> io::Result<Option<(usize, u64)>> {
    let mut size = [0; 8];
    if input.read(&mut size[..1])? == 0 {
        return Ok(None);
    }
    input.read_exact(&mut size[1..])?;
    let head = u32::from_be_bytes(size[..4].try_into().unwrap()) as usize;
    let body = u32::from_be_bytes(size[4..].try_into().unwrap()) as u64;
    Ok(Some((head, body)))
}

fn dispatch(
    store: &mut Store,
    request: Request,
    length: u64,
    body: &mut impl Read,
) -> io::Result<(Header, Body)> {
    use Request::*;
    let key = match &request {
        Has { key }
        | Read { key }
        | Index { key }
        | PendingVersion { key }
        | Write { key, .. }
        | Uploaded { key, .. } => Some(key),
        _ => None,
    };
    if key.is_some_and(|key| !valid_key(key))
        || matches!(&request, Character { account } if !valid_account(account))
    {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "Ungültiger Spielstandschlüssel",
        ));
    }
    if length != 0 && !matches!(request, Write { .. }) {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "Überzählige Spielstanddaten",
        ));
    }

    let mut header = Header::default();
    let body = match request {
        Keys => json(&store.keys()?)?,
        Pending => json(&store.pending())?,
        PendingVersion { key } => json(&store.pending.get(&key).map(|pending| pending.version))?,
        Rooms => json(&store.rooms.values().collect::<Vec<_>>())?,
        Character { account } => json(&store.character(&account)?)?,
        Has { key } => json(&store.current_path(&key).try_exists()?)?,
        Read { key } => {
            let file = store.read(&key)?;
            header.found = Some(file.is_some());
            header.version = Some(store.version(&key));
            file.map(Body::File).unwrap_or_default()
        }
        Index { key } => {
            store.index(&key)?;
            Body::Empty
        }
        Write {
            key,
            version,
            import,
        } => {
            header.version = Some(store.commit(&key, version, import, length, body)?);
            Body::Empty
        }
        Uploaded {
            key,
            version,
            success,
        } => {
            store.uploaded(&key, version, success)?;
            Body::Empty
        }
    };
    Ok((header, body))
}

fn json(value: &impl Serialize) -> io::Result<Body> {
    Ok(Body::Json(serde_json::to_vec(value)?))
}

fn respond(output: &mut impl Write, header: Header, body: Body) -> io::Result<()> {
    let header = serde_json::to_vec(&header)?;
    let size = match &body {
        Body::Empty => 0,
        Body::Json(bytes) => bytes.len() as u64,
        Body::File(file) => file.metadata()?.len(),
    };
    let size = u32::try_from(size).map_err(|_| io::Error::other("Spielstand zu groß für IPC"))?;
    output.write_all(&(header.len() as u32).to_be_bytes())?;
    output.write_all(&size.to_be_bytes())?;
    output.write_all(&header)?;
    match body {
        Body::Empty => (),
        Body::Json(bytes) => output.write_all(&bytes)?,
        Body::File(file) => {
            if io::copy(&mut file.take(u64::from(size)), output)? != u64::from(size) {
                return Err(io::Error::from(io::ErrorKind::UnexpectedEof));
            }
        }
    }
    Ok(())
}
