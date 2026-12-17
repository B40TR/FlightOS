# FlightOS Game SDK Reference (v1)

Include `./flightos-sdk.js` before your game script:
```html
<script src="./flightos-sdk.js"></script>
```
When running inside FlightOS, all calls communicate over a token-authenticated `postMessage` bridge scoped strictly to your installed game ID. When opened directly on desktop for development, the SDK falls back to `localStorage`.

## API

| Method | Returns | Description |
|---|---|---|
| `FlightOS.ready()` | `Promise<{ hosted, sdkVersion, settings, capabilities }>` | Signals the game is initialized and returns host settings (`targetFPS`, `reducedEffects`) and capabilities (`offline`, `touch`, `dpr`). |
| `FlightOS.save(slot, data)` | `Promise<{ ok, slot, savedAt }>` | Saves JSON-serializable `data` to `slot` (e.g. `'auto'`, `'slot1'`). Max 2 MB per slot. |
| `FlightOS.load(slot)` | `Promise<any \| null>` | Loads previously saved data for `slot`, or `null` if empty. |
| `FlightOS.listSaves()` | `Promise<Array<{ slot, savedAt, saveVersion }>>` | Lists all save slots belonging to this game. |
| `FlightOS.deleteSave(slot)` | `Promise<{ ok }>` | Deletes a single save slot. |
| `FlightOS.getSettings()` | `Promise<{ targetFPS, reducedEffects, muted }>` | Returns user global performance/audio preferences. |
| `FlightOS.getCapabilities()` | `Promise<{ offline, touch, dpr }>` | Returns device capability hints. |
| `FlightOS.reportAchievement(id)` | `Promise<{ ok, id }>` | Records an unlocked achievement ID for this game. |
| `FlightOS.exit()` | `Promise<{ ok }>` | Requests FlightOS to cleanly close the game runtime. |
| `FlightOS.onPause(cb)` | `void` | Registers callback invoked when FlightOS pauses or backgrounds the game. Stop loops/audio and trigger an auto-save. |
| `FlightOS.onResume(cb)` | `void` | Registers callback invoked when FlightOS resumes gameplay. |

## Security Rules
- Never pass or rely on a custom `gameId`; the host automatically binds every save to the launched game's verified identity.
- Keep save payloads compact JSON (< 2 MB per slot).
