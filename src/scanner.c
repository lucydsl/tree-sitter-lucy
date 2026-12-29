// Lucy's one line-based token: `=>` as the first thing on a line, which
// starts an immediate transition instead of continuing the transition on
// the line before. And `stop` and `is` where they are called, `stop(` and
// `is(`, which are keywords only there, so a state called stop or is is
// still a target. Everything else is in grammar.js.

#include "tree_sitter/parser.h"

#include <stdbool.h>

enum TokenType {
  IMMEDIATE_ARROW,
  STOP_KEYWORD,
  IS_KEYWORD,
};

static bool is_identifier_char(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
    c == '_' || c == '$' || c >= 0xA1;
}

void* tree_sitter_lucy_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_lucy_external_scanner_destroy(void* payload) {
  (void)payload;
}

unsigned tree_sitter_lucy_external_scanner_serialize(void* payload, char* buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_lucy_external_scanner_deserialize(void* payload, const char* buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

// A keyword that is one only before a `(`: the lookahead is its first
// letter, `rest` the others. It's the keyword when the word ends there and
// a `(` follows, after spaces or tabs.
static bool keyword_before_paren(TSLexer *lexer, const char *rest, enum TokenType symbol) {
  lexer->advance(lexer, false);
  for(const char *c = rest; *c; c++) {
    if(lexer->lookahead != *c) {
      return false;
    }
    lexer->advance(lexer, false);
  }
  if(is_identifier_char(lexer->lookahead)) {
    return false;
  }
  lexer->mark_end(lexer);
  while(lexer->lookahead == ' ' || lexer->lookahead == '\t') {
    lexer->advance(lexer, false);
  }
  if(lexer->lookahead != '(') {
    return false;
  }
  lexer->result_symbol = symbol;
  return true;
}

bool tree_sitter_lucy_external_scanner_scan(void* payload, TSLexer* lexer, const bool* valid_symbols) {
  (void)payload;
  if(!valid_symbols[IMMEDIATE_ARROW] && !valid_symbols[STOP_KEYWORD] && !valid_symbols[IS_KEYWORD]) {
    return false;
  }
  // `=>` only after a line break: comments are the grammar's extras, so the
  // scanner is called again after one, at the line break that ends it.
  bool line_start = false;
  while(lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r' || lexer->lookahead == '\n') {
    if(lexer->lookahead == '\n') {
      line_start = true;
    }
    lexer->advance(lexer, true);
  }
  if(valid_symbols[IMMEDIATE_ARROW] && line_start && lexer->lookahead == '=') {
    lexer->advance(lexer, false);
    if(lexer->lookahead != '>') {
      return false;
    }
    lexer->advance(lexer, false);
    lexer->result_symbol = IMMEDIATE_ARROW;
    return true;
  }
  if(valid_symbols[STOP_KEYWORD] && lexer->lookahead == 's') {
    return keyword_before_paren(lexer, "top", STOP_KEYWORD);
  }
  if(valid_symbols[IS_KEYWORD] && lexer->lookahead == 'i') {
    return keyword_before_paren(lexer, "s", IS_KEYWORD);
  }
  return false;
}
