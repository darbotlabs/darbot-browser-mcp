# Tool catalog

This reference is generated from the native v2.1.4 MCP registry. Accessibility-reference and coordinate-based visual tools are always available together; there is no mode switch.

## Counts

- Accessibility-reference and management tools: **59**.
- Coordinate-based visual tools: **5 core tools**.
- Total unique names: **64 tools**.

## Registered tools

| Tool | Type | Interaction contract | Purpose |
| --- | --- | --- | --- |
| `browser_close` | `readOnly` | Accessibility/reference or management | Autonomously close the browser session and terminate all operations |
| `browser_resize` | `readOnly` | Accessibility/reference or management | Autonomously resize the browser window to specific dimensions for optimal viewing |
| `browser_console_messages` | `readOnly` | Accessibility/reference or management | Autonomously retrieve all browser console messages for debugging and analysis |
| `browser_handle_dialog` | `destructive` | Accessibility/reference or management | Autonomously handle browser dialog boxes (alerts, confirmations, prompts) |
| `browser_evaluate` | `destructive` | Accessibility/reference or management | Execute JavaScript code in the active page context and return the JSON-serialized result. Useful for reading DOM state, querying values, or running custom scripts. Marked destructive because the expression can mutate page state. |
| `browser_file_upload` | `destructive` | Accessibility/reference or management | Autonomously upload one or multiple files when a file chooser dialog appears |
| `browser_install` | `destructive` | Accessibility/reference or management | Autonomously install the required browser engine specified in configuration. Use this to resolve browser installation errors. |
| `browser_press_key` | `destructive` | Accessibility/reference or management | Autonomously press keys on the keyboard to interact with the web page |
| `browser_navigate` | `destructive` | Accessibility/reference or management | Autonomously navigate the browser to any URL. Use this command to launch and direct the browser to websites. |
| `browser_navigate_back` | `readOnly` | Accessibility/reference or management | Autonomously navigate back to the previous page in browser history |
| `browser_navigate_forward` | `readOnly` | Accessibility/reference or management | Autonomously navigate forward to the next page in browser history |
| `browser_network_requests` | `readOnly` | Accessibility/reference or management | Autonomously capture and analyze all network requests made since page load for debugging |
| `browser_pdf_save` | `readOnly` | Accessibility/reference or management | Autonomously save the current web page as a PDF document for archival or sharing |
| `browser_manage_session_states` | `destructive` | Accessibility/reference or management | Save, restore, list, or delete named Darbot session-state snapshots. These operations manage detached browser state, not real Edge profiles. |
| `browser_export_session_state` | `readOnly` | Accessibility/reference or management | Export a saved Darbot session state and its Playwright storage state as one portable JSON bundle in the configured output directory. The bundle can contain authentication cookies and must be protected as sensitive data. |
| `browser_import_session_state` | `destructive` | Accessibility/reference or management | Import a portable Darbot session-state bundle from a filename inside the configured output directory. Arbitrary filesystem paths are rejected. |
| `browser_import_workspace_metadata` | `destructive` | Accessibility/reference or management | Import folder and configuration metadata from a JSON or VS Code `.code-workspace` file in the configured output directory. The import is scoped to the current MCP session; settings, tasks, and extensions are not executed or applied. |
| `browser_discover_profiles` | `readOnly` | Accessibility/reference or management | List real Microsoft Edge browser profiles installed on this machine, showing each profile's folder path, display name, and associated email address. Use the folder name with --edge-profile and the data directory with --user-data-dir when starting the MCP server. These are actual Edge browser profiles, not session state snapshots. |
| `browser_take_screenshot` | `readOnly` | Accessibility/reference or management | Autonomously take visual screenshots of the current page or specific elements. Use browser_snapshot for structured page data instead of visual screenshots. |
| `browser_snapshot` | `readOnly` | Accessibility/reference or management | Autonomously capture a detailed accessibility snapshot of the current page for analysis. This provides structured page content better than a screenshot. |
| `browser_click` | `destructive` | Accessibility/reference or management | Autonomously perform click interactions on web page elements |
| `browser_drag` | `destructive` | Accessibility/reference or management | Autonomously perform drag and drop operations between web page elements |
| `browser_hover` | `readOnly` | Accessibility/reference or management | Autonomously hover over specific elements on the web page |
| `browser_type` | `destructive` | Accessibility/reference or management | Autonomously type text into editable elements on the web page |
| `browser_select_option` | `destructive` | Accessibility/reference or management | Autonomously select options in dropdown menus on the web page |
| `browser_tab_list` | `readOnly` | Accessibility/reference or management | Autonomously list all open browser tabs and their current status |
| `browser_tab_new` | `readOnly` | Accessibility/reference or management | Autonomously open a new browser tab, optionally navigating to a specified URL |
| `browser_tab_select` | `readOnly` | Accessibility/reference or management | Autonomously select and switch to a specific browser tab by index |
| `browser_tab_close` | `destructive` | Accessibility/reference or management | Autonomously close a browser tab by index, or close the current tab if no index specified |
| `browser_generate_playwright_test` | `readOnly` | Accessibility/reference or management | Autonomously generate Playwright test code for browser automation scenarios and user workflows |
| `browser_wait_for` | `readOnly` | Accessibility/reference or management | Autonomously wait for specific conditions: text appearance, text disappearance, or time duration |
| `browser_execute_intent` | `destructive` | Accessibility/reference or management | Execute browser automation using natural language descriptions with intelligent fallback strategies |
| `browser_execute_workflow` | `destructive` | Accessibility/reference or management | Execute predefined workflows for common automation patterns like GitHub issue management |
| `browser_analyze_context` | `readOnly` | Accessibility/reference or management | Analyze current page context and suggest intelligent next actions based on user patterns |
| `browser_start_autonomous_crawl` | `destructive` | Accessibility/reference or management | Start a real autonomous crawl or query, cancel, or finalize it by session ID. Sessions are scoped to the current MCP connection. |
| `browser_configure_memory` | `destructive` | Accessibility/reference or management | Persist autonomous crawl memory configuration for this MCP connection. |
| `browser_scroll` | `readOnly` | Accessibility/reference or management | Autonomously scroll the page using mouse wheel. Positive deltaY scrolls down, negative scrolls up. Positive deltaX scrolls right, negative scrolls left. |
| `browser_scroll_to_element` | `readOnly` | Accessibility/reference or management | Autonomously scroll an element into view. Useful for revealing elements before interacting with them. |
| `browser_clock_install` | `destructive` | Accessibility/reference or management | Autonomously install fake clock to control time in the browser. Useful for testing time-dependent behavior like animations, timeouts, and scheduled tasks. |
| `browser_clock_fast_forward` | `destructive` | Accessibility/reference or management | Autonomously advance the fake clock time by a specified duration. Timers and animations will fire as if that time had passed. |
| `browser_clock_pause` | `destructive` | Accessibility/reference or management | Autonomously pause the clock at a specific time. Time will stop until resumed. |
| `browser_clock_resume` | `destructive` | Accessibility/reference or management | Autonomously resume the paused clock. Time will continue flowing from where it was paused. |
| `browser_clock_set_fixed_time` | `destructive` | Accessibility/reference or management | Autonomously set a fixed time that will be returned by Date.now() and new Date(). Time will not advance automatically. |
| `browser_emulate_media` | `readOnly` | Accessibility/reference or management | Autonomously emulate media features like color scheme, reduced motion, contrast preference, and media type for accessibility and responsive testing. |
| `browser_emulate_geolocation` | `destructive` | Accessibility/reference or management | Autonomously emulate a geographic location for location-based testing. |
| `browser_emulate_timezone` | `destructive` | Accessibility/reference or management | Autonomously change the browser timezone for testing time-sensitive features. |
| `browser_console_filtered` | `readOnly` | Accessibility/reference or management | Retrieve console messages from the current page, filtered by type (log, error, warning, info, debug) and capped at a maximum count. Returns the most recent messages first. |
| `browser_performance_metrics` | `readOnly` | Accessibility/reference or management | Retrieve performance metrics for the current page including load timings, DOM content loaded, network latency, and navigation type. |
| `browser_save_storage_state` | `readOnly` | Accessibility/reference or management | Save the active browser context's storage state (cookies, localStorage, and optionally IndexedDB) to a JSON file for later reuse. |
| `browser_get_cookies` | `readOnly` | Accessibility/reference or management | Retrieve browser cookies for the active context, optionally filtered to a set of URLs. |
| `browser_set_cookie` | `destructive` | Accessibility/reference or management | Add a single cookie to the active browser context. Either `url`, or both `domain` and `path`, must be provided. |
| `browser_clear_cookies` | `destructive` | Accessibility/reference or management | Clear browser cookies in the active context, optionally filtered by name, domain, or path. With no filters, clears all cookies. |
| `browser_get_local_storage` | `readOnly` | Accessibility/reference or management | Retrieve all localStorage entries for the current page. Values longer than 100 chars are truncated in the human-readable output. |
| `browser_set_local_storage` | `destructive` | Accessibility/reference or management | Set a localStorage entry on the current page. Overwrites any existing value for the key. |
| `browser_workflow_manage` | `destructive` | Accessibility/reference or management | List or register workflow templates, and list or cancel active workflow executions. |
| `browser_memory_manage` | `destructive` | Accessibility/reference or management | List states stored by autonomous crawl memory or clear validated crawl-state files. |
| `browser_discover_edge_workspaces` | `readOnly` | Accessibility/reference or management | Copy and list Edge workspace metadata without opening Edge or mutating browser sync storage. |
| `browser_import_edge_workspace` | `readOnly` | Accessibility/reference or management | Read one exported Edge workspace into detached metadata. The source and Edge sync storage are never modified. |
| `browser_open_edge_workspace` | `destructive` | Accessibility/reference or management | Open HTTP(S) tabs from copied Edge workspace metadata. This operation does not read or mutate Edge sync storage. |
| `browser_screen_capture` | `readOnly` | Coordinate-based visual | Capture a screenshot of the current viewport using the native coordinate-based visual tool. |
| `browser_screen_move_mouse` | `readOnly` | Coordinate-based visual | Move the mouse to viewport coordinates without using an accessibility reference. |
| `browser_screen_click` | `destructive` | Coordinate-based visual | Click the left mouse button at viewport coordinates instead of an accessibility reference. |
| `browser_screen_drag` | `destructive` | Coordinate-based visual | Drag with the left mouse button between viewport coordinates instead of accessibility references. |
| `browser_screen_type` | `destructive` | Coordinate-based visual | Type text through the keyboard into the currently focused visual target. Use browser_type for an accessibility reference. |

