; Lucy highlights, in Helix's scope names. Earlier patterns win, so the
; specific ones come first.

(comment) @comment
(string) @string
(number) @constant.numeric
(boolean) @constant.builtin.boolean
(null) @constant.builtin
(symbol) @string.special.symbol
(lifecycle) @attribute

; Declarations
"use" @keyword.control.import
[
  "machine"
  "state"
  "initial"
  "final"
  "event"
  "input"
  "view"
] @keyword

(action_declaration "action" @keyword)
(guard_declaration "guard" @keyword)

(machine_declaration name: (identifier) @type)
(state_declaration name: (identifier) @type)
(type) @type
(event_declaration name: (identifier) @label)
(input_declaration name: (identifier) @variable.other.member)
(action_declaration name: (identifier) @function)
(guard_declaration name: (identifier) @function)
(import_list (identifier) @function)

; Calls: guard(...), assign(...), spawn(...) and the rest.
[
  "guard"
  "action"
  "assign"
  "send"
  "spawn"
  "append"
  "remove"
  "clear"
  "trim"
  "stop"
  "is"
  "each"
  "invoke"
  "delay"
  "on"
  "part"
] @function.builtin

; Transitions: the event, and a target state, the last step.
(event) @label
(transition (identifier) @type .)
(immediate_transition (identifier) @type .)
(target (identifier) @type)

; Values
((identifier) @variable.builtin
  (#match? @variable.builtin "^(self|parent|item)$"))
(view_value (member object: (identifier) @variable.other.member))
(member object: (identifier) @variable.builtin)
(not operand: (identifier) @variable.other.member)
(is key: (key) @variable.other.member)
(is state: (identifier) @type)
(property) @variable.other.member
(key) @variable.other.member
(view part: (identifier) @type)

(identifier) @variable

; View values: {key}, {user.name}, {!running}, {is(js)}, {'text'}, {part(name)}
(view_value ["{" "}"] @punctuation.special)

"=>" @operator
"!" @operator
"=" @operator
["(" ")" "{" "}"] @punctuation.bracket
["," "."] @punctuation.delimiter
