//---------------------[ RUST COMMAND MATCHER ] -----------------------\\

use napi_derive::napi;
use std::collections::HashSet;

#[derive(Clone)]
struct PreparedCommand {
  value: String,
  chars: Vec<char>,
}

fn normalize_commands(commands: Vec<String>) -> Vec<PreparedCommand> {
  let mut seen = HashSet::with_capacity(commands.len());
  let mut prepared = Vec::with_capacity(commands.len());

  for raw in commands {
    let value = raw.trim().to_lowercase();
    if value.is_empty() || !seen.insert(value.clone()) {
      continue;
    }

    prepared.push(PreparedCommand {
      chars: value.chars().collect(),
      value,
    });
  }

  prepared
}

fn levenshtein_bounded(left_raw: &[char], right_raw: &[char], stop_after: usize) -> usize {
  if left_raw == right_raw {
    return 0;
  }

  let (left, right) = if left_raw.len() <= right_raw.len() {
    (left_raw, right_raw)
  } else {
    (right_raw, left_raw)
  };

  if right.len().saturating_sub(left.len()) > stop_after {
    return stop_after.saturating_add(1);
  }

  let mut previous: Vec<usize> = (0..=left.len()).collect();
  let mut current = vec![0usize; left.len() + 1];

  for (i, right_char) in right.iter().enumerate() {
    current[0] = i + 1;
    let mut row_min = current[0];

    for (j, left_char) in left.iter().enumerate() {
      let cost = usize::from(left_char != right_char);
      let value = (previous[j + 1] + 1)
        .min(current[j] + 1)
        .min(previous[j] + cost);
      current[j + 1] = value;
      row_min = row_min.min(value);
    }

    if row_min > stop_after {
      return stop_after.saturating_add(1);
    }

    std::mem::swap(&mut previous, &mut current);
  }

  previous[left.len()]
}

fn closest_prepared(input: &str, commands: &[PreparedCommand]) -> Option<String> {
  let needle = input.trim().to_lowercase();
  if needle.is_empty() {
    return None;
  }

  let needle_chars: Vec<char> = needle.chars().collect();
  let mut best: Option<&PreparedCommand> = None;
  let mut best_distance = usize::MAX;

  for command in commands {
    if command.value == needle {
      continue;
    }

    let length_gap = command.chars.len().abs_diff(needle_chars.len());
    if length_gap >= best_distance {
      continue;
    }

    let stop_after = best_distance.saturating_sub(1);
    let distance = levenshtein_bounded(&needle_chars, &command.chars, stop_after);

    if distance < best_distance {
      best_distance = distance;
      best = Some(command);

      // Exact match is intentionally skipped, so distance 1 is optimal.
      if best_distance == 1 {
        break;
      }
    }
  }

  let candidate = best?;
  let max_allowed = 2usize.max(candidate.chars.len() / 2);
  (best_distance <= max_allowed).then(|| candidate.value.clone())
}

/// Persistent matcher. The command list crosses the Node-API boundary only
/// once, then every typo lookup reuses the Rust-side prepared command index.
#[napi]
pub struct CommandMatcher {
  commands: Vec<PreparedCommand>,
}

#[napi]
impl CommandMatcher {
  #[napi(constructor)]
  pub fn new(commands: Vec<String>) -> Self {
    Self {
      commands: normalize_commands(commands),
    }
  }

  #[napi]
  pub fn closest(&self, input: String) -> Option<String> {
    closest_prepared(&input, &self.commands)
  }

  #[napi(getter)]
  pub fn size(&self) -> u32 {
    self.commands.len().min(u32::MAX as usize) as u32
  }
}

/// Compatibility function for callers that do not keep a persistent matcher.
#[napi]
pub fn closest_command(input: String, commands: Vec<String>) -> Option<String> {
  let prepared = normalize_commands(commands);
  closest_prepared(&input, &prepared)
}