## Input schemas

Each schema below is generated from the same Zod declaration exposed by `tools/list`.

### `browser_close`

**Autonomous browser closure** — Autonomously close the browser session and terminate all operations

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_resize`

**Autonomous window resizing** — Autonomously resize the browser window to specific dimensions for optimal viewing

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "width": {
      "type": "integer",
      "exclusiveMinimum": 0,
      "maximum": 9007199254740991,
      "description": "Width of the browser window"
    },
    "height": {
      "type": "integer",
      "exclusiveMinimum": 0,
      "maximum": 9007199254740991,
      "description": "Height of the browser window"
    }
  },
  "required": [
    "width",
    "height"
  ],
  "additionalProperties": false
}
```

### `browser_console_messages`

**Autonomous console monitoring** — Autonomously retrieve all browser console messages for debugging and analysis

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_handle_dialog`

**Autonomous dialog handling** — Autonomously handle browser dialog boxes (alerts, confirmations, prompts)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "accept": {
      "type": "boolean",
      "description": "Whether to accept the dialog."
    },
    "promptText": {
      "description": "The text of the prompt in case of a prompt dialog.",
      "type": "string"
    }
  },
  "required": [
    "accept"
  ],
  "additionalProperties": false
}
```

### `browser_evaluate`

**Execute JavaScript** — Execute JavaScript code in the active page context and return the JSON-serialized result. Useful for reading DOM state, querying values, or running custom scripts. Marked destructive because the expression can mutate page state.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "expression": {
      "type": "string",
      "minLength": 1,
      "description": "JavaScript expression (or async function body) evaluated in the page context via `page.evaluate`. Has access to `window`, `document`, and other DOM globals — but no Node.js APIs."
    }
  },
  "required": [
    "expression"
  ],
  "additionalProperties": false
}
```

### `browser_file_upload`

**Autonomous file upload** — Autonomously upload one or multiple files when a file chooser dialog appears

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "paths": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "The absolute paths to the files to upload. Can be a single file or multiple files."
    }
  },
  "required": [
    "paths"
  ],
  "additionalProperties": false
}
```

