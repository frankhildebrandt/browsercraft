use serde::{
    Deserialize, Serialize,
    de::{DeserializeSeed, IgnoredAny, MapAccess, Visitor},
};
use serde_json::Value;
use std::{
    collections::BTreeMap,
    fmt,
    fs::File,
    io::{self, BufReader},
};

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RoomIndex {
    pub code: String,
    seed: String,
    generator: u64,
    island: Option<String>,
    mode: Option<String>,
    biome: Option<String>,
    location: Option<Value>,
    #[serde(skip_serializing)]
    format: u64,
    #[serde(skip_serializing)]
    island_revision: Option<u64>,
    #[serde(skip_serializing)]
    players: Option<BTreeMap<String, PlayerIndex>>,
}

#[derive(Deserialize)]
struct PlayerIndex {
    revision: Option<u64>,
}

impl RoomIndex {
    pub fn read(file: File, key: &str) -> io::Result<Self> {
        let room: Self = serde_json::from_reader(BufReader::new(file))?;
        if room.format != 1 || key.strip_suffix(".json") != Some(room.code.as_str()) {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "Insel-ID im Spielstand stimmt nicht",
            ));
        }
        Ok(room)
    }

    pub fn is_older_than(&self, previous: &Self) -> bool {
        self.island_revision.unwrap_or(0) < previous.island_revision.unwrap_or(0)
    }

    pub fn player_revision(&self, account: &str) -> Option<u64> {
        self.players
            .as_ref()?
            .get(account)?
            .revision
            .filter(|revision| *revision > 0)
    }
}

pub fn valid_room(value: &str) -> bool {
    value.len() == 7
        && value
            .bytes()
            .all(|byte| b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789".contains(&byte))
}

pub fn valid_account(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

/// Skip terrain and other player records while reading the winning character checkpoint.
pub fn read_character(file: File, account: &str) -> io::Result<Option<Value>> {
    let mut reader = serde_json::Deserializer::from_reader(BufReader::new(file));
    let result = Field("players", Field(account, ReadProgress)).deserialize(&mut reader)?;
    reader.end()?;
    Ok(result.flatten())
}

struct Field<'a, T>(&'a str, T);

impl<'de, T: DeserializeSeed<'de>> DeserializeSeed<'de> for Field<'_, T> {
    type Value = Option<T::Value>;

    fn deserialize<D: serde::Deserializer<'de>>(
        self,
        deserializer: D,
    ) -> Result<Self::Value, D::Error> {
        deserializer.deserialize_map(self)
    }
}

impl<'de, T: DeserializeSeed<'de>> Visitor<'de> for Field<'_, T> {
    type Value = Option<T::Value>;

    fn expecting(&self, output: &mut fmt::Formatter<'_>) -> fmt::Result {
        output.write_str("a saved game object")
    }

    fn visit_map<M: MapAccess<'de>>(self, mut map: M) -> Result<Self::Value, M::Error> {
        let mut seed = Some(self.1);
        let mut result = None;
        while let Some(key) = map.next_key::<String>()? {
            if key == self.0
                && let Some(seed) = seed.take()
            {
                result = Some(map.next_value_seed(seed)?);
            } else {
                map.next_value::<IgnoredAny>()?;
            }
        }
        Ok(result)
    }
}

struct ReadProgress;

impl<'de> DeserializeSeed<'de> for ReadProgress {
    type Value = Value;

    fn deserialize<D: serde::Deserializer<'de>>(self, deserializer: D) -> Result<Value, D::Error> {
        Value::deserialize(deserializer)
    }
}
