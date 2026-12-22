#!/bin/zsh
# Double-click in Finder. Use the same origin as npm start for browser saves.
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
url=http://127.0.0.1:8000/
is_willow_creek_running() {
  curl -fsS --max-time 2 "$url" 2>/dev/null | grep -q 'Willow Creek · Frenz Society'
}
if is_willow_creek_running; then
  open "$url"
  exit $?
fi
print "Opening Willow Creek at $url"
print "Keep this window open while playing. Press Control-C to stop the local server."
(
  for attempt in {1..35}; do
    if is_willow_creek_running; then
      open "$url"
      exit
    fi
    sleep .25
  done
) &
exec node scripts/dev.mjs --port 8000