### `browser_install`

**Autonomous browser installation** — Autonomously install the required browser engine specified in configuration. Use this to resolve browser installation errors.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_press_key`

**Autonomous keyboard input** — Autonomously press keys on the keyboard to interact with the web page

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "key": {
      "type": "string",
      "description": "Name of the key to press or a character to generate, such as `ArrowLeft` or `a`"
    }
  },
  "required": [
    "key"
  ],
  "additionalProperties": false
}
```

### `browser_navigate`

**Navigate to a URL** — Autonomously navigate the browser to any URL. Use this command to launch and direct the browser to websites.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "url": {
      "type": "string",
      "description": "The URL to navigate to"
    }
  },
  "required": [
    "url"
  ],
  "additionalProperties": false
}
```

### `browser_navigate_back`

**Go back** — Autonomously navigate back to the previous page in browser history

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_navigate_forward`

**Go forward** — Autonomously navigate forward to the next page in browser history

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_network_requests`

**Autonomous network monitoring** — Autonomously capture and analyze all network requests made since page load for debugging

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_pdf_save`

**Autonomous PDF generation** — Autonomously save the current web page as a PDF document for archival or sharing

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "filename": {
      "description": "File name to save the pdf to. Defaults to `page-{timestamp}.pdf` if not specified.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_manage_session_states`

**Manage saved session states** — Save, restore, list, or delete named Darbot session-state snapshots. These operations manage detached browser state, not real Edge profiles.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "operation": {
          "type": "string",
          "const": "save"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 200
        },
        "description": {
          "type": "string"
        }
      },
      "required": [
        "operation",
        "name"
      ],
      "additionalProperties": false
    },
    {
      "type": "object",
      "properties": {
        "operation": {
          "type": "string",
          "const": "restore"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 200
        }
      },
      "required": [
        "operation",
        "name"
      ],
      "additionalProperties": false
    },
    {
      "type": "object",
      "properties": {
        "operation": {
          "type": "string",
          "const": "list"
        }
      },
      "required": [
        "operation"
      ],
      "additionalProperties": false
    },
    {
      "type": "object",
      "properties": {
        "operation": {
          "type": "string",
          "const": "delete"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 200
        }
      },
      "required": [
        "operation",
        "name"
      ],
      "additionalProperties": false
    }
  ]
}
```

### `browser_export_session_state`

**Export session state bundle** — Export a saved Darbot session state and its Playwright storage state as one portable JSON bundle in the configured output directory. The bundle can contain authentication cookies and must be protected as sensitive data.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "minLength": 1,
      "maxLength": 200,
      "description": "Name of the saved session state to export."
    },
    "filename": {
      "description": "Output filename inside the configured output directory. Defaults to `<name>.darbot-session-state.json`.",
      "type": "string",
      "minLength": 1,
      "maxLength": 255,
      "pattern": "^[A-Za-z0-9._-]+$"
    },
    "overwrite": {
      "default": false,
      "description": "Replace an existing output bundle with the same filename. Defaults to false.",
      "type": "boolean"
    }
  },
  "required": [
    "name",
    "overwrite"
  ],
  "additionalProperties": false
}
```

