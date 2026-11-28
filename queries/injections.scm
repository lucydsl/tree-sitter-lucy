; A view's markup is HTML: its pieces, between the {key} and {part(name)}
; values, parsed as one document. The values are left to Lucy.
((markup) @injection.content
  (#set! injection.language "html")
  (#set! injection.combined))

((comment) @injection.content
  (#set! injection.language "comment"))