### `browser_import_session_state`

**Import session state bundle** — Import a portable Darbot session-state bundle from a filename inside the configured output directory. Arbitrary filesystem paths are rejected.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "filename": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255,
      "pattern": "^[A-Za-z0-9._-]+$",
      "description": "Portable session-state bundle filename inside the configured output directory. Paths and directory traversal are not accepted."
    },
    "name": {
      "description": "Optional destination name. Defaults to the name stored in the bundle.",
      "type": "string",
      "minLength": 1,
      "maxLength": 200
    },
    "overwrite": {
      "default": false,
      "description": "Replace an existing saved session state with the same destination name. Defaults to false.",
      "type": "boolean"
    }
  },
  "required": [
    "filename",
    "overwrite"
  ],
  "additionalProperties": false
}
```

### `browser_import_workspace_metadata`

**Import workspace metadata** — Import folder and configuration metadata from a JSON or VS Code `.code-workspace` file in the configured output directory. The import is scoped to the current MCP session; settings, tasks, and extensions are not executed or applied.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "filename": {
      "type": "string",
      "minLength": 1,
      "maxLength": 255,
      "pattern": "^[A-Za-z0-9._-]+$",
      "description": "JSON or `.code-workspace` filename inside the configured output directory. Paths and directory traversal are not accepted."
    },
    "name": {
      "description": "Optional display name. Defaults to the workspace filename without its extension.",
      "type": "string",
      "minLength": 1,
      "maxLength": 200
    }
  },
  "required": [
    "filename"
  ],
  "additionalProperties": false
}
```

### `browser_discover_profiles`

**Discover Edge browser profiles** — List real Microsoft Edge browser profiles installed on this machine, showing each profile's folder path, display name, and associated email address. Use the folder name with --edge-profile and the data directory with --user-data-dir when starting the MCP server. These are actual Edge browser profiles, not session state snapshots.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "userDataDir": {
      "description": "Optional path to a Microsoft Edge `User Data` directory. Defaults to the standard platform location (LOCALAPPDATA on Windows, ~/Library/Application Support on macOS, ~/.config on Linux).",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_take_screenshot`

**Autonomous screenshot capture** — Autonomously take visual screenshots of the current page or specific elements. Use browser_snapshot for structured page data instead of visual screenshots.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "raw": {
      "description": "Whether to return without compression (in PNG format). Default is false, which returns a JPEG image.",
      "type": "boolean"
    },
    "filename": {
      "description": "File name to save the screenshot to. Defaults to `page-{timestamp}.{png|jpeg}` if not specified.",
      "type": "string"
    },
    "element": {
      "description": "Human-readable element description used to obtain permission to screenshot the element. If not provided, the screenshot will be taken of viewport. If element is provided, ref must be provided too.",
      "type": "string"
    },
    "ref": {
      "description": "Exact target element reference from the page snapshot. If not provided, the screenshot will be taken of viewport. If ref is provided, element must be provided too.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_snapshot`

**Autonomous page snapshot** — Autonomously capture a detailed accessibility snapshot of the current page for analysis. This provides structured page content better than a screenshot.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_click`

**Autonomous click** — Autonomously perform click interactions on web page elements

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "ref": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    },
    "doubleClick": {
      "description": "Whether to perform a double click instead of a single click",
      "type": "boolean"
    }
  },
  "required": [
    "element",
    "ref"
  ],
  "additionalProperties": false
}
```

### `browser_drag`

**Autonomous drag & drop** — Autonomously perform drag and drop operations between web page elements

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "startElement": {
      "type": "string",
      "description": "Human-readable source element description used to obtain the permission to interact with the element"
    },
    "startRef": {
      "type": "string",
      "description": "Exact source element reference from the page snapshot"
    },
    "endElement": {
      "type": "string",
      "description": "Human-readable target element description used to obtain the permission to interact with the element"
    },
    "endRef": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    }
  },
  "required": [
    "startElement",
    "startRef",
    "endElement",
    "endRef"
  ],
  "additionalProperties": false
}
```

### `browser_hover`

**Autonomous hover** — Autonomously hover over specific elements on the web page

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "ref": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    }
  },
  "required": [
    "element",
    "ref"
  ],
  "additionalProperties": false
}
```

### `browser_type`

**Autonomous text input** — Autonomously type text into editable elements on the web page

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "ref": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    },
    "text": {
      "type": "string",
      "description": "Text to type into the element"
    },
    "submit": {
      "description": "Whether to submit entered text (press Enter after)",
      "type": "boolean"
    },
    "slowly": {
      "description": "Whether to type one character at a time. Useful for triggering key handlers in the page. By default entire text is filled in at once.",
      "type": "boolean"
    }
  },
  "required": [
    "element",
    "ref",
    "text"
  ],
  "additionalProperties": false
}
```

### `browser_select_option`

**Autonomous dropdown selection** — Autonomously select options in dropdown menus on the web page

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "ref": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    },
    "values": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Array of values to select in the dropdown. This can be a single value or multiple values."
    }
  },
  "required": [
    "element",
    "ref",
    "values"
  ],
  "additionalProperties": false
}
```

### `browser_tab_list`

**Autonomous tab listing** — Autonomously list all open browser tabs and their current status

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_tab_new`

**Autonomous new tab creation** — Autonomously open a new browser tab, optionally navigating to a specified URL

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "url": {
      "description": "The URL to navigate to in the new tab. If not provided, the new tab will be blank.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_tab_select`

**Autonomous tab selection** — Autonomously select and switch to a specific browser tab by index

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "index": {
      "type": "number",
      "description": "The index of the tab to select"
    }
  },
  "required": [
    "index"
  ],
  "additionalProperties": false
}
```

### `browser_tab_close`

**Autonomous tab closure** — Autonomously close a browser tab by index, or close the current tab if no index specified

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "index": {
      "description": "The index of the tab to close. Closes current tab if not provided.",
      "type": "number"
    }
  },
  "additionalProperties": false
}
```

### `browser_generate_playwright_test`

**Autonomous test generation** — Autonomously generate Playwright test code for browser automation scenarios and user workflows

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "The name of the test"
    },
    "description": {
      "type": "string",
      "description": "The description of the test"
    },
    "steps": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "The steps of the test"
    }
  },
  "required": [
    "name",
    "description",
    "steps"
  ],
  "additionalProperties": false
}
```

### `browser_wait_for`

**Autonomous wait conditions** — Autonomously wait for specific conditions: text appearance, text disappearance, or time duration

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "time": {
      "description": "The time to wait in seconds",
      "type": "number",
      "minimum": 0
    },
    "text": {
      "description": "The text to wait for",
      "type": "string"
    },
    "textGone": {
      "description": "The text to wait for to disappear",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_execute_intent`

**AI-Native Intent Execution** — Execute browser automation using natural language descriptions with intelligent fallback strategies

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "description": {
      "type": "string",
      "description": "Natural language description of what you want to accomplish"
    },
    "context": {
      "description": "Additional context about the current task or goal",
      "type": "string"
    },
    "fallback_strategy": {
      "description": "Strategy to use if primary action fails",
      "type": "string",
      "enum": [
        "auto_detect_elements",
        "search_for_targets",
        "analyze_page_context",
        "use_accessibility_tree"
      ]
    },
    "auto_recover": {
      "default": true,
      "description": "Whether to automatically recover from errors",
      "type": "boolean"
    }
  },
  "required": [
    "description",
    "auto_recover"
  ],
  "additionalProperties": false
}
```

### `browser_execute_workflow`

**AI-Native Workflow Execution** — Execute predefined workflows for common automation patterns like GitHub issue management

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "intent": {
      "type": "string",
      "description": "The workflow type (e.g., \"github_issue_management\", \"code_review_workflow\")"
    },
    "parameters": {
      "type": "object",
      "propertyNames": {
        "type": "string"
      },
      "additionalProperties": {},
      "description": "Parameters for the workflow execution"
    },
    "auto_recover": {
      "default": true,
      "description": "Whether to automatically recover from step failures",
      "type": "boolean"
    },
    "validate_completion": {
      "default": true,
      "description": "Whether to validate successful completion",
      "type": "boolean"
    }
  },
  "required": [
    "intent",
    "parameters",
    "auto_recover",
    "validate_completion"
  ],
  "additionalProperties": false
}
```

### `browser_analyze_context`

**AI-Native Context Analysis** — Analyze current page context and suggest intelligent next actions based on user patterns

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "include_suggestions": {
      "default": true,
      "description": "Whether to include action suggestions",
      "type": "boolean"
    },
    "analyze_patterns": {
      "default": true,
      "description": "Whether to analyze user behavior patterns",
      "type": "boolean"
    }
  },
  "required": [
    "include_suggestions",
    "analyze_patterns"
  ],
  "additionalProperties": false
}
```

### `browser_start_autonomous_crawl`

**Manage Autonomous Crawling** — Start a real autonomous crawl or query, cancel, or finalize it by session ID. Sessions are scoped to the current MCP connection.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "operation": {
      "default": "start",
      "type": "string",
      "enum": [
        "start",
        "status",
        "cancel",
        "finalize"
      ]
    },
    "sessionId": {
      "description": "Session to manage; defaults to the latest session",
      "type": "string",
      "minLength": 1
    },
    "startUrl": {
      "description": "Starting URL (required for start)",
      "type": "string",
      "format": "uri"
    },
    "goal": {
      "type": "string"
    },
    "maxDepth": {
      "default": 3,
      "type": "integer",
      "minimum": 1,
      "maximum": 10
    },
    "maxPages": {
      "default": 50,
      "type": "integer",
      "minimum": 1,
      "maximum": 100
    },
    "timeoutMs": {
      "default": 300000,
      "type": "integer",
      "minimum": 30000,
      "maximum": 600000
    },
    "allowedDomains": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "strategy": {
      "default": "bfs",
      "type": "string",
      "enum": [
        "bfs",
        "dfs",
        "focused"
      ]
    },
    "generateReport": {
      "default": true,
      "type": "boolean"
    },
    "takeScreenshots": {
      "default": true,
      "type": "boolean"
    },
    "memoryEnabled": {
      "default": true,
      "type": "boolean"
    },
    "verbose": {
      "default": false,
      "type": "boolean"
    },
    "waitForCompletion": {
      "default": true,
      "description": "Wait for terminal completion after starting; set false to manage the session asynchronously",
      "type": "boolean"
    }
  },
  "required": [
    "operation",
    "maxDepth",
    "maxPages",
    "timeoutMs",
    "strategy",
    "generateReport",
    "takeScreenshots",
    "memoryEnabled",
    "verbose",
    "waitForCompletion"
  ],
  "additionalProperties": false
}
```

### `browser_configure_memory`

**Configure Crawl Memory** — Persist autonomous crawl memory configuration for this MCP connection.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "enabled": {
      "default": true,
      "type": "boolean"
    },
    "connector": {
      "default": "local",
      "type": "string",
      "enum": [
        "local",
        "darbot-memory-mcp"
      ]
    },
    "storagePath": {
      "type": "string"
    },
    "maxStates": {
      "default": 1000,
      "type": "integer",
      "minimum": 10,
      "maximum": 10000
    },
    "endpoint": {
      "type": "string",
      "format": "uri"
    }
  },
  "required": [
    "enabled",
    "connector",
    "maxStates"
  ],
  "additionalProperties": false
}
```

### `browser_scroll`

**Autonomous page scrolling** — Autonomously scroll the page using mouse wheel. Positive deltaY scrolls down, negative scrolls up. Positive deltaX scrolls right, negative scrolls left.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "deltaX": {
      "default": 0,
      "description": "Horizontal scroll amount in pixels. Positive scrolls right, negative scrolls left.",
      "type": "number"
    },
    "deltaY": {
      "default": 0,
      "description": "Vertical scroll amount in pixels. Positive scrolls down, negative scrolls up.",
      "type": "number"
    }
  },
  "required": [
    "deltaX",
    "deltaY"
  ],
  "additionalProperties": false
}
```

### `browser_scroll_to_element`

**Autonomous scroll to element** — Autonomously scroll an element into view. Useful for revealing elements before interacting with them.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description for permission"
    },
    "ref": {
      "type": "string",
      "description": "Exact target element reference from the page snapshot"
    }
  },
  "required": [
    "element",
    "ref"
  ],
  "additionalProperties": false
}
```

### `browser_clock_install`

**Autonomous clock installation** — Autonomously install fake clock to control time in the browser. Useful for testing time-dependent behavior like animations, timeouts, and scheduled tasks.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "time": {
      "description": "Initial time to set in ISO 8601 format (e.g., \"2024-02-02T08:00:00\"). Defaults to current time if not specified.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_clock_fast_forward`

**Autonomous time fast-forward** — Autonomously advance the fake clock time by a specified duration. Timers and animations will fire as if that time had passed.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "milliseconds": {
      "type": "number",
      "description": "Number of milliseconds to fast forward"
    }
  },
  "required": [
    "milliseconds"
  ],
  "additionalProperties": false
}
```

### `browser_clock_pause`

**Autonomous clock pause** — Autonomously pause the clock at a specific time. Time will stop until resumed.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "time": {
      "description": "Time to pause at in ISO 8601 format. If not specified, pauses at current fake time.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_clock_resume`

**Autonomous clock resume** — Autonomously resume the paused clock. Time will continue flowing from where it was paused.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_clock_set_fixed_time`

**Autonomous fixed time setting** — Autonomously set a fixed time that will be returned by Date.now() and new Date(). Time will not advance automatically.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "time": {
      "type": "string",
      "description": "Fixed time to set in ISO 8601 format (e.g., \"2024-12-25T00:00:00\")"
    }
  },
  "required": [
    "time"
  ],
  "additionalProperties": false
}
```

### `browser_emulate_media`

**Autonomous media emulation** — Autonomously emulate media features like color scheme, reduced motion, contrast preference, and media type for accessibility and responsive testing.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "colorScheme": {
      "description": "Emulate color scheme preference: light, dark, no-preference, or null to reset",
      "type": "string",
      "enum": [
        "light",
        "dark",
        "no-preference",
        "null"
      ]
    },
    "reducedMotion": {
      "description": "Emulate prefers-reduced-motion: reduce, no-preference, or null to reset",
      "type": "string",
      "enum": [
        "reduce",
        "no-preference",
        "null"
      ]
    },
    "contrast": {
      "description": "Emulate prefers-contrast: more, less, no-preference, or null to reset",
      "type": "string",
      "enum": [
        "more",
        "less",
        "no-preference",
        "null"
      ]
    },
    "media": {
      "description": "Emulate media type: screen, print, or null to reset",
      "type": "string",
      "enum": [
        "screen",
        "print",
        "null"
      ]
    },
    "forcedColors": {
      "description": "Emulate forced-colors: active, none, or null to reset",
      "type": "string",
      "enum": [
        "active",
        "none",
        "null"
      ]
    }
  },
  "additionalProperties": false
}
```

### `browser_emulate_geolocation`

**Autonomous geolocation emulation** — Autonomously emulate a geographic location for location-based testing.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "latitude": {
      "type": "number",
      "minimum": -90,
      "maximum": 90,
      "description": "Latitude between -90 and 90"
    },
    "longitude": {
      "type": "number",
      "minimum": -180,
      "maximum": 180,
      "description": "Longitude between -180 and 180"
    },
    "accuracy": {
      "description": "Accuracy in meters. Defaults to 0.",
      "type": "number"
    }
  },
  "required": [
    "latitude",
    "longitude"
  ],
  "additionalProperties": false
}
```

### `browser_emulate_timezone`

**Autonomous timezone emulation** — Autonomously change the browser timezone for testing time-sensitive features.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "timezoneId": {
      "type": "string",
      "description": "Timezone ID (e.g., \"America/New_York\", \"Europe/London\", \"Asia/Tokyo\")"
    }
  },
  "required": [
    "timezoneId"
  ],
  "additionalProperties": false
}
```

### `browser_console_filtered`

**Autonomous filtered console** — Retrieve console messages from the current page, filtered by type (log, error, warning, info, debug) and capped at a maximum count. Returns the most recent messages first.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "type": {
      "default": "all",
      "description": "Console message severity to retrieve. Use \"all\" to return every message.",
      "type": "string",
      "enum": [
        "log",
        "error",
        "warning",
        "info",
        "debug",
        "all"
      ]
    },
    "limit": {
      "default": 100,
      "description": "Maximum number of messages to return (most recent first). Defaults to 100.",
      "type": "integer",
      "exclusiveMinimum": 0,
      "maximum": 9007199254740991
    }
  },
  "required": [
    "type",
    "limit"
  ],
  "additionalProperties": false
}
```

### `browser_performance_metrics`

**Autonomous performance analysis** — Retrieve performance metrics for the current page including load timings, DOM content loaded, network latency, and navigation type.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false,
  "description": "No input parameters."
}
```

### `browser_save_storage_state`

**Autonomous storage state saving** — Save the active browser context's storage state (cookies, localStorage, and optionally IndexedDB) to a JSON file for later reuse.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "filename": {
      "description": "Destination file name. Defaults to `storage-state-{ISO timestamp}.json` inside the configured output directory.",
      "type": "string"
    },
    "includeIndexedDB": {
      "default": false,
      "description": "When true, also serialize IndexedDB contents (Playwright 1.51+). Required for apps like Firebase Auth.",
      "type": "boolean"
    }
  },
  "required": [
    "includeIndexedDB"
  ],
  "additionalProperties": false
}
```

### `browser_get_cookies`

**Autonomous cookie retrieval** — Retrieve browser cookies for the active context, optionally filtered to a set of URLs.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "urls": {
      "description": "Optional list of absolute URLs to filter cookies by. When omitted, returns every cookie in the context.",
      "type": "array",
      "items": {
        "type": "string",
        "format": "uri"
      }
    }
  },
  "additionalProperties": false
}
```

### `browser_set_cookie`

**Autonomous cookie setting** — Add a single cookie to the active browser context. Either `url`, or both `domain` and `path`, must be provided.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "minLength": 1,
      "description": "Cookie name."
    },
    "value": {
      "type": "string",
      "description": "Cookie value."
    },
    "url": {
      "description": "Absolute URL the cookie applies to. Either `url` or both `domain` and `path` are required.",
      "type": "string",
      "format": "uri"
    },
    "domain": {
      "description": "Cookie domain (e.g. `.example.com`). Required when `url` is omitted.",
      "type": "string"
    },
    "path": {
      "default": "/",
      "description": "Cookie path. Defaults to `/`.",
      "type": "string"
    },
    "expires": {
      "description": "Unix epoch seconds for cookie expiry. Omit for a session cookie.",
      "type": "integer",
      "minimum": -9007199254740991,
      "maximum": 9007199254740991
    },
    "httpOnly": {
      "default": false,
      "description": "Mark cookie as HTTP-only (not exposed to JavaScript).",
      "type": "boolean"
    },
    "secure": {
      "default": false,
      "description": "Require HTTPS for cookie transmission.",
      "type": "boolean"
    },
    "sameSite": {
      "description": "SameSite attribute controlling cross-site cookie behavior.",
      "type": "string",
      "enum": [
        "Strict",
        "Lax",
        "None"
      ]
    }
  },
  "required": [
    "name",
    "value",
    "path",
    "httpOnly",
    "secure"
  ],
  "additionalProperties": false
}
```

### `browser_clear_cookies`

**Autonomous cookie clearing** — Clear browser cookies in the active context, optionally filtered by name, domain, or path. With no filters, clears all cookies.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": {
      "description": "Only clear cookies with this exact name.",
      "type": "string"
    },
    "domain": {
      "description": "Only clear cookies for this domain.",
      "type": "string"
    },
    "path": {
      "description": "Only clear cookies with this path.",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_get_local_storage`

**Autonomous localStorage retrieval** — Retrieve all localStorage entries for the current page. Values longer than 100 chars are truncated in the human-readable output.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false,
  "description": "No input parameters."
}
```

### `browser_set_local_storage`

**Autonomous localStorage setting** — Set a localStorage entry on the current page. Overwrites any existing value for the key.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "key": {
      "type": "string",
      "minLength": 1,
      "description": "localStorage key to write."
    },
    "value": {
      "type": "string",
      "description": "Value to associate with the key. Pass a JSON-encoded string for structured data."
    }
  },
  "required": [
    "key",
    "value"
  ],
  "additionalProperties": false
}
```

### `browser_workflow_manage`

**Manage workflow templates and executions** — List or register workflow templates, and list or cancel active workflow executions.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "operation": {
      "type": "string",
      "enum": [
        "list",
        "active",
        "cancel",
        "register"
      ]
    },
    "execution_id": {
      "type": "string",
      "minLength": 1
    },
    "name": {
      "type": "string",
      "minLength": 1
    },
    "description": {
      "type": "string"
    },
    "steps": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "action": {
            "type": "string",
            "minLength": 1
          },
          "parameters": {
            "type": "object",
            "propertyNames": {
              "type": "string"
            },
            "additionalProperties": {}
          },
          "retryCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 9007199254740991
          },
          "timeout": {
            "type": "integer",
            "exclusiveMinimum": 0,
            "maximum": 9007199254740991
          },
          "onError": {
            "type": "string",
            "enum": [
              "continue",
              "retry",
              "abort"
            ]
          }
        },
        "required": [
          "action",
          "parameters"
        ],
        "additionalProperties": false
      }
    },
    "requiredParameters": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "expectedDuration": {
      "type": "integer",
      "minimum": 0,
      "maximum": 9007199254740991
    },
    "successCriteria": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  },
  "required": [
    "operation"
  ],
  "additionalProperties": false
}
```

### `browser_memory_manage`

**Manage crawl memory** — List states stored by autonomous crawl memory or clear validated crawl-state files.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "storage_path": {
      "description": "Storage directory inside the configured DARBOT_MEMORY_DIR root; defaults to the root itself.",
      "type": "string"
    },
    "operation": {
      "type": "string",
      "enum": [
        "list",
        "clear"
      ]
    }
  },
  "required": [
    "operation"
  ],
  "additionalProperties": false
}
```

### `browser_discover_edge_workspaces`

**Discover Edge workspaces** — Copy and list Edge workspace metadata without opening Edge or mutating browser sync storage.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "userDataDir": {
      "description": "Optional Edge User Data directory. It is inspected read-only.",
      "type": "string"
    },
    "profile": {
      "description": "Optional Edge profile folder, for example \"Default\".",
      "type": "string"
    }
  },
  "additionalProperties": false
}
```

### `browser_import_edge_workspace`

**Import Edge workspace copy** — Read one exported Edge workspace into detached metadata. The source and Edge sync storage are never modified.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "filename": {
      "type": "string",
      "minLength": 1,
      "pattern": "^[A-Za-z0-9._-]+$",
      "description": "Workspace export filename in the configured output directory."
    }
  },
  "required": [
    "filename"
  ],
  "additionalProperties": false
}
```

### `browser_open_edge_workspace`

**Open Edge workspace copy** — Open HTTP(S) tabs from copied Edge workspace metadata. This operation does not read or mutate Edge sync storage.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "workspace": {
      "type": "object",
      "properties": {
        "id": {
          "type": "string",
          "minLength": 1
        },
        "name": {
          "type": "string",
          "minLength": 1
        },
        "description": {
          "type": "string"
        },
        "color": {
          "type": "string"
        },
        "profile": {
          "type": "string",
          "minLength": 1
        },
        "tabs": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "title": {
                "type": "string"
              },
              "url": {
                "type": "string",
                "minLength": 1
              }
            },
            "required": [
              "title",
              "url"
            ],
            "additionalProperties": false
          }
        }
      },
      "required": [
        "id",
        "name",
        "profile",
        "tabs"
      ],
      "additionalProperties": false
    }
  },
  "required": [
    "workspace"
  ],
  "additionalProperties": false
}
```

### `browser_screen_capture`

**Take a screenshot** — Capture a screenshot of the current viewport using the native coordinate-based visual tool.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {},
  "additionalProperties": false
}
```

### `browser_screen_move_mouse`

**Move mouse by coordinates** — Move the mouse to viewport coordinates without using an accessibility reference.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "x": {
      "type": "number",
      "description": "X coordinate"
    },
    "y": {
      "type": "number",
      "description": "Y coordinate"
    }
  },
  "required": [
    "element",
    "x",
    "y"
  ],
  "additionalProperties": false
}
```

### `browser_screen_click`

**Click by coordinates** — Click the left mouse button at viewport coordinates instead of an accessibility reference.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "x": {
      "type": "number",
      "description": "X coordinate"
    },
    "y": {
      "type": "number",
      "description": "Y coordinate"
    }
  },
  "required": [
    "element",
    "x",
    "y"
  ],
  "additionalProperties": false
}
```

### `browser_screen_drag`

**Drag by coordinates** — Drag with the left mouse button between viewport coordinates instead of accessibility references.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "element": {
      "type": "string",
      "description": "Human-readable element description used to obtain permission to interact with the element"
    },
    "startX": {
      "type": "number",
      "description": "Start X coordinate"
    },
    "startY": {
      "type": "number",
      "description": "Start Y coordinate"
    },
    "endX": {
      "type": "number",
      "description": "End X coordinate"
    },
    "endY": {
      "type": "number",
      "description": "End Y coordinate"
    }
  },
  "required": [
    "element",
    "startX",
    "startY",
    "endX",
    "endY"
  ],
  "additionalProperties": false
}
```

### `browser_screen_type`

**Type at current focus** — Type text through the keyboard into the currently focused visual target. Use browser_type for an accessibility reference.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "text": {
      "type": "string",
      "description": "Text to type into the element"
    },
    "submit": {
      "description": "Whether to submit entered text (press Enter after)",
      "type": "boolean"
    }
  },
  "required": [
    "text"
  ],
  "additionalProperties": false
}
```
